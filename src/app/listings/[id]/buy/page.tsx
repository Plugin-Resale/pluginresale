import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import Link from "@/components/Link";
import { TransferRules } from "@/components/TransferRules";
import {
  DEVELOPER_COLUMNS,
  formatPrice,
  productName,
  type Developer,
  type ListingCard,
} from "@/lib/catalog";
import { signInUrl } from "@/lib/next-path";
import { formatDeadline, offerPrice, usableOffer, type Offer } from "@/lib/offers";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/user";
import { buyerFeeNote } from "@/lib/transfer-fee";
import { startDeal } from "../../../deals/actions";

export const metadata: Metadata = { title: "Confirm your purchase", robots: { index: false } };

// Between "Buy with PayPal" and the reservation: nothing is reserved until the form is sent.
export default async function BuyPage({ params, searchParams }: PageProps<"/listings/[id]/buy">) {
  const { id: rawId } = await params;
  const id = Number(rawId);
  const { error: buyError } = await searchParams;
  if (!Number.isInteger(id) || id <= 0) notFound();

  const { user } = await getCurrentUser();
  if (!user) redirect(signInUrl(`/listings/${id}/buy`));

  const supabase = await createClient();
  const { data: listing } = await supabase
    .from("listing_cards")
    .select("*")
    .eq("id", id)
    .maybeSingle<ListingCard>();
  if (!listing) notFound();
  // The listing page explains why it can't be bought (reserved, sold) or shows the seller's tools.
  if (listing.status !== "active" || listing.seller_id === user.id) redirect(`/listings/${id}`);

  const [{ data: developer }, { data: offers }] = await Promise.all([
    supabase
      .from("developers")
      .select(DEVELOPER_COLUMNS)
      .eq("id", listing.developer_id)
      .single<Developer>(),
    supabase
      .from("offers")
      .select("*")
      .eq("listing_id", id)
      .eq("buyer_id", user.id)
      .returns<Offer[]>(),
  ]);

  const title = productName(listing.developer_name, listing.plugin_name);
  const offer = usableOffer(offers, user.id);
  const amount = offerPrice(listing.price_eur, offer);
  const price = formatPrice(amount);
  const feeNote = developer ? buyerFeeNote(developer) : null;

  return (
    <main className="container page">
      <nav aria-label="Breadcrumb" className="breadcrumb">
        <Link href={`/listings/${id}`}>{title}</Link>
        <span aria-hidden="true">/</span>
        <span>Confirm your purchase</span>
      </nav>
      <h1 className="page-title">Ready to buy {title}?</h1>
      <p className="lead">
        {price} · sold by @{listing.seller_username}
      </p>
      {offer && (
        <p className="notice notice-success">
          The seller accepted your offer: {price} instead of {formatPrice(listing.price_eur)}, until{" "}
          {formatDeadline(offer.expires_at)}.
        </p>
      )}
      {buyError === "price" && (
        <p className="notice notice-error">
          The price has changed since you opened this page: your offer expired or the seller edited
          the listing. Nothing was reserved. The price is now {price}.
        </p>
      )}

      <div className="deal-layout">
        <div className="deal-main">
          <section className="card deal-box">
            <h2 className="section-title">What happens next</h2>
            <ol className="pay-steps">
              <li>
                We reserve the license for you and take the listing off sale. The seller gets an
                email.
              </li>
              <li>
                You see the seller&apos;s PayPal email and send them <strong>{price}</strong> with{" "}
                <strong>Goods and Services</strong>.
              </li>
              <li>The seller confirms the payment and transfers the license to you.</li>
            </ol>
            {feeNote && <p className="hint">{feeNote}</p>}
            <form action={startDeal} className="buy-confirm">
              <input type="hidden" name="listing_id" value={id} />
              <input type="hidden" name="price" value={amount} />
              <label className="check">
                <input type="checkbox" name="ready" required />
                I&apos;ve read the transfer rules and I&apos;m ready to pay {price} now.
              </label>
              <button className="btn btn-primary btn-lg btn-block" type="submit">
                Reserve and see PayPal details
              </button>
            </form>
            <p className="hint">
              Not sure yet? <Link href={`/listings/${id}/messages`}>Ask the seller first</Link>: it
              doesn&apos;t reserve anything.
            </p>
          </section>
        </div>

        {developer && <TransferRules developer={developer} />}
      </div>
    </main>
  );
}
