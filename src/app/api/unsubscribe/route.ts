import { removeDealEmailOptIn } from "@/lib/supabase/admin";

const UUID_RE = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

// Opts out of the good deals email, from the button on /unsubscribe or straight from the mail
// app ("List-Unsubscribe=One-Click", RFC 8058), which expects a plain answer and no redirect.
export async function POST(request: Request) {
  const token = new URL(request.url).searchParams.get("t") ?? "";
  const body = await request.text();
  const ok = UUID_RE.test(token) && (await removeDealEmailOptIn(token));

  if (body.includes("List-Unsubscribe=One-Click")) {
    return new Response(ok ? "Unsubscribed" : "Failed", { status: ok ? 200 : 400 });
  }
  return new Response(null, {
    status: 303,
    headers: { Location: `/unsubscribe?status=${ok ? "done" : "error"}` },
  });
}
