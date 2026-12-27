// The developer's list price of a plugin bought new (plugins.new_price, migration 0077),
// filled by us with supabase/scripts/set-plugin-new-price.mjs. Same product and same major
// version only: an older version the developer no longer sells has no new price.

export type Currency = "EUR" | "USD" | "GBP";

export type NewPrice = {
  plugin_new_price: number | null;
  plugin_new_price_currency: Currency | null;
  // Same amount in euros, at the rate of the day it was checked: "about", never exact.
  plugin_new_price_eur: number | null;
  // Lower price seen at the developer the day it was checked, when a sale was on.
  plugin_new_sale_price: number | null;
};

// Below this, "x% less than new" is not worth showing: the saving is within the noise of
// exchange rates.
const MIN_SAVING = 10;

// The sale price in euros, from the list price's own conversion.
function saleEur(newPrice: NewPrice): number | null {
  const sale = Number(newPrice.plugin_new_sale_price);
  const list = Number(newPrice.plugin_new_price);
  const listEur = Number(newPrice.plugin_new_price_eur);
  return sale && list && listEur ? (listEur * sale) / list : null;
}

// Whole percent saved compared to the developer's list price, or null when there is no new
// price or nothing honest to claim: the saving is too small, or the developer's own sale was
// as cheap as this used license the day we checked (some list prices are never really charged).
export function savingPercent(priceEur: number, newPrice: NewPrice): number | null {
  const listEur = Number(newPrice.plugin_new_price_eur);
  if (!listEur) return null;
  const price = Number(priceEur);
  const sale = saleEur(newPrice);
  if (sale !== null && price > sale * (1 - MIN_SAVING / 100)) return null;
  const percent = Math.round((1 - price / listEur) * 100);
  return percent >= MIN_SAVING ? percent : null;
}

const format = (amount: number, currency: Currency) =>
  new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);

// "€199", or "$199 (about €172)" when the developer does not price in euros.
export function newPriceLabel(newPrice: NewPrice): string | null {
  const amount = Number(newPrice.plugin_new_price);
  const currency = newPrice.plugin_new_price_currency;
  if (!amount || !currency) return null;
  if (currency === "EUR") return format(amount, "EUR");
  const eur = Math.round(Number(newPrice.plugin_new_price_eur));
  return `${format(amount, currency)} (about ${format(eur, "EUR")})`;
}

// "$19.99", the sale price seen the day the list price was checked, or null.
export function salePriceLabel(newPrice: NewPrice): string | null {
  const sale = Number(newPrice.plugin_new_sale_price);
  const currency = newPrice.plugin_new_price_currency;
  return sale && currency ? format(sale, currency) : null;
}
