// Reference data: developers (with their license-transfer rules) and plugins.

export type Developer = {
  id: number;
  name: string;
  slug: string;
  website: string | null;
  transferable: boolean | null; // null = policy not verified yet
  fee: string | null;
  who_pays: string | null;
  process: string | null;
  typical_delay: string | null;
  restrictions: string | null;
  source_url: string | null;
  last_verified: string | null;
  no_fee: boolean;
};

export type Plugin = {
  id: number;
  developer_id: number;
  name: string;
  slug: string;
  category: Category;
};

// A plugin's official shop pages (migration 0051), for the "Buy new" affiliate link.
export type ShopLinks = {
  thomann_url: string | null;
  pluginboutique_url: string | null;
};

export const CATEGORIES = {
  eq: "EQ",
  compression: "Compression",
  "channel-strips": "Channel strips & preamps",
  "reverb-delay": "Reverb & Delay",
  modulation: "Chorus, flanger & phaser",
  pitch: "Pitch & tuning",
  saturation: "Saturation",
  "multi-effects": "Multi-effects",
  stereo: "Stereo & widening",
  mastering: "Mastering",
  "guitar-amps": "Guitar & amps",
  microphones: "Microphones",
  synths: "Synths",
  drums: "Drums & percussion",
  "sample-libraries": "Sample libraries",
  daw: "DAWs",
  bundles: "Bundles",
  utilities: "Utilities",
} as const;

export type Category = keyof typeof CATEGORIES;

// "Soundtoys" + "Soundtoys 5" gives "Soundtoys 5", not "Soundtoys Soundtoys 5": some products
// carry their developer's name already (Waves Tune, Bitwig Studio, seller-added rows...).
export function productName(developerName: string, pluginName: string) {
  return pluginName.toLowerCase().startsWith(developerName.toLowerCase())
    ? pluginName
    : `${developerName} ${pluginName}`;
}

export const DEVELOPER_COLUMNS =
  "id, name, slug, website, transferable, fee, who_pays, process, typical_delay, restrictions, source_url, last_verified, no_fee";

export function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export const FORMATS = ["VST3", "AU", "AAX", "VST2", "Standalone"] as const;

export type ListingStatus = "active" | "reserved" | "sold" | "removed";

// A row of the `listing_cards` view.
export type ListingCard = {
  id: number;
  status: ListingStatus;
  price_eur: number;
  version: string | null;
  formats: string[];
  description: string;
  created_at: string;
  seller_id: string;
  seller_username: string | null;
  seller_since: string;
  seller_avg_rating: number | null;
  seller_review_count: number;
  plugin_id: number;
  plugin_name: string;
  category: Category;
  developer_id: number;
  developer_name: string;
  developer_slug: string;
  transferable: boolean | null;
  no_fee: boolean;
  plugin_image_path: string | null; // official visual, null = generic visual
  proof_image_path: string | null; // seller's optional license screenshot
  seller_avatar_path: string | null; // seller's optional profile photo
  // Developer list price of the plugin bought new (migration 0077), null = not known.
  plugin_new_price: number | null;
  plugin_new_price_currency: "EUR" | "USD" | "GBP" | null;
  plugin_new_price_eur: number | null;
  plugin_new_sale_price: number | null;
};

// €45, but €22.50 rather than €22.5.
const priceFormat = (digits: number) =>
  new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
const wholePrice = priceFormat(0);
const centsPrice = priceFormat(2);

export function formatPrice(eur: number) {
  const amount = Number(eur);
  return (Number.isInteger(amount) ? wholePrice : centsPrice).format(amount);
}
