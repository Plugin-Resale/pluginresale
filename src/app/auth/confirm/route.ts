import type { EmailOtpType, User } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { OAUTH_NEXT_COOKIE, safeNext } from "@/lib/next-path";
import { OAUTH_SOURCE_COOKIE, cleanSource } from "@/lib/signup-source";
import {
  recordSignupSource,
  takeSignInNext,
  takeSignInSource,
} from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

// Target of the magic link email: verifies it and opens a session.
// Two formats are supported:
// - `?code=…` from Supabase's default email template (PKCE: must be opened in the same browser).
// - `?token_hash=…&type=email` from our custom template (works on any device, needs custom SMTP).
// The `?code=` format is also what "Continue with Google" comes back with.
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  const supabase = await createClient();
  let error: { message: string } | null = null;
  let user: User | null = null;

  if (tokenHash && type) {
    ({
      error,
      data: { user },
    } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash }));
  } else if (code) {
    ({
      error,
      data: { user },
    } = await supabase.auth.exchangeCodeForSession(code));
  } else {
    error = {
      message: searchParams.get("error_description") ?? "missing code",
    };
  }

  if (error || !user) {
    console.error(
      "magic link confirmation failed:",
      error?.message ?? "no user",
    );
    return clearOauthNext(
      NextResponse.redirect(new URL("/signin?error=link", request.url)),
    );
  }

  // Where a new account came from (migration 0080), saved once. Google sign-in carries it in
  // a cookie, the email link by email. The pending row is always consumed, new account or not.
  const source =
    cleanSource(request.cookies.get(OAUTH_SOURCE_COOKIE)?.value) ??
    (user.email ? await takeSignInSource(user.email) : null);
  const isNew =
    Date.now() - new Date(user.created_at).getTime() < NEW_ACCOUNT_MS;
  if (source && isNew) await recordSignupSource(user.id, source);

  // Back to what the user was doing before signing in (Sell, Buy, Message...), saved when
  // they asked for the link. New users set up their account first, then continue there.
  // Google sign-in keeps it in a cookie instead (same browser all the way).
  const oauthNext = request.cookies.get(OAUTH_NEXT_COOKIE)?.value;
  const next = oauthNext
    ? safeNext(oauthNext)
    : user.email
      ? safeNext(await takeSignInNext(user.email))
      : null;
  if (!next)
    return clearOauthNext(
      NextResponse.redirect(new URL("/account", request.url)),
    );

  const { data: profile } = await supabase
    .from("profiles")
    .select("username, terms_accepted_at")
    .eq("id", user.id)
    .maybeSingle<{
      username: string | null;
      terms_accepted_at: string | null;
    }>();
  const ready = Boolean(profile?.username && profile.terms_accepted_at);

  return clearOauthNext(
    NextResponse.redirect(
      new URL(
        ready ? next : `/account?next=${encodeURIComponent(next)}`,
        request.url,
      ),
    ),
  );
}

// An account counts as new for a day: the email link is asked for, then opened later.
const NEW_ACCOUNT_MS = 24 * 60 * 60 * 1000;

function clearOauthNext(response: NextResponse) {
  response.cookies.delete(OAUTH_NEXT_COOKIE);
  response.cookies.delete(OAUTH_SOURCE_COOKIE);
  return response;
}
