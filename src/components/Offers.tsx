import Link from "@/components/Link";
import { answerOffer, makeOffer } from "@/app/listings/[id]/offer-actions";
import { formatPrice } from "@/lib/catalog";
import { signInUrl } from "@/lib/next-path";
import {
  formatDeadline,
  isLive,
  MAX_OFFERS,
  maxOffer,
  minOffer,
  offerPrice,
  type Offer,
} from "@/lib/offers";

type Listing = { id: number; price_eur: number };

// Buyer's side, under the Buy button. `offers` are this buyer's own on this listing, newest first.
export function BuyerOffer({
  listing,
  offers,
  signedIn,
  open,
}: {
  listing: Listing;
  offers: Offer[];
  signedIn: boolean;
  open: boolean;
}) {
  const last = offers[0];
  const min = minOffer(listing.price_eur);
  const max = maxOffer(listing.price_eur);
  if (min > max) return null;

  if (!signedIn) {
    return (
      <Link href={signInUrl(`/listings/${listing.id}#offer`)} className="btn btn-lg">
        Make an offer
      </Link>
    );
  }
  if (last && isLive(last)) {
    return last.status === "accepted" ? (
      <p className="notice notice-success">
        <strong>
          Your offer was accepted: {formatPrice(offerPrice(listing.price_eur, last))}.
        </strong>{" "}
        Buy at this price until {formatDeadline(last.expires_at)}. Until you confirm, someone else
        can still buy it.
      </p>
    ) : (
      <p className="notice notice-success">
        <strong>You offered {formatPrice(last.amount_eur)}.</strong> The seller can answer until{" "}
        {formatDeadline(last.expires_at)}. We&apos;ll email you.
      </p>
    );
  }

  const outcome =
    last?.status === "declined"
      ? `The seller declined your offer of ${formatPrice(last.amount_eur)}.`
      : last && last.status !== "used"
        ? `Your offer of ${formatPrice(last.amount_eur)} has expired.`
        : null;
  if (offers.length >= MAX_OFFERS) {
    return (
      <p className="hint">
        {outcome} You&apos;ve used your {MAX_OFFERS} offers on this listing.
      </p>
    );
  }
  return (
    <>
      {outcome && <p className="hint">{outcome} You can make one last offer.</p>}
      <details className="offer-form" open={open}>
        <summary className="btn btn-lg">Make an offer</summary>
        <form action={makeOffer} className="price-edit">
          <input type="hidden" name="listing_id" value={listing.id} />
          <label htmlFor="offer-amount" className="field-label">
            Your price (€)
          </label>
          <div className="price-edit-row">
            <input
              id="offer-amount"
              name="amount"
              className="input"
              type="number"
              inputMode="decimal"
              min={min}
              max={max}
              step={0.01}
              required
            />
            <button className="btn btn-primary" type="submit">
              Send offer
            </button>
          </div>
          <p className="hint">
            From {formatPrice(min)}. The seller has 3 days to answer. If they accept, you have 48
            hours to buy at your price.
          </p>
        </form>
      </details>
    </>
  );
}

// Seller's side: the offers still waiting for an answer, or accepted and not used yet.
export function SellerOffers({
  listing,
  offers,
  usernames,
  canAccept,
}: {
  listing: Listing;
  offers: Offer[];
  usernames: Map<string, string>;
  canAccept: boolean;
}) {
  const live = offers.filter(isLive);
  if (!live.length) return null;
  return (
    <section className="seller-offers" id="offer">
      <h2 className="section-title">Offers</h2>
      <ul>
        {live.map((o) => (
          <li key={o.id}>
            <p>
              <strong>{formatPrice(o.amount_eur)}</strong> from @{usernames.get(o.buyer_id) ?? "user"}
            </p>
            {o.status === "accepted" ? (
              <p className="hint">Accepted. They can buy until {formatDeadline(o.expires_at)}.</p>
            ) : (
              <form action={answerOffer}>
                <input type="hidden" name="listing_id" value={listing.id} />
                <input type="hidden" name="offer_id" value={o.id} />
                <div className="price-edit-row">
                  {canAccept && (
                    <button className="btn btn-primary" name="answer" value="accept">
                      Accept
                    </button>
                  )}
                  <button className="btn" name="answer" value="decline">
                    Decline
                  </button>
                </div>
                <p className="hint">Answer before {formatDeadline(o.expires_at)}.</p>
              </form>
            )}
          </li>
        ))}
      </ul>
      <p className="hint">
        When you accept, the buyer has 48 hours to buy at that price. Your listing stays on sale
        until they confirm.
      </p>
    </section>
  );
}
