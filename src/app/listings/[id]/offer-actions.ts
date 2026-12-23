"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { formatPrice, productName } from "@/lib/catalog";
import { emailButton, escapeHtml, sendEmail } from "@/lib/email";
import { signInUrl } from "@/lib/next-path";
import { formatDeadline, type Offer } from "@/lib/offers";
import { parsePrice } from "@/lib/price";
import { getUserEmail } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/user";

const ORIGIN = "https://www.pluginresale.com";

const OFFER_ERRORS: Record<string, string> = {
  USERNAME_REQUIRED: "username",
  NOT_AVAILABLE: "unavailable",
  OWN_LISTING: "own",
  BAD_AMOUNT: "offer-amount",
  OFFER_OPEN: "offer-open",
  NO_OFFER_LEFT: "offer-none-left",
};

type Supabase = Awaited<ReturnType<typeof createClient>>;

async function offerListing(supabase: Supabase, listingId: number) {
  const { data } = await supabase
    .from("listing_cards")
    .select("developer_name, plugin_name, price_eur")
    .eq("id", listingId)
    .maybeSingle<{ developer_name: string; plugin_name: string; price_eur: number }>();
  return data && { title: productName(data.developer_name, data.plugin_name), price: data.price_eur };
}

// Buyer proposes a price: the seller gets an email and has 3 days to answer.
export async function makeOffer(formData: FormData) {
  const listingId = Number(formData.get("listing_id"));
  if (!Number.isInteger(listingId) || listingId <= 0) return;
  const amount = parsePrice(String(formData.get("amount") ?? ""));
  if (amount === null) redirect(`/listings/${listingId}?error=offer-amount#offer`);

  const supabase = await createClient();
  const { data: offerId, error } = await supabase.rpc("make_offer", {
    p_listing_id: listingId,
    p_amount: amount,
  });
  if (error) {
    if (error.message === "NOT_SIGNED_IN") redirect(signInUrl(`/listings/${listingId}#offer`));
    const code = OFFER_ERRORS[error.message];
    if (!code) console.error("make_offer failed:", error.message);
    redirect(`/listings/${listingId}?error=${code ?? "unknown"}#offer`);
  }

  const [{ profile }, listing, { data: offer }] = await Promise.all([
    getCurrentUser(),
    offerListing(supabase, listingId),
    supabase.from("offers").select("*").eq("id", offerId).single<Offer>(),
  ]);
  const to = offer && (await getUserEmail(offer.seller_id));
  if (to && listing) {
    await sendEmail({
      to,
      subject: `You have an offer: ${listing.title}`,
      html:
        `<h2>You have an offer</h2>` +
        `<p>@${escapeHtml(profile?.username ?? "A buyer")} offers <strong>${formatPrice(amount)}</strong> ` +
        `for your ${escapeHtml(listing.title)} license, listed at ${formatPrice(listing.price)}.</p>` +
        `<p>You can accept or decline it until ${formatDeadline(offer.expires_at)}. If you accept, ` +
        `the buyer has 48 hours to buy at this price, and your listing stays on sale until they do.</p>` +
        emailButton(`${ORIGIN}${signInUrl(`/listings/${listingId}#offer`)}`, "Answer the offer"),
    });
  }

  revalidatePath(`/listings/${listingId}`);
  redirect(`/listings/${listingId}#offer`);
}

// Seller accepts or declines: the buyer gets an email either way.
export async function answerOffer(formData: FormData) {
  const listingId = Number(formData.get("listing_id"));
  const offerId = Number(formData.get("offer_id"));
  const accept = formData.get("answer") === "accept";
  if (!Number.isInteger(listingId) || !Number.isInteger(offerId)) return;

  const supabase = await createClient();
  const { error } = await supabase.rpc("answer_offer", { p_offer_id: offerId, p_accept: accept });
  if (error) {
    if (error.message !== "NOT_ALLOWED") console.error("answer_offer failed:", error.message);
    redirect(`/listings/${listingId}?error=offer-answer#offer`);
  }

  const { data: offer } = await supabase.from("offers").select("*").eq("id", offerId).single<Offer>();
  const [to, listing] = await Promise.all([
    offer && getUserEmail(offer.buyer_id),
    offer && offerListing(supabase, offer.listing_id),
  ]);
  if (to && offer && listing) {
    const amount = formatPrice(offer.amount_eur);
    const title = escapeHtml(listing.title);
    await sendEmail(
      accept
        ? {
            to,
            subject: `Offer accepted: ${listing.title}`,
            html:
              `<h2>Your offer was accepted</h2>` +
              `<p>The seller accepted your offer of <strong>${amount}</strong> for ${title}.</p>` +
              `<p>You can buy it at this price until <strong>${formatDeadline(offer.expires_at)}</strong>. ` +
              `The license isn't reserved until you confirm, so someone else can still buy it first.</p>` +
              emailButton(
                `${ORIGIN}${signInUrl(`/listings/${offer.listing_id}/buy`)}`,
                `Buy for ${amount}`,
              ),
          }
        : {
            to,
            subject: `Offer declined: ${listing.title}`,
            html:
              `<h2>Your offer was declined</h2>` +
              `<p>The seller declined your offer of ${amount} for ${title}. It may still be on sale ` +
              `at ${formatPrice(listing.price)}.</p>` +
              emailButton(`${ORIGIN}/listings/${offer.listing_id}`, "See the listing"),
          },
    );
  }

  revalidatePath(`/listings/${listingId}`);
  redirect(`/listings/${listingId}#offer`);
}
