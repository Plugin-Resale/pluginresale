---
title: "Grégoire Chauvot on the Atmos Tree, recording cities in 7.0.2 and building an immersive sound library"
description: Film sound editor Grégoire Chauvot talks about the Atmos Tree, the nine-microphone 7.0.2 array he designed with Mélia Roger and Antoine Martin for HAL Audio, recording Urban Atmos in Paris and Zurich, the editing work behind a sound library, and the tools he can't do without: HAL Cut-it 2, Soundminer and iZotope RX.
date: 2026-12-26
image: /blog/gregoire-chauvot-interview/lyon-opera.jpg
focus: 50% 62%
---

Grégoire Chauvot is a French field-recordist and sound editor for film and series, trained at La Fémis. With sound artist Mélia Roger and HAL developer Antoine Martin, he designed the Atmos Tree, a nine-microphone array built to record ambiences natively in 7.0.2, the Dolby Atmos bed format used in cinema. The tree was developed for HAL Audio, the software and sound library brand of the Paris post-production company Polyson, and recorded its immersive libraries: Urban Atmos, Forest Atmos and Public Spaces Atmos.

We talked about how a two-week internship got him into film sound, the umbrella that came before the tree, the design choices behind the rig, what a recording day looks like with nine microphones on a pole, the editing work behind a library, the tools he can't work without, and his advice for anyone who wants to start field recording.

<figure>
  <img src="/blog/gregoire-chauvot-interview/lyon-opera.jpg" alt="The second Atmos Tree, a microphone array with furry windshields on a tripod, set up on the square in front of the Lyon opera house under a blue sky" width="725" height="1280">
  <figcaption>The Atmos Tree V2 in front of the Lyon opera house. Photo: Antoine Martin.</figcaption>
</figure>

## Background

### How did you get into sound in the first place, and what led you to La Fémis?

Like a lot of my colleagues, I got into sound through music. During high school, I was thinking about becoming a live sound engineer because I was spending all my time playing in my teenage rock band. I then had the opportunity to do a two-week internship at a sound post-production house run by an old friend of my mother's, whom she had known since high school. It was actually very far from the music world, but since it was also called "sound engineering", I decided to have a look. That's how I discovered sound design, sound editing and sound mixing for film, and I was instantly hooked by how fun and creative it was. I then decided that was what I wanted to do.

While my parents were really supportive, pursuing a career in cinema when nobody in my family was working in that field was a little daunting. That's why I wanted to give myself the best possible odds by studying at the most "prestigious" (and free) school France had to offer. Louis Lumière and La Fémis were both on my radar, and I was accepted at the latter after spending two years studying sound engineering in a more technical way (BTS) to prepare for the entrance exams.

### You work as a sound editor on films and series, and you've also directed a short, Turbine. How do those two sides of your work feed each other?

Turbine is actually a student film. The graduation project at La Fémis consists of a dissertation and a practical project to illustrate it (which could be sound, an installation, a film, etc.). I worked on how reducing dialogue in a script could influence the soundtrack, but most importantly, the directing.

That small directing experience has helped me a lot in understanding the challenges directors face and in identifying more quickly what is important in a scene. It helped me focus on serving the film as a whole, rather than just focusing on the sound. On the other hand, directing a film while working as a sound editor was really fun, as I could orchestrate everything around sound ideas or textures I liked. There is absolutely no dialogue in the film, nor any score, so everything had to come from the actors' body language, sound effects and camera shots and angles.

### How did you and Mélia start working together, and how did the collaboration with HAL come about?

Mélia Roger and I started working together because of a mutual interest in wildlife and sound exploration. We started building our own hydrophones (nothing fancy, just coated piezos, but they were ours!) and combining our gear to record multichannel audio and explore a lot of different biotopes. That's how the Lombrella was born (five Lom Usi Pro microphones on an umbrella), which later led to the Atmos Tree.

<figure>
  <img src="/blog/gregoire-chauvot-interview/lombrella.jpg" alt="A red umbrella fitted with small microphones on its tips, set up on a tripod in a snowy forest" width="1600" height="1600" loading="lazy">
  <figcaption>The Lombrella, five Lom Usi Pro microphones on an umbrella, the rig that came before the Atmos Tree.</figcaption>
</figure>

At that time, a good friend of ours, the brilliant Antoine Martin, had started working with HAL to develop plugins that directly addressed the needs of HAL's mixers and editors. Alongside the plugins, he also wanted to start producing sound libraries, and we suggested the idea of a 7.0.2 library.

## The Atmos Tree

### Where did the idea of a spaced array built around the 7.0.2 format come from? What was missing from the existing immersive recording techniques?

It comes from the idea that, to our ears and based on our experience, multichannel recordings sound more natural and convincing when you have one source per speaker, with every source linked to the others (recorded at the same time) and with time differences between them.

In France, at least, we were already very used to LCR and 5.0 recordings. Since streaming platforms were asking for more and more Dolby Atmos content, we thought: why not produce 7.0.2 ambiences that could provide a solid foundation for sound editors to build their scenes around, and that they could edit much faster than by combining different bits of stereo recordings in the space?

For that kind of format, the only other option is ambisonics, which is very convenient in many ways, but requires more post-production work before the recording can be used in a scene. This also leaves room for a lot of potential mistakes (how was the mic angled? Was it A-format or B-format? What kind of B-format? etc.).

I should mention that HAL and we mostly work for cinema. This means linear media with standardised playback systems. So we don't really take advantage of the format flexibility, POV options, etc. that ambisonics can offer. Moreover, unless you record in very high-order ambisonics, it tends to sound really boxy when decoded in a 7.0.2 environment and doesn't convey the feeling of space as well as we would like. Finally, at the time, only 1OA or 2OA (first- or second-order ambisonics) seemed technically convenient for field recording, but the microphones available were built around rather cheap and noisy capsules.

### Can you walk us through the rig itself? Nine Sennheiser MKH 8040s into a Sound Devices Scorpio: what were the key design choices?

The 8040 rig is actually the second tree we built. We first started with a 7.0.4 rig based on eleven MKH 8020s. That first tree was based on an equidistant array (a sphere), with a four-channel height layer (since it was the Home Atmos format).

We wanted it to be as quick and easy to deploy as possible, while keeping it reasonably compact and easy to carry.

<figure>
  <img src="/blog/gregoire-chauvot-interview/first-tree.jpg" alt="A microphone tree with arms wrapped in teal tape and furry windshields on each microphone, standing in an office during a test" width="1100" height="1467" loading="lazy">
  <figcaption>The first tree (V1), during its first test.</figcaption>
</figure>

We drew inspiration from umbrellas to design a rig that would allow us to set up all the mics at the same time (at least on the lower level), with each arm arranged around a central aluminium "pole". For that first tree, the designer we worked with (Aurélien Veyrat) came up with the idea of using hiking poles for the arms. It was a smart idea, as they were already manufactured, cheap, lightweight and adjustable.

For transport, we had to split the rig in two. So, once the seven lower mics were set up, we would add the height mics on top. Efficiency being our mantra, all eleven channels were transmitted to the recorder (at the time, actually two synchronised MixPre-10s) through a single cable using a massive Harting connector. This meant we only had two connections to make during installation: one between the top and bottom sections, using a circular 12-pin connector (if I remember well), and then the main cable to the MixPres, since all the mics and MixPre inputs remained plugged in all the time.

<figure>
  <img src="/blog/gregoire-chauvot-interview/cable.jpg" alt="Coiled multicore cables ending in XLR connectors and large rectangular Harting connectors on a wooden table" width="1100" height="1956" loading="lazy">
  <figcaption>The multicore cables and their Harting connectors.</figcaption>
</figure>

Regarding the dimensions, we worked empirically, combining our own impressions with Michael Williams' research and experimenting with different microphone spacings. We did a lot of listening sessions, gathering HAL's artists such as Nicolas Becker and Cyril Holtz to benefit from their feedback and define the right setup.

Although that omni tree was really nice, we agreed that a more "cinematographic" rig would be more adapted to our needs. So we designed a second tree using cardioids to emphasise localisation (which also allowed us to reduce mic spacing) and adopting a more rectangular layout, closer to what a cinema speaker system looks like.

Moreover, in the end, the 8040s sounded more natural than the 8020s, which produced a massive amount of bass when you combined eleven of those mics. We also dropped two channels from the height layer, as the Dolby Atmos bed format for cinema remains 7.0.2.

For that second tree, we reduced the amount of material to a minimum to avoid weak points or noise being transmitted by connected parts coming loose over time. So, in the final rig, there isn't much room for adjusting microphone placement, but we were happy with how it sounded as it was.

### What was the hardest part to get right while developing it?

We knew it was a rig we would use outdoors while hiking, but that we couldn't simply carry it on our shoulders while looking for a good location. We would have to set it up, pack it away, set it up again, pack it away again, and so on throughout the day. The hardest part was probably finding the right balance between sound quality, robustness, ease of use and portability.

<figure>
  <img src="/blog/gregoire-chauvot-interview/packed.jpg" alt="Two hiking backpacks with microphone windshields sticking out of the top, next to recording bags, against a metal door" width="1100" height="1467" loading="lazy">
  <figcaption>The rig packed for the road.</figcaption>
</figure>

### Nine microphones on a tree isn't exactly discreet. What does a typical recording day look like with it?

It's actually the very embodiment of discrete! ;)

Jokes aside, it depends on what and where we record. We were actually surprised by how, most of the time, nobody seemed to care about that big, weird-looking thing.

But usually, a recording day starts before the actual day, with scouting and planning, whether in the field or online. If needed, we ask for special authorisations to access specific places. Then reality meets expectations on the actual day, so we end up walking around and improvising a lot, no matter how much we planned beforehand.

<figure>
  <img src="/blog/gregoire-chauvot-interview/first-tree-melia.jpg" alt="The first microphone tree set up in the middle of a tree-lined path covered in autumn leaves, with Mélia Roger in an orange high-visibility vest crouching next to the recording bags" width="1600" height="900" loading="lazy">
  <figcaption>The first tree (V1), with Mélia Roger.</figcaption>
</figure>

The tricky thing, compared to smaller systems, is that you can't produce many different variations within a limited area, since it's a kind of "omniscient" way of recording (and it's particularly true when chasing city rumbles). To get variations, we have to record in places that sound very different from one another.

## Urban Atmos

### How did you pick the locations, and what makes a city spot worth recording in 7.0.2?

We mostly aimed for cities and neighbourhoods that could be used in sound editing for different countries without feeling too specific to one particular place. We picked locations to cover various scenarios: open, expansive rooftops, busy city centres, highways, etc.

Any large space with sound events evenly distributed throughout it is worth recording in 7.0.2. Listening back on the mixing stage, we also found that even when there isn't much happening above the rig, the height layer could be useful to enhance the immersive feeling while keeping the focus on the screen. A bit like a "centre surround".

### Cities are noisy and unpredictable. How do you deal with passers-by, traffic and everything you don't want in a take?

We spend a lot of time choosing our spots. We try to avoid most unwanted events through microphone placement, and we listen to each pair separately (L/R, Ls/Rs, Lss/Rss, etc.) to make sure we're recording something balanced.

<figure>
  <img src="/blog/gregoire-chauvot-interview/crossroads.jpg" alt="The microphone tree on a tripod in the middle of an empty city crossroads, between apartment buildings and autumn trees" width="1600" height="1600" loading="lazy">
  <figcaption>The Atmos Tree V1 recording at a crossroads.</figcaption>
</figure>

Eventually, we sometimes wear fluorescent vests to look like people doing technical work, which helps explain that weird rig. But since we can't control everything in the field, anything we don't want in the final sound is carefully edited out in post-production. We record for quite long periods to ensure we have interesting and sufficiently long takes after the editing process.

<figure>
  <img src="/blog/gregoire-chauvot-interview/la-defense.jpg" alt="The microphone tree on the esplanade of La Défense, with the Grande Arche and office towers in the background and a person in a yellow high-visibility vest nearby" width="1100" height="1956" loading="lazy">
  <figcaption>The Atmos Tree V1 at La Défense, with the Grande Arche in the background.</figcaption>
</figure>

### What happens once you're back from the field? Tell us about the editing work: selecting, cleaning, making the files loopable, the metadata...

Most of the editing and metadata work was done by Rodrigo Sacic (who is in charge of the in-house sound library at Polyson, Paris, as well as developing the new commercial library), who did wonders.

Once we're back from the field, a tedious editing process begins. We start by curating the library, choosing and sorting the interesting takes to maintain an overall view of the collection. We try to avoid redundancy while building a coherent library, all following a pre-established and more or less comprehensive road map of the library.

Then, as mentioned earlier, we edit out every unwanted event (either manually or using [iZotope RX](/developers/izotope)) and master every file to make it "drag-and-drop ready". For that, we mostly use EQ and clip gain to balance the different channels, aiming for a more cinematic feel, with a slight emphasis on the LCR.

Using [Soundminer](/developers/soundminer), Rodrigo went really deep into the metadata process, making full use of the "Open-tier" field, which allows for more detailed file categorisation and makes navigating the library really intuitive.

Some of the more static and uneventful files are also loopable, which I think is useful for people working in non-linear media, such as video games.

### Is there one recording in Urban Atmos you're especially proud of? What's the story behind it?

To me, there is no recording that stands out especially more than another. But I did feel some pride when I realised, while editing, that most of my needs when it comes to finding a base city layer could be covered by this library.

Some of the most useful recordings, though, took us to amazing rooftops with incredible views over Paris or Zurich.

<figure>
  <img src="/blog/gregoire-chauvot-interview/paris-rooftop.jpg" alt="The Atmos Tree, a microphone array on a central pole with arms and furry windshields, set up on a rooftop overlooking Paris" width="1600" height="1200" loading="lazy">
  <figcaption>The Atmos Tree V1 on a Paris rooftop.</figcaption>
</figure>

<figure>
  <img src="/blog/gregoire-chauvot-interview/zurich-rooftop.jpg" alt="The microphone tree on a lit rooftop terrace at dusk, with the lights of Zurich and the hills behind it" width="1600" height="1200" loading="lazy">
  <figcaption>The Atmos Tree V1 on a rooftop in Zurich at dusk.</figcaption>
</figure>

### Since then you've recorded Forest Atmos and Public Spaces Atmos with the same rig. How has your way of using the Atmos Tree evolved from one library to the next?

I personally try more "engaging" rig placements more often now, taking the risk of having noticeable events in the surround channels and producing really eventful takes. Sometimes it works wonders; sometimes it's way too much for our cinema needs. But I like trying to record with a stronger intention whenever possible.

The tree is also regularly booked to record sounds for specific films while they're being shot. This gives us the opportunity to record custom sounds directly related to the director's intentions, allowing for more narrative-driven recordings than library sounds, which are supposed to work in a wide variety of films that haven't even been shot yet.

<figure>
  <img src="/blog/gregoire-chauvot-interview/on-set.jpg" alt="A microphone tree standing behind the audience and the crew on a film set, in an old theatre with a singer on stage" width="1600" height="900" loading="lazy">
  <figcaption>The Atmos Tree on a film set.</figcaption>
</figure>

<figure>
  <img src="/blog/gregoire-chauvot-interview/forest.jpg" alt="The second Atmos Tree, with grey windshields on its microphones, set up on a path in a misty green forest" width="784" height="915" loading="lazy">
  <figcaption>The Atmos Tree V2 in the forest.</figcaption>
</figure>

## Plugins and advice

### Which plugins could you not work without as a sound editor?

Not really plugins, but before the editing even starts I now systematically throw everything in [HAL Cut-it 2](https://www.hal-audio.com/product/cut-it-2/) to easily obtain every cut and marker that I need. It now even helps to conform the audio mix down to the original multitrack recorded on set.

After that, I couldn't work without [Soundminer](/developers/soundminer) and [iZotope RX](/developers/izotope). Anything else, I think I could manage without. That being said, I mostly work in cinema, on rather naturalistic films. It might be trickier when working on more stylised productions.

### Any plugins you bought and ended up never really using?

I'm not a big plugin consumer, so I end up using pretty much everything I buy. One that comes to mind is [Brusfri](/developers/klevgrand/brusfri) (a denoising plugin). It works well, but I'm so used to RX and its different tools that I rarely think of using something else, or need to.

I could also mention some instruments such as [Derailer](https://physicalaudio.co.uk/products/derailer/) (Physical Audio). It is actually quite rare that I need that kind of plugin, so I end up forgetting I have them. On top of that, its licensing system isn't convenient at all for editors moving all the time from one studio to another.

### What advice would you give someone who wants to get into field recording or immersive audio today?

From what I see, the biggest barrier people set for themselves before starting field recording is thinking they don't have good enough gear to record usable material, or that what they have is a limitation to do better recordings. Nowadays, there are countless affordable and lightweight options for getting started, in stereo and beyond. Some of my favourite recordings were made with a simple Sony PCM-M10.

Good-quality recordings and immersion come first and foremost from listening and microphone placement. So grab something that can record and go out!

### Where can people follow you and hear your work?

- Instagram: [@gregoirechauvot](https://www.instagram.com/gregoirechauvot/)
- SoundCloud: [gchauvot](https://soundcloud.com/gchauvot)
- His film and series credits on [IMDb](https://www.imdb.com/name/nm7502297/)
- The Atmos Tree libraries (Urban Atmos, Forest Atmos, Public Spaces Atmos) on [HAL Audio](https://www.hal-audio.com/sound-libraries)

---

## Grégoire's tools, second-hand

A sound editor who uses almost everything he buys is rare: most of us have at least one license sitting on a hard drive, like the ones Grégoire ends up forgetting he has. Here is what the developers say about reselling the tools he mentions:

- **[Soundminer](/developers/soundminer)**: transferable for a $25 fee. The seller buys the General License Transfer on the Soundminer store and writes in the order comment field that the license changes owner, with the buyer's name, email and iLok User ID, then Soundminer moves the license to the buyer. [Soundminer transfer rules](/developers/soundminer).
- **iZotope RX ([RX 12 Standard](/developers/izotope/rx-12-standard), [RX 12 Advanced](/developers/izotope/rx-12-advanced), [RX Post Production Suite 9](/developers/izotope/rx-post-production-suite-9))**: free, plus the $25 iLok fee if the product was activated with iLok. The original owner contacts iZotope Account Support to request the transfer. Only full, purchased licenses: time-limited, educational, NFR and retail or hardware-bundled licenses aren't eligible, and a product can only be transferred once. [iZotope transfer rules](/developers/izotope).
- **Klevgrand [Brusfri](/developers/klevgrand/brusfri)**: not transferable. Klevgrand accounts and licenses are personal and can't be transferred to a third party, except in rare cases decided by Klevgrand itself. [Klevgrand transfer rules](/developers/klevgrand).
- **HAL Cut-it 2**: not transferable. [HAL's EULA](https://www.hal-audio.com/wp-content/uploads/2025/02/HAL-EULA.pdf) grants a non-transferable right to use the product.
- **Physical Audio Derailer**: not transferable. [Physical Audio's FAQ](https://physicalaudio.co.uk/faq/) states that its licences are non-transferable.

Looking for one of them? Search for it on [Browse](/browse) and set an alert: we'll email you as soon as someone lists it. And if you have licenses you never use, you can list them for free on the [Sell page](/sell).

*Photos courtesy of Grégoire Chauvot. Atmos Tree V2 in Lyon: photo by Antoine Martin.*
