import type { SupabaseClient } from "@supabase/supabase-js";

// Same page, with ?alert=set|error for the notice.
export function withAlert(path: string, value: "set" | "error") {
  const url = new URL(path, "https://www.pluginresale.com");
  url.searchParams.set("alert", value);
  return `${url.pathname}${url.search}`;
}

// Email this signed-in user when someone lists the plugin (listing_alerts, migration 0038).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function addAlert(supabase: SupabaseClient<any, "public", any>, pluginId: number) {
  const { error } = await supabase.from("listing_alerts").insert({ plugin_id: pluginId });
  // 23505: this alert already exists, which is what the user wanted anyway.
  if (!error || error.code === "23505") return true;
  console.error("listing alert insert failed:", error.message);
  return false;
}
