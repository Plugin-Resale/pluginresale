import { createClient } from "@supabase/supabase-js";

// Service-role client: bypasses RLS, used only to look up another user's email
// to notify them and to remove a deleted account. Never import this from a client component.
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

export async function getUserEmail(userId: string) {
  const { data, error } = await admin.auth.admin.getUserById(userId);
  if (error || !data.user?.email || data.user.email.endsWith(DELETED_EMAIL_DOMAIN)) return null;
  return data.user.email;
}

const DELETED_EMAIL_DOMAIN = "@deleted.pluginresale.com";

// Users who asked to be emailed when this plugin gets listed (listing_alerts, migration 0038).
// Their rows are private to them under RLS, hence the service role.
export async function getAlertSubscribers(pluginId: number) {
  const { data, error } = await admin
    .from("listing_alerts")
    .select("user_id")
    .eq("plugin_id", pluginId);
  if (error) {
    console.error("listing_alerts read failed:", error.message);
    return [];
  }
  return data.map((row) => row.user_id as string);
}

// Unsubscribe link of the good deals email (deal_email_optins, migration 0075). An unknown
// token counts as done: the user has already opted out.
export async function removeDealEmailOptIn(token: string) {
  const { error } = await admin.from("deal_email_optins").delete().eq("token", token);
  if (error) console.error("deal email opt-out failed:", error.message);
  return !error;
}

export type PriceReminder = {
  listing_id: number;
  seller_id: string;
  developer_name: string;
  plugin_name: string;
  price_eur: number;
};

// Listings still active 14 days after going live, marked as reminded as they are returned
// (claim_price_reminders, migration 0068): each one is only ever returned once.
export async function claimPriceReminders() {
  const { data, error } = await admin.rpc("claim_price_reminders");
  if (error) {
    console.error("claim_price_reminders failed:", error.message);
    return [];
  }
  return data as PriceReminder[];
}

export type PriceDrop = {
  user_id: string;
  old_price: number;
  new_price: number;
  developer_name: string;
  plugin_name: string;
};

// Who to tell that a listing got cheaper (claim_price_drop, migration 0077): people with an
// alert on the plugin, or who wrote to the seller or made an offer on the listing. Empty unless
// the price fell at least 5% under the lowest price already announced, which it then becomes.
export async function claimPriceDrop(listingId: number) {
  const { data, error } = await admin.rpc("claim_price_drop", { p_listing_id: listingId });
  if (error) {
    console.error("claim_price_drop failed:", error.message);
    return [];
  }
  return data as PriceDrop[];
}

export type DealReminder = {
  deal_id: number;
  listing_id: number;
  buyer_id: string;
  seller_id: string;
  developer_name: string;
  plugin_name: string;
  price_eur: number;
  kind: "reminder" | "final_warning" | "cancelled" | "license_reminder";
};

// Purchases that stall (claim_deal_reminders, migration 0073): each step is marked as it is
// returned, and a "cancelled" one has already been cancelled and its listing put back on sale.
export async function claimDealReminders() {
  const { data, error } = await admin.rpc("claim_deal_reminders");
  if (error) {
    console.error("claim_deal_reminders failed:", error.message);
    return [];
  }
  return data as DealReminder[];
}

// Called after delete_my_account() has anonymised the profile. Deleting the auth user erases
// the email for good; when past deals, messages or reviews still point to the profile, the
// database refuses it, so the email is replaced instead and the account banned from signing in.
export async function removeAuthUser(userId: string) {
  await admin.from("signup_sources").delete().eq("user_id", userId);
  const { error } = await admin.auth.admin.deleteUser(userId);
  if (!error) return;

  const { error: scrubError } = await admin.auth.admin.updateUserById(userId, {
    email: `deleted-${userId}${DELETED_EMAIL_DOMAIN}`,
    email_confirm: true,
    user_metadata: {},
    ban_duration: "876000h",
  });
  if (scrubError) console.error("auth user scrub failed:", scrubError.message);
}

// Page to send the user back to after they open the sign-in link (see migration 0037).
// Kept in the database rather than a cookie because the link often opens in another browser
// (Instagram or Facebook app browser -> mail app -> Safari). Failures are only logged:
// the user then simply lands on My account, as before.
const SIGN_IN_NEXT_TTL_MS = 60 * 60 * 1000;

export async function saveSignInNext(email: string, next: string) {
  const { error } = await admin
    .from("sign_in_redirects")
    .upsert({ email, next, created_at: new Date().toISOString() });
  if (error) console.error("saveSignInNext failed:", error.message);

  await admin
    .from("sign_in_redirects")
    .delete()
    .lt("created_at", new Date(Date.now() - SIGN_IN_NEXT_TTL_MS).toISOString());
}

export async function takeSignInNext(email: string) {
  const { data, error } = await admin
    .from("sign_in_redirects")
    .delete()
    .eq("email", email)
    .select("next, created_at")
    .maybeSingle<{ next: string; created_at: string }>();
  if (error) {
    console.error("takeSignInNext failed:", error.message);
    return null;
  }
  if (!data || Date.now() - new Date(data.created_at).getTime() > SIGN_IN_NEXT_TTL_MS) return null;
  return data.next;
}

// Where the visit came from, kept by email until the sign-in link is opened (migration 0080),
// for the same reason as the page to return to: the link often opens in another browser.
export async function saveSignInSource(email: string, source: string) {
  const { error } = await admin
    .from("sign_in_sources")
    .upsert({ email, source, created_at: new Date().toISOString() });
  if (error) console.error("saveSignInSource failed:", error.message);

  await admin
    .from("sign_in_sources")
    .delete()
    .lt("created_at", new Date(Date.now() - SIGN_IN_NEXT_TTL_MS).toISOString());
}

export async function takeSignInSource(email: string) {
  const { data, error } = await admin
    .from("sign_in_sources")
    .delete()
    .eq("email", email)
    .select("source")
    .maybeSingle<{ source: string }>();
  if (error) {
    console.error("takeSignInSource failed:", error.message);
    return null;
  }
  return data?.source ?? null;
}

// Written once per account: a later sign-in from somewhere else never replaces it.
export async function recordSignupSource(userId: string, source: string) {
  const { error } = await admin
    .from("signup_sources")
    .upsert({ user_id: userId, source }, { onConflict: "user_id", ignoreDuplicates: true });
  if (error) console.error("recordSignupSource failed:", error.message);
}
