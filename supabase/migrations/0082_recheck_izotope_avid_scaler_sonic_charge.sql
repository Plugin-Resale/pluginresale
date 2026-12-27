-- Step 82: the four policies left to re-check by 0079, read on the official pages on 2026-12-27.
-- iZotope: the current article (content edited 2026-11-11) states no fee at all, free or not.
-- Avid: the old source link lost its transfer clause. New source = Avid Knowledge Base article
--   of 2026-11-16, amounts from the undated Avid Audio Transfer of Ownership form (PDF on the
--   Avid Knowledge Base), Sibelius delay from its own article. The once-only and upgrade rules
--   are no longer published anywhere we could read.
-- Scaler Music: its FAQ says nothing about a transfer between users, and the old source was a
--   retailer page that is no longer public, so the policy goes back to not verified.
-- Sonic Charge: fee and 120 days confirmed by the developer in the FAQ section of its own site.
-- Run once in Supabase > SQL Editor.

update public.developers set
  fee = null,
  no_fee = false,
  last_verified = '2026-12-27'
where slug = 'izotope';

update public.developers set
  fee = '$39.95 for Pro Tools software and plug-ins, $79.95 for Pro Tools HD (Avid Support Code, amounts from Avid''s transfer form). An active upgrade plan can be used instead of the code.',
  who_pays = null,
  process = 'Open a case with Avid Support and ask for a Transfer of Ownership, with both Avid account emails, the product names and System IDs. Support sends a form for both sides to sign and says if a paid Avid Support Code is needed. For Pro Tools and plug-ins, the seller first moves the licenses off the iLok key. Avid''s form says some licenses can also be moved directly in iLok License Manager, for the iLok fee, without Avid recording the new owner.',
  typical_delay = 'Sibelius: up to 5 business days. Other products: varies.',
  restrictions = 'Perpetual licenses may be eligible, Avid confirms case by case. Subscriptions, educational, NFR, back-up, trial, rental and temporary licenses can''t be transferred, nor can Sibelius Teams. For Pro Tools, the seller must be the registered owner.',
  source_url = 'https://kb.avid.com/pkb/articles/en_US/Knowledge/Moving-products-between-different-owners-Transfer-of-Ownership',
  last_verified = '2026-12-27',
  no_fee = false
where slug = 'avid';

update public.developers set
  transferable = null,
  fee = null,
  who_pays = null,
  process = 'Scaler Music publishes no process for transferring a license to another person. Ask its support before you buy or sell.',
  typical_delay = null,
  restrictions = 'Its FAQ only covers moving a license from a reseller to your own Scaler Music account: Scaler 2 and Scaler EQ licenses issued by a reseller stay with that store.',
  source_url = 'https://scalermusic.com/support/faq/',
  last_verified = null,
  no_fee = false
where slug = 'scaler-music';

update public.developers set
  fee = '$10 + VAT',
  who_pays = 'Seller or buyer (either can pay)',
  process = 'Contact Sonic Charge through its support form. Once the transfer is approved and the fee paid, the buyer gets a new license and the original one is terminated.',
  restrictions = 'Approved case by case. Not possible within 120 days of purchase.',
  source_url = 'https://soniccharge.com/forum/topic/759-can-i-transfer-my-sonic-charge-plugin-license',
  last_verified = '2026-12-27'
where slug = 'sonic-charge';
