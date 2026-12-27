-- 0081: listings withdrawn by the site on 2026-12-27 (Victor left the call to Claude).
-- Checked the same day on the developer sites:
-- Acustica shop, Free filter: Arctic, Black, Coral Baxter, Coffee The Pun, Eminence,
--   Fire The Pump, Jet, Silver, Stone, Tan 2 and Titanium 3 Basstard are free products.
-- Plugin Alliance: bx_console N is included in any free Plugin Alliance account.
-- A license of a free product has nothing to resell, so these 12 listings are removed.
-- Listing 1227 (Project DAW) is the seller own software filed under Ableton, not a
--   second-hand license of a catalogue developer, removed as well.
-- The sellers are told by email. A seller can still put a removed listing back online.
update public.listings
set status = 'removed'
where status = 'active'
  and id in (1251, 1246, 1247, 1261, 1245, 1253, 1254, 1092, 1249, 1252, 1250, 1291, 1227);
