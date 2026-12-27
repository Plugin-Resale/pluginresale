// Sets the new price of a catalogue plugin (migration 0077): the developer's LIST price of the
// same product and same major version, read on the developer's own site. Shown on listings as
// the saving compared to buying new. Never a sale price, never the price of a newer version:
// an older version the developer no longer sells gets no new price.
//
// The amount is kept in the developer's currency, and converted to euros at the day's ECB rate
// (new_price_eur, shown as "about").
//
// Usage (from the repo root):
//   node --env-file=.env.local supabase/scripts/set-plugin-new-price.mjs <plugin id> <price> <EUR|USD|GBP> <source URL> [--sale <sale price>] [--save]
//   node --env-file=.env.local supabase/scripts/set-plugin-new-price.mjs <plugin id> --clear
//   node --env-file=.env.local supabase/scripts/set-plugin-new-price.mjs --file prices.json [--save]
// --sale = the lower price shown on that page today when a sale is on: listings then only claim
// a saving when they are cheaper than that sale too.
// prices.json: [{ "id": 12, "price": 199, "currency": "USD", "sale_price": 99, "url": "https://..." }, ...]
// (entries with a null price are skipped, "checked": "2026-12-08" sets another date than today,
// for a price read in an archived copy of the page). Without --save nothing is written.
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const args = process.argv.slice(2);
const save = args.includes("--save");
const saleAt = args.indexOf("--sale");
const saleArg = saleAt === -1 ? null : Number(args[saleAt + 1]);
const rest = args.filter((a, i) => a !== "--save" && i !== saleAt && (saleAt === -1 || i !== saleAt + 1));

const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

let entries;
if (rest[0] === "--file") {
  entries = JSON.parse(readFileSync(rest[1], "utf8")).filter((e) => e.price != null);
} else if (/^\d+$/.test(rest[0] ?? "") && rest[1] === "--clear") {
  const { error } = await admin
    .from("plugins")
    .update({ new_price: null, new_price_currency: null, new_price_eur: null, new_sale_price: null, new_price_url: null, new_price_checked: null })
    .eq("id", Number(rest[0]));
  if (error) throw error;
  console.log(`plugin ${rest[0]}: new price cleared`);
  process.exit(0);
} else if (/^\d+$/.test(rest[0] ?? "") && rest.length === 4) {
  entries = [{ id: Number(rest[0]), price: Number(rest[1]), currency: rest[2], url: rest[3], sale_price: saleArg }];
} else {
  console.error("Usage: set-plugin-new-price.mjs <plugin id> <price> <EUR|USD|GBP> <source URL> [--save]");
  process.exit(1);
}

// Euro foreign exchange reference rates of the European Central Bank: 1 EUR = x currency.
const xml = await (await fetch("https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml")).text();
const rate = (currency) => {
  if (currency === "EUR") return 1;
  const found = new RegExp(`currency='${currency}' rate='([0-9.]+)'`).exec(xml);
  if (!found) throw new Error(`no ECB rate for ${currency}`);
  return Number(found[1]);
};
const today = new Date().toISOString().slice(0, 10);

for (const entry of entries) {
  const price = Number(entry.price);
  if (!(price > 0) || !["EUR", "USD", "GBP"].includes(entry.currency) || !/^https:\/\//.test(entry.url ?? "")) {
    console.warn(`skip ${entry.id}: needs a price, EUR/USD/GBP and an https source URL`);
    continue;
  }
  const eur = Math.round((price / rate(entry.currency)) * 100) / 100;
  const { data: plugin, error } = await admin
    .from("plugins")
    .select("id, name, developers (name)")
    .eq("id", entry.id)
    .single();
  if (error) {
    console.warn(`skip ${entry.id}: ${error.message}`);
    continue;
  }
  const sale = Number(entry.sale_price) > 0 && Number(entry.sale_price) < price ? Number(entry.sale_price) : null;
  console.log(
    `${plugin.developers.name} ${plugin.name}: ${price} ${entry.currency} = about ${eur} EUR` +
      `${sale ? `, on sale at ${sale}` : ""}  (${entry.url})`,
  );
  if (!save) continue;
  const { error: updateError } = await admin
    .from("plugins")
    .update({
      new_price: price,
      new_price_currency: entry.currency,
      new_price_eur: eur,
      new_sale_price: sale,
      new_price_url: entry.url,
      new_price_checked: /^\d{4}-\d\d-\d\d$/.test(entry.checked ?? "") ? entry.checked : today,
    })
    .eq("id", entry.id);
  if (updateError) console.warn(`  failed: ${updateError.message}`);
}
if (!save) console.log("\nNothing written. Add --save to write.");
