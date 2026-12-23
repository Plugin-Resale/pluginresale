import type { Metadata } from "next";
import Link from "@/components/Link";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false } };

// Target of the unsubscribe link in the good deals email. Nothing happens on opening it
// (mail scanners open links on their own): the button does the work, without signing in.
export default async function UnsubscribePage({ searchParams }: PageProps<"/unsubscribe">) {
  const { t, status } = await searchParams;

  return (
    <main className="narrow">
      <div className="card">
        {status === "done" ? (
          <>
            <h1>You&apos;re unsubscribed</h1>
            <p>
              You won&apos;t get our good deals emails any more. You still get the emails about your
              own purchases, sales, messages and alerts.
            </p>
            <p className="muted">
              Changed your mind? Tick the box again in <Link href="/account#emails">My account</Link>.
            </p>
          </>
        ) : status === "error" || typeof t !== "string" ? (
          <>
            <h1>Unsubscribe</h1>
            <p className="notice notice-error">
              That didn&apos;t work. Untick &quot;Email me good deals&quot; in{" "}
              <Link href="/account#emails">My account</Link>, or write to{" "}
              <a href="mailto:contact@pluginresale.com">contact@pluginresale.com</a>.
            </p>
          </>
        ) : (
          <>
            <h1>Unsubscribe</h1>
            <p>Stop receiving our good deals emails?</p>
            <form action={`/api/unsubscribe?t=${encodeURIComponent(t)}`} method="post">
              <button className="btn btn-primary btn-block" type="submit">
                Unsubscribe
              </button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
