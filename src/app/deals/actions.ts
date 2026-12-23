"use server";

import { signInUrl } from "@/lib/next-path";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { BUYER_CANCEL_REASONS, SELLER_CANCEL_REASONS } from "@/lib/deals";
import { emailButton, escapeHtml, sendEmail } from "@/lib/email";
import { createClient } from "@/lib/supabase/server";
import { getUserEmail } from "@/lib/supabase/admin";

const START_ERRORS: Record<string, string> = {
  NOT_SIGNED_IN: "signin",
  USERNAME_REQUIRED: "username",
  NOT_AVAILABLE: "unavailable",
  OWN_LISTING: "own",
};

// Notifies one side of a deal by email, using the listing title in the subject/body.
// Best-effort: a Supabase/Resend hiccup here never breaks the deal flow itself.
async function notifyDeal(
  supabase: Awaited<ReturnType<typeof createClient>>,
  dealId: number,
  listingId: number,
  notifyUserId: string,
  subject: string,
  ...paragraphs: string[]
) {
  const [email, { data: listing }] = await Promise.all([
    getUserEmail(notifyUserId),
    supabase.from("listing_cards").select("developer_name, plugin_name").eq("id", listingId).single(),
  ]);
  if (!email || !listing) return;

  const origin = (await headers()).get("origin") ?? "https://www.pluginresale.com";
  const title = `${listing.developer_name} ${listing.plugin_name}`;
  await sendEmail({
    to: email,
    subject: `${subject}: ${title}`,
    html: `<h2>${subject}</h2>${paragraphs.map((p) => `<p>${p}</p>`).join("")}${emailButton(`${origin}/deals/${dealId}`, "View the purchase")}`,
  });
}

// Confirmation page after "Buy with PayPal": reserves the listing and opens the deal page.
export async function startDeal(formData: FormData) {
  const listingId = Number(formData.get("listing_id"));
  if (!Number.isInteger(listingId)) return;

  // The price shown on the confirmation page: the database refuses to reserve at another one.
  const supabase = await createClient();
  const { data: dealId, error } = await supabase.rpc("start_deal", {
    p_listing_id: listingId,
    p_expected_price: Number(formData.get("price")),
  });

  if (error) {
    if (error.message === "PRICE_CHANGED") redirect(`/listings/${listingId}/buy?error=price`);
    const code = START_ERRORS[error.message];
    if (code === "signin") redirect(signInUrl(`/listings/${listingId}`));
    if (!code) console.error("start_deal failed:", error.message);
    redirect(`/listings/${listingId}?error=${code ?? "unknown"}`);
  }

  const { data: deal } = await supabase.from("deals").select("seller_id").eq("id", dealId).single();
  if (deal) {
    await notifyDeal(
      supabase,
      dealId,
      listingId,
      deal.seller_id,
      "You have a buyer",
      "Someone wants to buy your listing. Open the purchase to see your PayPal details and the next step.",
    );
  }

  revalidatePath("/", "layout");
  redirect(`/deals/${dealId}`);
}

const STEP_FUNCTIONS = {
  paid: "mark_deal_paid",
  completed: "mark_deal_completed",
} as const;

// Seller: payment received. Buyer: license received.
export async function advanceDeal(formData: FormData) {
  const dealId = Number(formData.get("deal_id"));
  const step = String(formData.get("step")) as keyof typeof STEP_FUNCTIONS;
  if (!Number.isInteger(dealId) || !(step in STEP_FUNCTIONS)) return;

  const supabase = await createClient();
  const { error } = await supabase.rpc(STEP_FUNCTIONS[step], { p_deal_id: dealId });
  if (error) {
    console.error(`${STEP_FUNCTIONS[step]} failed:`, error.message);
    redirect(`/deals/${dealId}?error=1`);
  }

  if (step === "paid" || step === "completed") {
    const { data: deal } = await supabase
      .from("deals")
      .select("listing_id, buyer_id, seller_id")
      .eq("id", dealId)
      .single();
    if (deal) {
      if (step === "paid") {
        await notifyDeal(
          supabase,
          dealId,
          deal.listing_id,
          deal.buyer_id,
          "Payment confirmed",
          "The seller confirmed they received your payment and is now transferring the license to you.",
        );
      } else {
        await notifyDeal(
          supabase,
          dealId,
          deal.listing_id,
          deal.seller_id,
          "Sale complete",
          "The buyer confirmed they received the license. Thanks for selling on Plugin Resale!",
        );
      }
    }
  }

  revalidatePath("/", "layout");
  redirect(`/deals/${dealId}`);
}

// Either side cancels before the payment is confirmed, and says why.
export async function cancelDeal(formData: FormData) {
  const dealId = Number(formData.get("deal_id"));
  if (!Number.isInteger(dealId)) return;

  const reason = String(formData.get("reason") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 500);

  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_deal", {
    p_deal_id: dealId,
    p_reason: reason,
    p_note: note,
  });
  if (error) {
    console.error("cancel_deal failed:", error.message);
    redirect(`/deals/${dealId}?error=1`);
  }

  // Tell the other side, above all so a buyer does not pay for a cancelled purchase.
  const { data: deal } = await supabase
    .from("deals")
    .select("listing_id, buyer_id, seller_id, cancelled_by")
    .eq("id", dealId)
    .single();
  if (deal) {
    const byBuyer = deal.cancelled_by === deal.buyer_id;
    const reasons = byBuyer ? BUYER_CANCEL_REASONS : SELLER_CANCEL_REASONS;
    const why =
      `Their reason: &ldquo;${escapeHtml(reasons[reason] ?? "Another reason")}&rdquo;` +
      (note && `<br>Their note: &ldquo;${escapeHtml(note)}&rdquo;`);
    if (byBuyer) {
      await notifyDeal(
        supabase,
        dealId,
        deal.listing_id,
        deal.seller_id,
        "The buyer cancelled",
        "The buyer cancelled their purchase. <strong>Please don't transfer the license.</strong>",
        why,
        "Your listing is back on sale, you have nothing to do. If the buyer did pay you, refund them on PayPal.",
      );
    } else {
      await notifyDeal(
        supabase,
        dealId,
        deal.listing_id,
        deal.buyer_id,
        "The seller cancelled your purchase",
        "The seller cancelled this purchase. <strong>Please don't send any payment.</strong>",
        why,
        "If you already paid, ask the seller for a refund. If they don't reply, open a dispute on PayPal.",
      );
    }
  }

  revalidatePath("/", "layout");
  redirect(`/deals/${dealId}`);
}

// Either side of a completed deal rates and reviews the other.
export async function addReview(formData: FormData) {
  const dealId = Number(formData.get("deal_id"));
  const rating = Number(formData.get("rating"));
  const comment = String(formData.get("comment") ?? "");
  if (!Number.isInteger(dealId) || !Number.isInteger(rating)) return;

  const supabase = await createClient();
  const { error } = await supabase.rpc("add_review", {
    p_deal_id: dealId,
    p_rating: rating,
    p_comment: comment,
  });
  if (error) {
    console.error("add_review failed:", error.message);
    redirect(`/deals/${dealId}?error=1`);
  }

  revalidatePath("/", "layout");
  redirect(`/deals/${dealId}`);
}
