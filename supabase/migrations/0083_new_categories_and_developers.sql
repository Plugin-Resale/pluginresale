-- Step 83: five new categories and four developers asked for by a seller (Victor, 2026-12-27).
-- 1. New categories: modulation (chorus, flanger, phaser, tremolo), pitch, multi-effects,
--    drums (drum instruments, drum MIDI, percussion, drum tools), stereo.
-- 2. The existing catalogue products that belong there are moved (developer slug + plugin slugs).
--    Only clear cases, anything doubtful stays where it was. Products a seller adds pick theirs.
-- 3. Empirical Labs: transferable, official Software Policies page, read on 2026-12-27.
--    Psychic Modulation, Excite Audio, 510k Arts: no public official transfer policy found, so
--    not verified. The Excite Audio rules come from a Plugin Boutique help article that now needs
--    a login (last public copy: web.archive.org, 2025-09-18).
-- 4. Heavyocity: license agreement read again on 2026-12-27, still forbids any transfer.
-- Product names come from each developer own site. Run once in Supabase > SQL Editor.

alter table public.plugins drop constraint plugins_category_check;
alter table public.plugins add constraint plugins_category_check check (category in (
  'eq', 'compression', 'channel-strips', 'reverb-delay', 'modulation', 'pitch', 'saturation',
  'multi-effects', 'stereo', 'mastering', 'guitar-amps', 'microphones', 'synths', 'drums',
  'sample-libraries', 'daw', 'bundles', 'utilities'
));

create temporary table recat (category text, dev text, slugs text[]);
insert into recat values
  ('drums', '8dio', array['5-studio-exotic-percussions', '6-studio-orchestral-percussions', '72-studio-percussions', 'advanced-drum-series-blackbird-kit', 'advanced-drum-series-ragnarok-kit', 'advanced-drum-series-zeus-kit', 'alien-drum', 'blendstrument-alive-percussion', 'caisa-drum', 'clay-drum', 'edm-drumstep-vol-1', 'epic-dhol-ensemble', 'epic-frame-drum-ensemble', 'epic-room-percussion', 'epic-taiko-ensemble', 'epic-toms-ensemble', 'extreme-ensemble-10-drum-kits', 'extreme-ensembles-10-drum-machines', 'greek-percussion', 'hybrid-drums-8d8', 'legion-series-33-drummers-batucada', 'sand-drum', 'solo-frame-drums', 'studio-percussion-suspended-non-tonal', 'studio-percussion-suspended-tonal', 'studio-steel-drum', 'water-percussion']),
  ('drums', 'auddict', array['drums-of-the-deep-iii']),
  ('drums', 'baby-audio', array['tekno']),
  ('drums', 'bfd-drums', array['bfd-black-album-drums', 'bfd-imperial-drums', 'bfd-player', 'bfd3']),
  ('drums', 'big-fish-audio', array['drums-overkill', 'street-percussion']),
  ('drums', 'boz-digital-labs', array['sasquatch-kick-machine']),
  ('drums', 'cinesamples', array['deep-percussion-beds-1', 'deep-percussion-beds-2']),
  ('drums', 'd16-group', array['drumazon-2']),
  ('drums', 'eastwest', array['stormdrum-3']),
  ('drums', 'getgood-drums', array['invasion', 'matt-halpern-signature-pack', 'modern-massive', 'modern-massive-2']),
  ('drums', 'gforce-software', array['icondrum']),
  ('drums', 'heavyocity', array['brickwall-drums', 'damage-analog-hybrid-drums', 'damage-drum-kit', 'damage-rock-grooves', 'oblivion-drums']),
  ('drums', 'ik-multimedia', array['modo-drum-2']),
  ('drums', 'impact-soundworks', array['rhapsody-orchestral-percussion']),
  ('drums', 'meldaproduction', array['mdrumcleaner', 'mdrummer', 'mdrumreplacer']),
  ('drums', 'native-instruments', array['24k-drums', '40s-very-own-drums', 'abbey-road-50s-drummer', 'abbey-road-60s-drummer', 'abbey-road-70s-drummer', 'abbey-road-80s-drummer', 'abbey-road-modern-drummer', 'abbey-road-vintage-drummer', 'battery-4', 'butch-vig-drums', 'discoteca-drums', 'drum-breaks', 'drum-state', 'drumlab', 'karriem-riggins-drums', 'marco-polo-drums', 'session-percussionist', 'songwriter-drums', 'studio-drummer', 'symphony-essentials-percussion', 'symphony-series-percussion']),
  ('drums', 'orchestral-tools', array['berlin-percussion']),
  ('drums', 'plugin-alliance', array['drumxchanger']),
  ('drums', 'projectsam', array['lineage-percussion-core']),
  ('drums', 'rast-sound', array['anatolian-percussion-v2']),
  ('drums', 'roland-cloud', array['tr-808']),
  ('drums', 'scaler-music', array['dc-snares']),
  ('drums', 'sonic-academy', array['kick-3']),
  ('drums', 'soniccouture', array['ac-dr-acoustic-drum-machine', 'pan-drums-ii', 'samulnori-percussion', 'sun-drums', 'tonal-drums']),
  ('drums', 'sonokinetic', array['sultan-drums']),
  ('drums', 'sonuscore', array['trinity-drums-2']),
  ('drums', 'soundiron', array['apocalypse-percussion-ensemble']),
  ('drums', 'spitfire-audio', array['abbey-road-orchestra-high-percussion', 'abbey-road-orchestra-high-percussion-core', 'abbey-road-orchestra-low-percussion', 'abbey-road-orchestra-low-percussion-core', 'abbey-road-orchestra-metal-percussion', 'abbey-road-orchestra-metal-percussion-core', 'goldfinger-percussion', 'hans-zimmer-drums', 'hans-zimmer-percussion', 'hans-zimmer-percussion-professional', 'nok-cultural-ensemble-tape-percussion', 'originals-abe-laboriel-jr-drums', 'originals-cinematic-percussion', 'originals-drumline', 'percussion-swarm']),
  ('drums', 'steinberg', array['groove-agent-5']),
  ('drums', 'strezov-sampling', array['frame-drum-x3m', 'orchestral-percussion-x3m', 'percussion-essentials']),
  ('drums', 'sugar-bytes', array['drum-computer']),
  ('drums', 'toontrack', array['21st-century-metal-midi', 'acoustic-songwriter-ezx', 'acoustic-songwriter-grooves', 'action-drums-midi', 'action-ezx', 'alchemy-of-pop-ezx', 'alt-rock-ezx', 'alt-rock-grooves-midi', 'alternative-dance-midi', 'american-rock-midi', 'americana-ezx', 'americana-midi', 'aor-ballad-grooves', 'aor-grooves-midi', 'area-33-origin-sdx', 'area-33-sdx', 'arena-rock-midi', 'back-to-the-roots-midi', 'backbeats-midi', 'ballads-midi', 'basic-beats-midi', 'basic-jazz-midi', 'basic-rock-2-midi', 'basic-rock-fills-midi', 'basic-rock-midi', 'beat-machine-ezx', 'beats-of-berlin-midi', 'big-band-ezx', 'big-band-grooves', 'big-rock-drums-ezx', 'big-stage-ezx', 'black-metal-midi', 'blues-midi', 'british-invasion-grooves', 'classic-rock-ezx', 'classic-rock-grooves', 'claustrophobic-ezx', 'contemporary-rb-grooves', 'country-grooves-midi', 'custom-shop-ezx', 'custom-vintage-sdx', 'dance-ezx', 'dark-industrial-ezx', 'dark-matter-ezx', 'dark-rock-midi', 'death-darkness-sdx', 'death-metal-ezx', 'death-metal-midi', 'deathlike-fusion-midi', 'decades-sdx', 'detroit-soul-grooves', 'dfh-ezx', 'disco-grooves', 'doom-grooves', 'doomcore-midi', 'dream-pop-ezx', 'drum-bass-ezx', 'drum-beats-midi', 'drum-midi-6-pack', 'drum-riffs-midi', 'drumology-ezx', 'drumopolis-sdx', 'drums-of-destruction-ezx', 'dry-ezx', 'duality-i-ezx', 'duality-ii-ezx', 'edm-grooves', 'eighties-pop-grooves', 'electronic-beats-midi', 'electronic-edge-ezx', 'electronic-ezx', 'elements-ezx', 'essential-drums-midi-6-pack', 'experimental-metal-midi', 'ezdrummer-2-core-library-ezx', 'ezdrummer-3', 'ezdrummer-3-bundle', 'ezdrummer-3-core-library', 'ezdrummer-3-midi-edition', 'ezx-metal-machine', 'ezx-value-pack', 'fields-of-rock-sdx', 'foundational-fusion-midi', 'fundamental-rock-midi', 'funk-foundations-midi', 'funk-midi', 'funkmasters-ezx', 'fusion-ezx', 'fusion-fills-midi', 'fusion-grooves-midi', 'gospel-ezx', 'gospel-fusion-midi', 'gospel-grooves', 'groove-legacy-midi', 'hard-rock-ezx', 'hard-rock-grooves', 'hardcore-midi', 'heavy-metal-midi', 'heavy-rock-ezx', 'heavy-rock-grooves', 'hi-energy-grooves-midi', 'high-octane-midi-6-pack', 'hip-hop-ezx', 'hip-hop-grooves-midi', 'hip-hop-handbook-midi', 'hip-hop-offbeats-midi', 'hitmaker-sdx', 'in-the-pocket-ezx', 'indie-folk-ezx', 'indie-folk-midi', 'indie-vintage-midi-6-pack', 'indiependent-midi', 'indiependent-sdx', 'infinity-grid-ezx', 'into-the-dark-ezx', 'jazz-ezx', 'jazz-midi', 'kicks-snares-ezx', 'la-sessions-sdx', 'laid-back-grooves', 'latin-cuban-drums-ezx', 'latin-cuban-percussion-ezx', 'latin-jazz-grooves', 'latin-percussion-ezx', 'latin-rhythms-midi', 'legacy-of-rock-sdx', 'library-of-the-extreme', 'library-of-the-extreme-death-thrash', 'library-of-the-extreme-fill-insanity', 'linear-fusion-midi', 'made-of-metal-ezx', 'majestic-metal-midi', 'metal-beats-midi', 'metal-drums-midi-6-pack', 'metal-ezx', 'metal-fusion-midi', 'metal-machine-ezx', 'metal-machine-midi', 'metal-machinery-midi', 'metal-machinery-sdx', 'metal-mania-ezx', 'metal-midi', 'metal-modulation-midi', 'metalheads-ezx', 'metalheads-midi', 'modern-funk-grooves', 'modern-gospel-grooves', 'modern-metal-ezx', 'modern-pop-grooves', 'modern-retro-ezx', 'monster-midi-pack', 'monster-midi-pack-2-odd-meters', 'monster-midi-pack-3-fills', 'monster-midi-pack-4-fills-odd-meters', 'monumental-midi', 'music-city-midi', 'music-city-usa-sdx', 'nashville-ezx', 'neo-soul-midi', 'new-orleans-ezx', 'new-york-studios-sdx-bundle', 'new-york-studios-vol-1-midi', 'new-york-studios-vol-1-sdx', 'new-york-studios-vol-2-midi', 'new-york-studios-vol-2-sdx', 'new-york-studios-vol-3-midi', 'new-york-studios-vol-3-sdx', 'number-1-hits-ezx', 'on-the-record-midi', 'orchestral-percussion-sdx', 'pocket-grooves-midi', 'pop-ezx', 'pop-midi', 'pop-punk-ezx', 'pop-punk-midi', 'poprock-ezx', 'post-metal-ezx', 'post-rock-ezx', 'post-rock-grooves', 'power-metal-midi', 'progressive-ezx', 'progressive-fusion-midi', 'progressive-metal-2-midi', 'progressive-metal-midi', 'progressive-patterns-midi', 'progressive-power-midi', 'real-to-reel-sdx', 'reggae-beats-midi', 'reggae-ezx', 'relentless-metal-midi', 'rock-drums-midi-6-pack', 'rock-ezx', 'rock-midi', 'rock-solid-ezx', 'rock-solid-midi', 'roots-midi', 'roots-sdx-brushes-rods-mallets', 'roots-sdx-bundle', 'roots-sdx-sticks', 'rythme-sauvage-midi', 'salsa-grooves', 'sdx-death-darkness', 'sdx-the-rock-warehouse', 'sdx-value-pack', 'session-backbeats-midi', 'session-drummers-midi-6-pack', 'session-drums-midi', 'session-essentials-midi', 'seventies-prog-grooves', 'seventies-rock-ezx', 'shuffled-backbeats-midi', 'signature-part-1-ezx', 'signature-part-2-ezx', 'singer-songwriter-ezx', 'singer-songwriter-grooves', 'sixties-pop-grooves', 'smooth-grooves', 'songwriters-drumpack', 'songwriters-drumpack-2', 'songwriters-drumpack-3', 'songwriters-drumpack-4', 'songwriters-drumpack-collection', 'songwriters-fillpack', 'songwriters-fillpack-2', 'soul-grooves-midi', 'southern-soul-ezx', 'state-of-the-art-sdx', 'stockholm-sdx', 'stories-sdx', 'superior-drummer-3', 'superior-drummer-3-bundle', 'superior-drummer-3-midi-edition', 'superior-drummer-3-orchestral-edition', 'synthwave-ezx', 'the-beats-of-new-orleans-midi', 'the-blues-ezx', 'the-blues-midi', 'the-classic-ezx', 'the-classic-midi', 'the-drum-factory-sdx', 'the-foundry-sdx-bundle', 'the-jazz-sessions-sdx', 'the-metal-foundry-midi', 'the-metal-foundry-sdx', 'the-pop-playbook-midi', 'the-progressive-foundry-midi', 'the-progressive-foundry-sdx', 'the-rock-chronicles-midi', 'the-rock-foundry-sdx', 'the-rock-warehouse-midi', 'the-rock-warehouse-sdx', 'the-rooms-of-hansa-sdx', 'thrash-metal-midi', 'traditional-country-ezx', 'twisted-kit-ezx', 'uk-dance-midi', 'uk-pop-ezx', 'uk-pop-grooves', 'underground-ezx', 'urban-jazz-grooves', 'vintage-rock-ezx', 'west-coast-rock-grooves']),
  ('drums', 'ujam', array['beatmaker-dope', 'beatmaker-idol', 'virtual-drummer-heavy', 'virtual-drummer-hot']),
  ('drums', 'vienna-symphonic-library', array['synchron-percussion-i', 'synchron-percussion-ii']),
  ('drums', 'vir2-instruments', array['elite-orchestral-percussion']),
  ('drums', 'voxengo', array['drumformer']),
  ('drums', 'wave-alchemy', array['session-beats']),
  ('drums', 'waves', array['intrigger-drum-replacer']),
  ('drums', 'xln-audio', array['addictive-drums-2', 'addictive-trigger-drum-vault-bundle', 'ds-10-drum-shaper', 'xo']),
  ('modulation', 'arturia', array['arturia-chorus-dimension-d']),
  ('modulation', 'cableguys', array['panshaper-3']),
  ('modulation', 'd16-group', array['fazortan-2', 'godfazer', 'syntorus-2']),
  ('modulation', 'eventide', array['instant-phaser', 'tricerachorus']),
  ('modulation', 'meldaproduction', array['mautopanmb', 'mchorusmb', 'mflangermb', 'mphasermb', 'mringmodulatormb', 'mrotary', 'mtremolomb', 'mvibratomb', 'mvintagerotary']),
  ('modulation', 'native-instruments', array['effects-series-mod-pack']),
  ('modulation', 'plugin-alliance', array['flanger']),
  ('modulation', 'soundtoys', array['panman', 'phasemistress', 'tremolator']),
  ('modulation', 'universal-audio', array['ada-flanger', 'astra-modulation-machine', 'brigade-chorus', 'brigade-chorus-vibrato', 'dytronics-cyclosonic-panner', 'dytronics-tri-stereo-chorus', 'flow-vintage-tremolo', 'mxr-flanger-doubler', 'studio-d-chorus', 'waterfall-rotary-speaker']),
  ('modulation', 'valhalla-dsp', array['ubermod']),
  ('modulation', 'waves', array['brauer-motion', 'enigma', 'kaleidoscopes', 'metaflanger', 'mondomod']),
  ('multi-effects', 'baby-audio', array['transit', 'transit-2']),
  ('multi-effects', 'cableguys', array['shaperbox-3']),
  ('multi-effects', 'izotope', array['stutter-edit-2']),
  ('multi-effects', 'kilohearts', array['multipass']),
  ('multi-effects', 'meldaproduction', array['mxxxcore']),
  ('multi-effects', 'native-instruments', array['molekular']),
  ('multi-effects', 'plugin-alliance', array['byome', 'triad', 'unfiltered-audio-byome']),
  ('multi-effects', 'sugar-bytes', array['effectrix-2', 'looperator', 'turnado-2']),
  ('multi-effects', 'ujam', array['finisher-micro']),
  ('multi-effects', 'waves', array['cla-effects']),
  ('pitch', 'antares', array['auto-tune-2026', 'auto-tune-access', 'auto-tune-artist', 'auto-tune-efx-plus', 'auto-tune-pro-11', 'harmony-engine', 'throat']),
  ('pitch', 'auburn-sounds', array['graillon']),
  ('pitch', 'baby-audio', array['humanoid']),
  ('pitch', 'celemony', array['melodyne-5-assistant', 'melodyne-5-editor', 'melodyne-5-essential', 'melodyne-5-studio']),
  ('pitch', 'dmg-audio', array['pitchfunk']),
  ('pitch', 'eventide', array['h910-harmonizer', 'micropitch']),
  ('pitch', 'fuse-audio-labs', array['ocelot-octaver']),
  ('pitch', 'meldaproduction', array['mharmonizermb']),
  ('pitch', 'plugin-alliance', array['bx-crispytuner']),
  ('pitch', 'polyverse-music', array['i-wish', 'manipulator']),
  ('pitch', 'soundtoys', array['little-alterboy']),
  ('pitch', 'united-plugins', array['traptune']),
  ('pitch', 'universal-audio', array['eventide-h910', 'topline-vocal-tune']),
  ('pitch', 'waves', array['soundshifter', 'ultrapitch', 'vocal-bender', 'waves-harmony', 'waves-tune', 'waves-tune-lt', 'waves-tune-real-time']),
  ('pitch', 'zynaptiq', array['pitchmap']),
  ('stereo', 'acustica-audio', array['space-control-imager']),
  ('stereo', 'auburn-sounds', array['panagement']),
  ('stereo', 'boom-library', array['boom-library-stereolab']),
  ('stereo', 'boz-digital-labs', array['mongoose']),
  ('stereo', 'fuse-audio-labs', array['ocelot-upmixer']),
  ('stereo', 'goodhertz', array['midside', 'panpot']),
  ('stereo', 'mastering-the-mix', array['stereovault']),
  ('stereo', 'meldaproduction', array['mautostereofix', 'mcenter', 'mstereogenerator', 'mstereoprocessor', 'mstereospread']),
  ('stereo', 'nugen-audio', array['monofilter', 'stereoizer']),
  ('stereo', 'plugin-alliance', array['bx-stereomaker', 'spatial-creator', 'spread']),
  ('stereo', 'solid-state-logic', array['ssl-fusion-stereo-image']),
  ('stereo', 'soundtoys', array['microshift']),
  ('stereo', 'universal-audio', array['k-stereo-ambience-recovery']),
  ('stereo', 'wa-production', array['dynawide']),
  ('stereo', 'wave-arts', array['panorama']),
  ('stereo', 'waves', array['center', 'ps22-stereo-maker', 's1-stereo-imager']);

update public.plugins p set category = r.category
from recat r
join public.developers d on d.slug = r.dev
where p.developer_id = d.id and p.slug = any (r.slugs);

drop table recat;

insert into public.developers
  (name, slug, website, transferable, fee, who_pays, process, typical_delay, restrictions, source_url, last_verified, no_fee)
values
('Empirical Labs', 'empirical-labs', 'https://www.empiricallabs.com', true,
 '$25 per transfer (iLok fee, nothing goes to Empirical Labs).',
 'Seller',
 'The seller transfers the license to the buyer''s iLok account in iLok License Manager. No approval from Empirical Labs is needed for licenses with 2 activations.',
 null,
 'iLok only allows a transfer once the license has been in the account for 90 days. Older licenses with a single activation (bought before April 2020, or on the Avid Marketplace before May 2020) must be exchanged or transferred by Empirical Labs support, with both activations going to the buyer. NFR licenses can''t be transferred.',
 'https://www.empiricallabs.com/software-policies/',
 '2026-12-27', false),
('Psychic Modulation', 'psychic-modulation', 'https://www.psychicmodulation.com', null, null, null, null, null,
 'Psychic Modulation publishes no license transfer policy. Users report on forums that transfers are accepted but that a second-hand license can''t be upgraded to a newer major version. Ask the developer before buying or selling.',
 null, null, false),
('Excite Audio', 'excite-audio', 'https://www.excite-audio.com', null, null, null,
 'Excite Audio publishes no transfer process on its own site. For a license bought at Plugin Boutique, ask Plugin Boutique support before buying or selling.',
 null,
 'A Plugin Boutique help article, no longer public, said that a license can be transferred only once and then becomes NFR (the buyer can''t resell it), that an order with several products must be transferred as a whole, and that free gifts and discontinued products can''t be transferred.',
 null, null, false),
('510k Arts', '510k-arts', 'https://510k.de', null, null, null, null, null,
 '510k Arts publishes no license transfer policy on its site. Ask 510k Arts, or the store where the license was bought, before buying or selling.',
 null, null, false)
on conflict (slug) do nothing;

insert into public.plugins (developer_id, name, slug, category)
select d.id, v.name, v.slug, v.category
from (values
  ('empirical-labs', 'Arousor', 'arousor', 'compression'),
  ('empirical-labs', 'Arousor LT', 'arousor-lt', 'compression'),
  ('empirical-labs', 'Big FrEQ', 'big-freq', 'eq'),
  ('empirical-labs', 'ParaDyn', 'paradyn', 'eq'),
  ('psychic-modulation', 'Phonec 3', 'phonec-3', 'synths'),
  ('psychic-modulation', 'Phonec 2', 'phonec-2', 'synths'),
  ('psychic-modulation', 'PulseCode', 'pulsecode', 'drums'),
  ('psychic-modulation', 'Electro Expansion for PulseCode', 'electro-expansion-for-pulsecode', 'drums'),
  ('psychic-modulation', 'Brutalist Expansion for PulseCode', 'brutalist-expansion-for-pulsecode', 'drums'),
  ('psychic-modulation', 'EchoMelt 3', 'echomelt-3', 'reverb-delay'),
  ('psychic-modulation', 'VectoMelt 2', 'vectomelt-2', 'modulation'),
  ('psychic-modulation', 'MondoMelt', 'mondomelt', 'multi-effects'),
  ('psychic-modulation', 'BendoBox', 'bendobox', 'multi-effects'),
  ('psychic-modulation', 'Undertow', 'undertow', 'multi-effects'),
  ('excite-audio', 'Dream FX Rack', 'dream-fx-rack', 'multi-effects'),
  ('excite-audio', 'Motion: Fractal', 'motion-fractal', 'multi-effects'),
  ('excite-audio', 'Motion: Dimension', 'motion-dimension', 'reverb-delay'),
  ('excite-audio', 'Motion: Harmonic', 'motion-harmonic', 'saturation'),
  ('excite-audio', 'Lifeline Console', 'lifeline-console', 'channel-strips'),
  ('excite-audio', 'Lifeline Expanse', 'lifeline-expanse', 'multi-effects'),
  ('excite-audio', 'VISION 4X', 'vision-4x', 'utilities'),
  ('excite-audio', 'KSHMR Chain', 'kshmr-chain', 'utilities'),
  ('excite-audio', 'Evolve Dark Matter', 'evolve-dark-matter', 'synths'),
  ('excite-audio', 'Evolve Nest Acoustics', 'evolve-nest-acoustics', 'synths'),
  ('excite-audio', 'Evolve Air', 'evolve-air', 'synths'),
  ('excite-audio', 'Evolve Elastic', 'evolve-elastic', 'synths'),
  ('excite-audio', 'Evolve Velvet', 'evolve-velvet', 'synths'),
  ('excite-audio', 'Evolve Alloy', 'evolve-alloy', 'synths'),
  ('excite-audio', 'Bloom Drum Kits', 'bloom-drum-kits', 'drums'),
  ('excite-audio', 'Bloom Drum Percussion', 'bloom-drum-percussion', 'drums'),
  ('excite-audio', 'Bloom Drum Machine', 'bloom-drum-machine', 'drums'),
  ('excite-audio', 'Bloom Drum Breaks', 'bloom-drum-breaks', 'drums'),
  ('excite-audio', 'Bloom Ensemble Mallets', 'bloom-ensemble-mallets', 'sample-libraries'),
  ('excite-audio', 'Bloom Ensemble Strings', 'bloom-ensemble-strings', 'sample-libraries'),
  ('excite-audio', 'Bloom Synth Analogue', 'bloom-synth-analogue', 'sample-libraries'),
  ('excite-audio', 'Bloom Synth Atmosphere', 'bloom-synth-atmosphere', 'sample-libraries'),
  ('excite-audio', 'Bloom Palette Modular', 'bloom-palette-modular', 'sample-libraries'),
  ('excite-audio', 'Bloom Palette Object', 'bloom-palette-object', 'sample-libraries'),
  ('excite-audio', 'Bloom Mura Masa', 'bloom-mura-masa', 'sample-libraries'),
  ('excite-audio', 'Bloom KSHMR', 'bloom-kshmr', 'sample-libraries'),
  ('excite-audio', 'Bloom Vocal Choir', 'bloom-vocal-choir', 'sample-libraries'),
  ('excite-audio', 'Bloom Vocal Edit', 'bloom-vocal-edit', 'sample-libraries'),
  ('excite-audio', 'Bloom Vocal Aether', 'bloom-vocal-aether', 'sample-libraries'),
  ('excite-audio', 'Bloom Bass Groove', 'bloom-bass-groove', 'sample-libraries'),
  ('excite-audio', 'Bloom Bass Impulse', 'bloom-bass-impulse', 'sample-libraries'),
  ('510k-arts', 'SEQUND', 'seqund', 'utilities'),
  ('510k-arts', 'SEQUND Lite', 'seqund-lite', 'utilities'),
  ('510k-arts', 'PEACH', 'peach', 'utilities'),
  ('510k-arts', 'POLYLLOP', 'polyllop', 'utilities'),
  ('510k-arts', 'PEACH + SEQUND + POLYLLOP Bundle', 'peach-seqund-polyllop-bundle', 'bundles')
) as v(dev, name, slug, category)
join public.developers d on d.slug = v.dev
on conflict (developer_id, slug) do nothing;

update public.developers set last_verified = '2026-12-27' where slug = 'heavyocity';
