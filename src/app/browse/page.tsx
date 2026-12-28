import type { Metadata } from "next";
import Link from "@/components/Link";
import { redirect } from "next/navigation";
import { ListingGrid } from "@/components/ListingCard";
import { CATEGORIES, type Category, type ListingCard } from "@/lib/catalog";
import { createClient } from "@/lib/supabase/server";
import { AlertFinder } from "./AlertFinder";
import { DeveloperFilter } from "./DeveloperFilter";
import { FiltersDisclosure } from "./FiltersDisclosure";
import { NoResults, type PluginLinks, type PluginMatch } from "./NoResults";
import { SortSelect } from "./SortSelect";

const PAGE_SIZE = 24;

const SORTS = {
  newest: { label: "Newest", column: "created_at", ascending: false },
  "price-asc": { label: "Price: low to high", column: "price_eur", ascending: true },
  "price-desc": { label: "Price: high to low", column: "price_eur", ascending: false },
} as const;
type Sort = keyof typeof SORTS;

type Params = Record<string, string | string[] | undefined>;

const list = (v: string | string[] | undefined) => (v === undefined ? [] : [v].flat());
const first = (v: string | string[] | undefined) => list(v)[0] ?? "";

function parseFilters(params: Params) {
  const price = (v: string) => (/^\d+(\.\d+)?$/.test(v) ? Number(v) : null);
  const sort = first(params.sort);
  return {
    // Keep only characters that are safe inside a PostgREST filter.
    q: first(params.q).replace(/[^\p{L}\p{N}\s.'-]/gu, " ").trim().slice(0, 60),
    categories: list(params.cat).filter((c): c is Category => c in CATEGORIES),
    developers: list(params.dev).filter((d) => /^[a-z0-9-]+$/.test(d)),
    min: price(first(params.min)),
    max: price(first(params.max)),
    transferableOnly: first(params.transferable) === "1",
    noFee: first(params.nofee) === "1",
    sort: (sort in SORTS ? sort : "newest") as Sort,
    page: Math.max(1, Math.floor(Number(first(params.page))) || 1),
  };
}

type Filters = ReturnType<typeof parseFilters>;

function pageHref(filters: Filters, page: number) {
  const qs = new URLSearchParams();
  if (filters.q) qs.set("q", filters.q);
  filters.categories.forEach((c) => qs.append("cat", c));
  filters.developers.forEach((d) => qs.append("dev", d));
  if (filters.min !== null) qs.set("min", String(filters.min));
  if (filters.max !== null) qs.set("max", String(filters.max));
  if (filters.transferableOnly) qs.set("transferable", "1");
  if (filters.noFee) qs.set("nofee", "1");
  if (filters.sort !== "newest") qs.set("sort", filters.sort);
  if (page > 1) qs.set("page", String(page));
  const s = qs.toString();
  return s ? `/browse?${s}` : "/browse";
}

// A single category is a real landing page ("used reverb plugins"), so it gets its own title
// and canonical. Searches and other filter mixes are endless near-duplicates: kept out of Google.
const CATEGORY_TITLES: Record<Category, string> = {
  eq: "Used EQ plugins",
  compression: "Used compressor plugins",
  "channel-strips": "Used channel strip & preamp plugins",
  "reverb-delay": "Used reverb & delay plugins",
  modulation: "Used chorus, flanger & phaser plugins",
  pitch: "Used pitch & vocal tuning plugins",
  saturation: "Used saturation plugins",
  "multi-effects": "Used multi-effects plugins",
  stereo: "Used stereo & widening plugins",
  mastering: "Used mastering plugins",
  "guitar-amps": "Used guitar amp plugins",
  microphones: "Used microphone modeling plugins",
  synths: "Used synth plugins",
  drums: "Used drum & percussion plugins",
  "sample-libraries": "Used sample libraries",
  daw: "Used DAW licenses",
  bundles: "Used plugin bundles",
  utilities: "Used utility plugins",
};

export async function generateMetadata({ searchParams }: PageProps<"/browse">): Promise<Metadata> {
  const filters = parseFilters(await searchParams);
  const { q, categories, developers, min, max, transferableOnly, noFee, page } = filters;
  const pageSuffix = page > 1 ? `, page ${page}` : "";
  // Sort order doesn't change what the page is about.
  const canonical = pageHref({ ...filters, sort: "newest" }, page);

  if (q) {
    return {
      title: `Used “${q}” licenses`,
      description: `Second-hand licenses matching “${q}” for sale by other producers and engineers.`,
      robots: { index: false, follow: true },
    };
  }
  const otherFilters =
    developers.length || min !== null || max !== null || transferableOnly || noFee;
  if (categories.length === 1 && !otherFilters) {
    const title = CATEGORY_TITLES[categories[0]];
    return {
      title: `${title}${pageSuffix}`,
      description: `${title} for sale by other producers and engineers. Free marketplace, no commission, you pay the seller directly with PayPal.`,
      alternates: { canonical },
    };
  }
  if (categories.length || otherFilters) {
    return {
      title: "Browse second-hand plugin licenses (filtered)",
      description: "Used audio plugin licenses for sale, filtered by category, developer or price.",
      robots: { index: false, follow: true },
    };
  }
  return {
    title: `Browse second-hand plugin licenses${pageSuffix}`,
    description: "Used audio plugin licenses for sale: EQ, compression, reverb, synths and more.",
    alternates: { canonical },
  };
}

export default async function BrowsePage({ searchParams }: PageProps<"/browse">) {
  const params = await searchParams;
  const filters = parseFilters(params);
  const alertNotice = first(params.alert);
  const supabase = await createClient();

  let query = supabase.from("listing_cards").select("*", { count: "exact" }).eq("status", "active");
  if (filters.q) {
    const term = `*${filters.q}*`;
    query = query.or(`plugin_name.ilike.${term},developer_name.ilike.${term}`);
  }
  if (filters.categories.length) query = query.in("category", filters.categories);
  if (filters.developers.length) query = query.in("developer_slug", filters.developers);
  if (filters.min !== null) query = query.gte("price_eur", filters.min);
  if (filters.max !== null) query = query.lte("price_eur", filters.max);
  if (filters.transferableOnly) query = query.eq("transferable", true);
  if (filters.noFee) query = query.eq("no_fee", true);

  const sort = SORTS[filters.sort];
  const from = (filters.page - 1) * PAGE_SIZE;
  const [{ data: listings, count, error }, { data: developers }] = await Promise.all([
    query
      .order(sort.column, { ascending: sort.ascending })
      .order("id", { ascending: false })
      .range(from, from + PAGE_SIZE - 1)
      .returns<ListingCard[]>(),
    supabase.from("developers").select("name, slug").not("transferable", "is", false).order("name"),
  ]);
  // Page past the last result (e.g. an old link): go back to the first page.
  if (error?.code === "PGRST103") redirect(pageHref(filters, 1));
  if (error) throw error;

  // Nothing listed for this search: suggest the matching catalogue plugins instead, with the
  // alerts this visitor already has on them.
  // null (the search failed): fall back to the plain empty state.
  let matches: PluginMatch[] | null = null;
  const alerted = new Set<number>();
  let signedIn = false;
  if (filters.q && (listings ?? []).length === 0) {
    const [{ data: found, error: searchError }, { data: auth }] = await Promise.all([
      supabase.rpc("search_plugins", { p_query: filters.q, p_limit: 5 }),
      supabase.auth.getUser(),
    ]);
    if (searchError) console.error("search_plugins failed:", searchError.message);
    else {
      const rows = (found as Omit<PluginMatch, keyof PluginLinks>[] | null) ?? [];
      // Plugin page slug and shop pages, which search_plugins doesn't return.
      const { data: links } = rows.length
        ? await supabase
            .from("plugins")
            .select("id, slug, thomann_url, pluginboutique_url")
            .in("id", rows.map((m) => m.id))
            .returns<(PluginLinks & { id: number })[]>()
        : { data: [] };
      const byId = new Map((links ?? []).map((l) => [l.id, l]));
      matches = rows.map((m) => ({
        ...m,
        slug: byId.get(m.id)?.slug ?? null,
        thomann_url: byId.get(m.id)?.thomann_url ?? null,
        pluginboutique_url: byId.get(m.id)?.pluginboutique_url ?? null,
      }));
    }
    signedIn = Boolean(auth.user);
    if (auth.user && matches && matches.length > 0) {
      const { data: mine } = await supabase
        .from("listing_alerts")
        .select("plugin_id")
        .in("plugin_id", matches.map((m) => m.id));
      for (const row of mine ?? []) alerted.add(row.plugin_id);
    }
  }

  const total = count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const title =
    filters.categories.length === 1 ? `${CATEGORIES[filters.categories[0]]} plugins` : "Browse";

  return (
    <main className="container page browse-layout">
      <FiltersDisclosure>
        <form action="/browse" className="filters-form">
          <fieldset>
            <legend>
              <label htmlFor="browse-q">Search</label>
            </legend>
            <input
              id="browse-q"
              name="q"
              className="input"
              placeholder="Plugin or developer"
              defaultValue={filters.q}
            />
          </fieldset>
          <input type="hidden" name="sort" value={filters.sort} />

          <fieldset>
            <legend>Category</legend>
            {Object.entries(CATEGORIES).map(([value, label]) => (
              <label key={value} className="check">
                <input
                  type="checkbox"
                  name="cat"
                  value={value}
                  defaultChecked={filters.categories.includes(value as Category)}
                />
                {label}
              </label>
            ))}
          </fieldset>

          <DeveloperFilter developers={developers ?? []} selected={filters.developers} />

          <fieldset>
            <legend>Price (€)</legend>
            <div className="price-range">
              <label htmlFor="min" className="sr-only">
                Minimum price
              </label>
              <input
                id="min"
                name="min"
                className="input"
                inputMode="decimal"
                placeholder="Min"
                defaultValue={filters.min ?? ""}
              />
              <span aria-hidden="true">–</span>
              <label htmlFor="max" className="sr-only">
                Maximum price
              </label>
              <input
                id="max"
                name="max"
                className="input"
                inputMode="decimal"
                placeholder="Max"
                defaultValue={filters.max ?? ""}
              />
            </div>
          </fieldset>

          <fieldset>
            <legend>Transfer</legend>
            <label className="check">
              <input
                type="checkbox"
                name="transferable"
                value="1"
                defaultChecked={filters.transferableOnly}
              />
              Transferable only
            </label>
            <label className="check">
              <input type="checkbox" name="nofee" value="1" defaultChecked={filters.noFee} />
              No developer fee
            </label>
          </fieldset>

          <button className="btn btn-primary btn-block" type="submit">
            Apply filters
          </button>
          <Link href="/browse" className="reset-link">
            Reset all
          </Link>
        </form>
      </FiltersDisclosure>

      <div className="browse-results">
        <div className="browse-head">
          <div>
            <h1 className="section-title">{title}</h1>
            {filters.q && <p className="muted">Results for “{filters.q}”</p>}
          </div>
          <form action="/browse" className="sort-form">
            {Object.entries({
              q: filters.q,
              min: filters.min ?? "",
              max: filters.max ?? "",
              transferable: filters.transferableOnly ? "1" : "",
              nofee: filters.noFee ? "1" : "",
            })
              .filter(([, v]) => v !== "")
              .map(([k, v]) => (
                <input key={k} type="hidden" name={k} value={v} />
              ))}
            {filters.categories.map((c) => (
              <input key={c} type="hidden" name="cat" value={c} />
            ))}
            {filters.developers.map((d) => (
              <input key={d} type="hidden" name="dev" value={d} />
            ))}
            <label htmlFor="sort" className="muted">
              Sort by
            </label>
            <SortSelect
              options={Object.entries(SORTS).map(([value, s]) => ({ value, label: s.label }))}
              value={filters.sort}
            />
            <noscript>
              <button className="btn" type="submit">
                Sort
              </button>
            </noscript>
          </form>
        </div>

        {alertNotice === "set" && (
          <p className="notice notice-success">
            Alert set. We&apos;ll email you as soon as someone lists it. Manage your alerts in{" "}
            <Link href="/account#alerts">My account</Link>.
          </p>
        )}
        {alertNotice === "error" && (
          <p className="notice notice-error">Something went wrong. Please try again.</p>
        )}

        {/* An empty search has its own alerts (NoResults). */}
        {(listings.length > 0 || !matches) && (
          <AlertFinder back={pageHref(filters, filters.page)} />
        )}

        {listings.length > 0 ? (
          <ListingGrid listings={listings} />
        ) : filters.q && matches ? (
          <NoResults
            q={filters.q}
            back={pageHref(filters, 1)}
            matches={matches}
            alerted={alerted}
            signedIn={signedIn}
          />
        ) : (
          <div className="empty card">
            <p>No listings match these filters yet.</p>
            <Link href="/sell" className="btn btn-primary">
              Sell a plugin
            </Link>
          </div>
        )}

        {pages > 1 && (
          <nav aria-label="Pagination" className="pagination">
            {filters.page > 1 && (
              <Link className="btn" href={pageHref(filters, filters.page - 1)}>
                ← Previous
              </Link>
            )}
            <span className="muted">
              Page {filters.page} of {pages}
            </span>
            {filters.page < pages && (
              <Link className="btn" href={pageHref(filters, filters.page + 1)}>
                Next →
              </Link>
            )}
          </nav>
        )}

        {/* Again for those who went through the whole page without finding it. */}
        {listings.length > 8 && <AlertFinder back={pageHref(filters, filters.page)} />}
      </div>
    </main>
  );
}
