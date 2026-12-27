import type { Metadata } from "next";
import { signInUrl } from "@/lib/next-path";
import Link from "@/components/Link";
import { cache } from "react";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import { BuyNew } from "@/components/BuyNew";
import { ListingGrid } from "@/components/ListingCard";
import { BuyerOffer, SellerOffers } from "@/components/Offers";
import { ProofUpload } from "@/components/ProofUpload";
import { ProofViewer } from "@/components/ProofViewer";
import { Rating } from "@/components/Rating";
import { ShareButton } from "@/components/ShareButton";
import { TransferRules } from "@/components/TransferRules";
import {
  CATEGORIES,
  DEVELOPER_COLUMNS,
  formatDate,
  formatPrice,
  productName,
  type Developer,
  type ListingCard,
  type ShopLinks,
} from "@/lib/catalog";
import { pluginImageUrl } from "@/lib/images";
import { newPriceLabel, salePriceLabel, savingPercent } from "@/lib/new-price";
import { offerPrice, usableOffer, type Offer } from "@/lib/offers";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/user";
import { buyerFeeNote } from "@/lib/transfer-fee";
import { setListingStatus } from "../../account/actions";
import { setListingDetails, setListingPrice, setListingProof } from "./actions";

const BUY_ERRORS: Record<string, string> = {
  unavailable: "Someone just reserved this license. It may come back if their purchase is cancelled.",
  own: "This is your own listing.",
  unknown: "Something went wrong. Please try again.",
  "offer-amount": "Your offer must be at least half the listed price, and below it.",
  "offer-open": "You already have an offer open on this listing.",
  "offer-none-left": "You've used your 2 offers on this listing.",
  "offer-answer": "This offer can't be answered any more: it expired, or the license is reserved.",
};

// generateMetadata and the page both need it: one database query per request, not two.
const getListing = cache(async (rawId: string) => {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("listing_cards")
    .select("*")
    .eq("id", id)
    .maybeSingle<ListingCard>();
  return data;
});

export async function generateMetadata({ params }: PageProps<"/listings/[id]">): Promise<Metadata> {
  const listing = await getListing((await params).id);
  if (!listing) return {};
  const name = productName(listing.developer_name, listing.plugin_name);
  // "Second-hand ..." is the wording Victor chose (27 Dec 2026), the description keeps "used" too.
  const saving = savingPercent(listing.price_eur, listing);
  const title = `Second-hand ${name} license for ${formatPrice(listing.price_eur)}`;
  const description =
    `Used ${name} license for ${formatPrice(listing.price_eur)}` +
    (saving !== null ? `, ${saving}% less than new` : "") +
    `, sold by @${listing.seller_username}. Pay the seller directly with PayPal, no commission.`;
  return {
    title,
    description,
    alternates: { canonical: `/listings/${listing.id}` },
    openGraph: {
      type: "website",
      siteName: "Plugin Resale",
      title,
      description,
      url: `/listings/${listing.id}`,
    },
  };
}

export default async function ListingPage({
  params,
  searchParams,
}: PageProps<"/listings/[id]">) {
  const listing = await getListing((await params).id);
  if (!listing) notFound();
  const { published, error: buyError } = await searchParams;

  const supabase = await createClient();
  const [{ user }, { data: plugin }, { data: developer }, { data: more }] = await Promise.all([
    getCurrentUser(),
    supabase
      .from("plugins")
      .select("slug, thomann_url, pluginboutique_url, new_price_url, new_price_checked")
      .eq("id", listing.plugin_id)
      .single<
        ShopLinks & { slug: string; new_price_url: string | null; new_price_checked: string | null }
      >(),
    supabase
      .from("developers")
      .select(DEVELOPER_COLUMNS)
      .eq("id", listing.developer_id)
      .single<Developer>(),
    supabase
      .from("listing_cards")
      .select("*")
      .eq("developer_id", listing.developer_id)
      .eq("status", "active")
      .neq("id", listing.id)
      .order("created_at", { ascending: false })
      .limit(4)
      .returns<ListingCard[]>(),
  ]);

  const isSeller = user?.id === listing.seller_id;
  const url = `https://www.pluginresale.com/listings/${listing.id}`;
  const title = productName(listing.developer_name, listing.plugin_name);
  const price = formatPrice(listing.price_eur);
  const share = {
    url,
    title: `${title} for ${price}`,
    text: isSeller
      ? `I'm selling my ${title} license for ${price} on Plugin Resale`
      : `${title}, second-hand license for ${price} on Plugin Resale`,
  };

  // Lets Google show the price and availability under the link in search results.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: title,
    description:
      listing.description || `Second-hand ${title} license, sold by a private seller.`,
    image: listing.plugin_image_path
      ? pluginImageUrl(listing.plugin_image_path)
      : `${url}/opengraph-image`,
    brand: { "@type": "Brand", name: listing.developer_name },
    category: CATEGORIES[listing.category],
    offers: {
      "@type": "Offer",
      url,
      price: Number(listing.price_eur).toFixed(2),
      priceCurrency: "EUR",
      itemCondition: "https://schema.org/UsedCondition",
      availability:
        listing.status === "active"
          ? "https://schema.org/InStock"
          : listing.status === "sold"
            ? "https://schema.org/SoldOut"
            : "https://schema.org/OutOfStock",
      seller: { "@type": "Person", name: listing.seller_username },
    },
  };
  const { data: myDeal } = user
    ? await supabase
        .from("deals")
        .select("id")
        .eq("listing_id", listing.id)
        .eq("buyer_id", user.id)
        .in("status", ["requested", "paid"])
        .maybeSingle()
    : { data: null };
  // RLS: the seller gets every offer on the listing, a buyer only their own. Null (and no offer
  // block at all) if the query fails.
  const { data: offers } = user
    ? await supabase
        .from("offers")
        .select("*")
        .eq("listing_id", listing.id)
        .order("id", { ascending: false })
        .returns<Offer[]>()
    : { data: [] };
  const { data: offerBuyers } =
    isSeller && offers?.length
      ? await supabase
          .from("profiles")
          .select("id, username")
          .in("id", [...new Set(offers.map((o) => o.buyer_id))])
      : { data: null };
  const myOffer = user ? usableOffer(offers, user.id) : null;
  const feeNote = developer ? buyerFeeNote(developer) : null;
  const newPrice = newPriceLabel(listing);
  const salePrice = salePriceLabel(listing);
  const saving = savingPercent(listing.price_eur, listing);

  return (
    <main className="container page">
      <nav aria-label="Breadcrumb" className="breadcrumb">
        <Link href="/browse">Browse</Link>
        <span aria-hidden="true">/</span>
        <Link href={`/browse?cat=${listing.category}`}>{CATEGORIES[listing.category]}</Link>
        <span aria-hidden="true">/</span>
        {plugin ? (
          <Link href={`/developers/${listing.developer_slug}/${plugin.slug}`}>
            {title}
          </Link>
        ) : (
          <span>{title}</span>
        )}
      </nav>

      {published && isSeller && listing.status === "active" && (
        <div className="notice notice-success share-notice">
          <p>
            <strong>Your listing is live.</strong> Share it where producers hang out (Instagram,
            WhatsApp, Facebook groups, Discord…) to sell faster.
          </p>
          <ShareButton {...share} label="Share my listing" className="btn btn-primary" />
        </div>
      )}
      {listing.status !== "active" && (
        <p className="notice notice-error">
          {listing.status === "removed"
            ? "This listing was removed and is only visible to you."
            : listing.status === "reserved"
              ? "This license is reserved: a buyer is completing the purchase."
              : "This license has been sold."}
          {listing.status !== "removed" && plugin && (
            <>
              {" "}
              <Link href={`/developers/${listing.developer_slug}/${plugin.slug}`}>
                See other second-hand {listing.plugin_name} licenses
              </Link>
            </>
          )}
        </p>
      )}

      <div className="listing-layout">
        <div className="listing-main">
          <div className="listing-hero">
            <div className="listing-hero-text">
              <span className="listing-dev">
                {listing.developer_name} · {CATEGORIES[listing.category]}
              </span>
              <div>
                <h1>{listing.plugin_name}</h1>
                <div className="tags">
                  {listing.version && <span className="tag">v{listing.version}</span>}
                  {listing.formats.map((f) => (
                    <span key={f} className="tag">
                      {f}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            {listing.plugin_image_path && (
              <div className="listing-hero-visual">
                {/* eslint-disable-next-line @next/next/no-img-element -- plain img, no Vercel image optimisation quota */}
                <img src={pluginImageUrl(listing.plugin_image_path)} alt={title} />
              </div>
            )}
          </div>

          <section className="listing-note">
            <h2 className="section-title">Seller&apos;s note</h2>
            <p className="seller-note">
              {listing.description || "The seller didn't add a description."}
            </p>
            {isSeller && (listing.status === "active" || listing.status === "removed") && (
              <details className="details-edit">
                <summary>Edit version and description</summary>
                <form action={setListingDetails}>
                  <input type="hidden" name="listing_id" value={listing.id} />
                  <label htmlFor="edit-version" className="field-label">
                    Version (optional)
                  </label>
                  <input
                    id="edit-version"
                    name="version"
                    className="input"
                    placeholder="e.g. 3.2"
                    maxLength={30}
                    defaultValue={listing.version ?? ""}
                  />
                  <label htmlFor="edit-description" className="field-label">
                    Description
                  </label>
                  <textarea
                    id="edit-description"
                    name="description"
                    className="input textarea"
                    maxLength={2000}
                    defaultValue={listing.description}
                  />
                  <button className="btn" type="submit">
                    Save changes
                  </button>
                </form>
              </details>
            )}
          </section>

          {developer && <TransferRules developer={developer} />}

          {more && more.length > 0 && (
            <section className="listing-more">
              <h2 className="section-title">More from {listing.developer_name}</h2>
              <ListingGrid listings={more} />
            </section>
          )}
        </div>

        <aside className="listing-side">
          <div className="card price-card">
            <span className="price price-lg">{formatPrice(listing.price_eur)}</span>
            <span className="muted listing-id">Listing #{listing.id}</span>
            {newPrice && (
              <div className="new-price">
                <p>
                  {saving !== null && <strong className="saving">-{saving}% vs new</strong>}
                  New: {newPrice} at {listing.developer_name}
                </p>
                <p className="new-price-source">
                  List price{salePrice && `, seen on sale at ${salePrice}`}
                  {plugin?.new_price_checked && ` on ${formatDate(plugin.new_price_checked)}`}
                  {plugin?.new_price_url && (
                    <>
                      {" · "}
                      <a href={plugin.new_price_url} rel="nofollow noopener" target="_blank">
                        source
                      </a>
                    </>
                  )}
                </p>
                {isSeller && saving === null && (
                  <p className="new-price-source">
                    Only you see this: your price is close to or above what the plugin costs new,
                    so buyers have little reason to choose a second-hand license.
                  </p>
                )}
              </div>
            )}
            {feeNote && <p className="hint">{feeNote}</p>}
            {buyError === "username" && (
              <p className="notice notice-error">
                Choose a username in{" "}
                <Link href={`/account?next=/listings/${listing.id}/buy`}>My account</Link> before
                buying or making an offer.
              </p>
            )}
            {typeof buyError === "string" && BUY_ERRORS[buyError] && (
              <p className="notice notice-error">{BUY_ERRORS[buyError]}</p>
            )}
            {isSeller && offers && (
              <SellerOffers
                listing={listing}
                offers={offers}
                usernames={new Map(offerBuyers?.map((p) => [p.id, p.username]))}
                canAccept={listing.status === "active"}
              />
            )}
            {isSeller && listing.status === "active" && (
              <ShareButton {...share} label="Share my listing" className="btn btn-primary btn-lg" />
            )}
            {isSeller && (listing.status === "active" || listing.status === "removed") && (
              <form action={setListingPrice} className="price-edit">
                <input type="hidden" name="listing_id" value={listing.id} />
                <label htmlFor="new-price" className="field-label">
                  Change price (€)
                </label>
                <div className="price-edit-row">
                  <input
                    id="new-price"
                    name="price"
                    className="input"
                    type="number"
                    inputMode="decimal"
                    min={1}
                    max={10000}
                    step={0.01}
                    defaultValue={Number(listing.price_eur)}
                    required
                  />
                  <button className="btn" type="submit">
                    Update
                  </button>
                </div>
              </form>
            )}
            {isSeller ? (
              <form action={setListingStatus}>
                <input type="hidden" name="id" value={listing.id} />
                {listing.status === "active" && (
                  <button className="btn btn-block" name="status" value="removed">
                    Remove listing
                  </button>
                )}
                {listing.status === "removed" && (
                  <button className="btn btn-primary btn-block" name="status" value="active">
                    Put back online
                  </button>
                )}
              </form>
            ) : myDeal ? (
              <Link href={`/deals/${myDeal.id}`} className="btn btn-primary btn-lg">
                Go to your purchase
              </Link>
            ) : listing.status === "active" ? (
              <>
                <Link
                  href={user ? `/listings/${listing.id}/buy` : signInUrl(`/listings/${listing.id}/buy`)}
                  className="btn btn-primary btn-lg"
                >
                  {!user
                    ? "Sign in to buy"
                    : myOffer
                      ? `Buy for ${formatPrice(offerPrice(listing.price_eur, myOffer))}`
                      : "Buy with PayPal"}
                </Link>
                {offers && (
                  <div id="offer" className="buyer-offer">
                    <BuyerOffer
                      listing={listing}
                      offers={offers}
                      signedIn={Boolean(user)}
                      open={buyError === "offer-amount"}
                    />
                  </div>
                )}
                <Link
                  href={user ? `/listings/${listing.id}/messages` : signInUrl(`/listings/${listing.id}/messages`)}
                  className="btn btn-lg"
                >
                  Message seller
                </Link>
                <p className="hint">
                  You confirm on the next page. Nothing is reserved before that.
                </p>
              </>
            ) : null}
            {/* Only once this copy can't be bought any more, never next to an active listing. */}
            {!isSeller && !myDeal && plugin && (listing.status === "reserved" || listing.status === "sold") && (
              <BuyNew links={plugin} placement="listing" compact />
            )}
            <p className="hint">
              You pay the seller directly with PayPal Goods &amp; Services, which may be covered by
              PayPal Buyer Protection under PayPal&apos;s own terms. Plugin Resale never holds your
              money.
            </p>
            <p className="private-seller">
              <strong>Private seller.</strong> The EU consumer rights that apply when buying from
              a business (14-day withdrawal, legal guarantee) don&apos;t apply to this sale.
            </p>
          </div>

          <Link href={`/u/${listing.seller_username}`} className="card seller-card">
            <Avatar username={listing.seller_username} path={listing.seller_avatar_path} />
            <div>
              <strong>@{listing.seller_username}</strong>
              <p className="muted">Member since {formatDate(listing.seller_since.slice(0, 10))}</p>
              <p className="muted">
                <Rating avg={listing.seller_avg_rating} count={listing.seller_review_count} />
              </p>
            </div>
          </Link>

          {listing.proof_image_path && !isSeller && <ProofViewer path={listing.proof_image_path} />}
          {isSeller && user && (listing.status === "active" || listing.status === "removed") && (
            <form action={setListingProof} className="card proof-card">
              <input type="hidden" name="listing_id" value={listing.id} />
              <ProofUpload userId={user.id} defaultPath={listing.proof_image_path ?? undefined} />
              <button className="btn btn-block" type="submit">
                Save screenshot
              </button>
            </form>
          )}

          {!isSeller && listing.status === "active" && (
            <ShareButton {...share} label="Share this listing" className="share-link" />
          )}
          <Link className="report-link" href={`/report?listing=${listing.id}`}>
            Report this listing
          </Link>
        </aside>
      </div>

      {listing.status !== "removed" && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
      )}
    </main>
  );
}
