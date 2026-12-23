export type DealStatus = "requested" | "paid" | "completed" | "cancelled";

export type Deal = {
  id: number;
  listing_id: number;
  buyer_id: string;
  seller_id: string;
  price_eur: number;
  status: DealStatus;
  created_at: string;
  paid_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  cancelled_by: string | null;
  cancel_reason: string | null;
  cancel_note: string | null;
};

export const DEAL_STATUS_LABELS: Record<DealStatus, string> = {
  requested: "Waiting for payment",
  paid: "Transferring license",
  completed: "Completed",
  cancelled: "Cancelled",
};

// Why a purchase was cancelled. The codes are also listed in the check constraint on
// deals.cancel_reason (migration 0074).
export const BUYER_CANCEL_REASONS: Record<string, string> = {
  not_ready: "I'm not ready to pay yet",
  changed_mind: "I changed my mind",
  price: "The price is too high",
  no_reply: "The seller doesn't reply",
  transfer_rules: "The transfer rules or fees don't suit me",
  paypal: "I had a problem with PayPal",
  other: "Another reason",
};

export const SELLER_CANCEL_REASONS: Record<string, string> = {
  no_payment: "The buyer didn't pay",
  no_reply: "The buyer doesn't reply",
  sold_elsewhere: "I sold it somewhere else",
  keeping_it: "I'm keeping the license",
  cannot_transfer: "The license can't be transferred",
  other: "Another reason",
};
