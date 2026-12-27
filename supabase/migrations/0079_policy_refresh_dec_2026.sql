-- Step 79: policy refresh (2026-12-27), found while re-reading the official pages for six blog articles.
-- 1. Migration 0056 was never run in production for Arturia, oeksound, Spitfire Audio, u-he
--    and Softube: their rows still showed the September wording. Their updates are redone here
--    from the official pages as read on 2026-12-27. The Plugin Alliance part of 0056 is left
--    out on purpose, since 0071 is newer.
-- 2. Eight more rows completed or corrected from the same official pages: iZotope (the article
--    moved to a new address, the old link was dead), Sonnox, Steinberg, LennarDigital,
--    Native Instruments, Soundiron (the fee is billed to the buyer), Celemony, IK Multimedia.
-- Arturia: the page no longer mentions any fee, so fee is left empty and no_fee is false,
-- like every developer whose page states no fee (Native Instruments, Steinberg, Celemony).
-- The site then says that the official policy does not state a transfer fee and to check
-- with Arturia, which is what our Arturia guide says. A text such as None mentioned (0056) would make the page
-- title say Paid fee.
-- iZotope: the new article no longer mentions a fee either. Its fee field (Free) is left
-- as is for now, because our iZotope guide still says so. To settle with Victor.
-- Not touched, to re-check later: Avid (its source link now redirects to general terms with
-- no transfer clause), Scaler Music and Sonic Charge (details not confirmed by their pages).
-- Run once in Supabase > SQL Editor.

update public.developers set
  fee = null,
  who_pays = null,
  process = 'Registered 6+ months ago: the seller unregisters the product in My Arturia (My Products > Show more details), then the buyer registers it on their own account. Registered less than 6 months ago: the seller opens a support ticket (Registration & third party) and can include the buyer''s Arturia account email to have it moved directly.',
  typical_delay = null,
  restrictions = 'Before 6 months of registration, only Arturia support can unregister or transfer the product. Software bundled with Arturia hardware transfers with the hardware, including linked upgrades.',
  source_url = 'https://support.arturia.com/hc/en-us/articles/29110221549340-How-to-unregister-resell-transfer-hardware-products-or-software-licenses',
  last_verified = '2026-12-27',
  no_fee = false
where slug = 'arturia';

update public.developers set
  fee = '$15 per license',
  who_pays = 'Seller',
  process = 'The seller deactivates the license everywhere and fills in the license transfer form on oeksound.com (one transfer per license), then confirms via the "Action required" email. oeksound checks and completes it.',
  typical_delay = '1 to 2 business days',
  restrictions = 'Licenses must be at least one month old. Transfers are final. An upgrade license can''t be sold on its own: selling a soothe3 upgrade revokes both the soothe2 and upgrade licenses and the buyer gets a full soothe3 license. Owners of a soothe3 upgrade can''t sell soothe2 alone. Rent-to-own licenses can''t be transferred until they are paid in full.',
  source_url = 'https://oeksound.com/support/reselling-licenses/',
  last_verified = '2026-12-27'
where slug = 'oeksound';

update public.developers set
  restrictions = 'Spitfire''s EULA (section 6, No Resale of Products) grants a personal, non-transferable licence: products can''t be given, transferred or offered for resale.',
  source_url = 'https://www.spitfireaudio.com/pages/spitfire-audio-end-user-license-agreement',
  last_verified = '2026-12-27'
where slug = 'spitfire-audio';

update public.developers set
  restrictions = 'Not possible during the first 6 weeks after purchase. NFR licenses can''t be transferred. Soundsets move automatically with their plug-in and can''t be transferred on their own. The buyer always receives the license directly from u-he, never from the seller.',
  source_url = 'https://u-he.com/support/faq/licenses/transfer/',
  last_verified = '2026-12-27'
where slug = 'u-he';

update public.developers set
  restrictions = 'Not before 90 days after the license was deposited. Plug-ins that are part of locked bundles (such as Volume 6, Weiss Complete Collection, Empirical Labs Complete Collection and most bundles) can''t be sold separately.',
  last_verified = '2026-12-27'
where slug = 'softube';

update public.developers set
  process = 'The original owner contacts iZotope Account Support with the new user''s name and email address and the serial number of the product.',
  restrictions = 'Only purchased licenses. Time-limited, educational and NFR licenses can''t be transferred, nor can Photon or the Elements editions of Ozone, RX, Neutron and Nectar. A license can be transferred only once. If you own several versions of a product through an upgrade, only the newest one can be transferred and the older ones are revoked.',
  source_url = 'https://support.izotope.com/hc/en-us/articles/47669519601933-iZotope-s-License-Transfer-Policy',
  last_verified = '2026-12-27'
where slug = 'izotope';

update public.developers set
  restrictions = 'Full licences only, bought more than 90 days ago. NFR licences and licences bought with an Educational discount can''t be transferred, and neither can the Live Bundle for VENUE. Licences bought together with a bulk discount must all be transferred to the same iLok account. Bundles must be transferred in full.',
  last_verified = '2026-12-27'
where slug = 'sonnox';

update public.developers set
  process = 'The seller deactivates the license on every computer in Steinberg Activation Manager, then sends a support request from their Steinberg account ("License transfer - request change of ownership") with the license name as shown in the account. Once it is verified, Steinberg emails the seller a new Download Access Code to pass on to the buyer.',
  typical_delay = 'Several business days',
  restrictions = 'Educational licenses are personal and can''t be sold. OEM software (Cubase AI, Cubase LE, WaveLab LE, Sequel LE) can''t be sold separately from the hardware it came with, and neither can bundled effect plug-ins such as the Basic FX Suite. Steinberg can refuse the transfer if it suspects a breach of the license agreement.',
  source_url = 'https://helpcenter.steinberg.de/hc/en-us/articles/206531804-Selling-Steinberg-software-license-transfer-resale',
  last_verified = '2026-12-27'
where slug = 'steinberg';

update public.developers set
  restrictions = 'A license can be transferred only once, and only within 5 years after purchase: a second-hand license can''t be resold.',
  last_verified = '2026-12-27'
where slug = 'lennardigital';

update public.developers set
  restrictions = 'Not possible during the first 60 days after registration. NFR and educational (EDU) licenses can''t be resold or transferred. Third-party products registered in an NI account follow their own maker''s rules: contact that manufacturer.',
  source_url = 'https://support.native-instruments.com/support/solutions/articles/69000879147-native-instruments-help-with-buying-or-selling-second-hand',
  last_verified = '2026-12-27'
where slug = 'native-instruments';

update public.developers set
  who_pays = 'Buyer',
  last_verified = '2026-12-27'
where slug = 'soundiron';

update public.developers set
  process = 'The seller fully deactivates Melodyne, then writes to Celemony support confirming the transfer with their name, email and serial number, plus the buyer''s full name, email and postal address. With iLok activation, the seller must not transfer the license in iLok: they give Celemony the name of their iLok account instead.',
  restrictions = 'Serial numbers already used for an upgrade or as a coupon (Melodyne essential) can''t be sold. Parts of the old Melodyne Studio 3 bundle can''t be sold separately. A license bought by credit card in Celemony''s web shop can''t be resold within three months of purchase. Serial numbers that came with a third-party subscription (PreSonus Sphere, Avid) stop being valid when that subscription ends, unless they were upgraded to a higher edition.',
  last_verified = '2026-12-27'
where slug = 'celemony';

update public.developers set
  restrictions = 'A software license can be transferred only once. Free promotional items and Custom Shop purchases made with Gear Credits can''t be transferred. Hardware transfers at no cost the first time, together with its bundled software. Later hardware transfers need a License Transfer Credit and no longer include the bundled software.',
  last_verified = '2026-12-27'
where slug = 'ik-multimedia';
