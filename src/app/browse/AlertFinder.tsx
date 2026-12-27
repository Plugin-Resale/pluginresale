"use client";

import { useEffect, useId, useState } from "react";
import Link from "@/components/Link";
import { formatPrice } from "@/lib/catalog";
import { createClient } from "@/lib/supabase/client";
import { createAlert } from "./actions";

type Match = {
  id: number;
  name: string;
  developer_name: string;
  developer_slug: string;
  transferable: boolean | null;
};
type Offer = { id: number; price_eur: number };
type Results = { q: string; matches: Match[]; offers: Map<number, Offer> };

// "Can't find your plugin?" on Browse: search the whole catalogue, not only what is on sale, and
// ask for an email when the plugin gets listed. One already on sale links to its cheapest listing.
// Without JavaScript, Enter runs a normal Browse search, which offers the same alerts.
export function AlertFinder({ back }: { back: string }) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Results | null>(null);
  const q = query.trim();

  useEffect(() => {
    if (q.length < 2) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("search_plugins", { p_query: q, p_limit: 5 });
      if (cancelled || error) return;
      const matches = (data as Match[] | null) ?? [];
      const offers = new Map<number, Offer>();
      if (matches.length > 0) {
        const { data: listed } = await supabase
          .from("listing_cards")
          .select("id, plugin_id, price_eur")
          .eq("status", "active")
          .in(
            "plugin_id",
            matches.map((m) => m.id),
          )
          .order("price_eur");
        for (const l of listed ?? []) if (!offers.has(l.plugin_id)) offers.set(l.plugin_id, l);
      }
      if (!cancelled) setResults({ q, matches, offers });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [q]);

  const shown = q.length >= 2 ? results : null;

  return (
    <section className="card alert-finder" aria-labelledby={`${id}-title`}>
      <div className="alert-finder-head">
        <div>
          <h2 id={`${id}-title`}>Can&apos;t find your plugin?</h2>
          <p className="muted">We&apos;ll email you as soon as someone lists it.</p>
        </div>
        <form action="/browse" role="search">
          <label htmlFor={`${id}-q`} className="sr-only">
            Plugin you are looking for
          </label>
          <input
            id={`${id}-q`}
            name="q"
            className="input"
            type="search"
            autoComplete="off"
            placeholder="Which plugin? Try “Pro-Q 4”"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </form>
      </div>
      <div aria-live="polite">
        {shown && shown.matches.length === 0 && (
          <p className="muted alert-finder-none">
            No plugin called “{shown.q}” in our catalogue. Check the spelling, or try the developer
            name.
          </p>
        )}
        {shown && shown.matches.length > 0 && (
          <ul className="alert-list">
            {shown.matches.map((p) => {
              const offer = shown.offers.get(p.id);
              return (
                <li key={p.id}>
                  <div className="alert-name">
                    <span className="alert-dev">{p.developer_name}</span>
                    <strong>{p.name}</strong>
                  </div>
                  {p.transferable === false ? (
                    <p className="muted alert-blocked">
                      Can&apos;t be resold.{" "}
                      <Link href={`/developers/${p.developer_slug}`}>See why</Link>
                    </p>
                  ) : (
                    <div className="alert-actions">
                      {offer && (
                        <Link href={`/listings/${offer.id}`}>
                          On sale from {formatPrice(offer.price_eur)}
                        </Link>
                      )}
                      <form action={createAlert}>
                        <input type="hidden" name="plugin_id" value={p.id} />
                        <input type="hidden" name="back" value={back} />
                        <button className={offer ? "btn" : "btn btn-primary"} type="submit">
                          Alert me
                        </button>
                      </form>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
