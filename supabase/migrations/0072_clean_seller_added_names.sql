-- Step 72: clean up the plugin names sellers typed in the Sell form (Victor, 2026-12-01).
-- 1. Rows that are an existing catalogue product typed again, often with sales wording
--    (ACTIVATION KEY, license download, Full Official Retail License): listings and alerts
--    move to the catalogue row, then the duplicate is removed. The exact version a seller
--    owns stays in the listing version field.
-- 2. Rows with no listing that are junk: a name with lookalike letters, and two copies of
--    the same u-he soundset bundle.
-- 3. Rows that are a real product but badly typed: renamed to the developer own name,
--    slug kept where it is already clean.
-- A duplicate is only deleted once no listing points at it.
-- Run once in Supabase > SQL Editor.

create temporary table merge_pairs (dev text, from_slug text, to_slug text);
insert into merge_pairs values
  ('fabfilter', 'fabfilter-pro-q-3-activation-key', 'pro-q-3'),
  ('fabfilter', 'fabfilter-pro-q-4-instant-delivery-key', 'pro-q-4'),
  ('fabfilter', 'fabfilter-pro-q-4-license-download', 'pro-q-4'),
  ('ableton', 'ableton-live-12-suite-license-download', 'live-12-suite'),
  ('u-he', 'u-he-repro-funkstation-soundset', 'repro'),
  ('gforce-software', 'minnimonsta-2', 'minimonsta-2'),
  ('gforce-software', 'gforcesoftware-vsm-4', 'vsm-iv'),
  ('sonnox', 'sonnox-oxford-limiter-native', 'oxford-limiter'),
  ('plugin-alliance', 'dangerous-bax-eq', 'bax-eq'),
  ('plugin-alliance', 'm-ag-audio-eq4', 'maag-eq4'),
  ('plugin-alliance', 'purple-audio-mc77', 'mc77'),
  ('plugin-alliance', 'amek-eq-200', 'eq-200'),
  ('izotope', 'izotope-post-production-suite-7-5-ilok-license-only', 'post-production-suite-7-5-ilok-license-only');

create temporary table merge_ids as
select f.id as from_id, t.id as to_id
from merge_pairs m
join public.developers d on d.slug = m.dev
join public.plugins f on f.developer_id = d.id and f.slug = m.from_slug
join public.plugins t on t.developer_id = d.id and t.slug = m.to_slug;

-- the catalogue row keeps its own visual, and takes the one of the duplicate when it has none

update public.plugins t set image_path = f.image_path
from merge_ids m, public.plugins f
where t.id = m.to_id and f.id = m.from_id
  and t.image_path is null and f.image_path is not null;

update public.listings l set plugin_id = m.to_id
from merge_ids m where l.plugin_id = m.from_id;

delete from public.listing_alerts a
using merge_ids m
where a.plugin_id = m.from_id
  and exists (select 1 from public.listing_alerts b
              where b.user_id = a.user_id and b.plugin_id = m.to_id);

update public.listing_alerts a set plugin_id = m.to_id
from merge_ids m where a.plugin_id = m.from_id;

delete from public.plugins p
using merge_ids m
where p.id = m.from_id
  and not exists (select 1 from public.listings l where l.plugin_id = p.id);

-- junk rows nobody listed

delete from public.plugins p
using public.developers d
where d.id = p.developer_id
  and (d.slug, p.slug) in (
    ('native-instruments', 'n-tive-intrum-nts-k-mplete-15-s-lect-b-at-b-nd'),
    ('u-he', 'u-he-hive-2-arena-soundset'),
    ('u-he', 'hive-2-arena-soundset'))
  and not exists (select 1 from public.listings l where l.plugin_id = p.id);

-- real products, badly typed names

create temporary table renames (dev text, slug text, new_name text, new_slug text);
insert into renames values
  ('fabfilter', 'fabfilter-pro-q2', 'Pro-Q 2', 'pro-q-2'),
  ('fabfilter', 'fabfilter-saturn-1', 'Saturn', 'saturn'),
  ('air-music-technology', 'air-music-technology-air-instruments-expansion-pack-3-complete', 'AIR Instrument Expansion Pack 3 Complete', 'air-instrument-expansion-pack-3-complete'),
  ('ableton', 'ableton-live-11-suite-full-official-retail-license-mac-windows', 'Live 11 Suite', 'live-11-suite'),
  ('avid', 'avid-pro-tools-artist-perpetual', 'Pro Tools Artist (Perpetual)', 'pro-tools-artist-perpetual'),
  ('flux-audio', 'flux-studio-session-pack-bundle-23-1', 'Studio Session Pack', 'studio-session-pack'),
  ('soundiron', 'hyperion-brass-elements', 'Hyperion Brass Elements', 'hyperion-brass-elements'),
  ('best-service', 'ensemble-strings', 'Chris Hein Ensemble Strings', 'chris-hein-ensemble-strings'),
  ('ik-multimedia', 'total-studio-2-max', 'Total Studio 2 MAX', 'total-studio-2-max'),
  ('ujam', 'virtual-drummer-hot', 'Virtual Drummer HOT', 'virtual-drummer-hot'),
  ('arturia', 'arturia-v-collection-x', 'V Collection X', 'v-collection-x'),
  ('reason-studios', 'reason-13-full-daw-license', 'Reason 13', 'reason-13'),
  ('izotope', 'post-production-suite-7-5-ilok-license-only', 'RX Post Production Suite 7.5', 'rx-post-production-suite-7-5'),
  ('oeksound', 'soothe-3', 'soothe3', 'soothe3'),
  ('sonible', 'sonible-pure-verb', 'pure:verb', 'pure-verb'),
  ('sonible', 'sonible-pure-limit', 'pure:limit', 'pure-limit'),
  ('nembrini-audio', 'nembrini-acoustic-voice-guitar-preamp', 'Acoustic Voice Guitar Preamp', 'acoustic-voice-guitar-preamp'),
  ('plugin-alliance', 'bax-eq', 'Dangerous Bax EQ', 'bax-eq'),
  ('plugin-alliance', 'mc77', 'MC77', 'mc77'),
  ('plugin-alliance', 'eq-200', 'AMEK EQ 200', 'eq-200');

update public.plugins p set name = r.new_name, slug = r.new_slug
from renames r, public.developers d
where d.slug = r.dev and p.developer_id = d.id and p.slug = r.slug;

drop table merge_ids;
drop table merge_pairs;
drop table renames;
