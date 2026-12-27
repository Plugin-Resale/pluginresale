"use server";

import { redirect } from "next/navigation";
import { addAlert, withAlert } from "@/lib/alerts";
import { safeNext, signInUrl } from "@/lib/next-path";
import { createClient } from "@/lib/supabase/server";

// "Alert me": email this user when someone lists the plugin, then back to where they were.
export async function createAlert(formData: FormData) {
  const back = safeNext(formData.get("back")) ?? "/browse";
  const pluginId = Number(formData.get("plugin_id"));
  if (!Number.isInteger(pluginId) || pluginId <= 0) redirect(back);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  // Signed out: /alerts/new sets the alert once they are signed in, so they never click twice.
  if (!user) redirect(signInUrl(`/alerts/new?plugin=${pluginId}&back=${encodeURIComponent(back)}`));

  redirect(withAlert(back, (await addAlert(supabase, pluginId)) ? "set" : "error"));
}
