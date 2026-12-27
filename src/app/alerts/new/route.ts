import { NextResponse, type NextRequest } from "next/server";
import { addAlert, withAlert } from "@/lib/alerts";
import { safeNext, signInUrl } from "@/lib/next-path";
import { createClient } from "@/lib/supabase/server";

// Where someone who clicked "Alert me" while signed out lands after signing in: sets the alert
// they asked for, then sends them back to the page they were on.
export async function GET(request: NextRequest) {
  const { searchParams, pathname, search } = request.nextUrl;
  const back = safeNext(searchParams.get("back")) ?? "/browse";
  const pluginId = Number(searchParams.get("plugin"));
  const go = (path: string) => NextResponse.redirect(new URL(path, request.url));
  if (!Number.isInteger(pluginId) || pluginId <= 0) return go(back);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return go(signInUrl(`${pathname}${search}`));

  return go(withAlert(back, (await addAlert(supabase, pluginId)) ? "set" : "error"));
}
