// Where a visit came from, kept to know which campaign or site brings new accounts
// (migration 0080). The browser remembers it for the time the tab stays open, the sign-in
// form sends it, and it is saved once, when the account is created.
export const SOURCE_STORAGE_KEY = "pr_source";

// "Continue with Google" stays in the same browser: the source waits in a cookie.
export const OAUTH_SOURCE_COOKIE = "oauth_source";

// Only a short lowercase label ever reaches the database: "agartha", "youtube.com", "direct".
export function cleanSource(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const source = value
    .trim()
    .toLowerCase()
    .replace(/^www\./, "")
    .replace(/[^a-z0-9._-]/g, "")
    .slice(0, 60);
  return source || null;
}
