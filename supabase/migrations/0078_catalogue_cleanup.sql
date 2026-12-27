-- Step 78: catalogue cleanup (Victor, 2026-12-27).
-- 1. Four developers that were missing, so sellers had filed their products under Eventide
--    or Flux: Tonsturm, The Cargo Cult, Crane Song, Lexicon. None publishes an official
--    license transfer policy (sites, FAQs and terms checked on 2026-12-27), so all four are
--    not verified: transferable null, last_verified empty. The Lexicon EULA is quoted because
--    its two clauses contradict each other.
-- 2. Their products move to them. Rows keep their ids, so listings and alerts follow.
-- 3. Seller-added rows that are an existing catalogue product typed again are merged into it
--    (listings and alerts move first, a row is only deleted once no listing points at it).
-- 4. Badly typed names are replaced by the developer own wording. Plugin Alliance names come
--    from its store feed (vendor and title), slugs unchanged there.
-- Run once in Supabase > SQL Editor.

insert into public.developers
  (name, slug, website, transferable, fee, who_pays, process, typical_delay, restrictions, source_url, last_verified, no_fee)
values
('Tonsturm', 'tonsturm', 'https://tonsturm.com', null, null, null, null, null,
 'Tonsturm publishes no license transfer policy for its plugins: its terms only cover its sound libraries. Ask Tonsturm support before buying or selling.',
 null, null, false),
('The Cargo Cult', 'the-cargo-cult', 'https://www.thecargocult.nz', null, null, null, null, null,
 'The Cargo Cult publishes no license transfer policy. Its plugins are authorised with iLok. Ask The Cargo Cult support before buying or selling.',
 null, null, false),
('Crane Song', 'crane-song', 'https://www.cranesong.com', null, null, null, null, null,
 'Crane Song publishes no license transfer policy. Ask Crane Song before buying or selling.',
 null, null, false),
('Lexicon', 'lexicon', 'https://lexiconpro.com', null, null, null, null, null,
 'The Lexicon plugin license agreement is unclear: section 2 forbids selling or transferring the software, while section 12 allows a transfer as part of a permanent transfer of the product, with no copy kept. Lexicon publishes no transfer process. Ask Lexicon support before buying or selling.',
 'https://lexiconpro.com/en/site_elements/pcm-reverb-plugins-eula', null, false)
on conflict (slug) do nothing;

create temporary table moves (from_dev text, slug text, to_dev text, new_name text, new_slug text);
insert into moves values
  ('eventide', 'tonsturm-frq-shift', 'tonsturm', 'FRQ Shift', 'frq-shift'),
  ('eventide', 'tonsturm-spctrl-eq', 'tonsturm', 'SPCTRL EQ', 'spctrl-eq'),
  ('eventide', 'tonsturm-traveler', 'tonsturm', 'Traveler', 'traveler'),
  ('eventide', 'the-cargo-cult-spanner-4', 'the-cargo-cult', 'Spanner 4', 'spanner-4'),
  ('eventide', 'crane-song-phoenix-ii', 'crane-song', 'Phoenix II', 'phoenix-ii'),
  ('flux-audio', 'lexicon-pcm-reverb', 'lexicon', 'PCM Native Reverb Plug-in Bundle', 'pcm-native-reverb-plug-in-bundle'),
  ('flux-audio', 'lexicon-lxp-reverb', 'lexicon', 'LXP Native Reverb Plug-in Bundle', 'lxp-native-reverb-plug-in-bundle');

update public.plugins p set
  developer_id = t.id, name = m.new_name, slug = m.new_slug
from moves m
join public.developers f on f.slug = m.from_dev
join public.developers t on t.slug = m.to_dev
where p.developer_id = f.id and p.slug = m.slug;

-- duplicates of an existing catalogue product

create temporary table merge_pairs (dev text, from_slug text, to_slug text);
insert into merge_pairs values
  ('plugin-alliance', 'pugin-alliance-acme-opticon-xla-3', 'opticom-xla-3'),
  ('plugin-alliance', 'plugin-alliance-acme-opticon-xla-3', 'opticom-xla-3'),
  ('plugin-alliance', 'plugin-alliance-amek-eq-250', 'eq-250'),
  ('plugin-alliance', 'plugin-alliance-dangerous-music-bax-eq', 'bax-eq'),
  ('plugin-alliance', 'purple-audio-mc77', 'mc77'),
  ('plugin-alliance', 'mastering-compressor', 'shadow-hills-mastering-compressor'),
  ('plugin-alliance', 'mpressor', 'elysia-mpressor'),
  ('ableton', 'ableton-live-12-suite-license', 'live-12-suite'),
  ('neural-dsp', 'petrucii-x', 'archetype-petrucci-x');

create temporary table merge_ids as
select f.id as from_id, t.id as to_id
from merge_pairs m
join public.developers d on d.slug = m.dev
join public.plugins f on f.developer_id = d.id and f.slug = m.from_slug
join public.plugins t on t.developer_id = d.id and t.slug = m.to_slug;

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

-- real products, badly typed names

create temporary table renames (dev text, slug text, new_name text, new_slug text);
insert into renames values
  ('plugin-alliance', 'sbc', 'Lindell SBC', 'sbc'),
  ('plugin-alliance', '50-series', 'Lindell 50 Series', '50-series'),
  ('plugin-alliance', '80-series', 'Lindell 80 Series', '80-series'),
  ('plugin-alliance', 'svt-3pro', 'Ampeg SVT-3PRO', 'svt-3pro'),
  ('plugin-alliance', 'svt-vr', 'Ampeg SVT-VR', 'svt-vr'),
  ('plugin-alliance', '800rb', 'Gallien-Krueger 800RB', '800rb'),
  ('plugin-alliance', 'eq2', 'Maag EQ2', 'eq2'),
  ('plugin-alliance', 'magnum-k', 'Maag Magnum-K', 'magnum-k'),
  ('plugin-alliance', 'bx-rockergain100', 'bx_rockergain100', 'bx-rockergain100'),
  ('plugin-alliance', 'bx-rockrack-v3', 'bx_rockrack V3', 'bx-rockrack-v3'),
  ('plugin-alliance', 'bx-subsynth', 'bx_subsynth', 'bx-subsynth'),
  ('plugin-alliance', 'metric-ab', 'ADPTR Metric AB', 'metric-ab'),
  ('plugin-alliance', 'bx-console-amek-9099', 'bx_console AMEK 9099', 'bx-console-amek-9099'),
  ('plugin-alliance', 'bx-console-focusrite-sc', 'bx_console Focusrite SC', 'bx-console-focusrite-sc'),
  ('plugin-alliance', 'soma', 'Knif Audio Soma', 'soma'),
  ('plugin-alliance', 'opticom-xla-3', 'ACME Opticom XLA-3', 'opticom-xla-3'),
  ('plugin-alliance', 'eq-250', 'AMEK EQ 250', 'eq-250'),
  ('neural-dsp', 'darkglass-ultra-x64', 'Darkglass Ultra', 'darkglass-ultra'),
  ('izotope', 'izotope-ozone-9-standard', 'Ozone 9 Standard', 'ozone-9-standard'),
  ('izotope', 'izotope-rx-11-standard', 'RX 11 Standard', 'rx-11-standard'),
  ('izotope', 'izotope-rx-post-production-suite-7', 'RX Post Production Suite 7', 'rx-post-production-suite-7'),
  ('softube', 'softube-volume-1', 'Volume 1', 'volume-1'),
  ('softube', 'softube-emperical-labs-mike-e-comp', 'Empirical Labs Mike-E Comp', 'empirical-labs-mike-e-comp'),
  ('mcdsp', 'mcdsp-de555', 'DE555', 'de555'),
  ('mcdsp', 'mcdsp-ml8000-advanced-limiter', 'ML8000 Advanced Limiter', 'ml8000-advanced-limiter'),
  ('sonimus', 'sonimus-a-console', 'A-Console', 'a-console'),
  ('eventide', 'eventide-anthology-x', 'Anthology X', 'anthology-x'),
  ('slate-digital', 'slate-digital-infinity-bass', 'Infinity Bass', 'infinity-bass'),
  ('solid-state-logic', 'solid-state-logic-ssl-drumstrip-ssl-x-comp', 'SSL Drumstrip + SSL X-Comp', 'ssl-drumstrip-ssl-x-comp'),
  ('exponential-audio', 'exponential-audio-stereo-reverb-bundle', 'Stereo Reverb Bundle', 'stereo-reverb-bundle');

-- a rename is skipped when the clean slug is already taken by another row of that developer

update public.plugins p set name = r.new_name, slug = r.new_slug
from renames r, public.developers d
where d.slug = r.dev and p.developer_id = d.id and p.slug = r.slug
  and not exists (
    select 1 from public.plugins o
    where o.developer_id = d.id and o.slug = r.new_slug and o.id <> p.id);

drop table moves;
drop table merge_ids;
drop table merge_pairs;
drop table renames;
