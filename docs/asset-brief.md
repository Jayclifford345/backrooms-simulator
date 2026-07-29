# Asset brief — paste this into Claude Design

Everything below is a self-contained prompt. It can be run in one go, or one section
at a time (each numbered asset set is independent). Section 1 is by far the highest
value; sections 5 and 6 need code changes to land, and that is flagged.

---

## THE PROMPT

You are designing assets for **Backrooms Simulator**, an always-running spectator
simulation. Ten named people are lost in the Backrooms and trying to descend from
Level 0 to Level 10. A viewer watches them as dots on a 2D top-down map, clicks one to
read their file, and switches between eleven levels each with its own palette. The
framing is an in-fiction "M.E.G. Archive observation feed" — an institutional
surveillance terminal, not a game HUD.

Repo: https://github.com/Jayclifford345/backrooms-simulator

### Hard constraints. Assets that break these cannot be used.

**1. Everything renders TINY.** Entity marks are drawn at a radius of 5–7 *screen
pixels*. Wanderer dots at 5.5. The map zooms between 0.35× and 2.6×. A detailed
illustration is wasted here — what is needed is a silhouette that is unambiguous at
**12×12 px**. Design at 14×14 and check by shrinking, not by zooming in.

**2. Everything sits UNDER a darkness composite.** Actors are drawn *before* a fog
sheet is composited over the map, so every mark gets darkened and tinted by the level
it is on. Each asset must stay readable against both extremes:
- Level 4 "Abandoned Office" — near-white, `#E8E4D8` walls on `#C9C2AE` floor
- Level 6 "Lights Out" — pure black, `#0A0A0C` on `#050506`, lit only by a 58px unstable radius

This means: **solid silhouettes, no thin outlines, no interior detail below ~2px, no
reliance on a light or dark background.**

**3. Shape is the PRIMARY channel. Colour is secondary.** This is a hard
accessibility rule, and it is also the pedagogy — after ten minutes a viewer should
know a particular silhouette means "Hound" without consulting the legend. Two entities
must never be distinguishable by colour alone.

**4. Single colour per mark.** Each asset is filled with one assigned hex (listed
below). No gradients, no multi-tone shading, no strokes in a second colour. One
exception is permitted: a single knocked-out negative-space detail, as the existing
`eye` glyph does with its pupil.

**5. Use the existing palettes.** Do not invent colours. The eleven level palettes and
the entity/faction colours are listed below and are already load-bearing in code.

### Aesthetic do-not list (established, non-negotiable)

- No neon cyan or magenta. No cyberpunk palette. The only saturated colours on screen
  come from the canon level palettes and the entity marks.
- No glassmorphism, no glowing drop shadows, no gradient borders, no emoji.
- Border radius maximum 2px anywhere in chrome.
- No horror-genre tropes: no dripping blood, no scratchy "scary" fonts, no skulls
  used decoratively. The horror is a sanity bar dropping while a red shape closes in
  the dark. Restraint is the aesthetic.
- No full-page CRT, scanline or chromatic-aberration effects. (Scanlines exist on the
  map canvas only, at ≤4% alpha, on the two levels with a failing electrical system.)
- Type is IBM Plex Mono for all chrome; a system serif for lore prose only. Do not
  introduce a third family.

---

## 1. Entity marks — 21 distinct silhouettes  ⭐ HIGHEST VALUE

**The problem to solve.** There are 21 entities but only 9 shapes, so five entities are
currently *identical stars* and four are *identical circles*, distinguished only by
colour. That breaks constraint 3 outright.

**The ask: one distinct silhouette per entity — 21 total.** Each must:
- be unambiguous at 12×12 px against both white and black
- still telegraph its **behaviour class** at a glance, so a viewer can read intent
  without knowing the specific creature

The behaviour classes and the visual logic they should carry:

| Class | Should read as | Entities |
|---|---|---|
| `chaser` | pointed, directional, committed | Hounds, Wretches, Crawlers |
| `ambusher` | compact, coiled, low | Clumps, Dullers, The Mangled, Soil Worms, The Thing On Level 7, Tiny |
| `stalker` | open, watching, keeping distance | Smilers, The Neighborhood Watch |
| `swarmer` | many small bodies, not one | Deathmoths |
| `mimic` | regular, almost-correct, uncanny | Skin-Stealers, Partygoers |
| `lurer` | static, framed, inviting | The Windows, Wranglers |
| `passive` | rounded, soft, least alarming | Facelings, Death Rats, Warning Kites, The Observer |

Keep a family resemblance *within* a class — a viewer should be able to tell "something
is hunting me" from an unfamiliar mark — while keeping each entity individually
identifiable.

The full roster, with its assigned colour, class, hostility (0–10) and speed:

| Designation | Name | Colour | Class | Host. | Speed |
|---|---|---|---|---|---|
| Entity 8 | Hounds | `#D7263D` | chaser | 8 | fast |
| Entity 15 | Wretches | `#8E3B46` | chaser | 7 | medium |
| Entity 17 | Crawlers | `#E0E0E0` | chaser | 9 | slow |
| Entity 7 | Jerry | `#3EC6E0` | chaser | 6 | fast |
| Entity 5 | Clumps | `#B5541A` | ambusher | 9 | very fast |
| Entity 6 | Dullers | `#9CA3AF` | ambusher | 5 | very fast |
| — | The Mangled | `#6B2737` | ambusher | 9 | fast |
| — | Soil Worms | `#A0522D` | ambusher | 2 | slow |
| — | The Thing On Level 7 | `#2A5D5A` | ambusher | 9 | fast |
| — | Tiny | `#7FB3A8` | ambusher | 8 | medium |
| Entity 3 | Smilers | `#FFD23F` | stalker | 5 | medium |
| — | The Neighborhood Watch | `#F0E68C` | stalker | 9 | slow |
| Entity 4 | Deathmoths | `#9A7FB5` | swarmer | 7 | fast |
| Entity 10 | Skin-Stealers | `#C4A32B` | mimic | 6 | medium |
| Entity 67 | Partygoers | `#FF3EA5` | mimic | 10 | slow |
| Entity 2 | The Windows | `#4A6FA5` | lurer | 7 | static |
| Entity 75 | Wranglers | `#1F6F4A` | lurer | 7 | fast |
| Entity 9 | Facelings | `#E8B999` | passive | 2 | slow |
| Entity 24 | Death Rats | `#7A4B2A` | passive | 3 | medium |
| — | Warning Kites | `#8FB8C8` | passive | 1 | slow |
| — | The Observer | `#B0A8C0` | passive | 4 | slow |

Brief notes on what each actually is, so the silhouette can be apt rather than
arbitrary (all paraphrased from the Backrooms Wiki, CC BY-SA 3.0):

- **Hounds** — gaunt, black-haired, move on all fours, far too much mouth. Countered by holding eye contact; running is fatal.
- **Wretches** — people, formerly. Deprivation transformed them. Enormous strength, pack hivemind.
- **Crawlers** — a white fungus that takes a host over in five stages; by the last they have severed themselves at the waist and move on their hands.
- **Jerry** — a small blue-and-white parrot. Genuinely. Chases anyone it has not been introduced to.
- **Clumps** — a bundle of human limbs with eyes and ears set into it, buried until something walks close, then very fast.
- **Dullers** — tall, grey, faceless, long-armed. Reaches *through* a wall from the corridor next door.
- **The Mangled** — spawned by fog. No account exists from anyone who survived one.
- **Soil Worms** — packed a metre below wheat; only a threat if you dig.
- **The Thing On Level 7** — hunts by sound in an ocean with no far side. Recoils from bright light.
- **Tiny** — territorial, acute hearing, confined to the lit upper water. Counter is total silence.
- **Smilers** — invisible but for glowing eyes and a great deal of teeth. Attacks only if you panic.
- **The Neighborhood Watch** — enormous floating eyes patrolling suburban streets with a disintegration beam.
- **Deathmoths** — coordinated female swarms that strip flesh; drawn to bright light.
- **Skin-Stealers** — tall, pale, sucker-covered; wears a person's skin for about a day.
- **Partygoers** — leathery, a smile carved into the face, noodle arms with mouths. Slow and short-sighted.
- **The Windows** — a window in an interior wall showing a view that is almost right, and someone almost familiar.
- **Wranglers** — enormous serpents, translucent skin, a face too close to human. Hypnotic movement.
- **Facelings** — human-shaped, entirely without a face, going through the motions of ordinary life.
- **Death Rats** — dark-furred, horned, smarter than a rat should be. Hunts other entities, not you.
- **Warning Kites** — harmless, and on your side: their behaviour changes when something dangerous is near.
- **The Observer** — watches from a distance and never closes it.

**Deliverable format — this matters for integration.** For each entity, an **SVG path
string** in a `viewBox="-7 -7 14 14"` coordinate space, centred on the origin, designed
to be filled with `currentColor`. Give it to me as a plain list I can paste:

```
hounds:     M 0 -5 L 4.6 3.6 L -4.6 3.6 Z
smilers:    M -5 0 A 5 5 0 0 1 5 0
...
```

Use these exact ids: `hounds, smilers, facelings, clumps, skin-stealers, deathmoths,
death-rats, wretches, dullers, partygoers, windows, crawlers, wranglers, jerry,
the-thing-l7, tiny, neighborhood-watch, the-mangled, the-observer, warning-kites,
soil-worms`.

Path strings drop straight into the existing `glyphSvgPath()` and can be handed to
`new Path2D()` for the canvas, so one string per entity serves both the map and the
legend with no divergence.

---

## 2. Item icons — 10 marks

Inventory currently renders as text with a `▫` bullet. These appear at **12×12 px** in
a list, single colour, inheriting `--ui-dim`. Same silhouette discipline as above.

| id | Name | What it is |
|---|---|---|
| `almond-water` | Almond Water | A metal thermos. Food and water both, and the closest thing to currency. |
| `firesalt` | Firesalt | Volatile crystal that detonates on impact. Pressed into ingots. |
| `smiler-repellent` | Smiler Repellent | An unlabelled bottle whose contents do not quite settle. |
| `deathmoth-repellent` | Deathmoth Repellent | Acrid, oily, best kept sealed. |
| `clumpshot` | Clumpshot | Shotgun shells built to detonate *inside* a Clump. |
| `royal-rations` | Royal Rations | A translucent gelatinous luxury. Euphoric and fiercely addictive. |
| `liquid-pain` | Liquid Pain | **Visually identical to Almond Water.** Kills you. Only a faint red cast against a light. |
| `wall-mask` | Wall Mask | A lacquered theatrical mask, bolted at the temples. Compels the wearer toward violence. |
| `flashlight` | Flashlight | Ordinary torch. Battery dies. |
| `sunflower-seeds` | Sunflower Seeds | A paper twist of seeds. Tames the parrot. |

**Design note worth honouring:** `almond-water` and `liquid-pain` should be
*deliberately near-identical*, differing only by something a viewer has to look for.
That is the canon reading and it is mechanically true in the sim — a thirsty wanderer
drinks the wrong bottle.

Same deliverable: SVG path strings, `viewBox="-7 -7 14 14"`, `currentColor`.

---

## 3. Faction marks — 5 insignia

Institutional, stencilled, like something spray-stamped on a crate or a bulkhead. They
appear at **10–14 px** beside a wanderer's name, and once larger (~32 px) in the
subject file. Single colour.

| id | Abbrev | Name | Colour | Character |
|---|---|---|---|---|
| `meg` | M.E.G. | Major Explorer Group | `#2E7D32` | Militaristic, methodical, the largest and most welcoming. Maps levels, runs fortified bases. |
| `bntg` | B.N.T.G. | Backrooms Nonaligned Trade Group | `#B8860B` | Merchants. Neutrality enforced with hired muscle. Commerce outlasts ideology. |
| `argos` | Argos | The Eyes of Argos | `#37474F` | Vigilantes hunting people who prey on survivors. Patrol divisions. Relentless. |
| `jerry` | Followers | The Followers of Jerry | `#4A148C` | A cult grown up around a blue parrot. Cheerful doctrine, persistent recruitment. |
| `ariane` | Ariane | Ariane Circle | `#1565C0` | Technocratic medics. Treat the wounded first, argue about doctrine after. |

Deliverable: standalone SVG files, square, `viewBox="0 0 32 32"`, `currentColor`.

---

## 4. Archetype portraits — 10

These are the **one place detail is welcome**, because they render at 40–56 px in the
subject file, not on the map. Still single-colour or two-tone at most, still no
gradients — think a stencilled ID-badge photo or a woodcut, not a rendered character.
Anonymous: a silhouette or an obscured face, never a specific likeness. These are
missing people, and the archive would not have good photographs.

| id | Name | Faction | Who they are |
|---|---|---|---|
| `rookie` | Rookie | independent | Arrived this week. Has not learned which sounds matter. Explores far too eagerly. |
| `meg-regular` | M.E.G. Regular | meg | Trained and equipped. Works a level methodically. Will stand and fight. |
| `scavenger` | Scavenger | independent | Survives by finding things and not being found. Carries more kit than anyone. |
| `trader` | Trader | bntg | Moves goods between outposts. In no hurry to descend. Lingers at camps. |
| `medic` | Medic | ariane | Keeps others alive, unnervingly calm about it. Last to give up on someone. |
| `hermit` | Hermit | independent | Down here long enough to have opinions about the wallpaper. Avoids people entirely. |
| `cultist` | Follower | jerry | Believes something is listening. Approaches what should be avoided. |
| `veteran` | Veteran | meg | Years deep. Competent at everything except being alright. Very little composure left. |
| `vigilante` | Vigilante | argos | Came hunting a person, stayed to hunt whatever turned up. Fights when fleeing is smarter. |
| `documentarian` | Documentarian | independent | Recording all of it. Writes things down instead of running. |

Deliverable: SVG, `viewBox="0 0 64 64"`, transparent background, one or two flat tones
that work on the `#15181A` panel.

> Integration note: needs a small UI change to add the slot. Worth it.

---

## 5. Wall and surface patterns — 6 tileable fills

⚠️ **Read this before designing.** The map is **not** hand-authored and cannot be. Terrain
is generated procedurally per 512×512 chunk from a seed, so there is no map image to
improve. What *can* be improved is the surface texture painted into each cell, which is
currently a handful of canvas strokes.

So: **seamlessly tileable patterns**, designed at **16×16 px** (one cell), single
colour at low alpha over the level's wall colour.

| id | Level | Should read as |
|---|---|---|
| `wallpaperStripe` | 0 Threshold | Mono-yellow wallpaper. Damp. Vertical stripe. The single most iconic surface in the whole mythos — get this one right. |
| `damask` | 5 Terror Hotel | 1930s hotel wallpaper. Ornate repeating motif, mahogany and tarnished gold. |
| `cubicleGrid` | 4 Abandoned Office | Grey fabric partition panels. Corporate, flat, joyless. |
| `brick` | 3 Electrical Station | Red-brown brick, offset courses. |
| `siding` | 9 The Suburbs | White weatherboard. Horizontal lap. |
| `hedge` | 10 Bumper Crop | Mottled hedgerow, broken and organic, not a clean edge. |

Deliverable: for each, an SVG `<pattern>` definition **or** a short list of primitive
draw operations (rects, lines, ellipses with coordinates in a 0–16 space). Both are
integrable; the primitive list is easier to drop into the existing tile baker.

Level palettes for reference — use the `wall` and `stain` values:

| Level | accent | floor | wall | light |
|---|---|---|---|---|
| 0 Threshold | `#D8C878` | `#8A7A3D` | `#C9B458` | `#F5E7A0` |
| 1 Habitable Zone | `#B8B8AC` | `#5C5C52` | `#4A4A48` | `#D9C98A` |
| 2 Abandoned Utility Halls | `#C9A227` | `#3F3F3C` | `#4A4A48` | `#C9A227` |
| 3 Electrical Station | `#D4C483` | `#4D4D4D` | `#8A3324` | `#D4C483` |
| 4 Abandoned Office | `#F2E9B8` | `#C9C2AE` | `#E8E4D8` | `#F2E9B8` |
| 5 Terror Hotel | `#B8860B` | `#3B2412` | `#6B2E26` | `#F2C879` |
| 6 Lights Out | `#3A4A52` | `#050506` | `#0A0A0C` | `#3A4A52` |
| 7 Thalassophobia | `#D8E4E8` | `#0A1A2E` | `#8A8A82` | `#D8E4E8` |
| 8 Cave Systems | `#A3122B` | `#1C1A17` | `#2B2A2F` | `#1FA9B0` |
| 9 The Suburbs | `#D9A441` | `#1A1A1A` | `#EDEAE0` | `#D9A441` |
| 10 Bumper Crop | `#D8D4C0` | `#C9A94C` | `#2F4029` | `#D8D4C0` |

---

## 6. Wordmark, favicon and state icons

**Wordmark** — the header currently reads `▚ M.E.G. ARCHIVE TERMINAL` in IBM Plex Mono.
A small mark to replace the `▚`: institutional, stencilled, reads at 16 px. Think
archive stamp or department seal, not a logo.

**Favicon** — there is none. 32×32 and 16×16, must be recognisable in a tab strip.

**State icons** — 12 marks showing what a person is doing, drawn at **9 px** above their
dot. Currently unicode characters, which are inconsistent across platforms. Replace
with paths: `exploring` (moving), `resting`, `scavenging` (searching), `fleeing`,
`hiding`, `fighting`, `lingering` (at a camp), `incapacitated`, `transforming`,
`transiting`, `uncharted` (off-map, no contact), `dead`.

Nine pixels is extremely small. Two or three strokes maximum each.

Deliverable: SVG paths, `viewBox="-6 -6 12 12"`, `currentColor`.

---

## Priority, if you only do some

1. **Section 1** — the entity marks. Fixes a real accessibility defect and is the most
   visible thing on screen.
2. **Section 2** — item icons. Small, drops in with no code change.
3. **Section 5** — wall patterns. Biggest change to how the map *feels*.
4. Sections 3, 6 — quick wins.
5. Section 4 — portraits. Highest polish, needs a UI slot built.

## Attribution

The Backrooms is collaborative fiction licensed CC BY-SA 3.0. All the descriptive text
above is original paraphrase, not copied from the wiki. Assets derived from these
descriptions should be original work in the same spirit — do not reproduce specific
fan artwork, and do not imitate the Kane Pixels films' framing or shot design. Source:
http://backrooms-wiki.wikidot.com/
