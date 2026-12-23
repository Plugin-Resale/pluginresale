import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "@/components/Link";
import { formatPrice, type ListingCard } from "@/lib/catalog";
import { DEAL_STATUS_LABELS, type Deal } from "@/lib/deals";
import type { Message } from "@/lib/messages";
import { formatDeadline, isLive, type Offer } from "@/lib/offers";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/user";
import { deleteAlert } from "./actions";
import { DeleteAccountForm } from "./DeleteAccountForm";
import { AvatarForm } from "./AvatarForm";
import { DealEmailsForm } from "./DealEmailsForm";
import { UsernameForm } from "./UsernameForm";

export const metadata: Metadata = { title: "My account", robots: { index: false } };

const STATUS_LABELS = { active: "Online", reserved: "Reserved", sold: "Sold", removed: "Removed" };

export default async function AccountPage({ searchParams }: PageProps<"/account">) {
  const { user, profile } = await getCurrentUser();
  if (!user) redirect("/signin");
  const { next } = await searchParams;

  const supabase = await createClient();
  const { data: listings } = await supabase
    .from("listing_cards")
    .select("*")
    .eq("seller_id", user.id)
    .order("created_at", { ascending: false })
    .returns<ListingCard[]>();

  // RLS returns only deals where the user is the buyer or the seller.
  const { data: deals } = await supabase
    .from("deals")
    .select("*")
    .order("created_at", { ascending: false })
    .returns<Deal[]>();
  // RLS returns only offers the user made or received.
  const { data: allOffers } = await supabase
    .from("offers")
    .select("*")
    .gt("expires_at", new Date().toISOString())
    .order("id", { ascending: false })
    .returns<Offer[]>();
  const offers = (allOffers ?? []).filter(isLive);
  const dealListingIds = [...new Set([...(deals ?? []), ...offers].map((d) => d.listing_id))];
  const { data: dealListings } = dealListingIds.length
    ? await supabase
        .from("listing_cards")
        .select("id, developer_name, plugin_name")
        .in("id", dealListingIds)
    : { data: [] };
  const titleOf = (listingId: number) => {
    const l = dealListings?.find((x) => x.id === listingId);
    return l ? `${l.developer_name} ${l.plugin_name}` : `Listing #${listingId}`;
  };
  const purchases = (deals ?? []).filter((d) => d.buyer_id === user.id);
  const sales = (deals ?? []).filter((d) => d.seller_id === user.id);

  // RLS returns only messages where the user is the sender or recipient.
  const { data: messages } = await supabase
    .from("messages")
    .select("*")
    .order("created_at", { ascending: false })
    .returns<Message[]>();
  const conversations = new Map<string, { listingId: number; otherId: string; last: Message }>();
  for (const m of messages ?? []) {
    const otherId = m.from_id === user.id ? m.to_id : m.from_id;
    const key = `${m.listing_id}:${otherId}`;
    if (!conversations.has(key)) conversations.set(key, { listingId: m.listing_id, otherId, last: m });
  }
  const convoListingIds = [...new Set([...conversations.values()].map((c) => c.listingId))];
  const { data: convoListings } = convoListingIds.length
    ? await supabase
        .from("listing_cards")
        .select("id, developer_name, plugin_name, seller_id")
        .in("id", convoListingIds)
    : { data: [] };
  const convoOtherIds = [...new Set([...conversations.values()].map((c) => c.otherId))];
  const { data: convoProfiles } = convoOtherIds.length
    ? await supabase.from("profiles").select("id, username").in("id", convoOtherIds)
    : { data: [] };

  // RLS returns only the user's own alerts.
  const { data: alerts, error: alertsError } = await supabase
    .from("listing_alerts")
    .select("id, plugin_id, plugins(name, developers(name))")
    .order("created_at", { ascending: false })
    .returns<{ id: number; plugin_id: number; plugins: { name: string; developers: { name: string } } }[]>();

  // RLS returns only the user's own row: one row = opted in to the good deals email.
  const { data: dealEmails, error: dealEmailsError } = await supabase
    .from("deal_email_optins")
    .select("user_id");

  return (
    <main className="narrow narrow-wide">
      <div className="card">
        <h1>My account</h1>
        <p className="muted" style={{ margin: 0 }}>
          Signed in as <strong>{user.email}</strong>
        </p>
        {!profile?.username ? (
          <p className="notice notice-success">
            Welcome! Choose a username and accept the Terms to finish setting up your account.
          </p>
        ) : (
          !profile.terms_accepted_at && (
            <p className="notice notice-success">
              We&apos;ve updated our Terms of Service. Please accept them below to keep selling
              and buying.
            </p>
          )
        )}
        <UsernameForm
          current={profile?.username ?? null}
          termsAccepted={Boolean(profile?.terms_accepted_at)}
          next={typeof next === "string" ? next : undefined}
        />
        {profile?.username && (
          <AvatarForm
            userId={user.id}
            username={profile.username}
            currentPath={profile.avatar_path}
          />
        )}
        {profile?.username && !dealEmailsError && (
          <DealEmailsForm initial={dealEmails.length > 0} />
        )}
      </div>

      <section className="card account-section">
        <div className="account-section-head">
          <h2>My listings</h2>
          <Link href="/sell" className="btn btn-primary">
            Sell a plugin
          </Link>
        </div>
        {listings && listings.length > 0 ? (
          <ul className="my-listings">
            {listings.map((l) => (
              <li key={l.id}>
                <Link href={`/listings/${l.id}`}>
                  {l.developer_name} {l.plugin_name}
                </Link>
                <span className="price">{formatPrice(l.price_eur)}</span>
                <span className={`badge ${l.status === "active" ? "badge-ok" : "badge-muted"}`}>
                  {STATUS_LABELS[l.status]}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">You haven&apos;t listed anything yet.</p>
        )}
      </section>

      {offers.length > 0 && (
        <section className="card account-section">
          <h2 className="account-title">Offers</h2>
          <ul className="my-listings">
            {offers.map((o) => (
              <li key={o.id}>
                <Link href={`/listings/${o.listing_id}#offer`}>{titleOf(o.listing_id)}</Link>
                <span className="price">{formatPrice(o.amount_eur)}</span>
                <span className="muted">
                  {o.seller_id === user.id
                    ? o.status === "accepted"
                      ? "Accepted, they can buy"
                      : "Answer"
                    : o.status === "accepted"
                      ? "Accepted, buy"
                      : "Seller can answer"}{" "}
                  before {formatDeadline(o.expires_at)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {[
        { title: "My sales", items: sales, empty: "No sales yet." },
        { title: "My purchases", items: purchases, empty: "No purchases yet." },
      ].map((section) => (
        <section key={section.title} className="card account-section">
          <h2 className="account-title">{section.title}</h2>
          {section.items.length > 0 ? (
            <ul className="my-listings">
              {section.items.map((d) => (
                <li key={d.id}>
                  <Link href={`/deals/${d.id}`}>{titleOf(d.listing_id)}</Link>
                  <span className="price">{formatPrice(d.price_eur)}</span>
                  <span
                    className={`badge ${
                      d.status === "requested" || d.status === "paid" ? "badge-ok" : "badge-muted"
                    }`}
                  >
                    {DEAL_STATUS_LABELS[d.status]}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">{section.empty}</p>
          )}
        </section>
      ))}

      <section className="card account-section">
        <h2 className="account-title">Messages</h2>
        {conversations.size > 0 ? (
          <ul className="my-listings">
            {[...conversations.values()].map(({ listingId, otherId, last }) => {
              const l = convoListings?.find((x) => x.id === listingId);
              const isSeller = l?.seller_id === user.id;
              const username = convoProfiles?.find((p) => p.id === otherId)?.username ?? "user";
              return (
                <li key={`${listingId}:${otherId}`}>
                  <Link
                    href={`/listings/${listingId}/messages${isSeller ? `?with=${otherId}` : ""}`}
                  >
                    {l ? `${l.developer_name} ${l.plugin_name}` : `Listing #${listingId}`} · @
                    {username}
                  </Link>
                  <span className="muted">{last.body.slice(0, 60)}</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="muted">No messages yet.</p>
        )}
      </section>

      {!alertsError && (
        <section className="card account-section" id="alerts">
          <h2 className="account-title">My alerts</h2>
          {alerts && alerts.length > 0 ? (
            <ul className="my-listings">
              {alerts.map((a) => (
                <li key={a.id}>
                  <span>
                    {a.plugins.developers.name} {a.plugins.name}
                  </span>
                  <form action={deleteAlert}>
                    <input type="hidden" name="id" value={a.id} />
                    <button className="btn" type="submit">
                      Remove
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">
              No alerts. Search for a plugin in <Link href="/browse">Browse</Link>: when no one is
              selling it, you can ask to be emailed as soon as someone lists it.
            </p>
          )}
        </section>
      )}

      <form action="/auth/signout" method="post" style={{ marginTop: 16, textAlign: "center" }}>
        <button className="btn" type="submit">
          Sign out
        </button>
      </form>

      <DeleteAccountForm />
    </main>
  );
}
