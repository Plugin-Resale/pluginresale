"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { formatPrice, productName } from "@/lib/catalog";
import { emailButton, escapeHtml, sendEmail } from "@/lib/email";
import { PROOF_BUCKET, USER_IMAGE_PATH_RE } from "@/lib/images";
import { parsePrice } from "@/lib/price";
import { claimPriceDrop, getUserEmail } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

// The seller adds, replaces or removes the license screenshot of their own listing.
// RLS only lets the seller update it, while the listing is active or removed.
// The file it replaces is deleted.
export async function setListingProof(formData: FormData) {
  const id = Number(formData.get("listing_id"));
  const path = String(formData.get("proof_image_path") ?? "");
  if (!Number.isInteger(id) || id <= 0 || (path && !USER_IMAGE_PATH_RE.test(path))) return;

  const supabase = await createClient();
  const { data: before } = await supabase
    .from("listings")
    .select("proof_image_path")
    .eq("id", id)
    .maybeSingle<{ proof_image_path: string | null }>();

  const { data: updated, error } = await supabase
    .from("listings")
    .update({ proof_image_path: path || null })
    .eq("id", id)
    .select("id");
  if (error || !updated?.length) {
    if (error) console.error("set proof failed:", error.message);
    return;
  }

  const old = before?.proof_image_path;
  if (old && old !== path) {
    const { error: removeError } = await supabase.storage.from(PROOF_BUCKET).remove([old]);
    if (removeError) console.error("old proof removal failed:", removeError.message);
  }
  revalidatePath(`/listings/${id}`);
}

// The seller changes the price of their own listing (same rules as the Sell form).
// RLS only lets the seller update it while the listing is active or removed: a reserved
// listing keeps its price, and a deal keeps the price it was bought at.
export async function setListingPrice(formData: FormData) {
  const id = Number(formData.get("listing_id"));
  const price = parsePrice(String(formData.get("price") ?? ""));
  if (!Number.isInteger(id) || id <= 0 || price === null) return;

  const supabase = await createClient();
  // The returned row proves the update went through RLS: only then is anyone emailed.
  const { data: updated, error } = await supabase
    .from("listings")
    .update({ price_eur: price })
    .eq("id", id)
    .select("id");
  if (error) console.error("set price failed:", error.message);
  if (updated?.length) after(() => notifyPriceDrop(id));
  revalidatePath("/", "layout");
}

// Emails the people who showed interest (alert on the plugin, message or offer on the listing)
// when the price falls at least 5% under the lowest price they were already told about.
// Best-effort: runs after the response and never affects the price change itself.
async function notifyPriceDrop(listingId: number) {
  const drops = await claimPriceDrop(listingId);
  const origin = "https://www.pluginresale.com";

  await Promise.all(
    drops.map(async (drop) => {
      const email = await getUserEmail(drop.user_id);
      if (!email) return;
      const title = productName(drop.developer_name, drop.plugin_name);
      const price = formatPrice(drop.new_price);
      await sendEmail({
        to: email,
        subject: `Price drop: ${title} now ${price}`,
        html:
          `<h2>${escapeHtml(title)} is now ${price}</h2>` +
          `<p>The seller lowered the price of this second-hand license from ` +
          `${formatPrice(drop.old_price)} to ${price}.</p>` +
          emailButton(`${origin}/listings/${listingId}`, "See the listing") +
          `<p style="color:#55545C;font-size:13px">You get this email because you set an alert ` +
          `for this plugin, or wrote to the seller or made an offer on this listing. ` +
          `Alerts can be removed in <a href="${origin}/account#alerts">My account</a>.</p>`,
      });
    }),
  );
}

// The seller edits the version and description of their own listing (same limits as the
// Sell form). Same RLS as the price: active or removed listings only.
export async function setListingDetails(formData: FormData) {
  const id = Number(formData.get("listing_id"));
  const version = String(formData.get("version") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  if (!Number.isInteger(id) || id <= 0) return;
  if (version.length > 30 || description.length > 2000) return;

  const supabase = await createClient();
  const { error } = await supabase
    .from("listings")
    .update({ version: version || null, description })
    .eq("id", id);
  if (error) console.error("set details failed:", error.message);
  revalidatePath("/", "layout");
}
