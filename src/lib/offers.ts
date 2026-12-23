export type Offer = {
  id: number;
  listing_id: number;
  buyer_id: string;
  seller_id: string;
  amount_eur: number;
  status: "pending" | "accepted" | "declined" | "used";
  created_at: string;
  expires_at: string;
};

// Same rules as make_offer() (migration 0076).
export const MAX_OFFERS = 2;

export const minOffer = (listingPrice: number) =>
  Math.max(1, Math.ceil(Number(listingPrice) * 50) / 100);

export const maxOffer = (listingPrice: number) =>
  Math.round(Number(listingPrice) * 100 - 1) / 100;

// Waiting for the seller, or accepted and still usable by the buyer.
export const isLive = (offer: Offer) =>
  (offer.status === "pending" || offer.status === "accepted") &&
  new Date(offer.expires_at).getTime() > Date.now();

// The accepted offer that sets this buyer's price right now, if any.
export const usableOffer = (offers: Offer[] | null, buyerId: string) =>
  offers?.find((o) => o.buyer_id === buyerId && o.status === "accepted" && isLive(o)) ?? null;

export const offerPrice = (listingPrice: number, offer: Offer | null) =>
  offer ? Math.min(Number(listingPrice), Number(offer.amount_eur)) : Number(listingPrice);

const deadlineFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});

export const formatDeadline = (iso: string) => `${deadlineFormat.format(new Date(iso))} UTC`;
