/**
 * Dot, glyph, icon and figure artwork.
 *
 * SHAPE IS THE PRIMARY CHANNEL, colour is secondary. That is what makes the map
 * legible to a colourblind viewer, and it is also the pedagogy: after ten minutes
 * watching, a viewer knows a silhouette means Hound without ever reading the legend.
 * There is one mark per entity for exactly that reason — a pool of shared shapes meant
 * five entities were the same star, separable only by colour, which is the failure
 * this file exists to prevent.
 *
 * Every map/legend/inventory mark lives in viewBox="-7 -7 14 14", centred on the
 * origin, filled with a single colour and `fill-rule="evenodd"`. Four marks knock a
 * detail out of negative space (clumps' eyes, partygoers' smile, the watch's pupil,
 * the windows' pane); none of the rest have overlapping subpaths, so one fill rule is
 * safe for the whole set.
 *
 * Two constraints every path here was drawn to, worth reading before editing one:
 *
 *   TINY. Marks are drawn at r = 5-7 *screen* pixels and the map zooms 0.35x-2.6x.
 *   These were designed at 14x14 and checked by shrinking. Judge an edit at 12px.
 *
 *   UNDER A DARKNESS COMPOSITE. Actors are drawn before the fog sheet, so every mark
 *   is darkened and tinted by its level. Each has to hold on Level 4's near-white
 *   walls and Level 6's pure black alike — hence solid silhouettes, no thin outlines,
 *   and no interior detail below ~2px.
 *
 * Wanderers are deliberately the only stroked mark — a filled ring — so "person" and
 * "thing hunting a person" are never confusable at any size.
 */
import type { Behaviour, GlyphKey } from '../../shared/types';

/** Nominal design radius of the 14x14 mark space. Scale by r / GLYPH_R. */
export const GLYPH_R = 5.8;

/** One silhouette per entity. */
export const ENTITY_PATH: Record<GlyphKey, string> = {
  hounds: 'M 0 -6.4 L 4.2 5.2 L -4.2 5.2 Z',
  wretches: 'M 0 -4.2 L 6.4 4.8 L -6.4 4.8 Z',
  crawlers: 'M 0 -6.4 L 4.2 0 L -4.2 0 Z M -4.6 2.2 L 4.6 2.2 L 3.4 5.6 L -3.4 5.6 Z',
  jerry: 'M 0 -6.4 L 2.6 -0.4 L 6.6 4.8 L 0 1.6 L -6.6 4.8 L -2.6 -0.4 Z',
  clumps:
    'M 0 -5.8 L 5.8 0 L 0 5.8 L -5.8 0 Z M 1.7 0 A 1.7 1.7 0 1 0 -1.7 0 A 1.7 1.7 0 1 0 1.7 0 Z',
  dullers: 'M 0 -6.6 L 3.1 0 L 0 6.6 L -3.1 0 Z',
  'the-mangled': 'M 0 -6.2 L 1.9 -1.9 L 6.2 0 L 1.9 1.9 L 0 6.2 L -1.9 1.9 L -6.2 0 L -1.9 -1.9 Z',
  'soil-worms': 'M 0 -2.9 L 6.6 0 L 0 2.9 L -6.6 0 Z',
  'the-thing-l7': 'M -4.2 -5.8 L 0 -1.8 L 4.2 -5.8 L 6.2 0.4 L 0 6.2 L -6.2 0.4 Z',
  tiny: 'M 0 -3.6 L 3.6 0 L 0 3.6 L -3.6 0 Z',
  smilers: 'M -6 -1.2 A 6 6 0 0 0 6 -1.2 L 3.4 -1.2 A 3.4 3.4 0 0 1 -3.4 -1.2 Z',
  'neighborhood-watch':
    'M -6.4 0 Q 0 -5.4 6.4 0 Q 0 5.4 -6.4 0 Z M 1.9 0 A 1.9 1.9 0 1 0 -1.9 0 A 1.9 1.9 0 1 0 1.9 0 Z',
  deathmoths:
    'M 0 -5.2 m -2.3 0 a 2.3 2.3 0 1 0 4.6 0 a 2.3 2.3 0 1 0 -4.6 0 M -3.7 2.6 m -2.3 0 a 2.3 2.3 0 1 0 4.6 0 a 2.3 2.3 0 1 0 -4.6 0 M 3.7 2.6 m -2.3 0 a 2.3 2.3 0 1 0 4.6 0 a 2.3 2.3 0 1 0 -4.6 0',
  'skin-stealers': 'M 0 -2.6 L 4 -3.2 L 4 3.2 L 0 6.4 L -4 3.2 L -4 -3.2 Z',
  partygoers:
    'M 0 -5 L 5.8 -2.5 L 5.8 2.5 L 0 5 L -5.8 2.5 L -5.8 -2.5 Z M -3.2 0.4 L 3.2 0.4 L 3.2 2.6 L -3.2 2.6 Z',
  windows:
    'M -5.8 -5.8 L 5.8 -5.8 L 5.8 5.8 L -5.8 5.8 Z M -2.3 -2.3 L 2.3 -2.3 L 2.3 2.3 L -2.3 2.3 Z',
  wranglers:
    'M -6.2 -5.8 L 6.2 -5.8 L 6.2 -2.4 L -1.4 2.4 L 6.2 2.4 L 6.2 5.8 L -6.2 5.8 L -6.2 2.4 L 1.4 -2.4 L -6.2 -2.4 Z',
  facelings: 'M 0 -5 A 5 5 0 1 0 0 5 A 5 5 0 1 0 0 -5 Z',
  'death-rats':
    'M -3.9 -6.9 L -1 -4.59 A 4.7 4.7 0 0 1 1 -4.59 L 3.9 -6.9 L 3.2 -3.44 A 4.7 4.7 0 1 1 -3.2 -3.44 Z',
  'warning-kites': 'M -1.5 2.28 L 0 6.6 L 1.5 2.28 A 4.4 4.4 0 1 1 -1.5 2.28 Z',
  'the-observer': 'M -5.4 3.4 A 5.4 5.4 0 0 1 5.4 3.4 Z',
};

/**
 * What each shape family carries, one line per behaviour class.
 *
 * The legend groups by class and heads each group with this. Grouping is what teaches
 * the families — a flat list of twenty-one rows never will.
 */
export const SHAPE_FAMILY: Record<Behaviour, string> = {
  chaser: 'pointed, directional, committed',
  ambusher: 'compact, coiled, low',
  stalker: 'open, watching, keeping distance',
  swarmer: 'many small bodies, not one',
  mimic: 'regular, almost-correct, uncanny',
  lurer: 'static, framed, inviting',
  passive: 'rounded, soft, least alarming',
};

/**
 * Inventory icons.
 *
 * `almond-water` and `liquid-pain` are deliberately the same thermos, differing only
 * by a sediment line low in the body. That is the canon reading and it is mechanically
 * true in the sim — a thirsty wanderer drinks the wrong bottle. It is not a collision
 * to fix.
 */
export const ITEM_PATH: Record<string, string> = {
  'almond-water':
    'M -1.8 -6.6 L 1.8 -6.6 L 1.8 -4.2 L -1.8 -4.2 Z M -3.4 -3.4 L 3.4 -3.4 L 3.4 6.6 L -3.4 6.6 Z',
  'liquid-pain':
    'M -1.8 -6.6 L 1.8 -6.6 L 1.8 -4.2 L -1.8 -4.2 Z M -3.4 -3.4 L 3.4 -3.4 L 3.4 6.6 L -3.4 6.6 Z M -2.2 2.6 L 2.2 2.6 L 2.2 4.8 L -2.2 4.8 Z',
  firesalt: 'M -6.4 3.8 L -4.2 -2.2 L 4.2 -2.2 L 6.4 3.8 Z',
  'smiler-repellent':
    'M -2.2 -6.6 L 2.2 -6.6 L 2.2 -4.4 L -2.2 -4.4 Z M -4.8 -3.6 L 4.8 -3.6 L 4.8 6.6 L -4.8 6.6 Z M -2.6 1 L 2.6 1 L 2.6 3.2 L -2.6 3.2 Z',
  'deathmoth-repellent':
    'M -1.8 -6.6 L 1.8 -6.6 L 1.8 -5 L 4.6 -5 L 4.6 -2.8 L -1.8 -2.8 Z M -3.8 -2 L 3.8 -2 L 3.8 6.6 L -3.8 6.6 Z',
  clumpshot: 'M -3 -6.6 L 3 -6.6 L 3 0.8 L -3 0.8 Z M -3.8 1.4 L 3.8 1.4 L 3.8 6.6 L -3.8 6.6 Z',
  'royal-rations': 'M -3.4 -5 L 3.4 -5 L 5 -3.4 L 5 3.4 L 3.4 5 L -3.4 5 L -5 3.4 L -5 -3.4 Z',
  'wall-mask':
    'M 0 -6.2 C 3.8 -6.2 5.6 -4.6 5.6 -1.8 C 5.6 2.8 3 6.4 0 6.4 C -3 6.4 -5.6 2.8 -5.6 -1.8 C -5.6 -4.6 -3.8 -6.2 0 -6.2 Z M -3.6 -3 L -1 -3 L -1 -0.6 L -3.6 -0.6 Z M 1 -3 L 3.6 -3 L 3.6 -0.6 L 1 -0.6 Z',
  flashlight: 'M -6.4 -3.4 L -2.6 -5 L -2.6 5 L -6.4 3.4 Z M -2 -3 L 6.4 -3 L 6.4 3 L -2 3 Z',
  'sunflower-seeds':
    'M -4.4 -3.4 Q -1.4 -3 -1.6 0.8 Q -4.6 0.4 -4.4 -3.4 Z M -0.2 -5.6 Q 2.8 -5.2 2.6 -1.4 Q -0.4 -1.8 -0.2 -5.6 Z M -1.4 1.6 Q 1.6 2 1.4 5.8 Q -1.6 5.4 -1.4 1.6 Z',
};

/**
 * State icons above a wanderer's dot, in viewBox="-6 -6 12 12".
 *
 * "What is this person doing" answered without a click. Paths rather than the unicode
 * glyphs this replaced, which rendered at wildly different weights per platform and
 * fell back to tofu for `☠` on some of them.
 */
export const STATE_PATH: Record<string, string> = {
  exploring: 'M 0 -4.8 L 4.4 0.6 L 1.9 0.6 L 1.9 4.6 L -1.9 4.6 L -1.9 0.6 L -4.4 0.6 Z',
  resting: 'M -2.8 -2.8 H 2.8 V 2.8 H -2.8 Z',
  scavenging:
    'M 0 -5 A 3.7 3.7 0 1 0 0 2.4 A 3.7 3.7 0 1 0 0 -5 Z M 0 -3.1 A 1.8 1.8 0 1 1 0 0.5 A 1.8 1.8 0 1 1 0 -3.1 Z M -1.1 2.9 H 1.1 V 5.6 H -1.1 Z',
  fleeing: 'M 0 -5.4 L 4.4 -0.8 L -4.4 -0.8 Z M 0 -0.2 L 4.4 4.4 L -4.4 4.4 Z',
  hiding:
    'M -5 -3.6 H -1.8 V -1.6 H -3 V 1.6 H -1.8 V 3.6 H -5 Z M 5 -3.6 H 1.8 V -1.6 H 3 V 1.6 H 1.8 V 3.6 H 5 Z',
  fighting:
    'M 0 -1.1 L 3.4 -4.5 L 4.5 -3.4 L 1.1 0 L 4.5 3.4 L 3.4 4.5 L 0 1.1 L -3.4 4.5 L -4.5 3.4 L -1.1 0 L -4.5 -3.4 L -3.4 -4.5 Z',
  lingering: 'M 0 -5 L 5 0 L 3.4 0 L 3.4 4.8 L -3.4 4.8 L -3.4 0 L -5 0 Z',
  incapacitated: 'M -5 -1 H -1.2 V 1 H -5 Z M 1.2 -1 H 5 V 1 H 1.2 Z',
  transforming: 'M 0 -5.4 L 1.5 -1.5 L 5.4 0 L 1.5 1.5 L 0 5.4 L -1.5 1.5 L -5.4 0 L -1.5 -1.5 Z',
  transiting: 'M -0.6 -4.6 L 4.6 0 L -0.6 4.6 L -0.6 1.4 L -4.6 1.4 L -4.6 -1.4 L -0.6 -1.4 Z',
  uncharted:
    'M 0 -4.8 A 4.8 4.8 0 1 0 0 4.8 A 4.8 4.8 0 1 0 0 -4.8 Z M 0 -2.8 A 2.8 2.8 0 1 1 0 2.8 A 2.8 2.8 0 1 1 0 -2.8 Z M -3.9 2.7 L 2.7 -3.9 L 3.9 -2.7 L -2.7 3.9 Z',
  dead: 'M -5.2 -1.7 H 5.2 V 1.7 H -5.2 Z',
};

/** The design radius of the state-icon space, for scaling to a drawn size. */
export const STATE_R = 6;

/** Faction insignia, viewBox="0 0 32 32". 11px beside a name, 32px in the subject file. */
export const FACTION_PATH: Record<string, string> = {
  meg: 'M 16 2 L 29 7 L 29 16 C 29 24 22 29 16 31 C 10 29 3 24 3 16 L 3 7 Z M 16 8.5 L 9 12 L 9 15 L 16 11.5 L 23 15 L 23 12 Z M 16 16.5 L 9 20 L 9 23 L 16 19.5 L 23 23 L 23 20 Z',
  bntg: 'M 10 3 H 22 L 29 10 V 22 L 22 29 H 10 L 3 22 V 10 Z M 7.5 12 H 24.5 V 15 H 7.5 Z M 7.5 18 H 24.5 V 21 H 7.5 Z',
  argos:
    'M 5 16 Q 16 6 27 16 Q 16 26 5 16 Z M 20 16 A 4 4 0 1 0 12 16 A 4 4 0 1 0 20 16 Z M 0 9 H 3 V 23 H 0 Z M 29 9 H 32 V 23 H 29 Z',
  jerry:
    'M 16 2 A 14 14 0 1 0 16 30 A 14 14 0 1 0 16 2 Z M 16 5.5 A 10.5 10.5 0 1 1 16 26.5 A 10.5 10.5 0 1 1 16 5.5 Z M 16 8.5 L 19 15 L 23.5 21.5 L 16 18.4 L 8.5 21.5 L 13 15 Z',
  ariane:
    'M 16 2 A 14 14 0 1 0 16 30 A 14 14 0 1 0 16 2 Z M 16 6 A 10 10 0 1 1 16 26 A 10 10 0 1 1 16 6 Z M 5.6 20.2 L 25.6 7.6 L 27.6 11 L 7.6 23.6 Z',
  independent:
    'M 6 6 H 12 V 9 H 9 V 23 H 12 V 26 H 6 Z M 26 6 H 20 V 9 H 23 V 23 H 20 V 26 H 26 Z M 14.4 12 H 17.6 V 20 H 14.4 Z',
};

/**
 * Archetype portraits, viewBox="0 0 64 64", rendered at ~52px in the subject file.
 *
 * Anonymous by design — the archive would not have good photographs of missing people.
 * Two tones: PORTRAIT_PLATE behind in a dim tone, then the figure in --ui-text.
 */
export const PORTRAIT_PLATE =
  'M 6 6 H 58 V 58 H 6 Z M 10 10 V 54 H 54 V 10 Z M 10 44 L 44 10 H 54 L 10 54 Z';

export const ARCHETYPE_PORTRAIT: Record<string, string> = {
  rookie:
    'M 32 12 A 9 9 0 1 1 32 30 A 9 9 0 1 1 32 12 Z M 32 32 C 43 32 50 39 51 52 L 13 52 C 14 39 21 32 32 32 Z',
  'meg-regular':
    'M 22 16 H 42 V 22 A 10 10 0 0 1 22 22 Z M 20 14 H 44 V 18 H 20 Z M 32 32 C 44 32 52 39 53 52 L 11 52 C 12 39 20 32 32 32 Z M 27 38 H 37 V 41 H 27 Z',
  scavenger:
    'M 32 12 A 9 9 0 1 1 32 30 A 9 9 0 1 1 32 12 Z M 32 32 C 44 32 51 39 52 52 L 12 52 C 13 39 20 32 32 32 Z M 46 34 L 56 38 L 54 52 L 44 52 Z M 16 36 H 22 V 52 H 16 Z',
  trader:
    'M 32 11 A 9 9 0 1 1 32 29 A 9 9 0 1 1 32 11 Z M 26 8 H 38 L 42 13 H 22 Z M 32 31 C 43 31 50 38 51 52 L 13 52 C 14 38 21 31 32 31 Z M 8 36 H 22 V 48 H 8 Z',
  medic:
    'M 32 12 A 9 9 0 1 1 32 30 A 9 9 0 1 1 32 12 Z M 32 32 C 43 32 50 39 51 52 L 13 52 C 14 39 21 32 32 32 Z M 30 36 H 34 V 40 H 38 V 44 H 34 V 48 H 30 V 44 H 26 V 40 H 30 Z',
  hermit:
    'M 32 10 A 10 10 0 0 1 42 20 V 24 A 10 10 0 0 1 22 24 V 20 A 10 10 0 0 1 32 10 Z M 24 28 C 24 40 28 46 32 52 C 36 46 40 40 40 28 Z M 32 30 C 42 32 48 40 49 52 L 15 52 C 16 40 22 32 32 30 Z',
  cultist:
    'M 32 13 A 9 9 0 1 1 32 31 A 9 9 0 1 1 32 13 Z M 20 12 L 32 4 L 44 12 L 44 15 L 20 15 Z M 32 33 C 43 33 50 40 51 52 L 13 52 C 14 40 21 33 32 33 Z',
  veteran:
    'M 22 17 H 42 V 23 A 10 10 0 0 1 22 23 Z M 19 15 H 45 V 19 H 19 Z M 32 33 C 44 33 52 40 53 52 L 11 52 C 12 40 20 33 32 33 Z M 24 40 L 40 46 V 49 L 24 43 Z',
  vigilante:
    'M 32 12 A 9 9 0 1 1 32 30 A 9 9 0 1 1 32 12 Z M 23 18 H 41 V 22 H 23 Z M 32 32 C 44 32 52 39 53 52 L 11 52 C 12 39 20 32 32 32 Z M 40 34 L 50 36 V 52 H 44 Z',
  documentarian:
    'M 32 12 A 9 9 0 1 1 32 30 A 9 9 0 1 1 32 12 Z M 32 32 C 43 32 50 39 51 52 L 13 52 C 14 39 21 32 32 32 Z M 34 36 H 50 V 52 H 34 Z M 37 40 H 47 V 42 H 37 Z M 37 45 H 47 V 47 H 37 Z',
};

/**
 * Field plates: a 64x64 likeness per entity, opened by clicking a legend row.
 *
 * The 12px map mark cannot be representational — it is a handful of pixels under a fog
 * composite — so the likeness lives here instead, at the size where it can work.
 * Three layers, drawn in order: `back` (a dim tone: ground, water, fog), `main` (the
 * entity's own colour), `detail` (the panel background, knocked back out of the
 * figure). Nonzero fill, not evenodd — these are figures, and the detail layer does
 * the knock-out work instead of a fill rule.
 *
 * Original work drawn from the written descriptions, not from any existing artwork.
 */
export interface EntityFigure {
  back: string;
  main: string;
  detail: string;
}

/** The `back` layer tone. Sits between --ui-line and --ui-dim. */
export const FIGURE_BACK_COLOR = '#39413e';

export const ENTITY_FIGURE: Record<GlyphKey, EntityFigure> = {
  hounds: {
    back: 'M4 56 H60 V58 H4 Z',
    main: 'M16 26 C22 21 40 21 46 26 L46 36 C38 40 24 40 16 36 Z M19 38 h4 v18 h-4 Z M27 39 h4 v17 h-4 Z M35 39 h4 v17 h-4 Z M43 38 h4 v18 h-4 Z M44 23 L54 19 L62 21 L62 28 L52 30 L44 30 Z M50 32 L62 33 L62 39 L50 37 Z M16 27 L7 30 L6 35 L16 35 Z',
    detail: 'M55 22 h3 v3 h-3 Z',
  },
  wretches: {
    back: 'M4 56 H60 V58 H4 Z',
    main: 'M28 11 L41 9 L42 21 L29 23 Z M20 22 h24 v20 h-24 Z M13 24 h7 v27 h-7 Z M44 24 h7 v27 h-7 Z M24 43 h6 v13 h-6 Z M34 43 h6 v13 h-6 Z M11 50 h10 v5 h-10 Z M43 50 h10 v5 h-10 Z',
    detail: 'M32 13 h3 v3 h-3 Z M37 12 h3 v3 h-3 Z',
  },
  crawlers: {
    back: 'M4 56 H60 V58 H4 Z',
    main: 'M27 5 h11 v10 h-11 Z M25 16 h15 v14 h-15 Z M18 19 h6 v33 h-6 Z M41 19 h6 v33 h-6 Z M15 52 h11 v5 h-11 Z M39 52 h11 v5 h-11 Z',
    detail: 'M25 27 h15 v3 h-15 Z M29 8 h3 v3 h-3 Z M34 8 h3 v3 h-3 Z',
  },
  jerry: {
    back: 'M10 52 H54 V56 H10 Z',
    main: 'M25 21 C36 21 43 30 43 39 C43 47 37 51 32 51 C25 51 21 45 21 38 C21 30 19 21 25 21 Z M15 13 A8 8 0 1 0 31 13 A8 8 0 1 0 15 13 Z M14 10 L5 14 L14 19 Z M39 43 L54 57 L45 57 L34 49 Z M27 50 h3 v4 h-3 Z M34 49 h3 v5 h-3 Z',
    detail: 'M19 11 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0',
  },
  clumps: {
    back: 'M4 56 H60 V58 H4 Z',
    main: 'M18 32 A14 14 0 1 0 46 32 A14 14 0 1 0 18 32 Z M15 18 L24 25 L20 30 L7 25 Z M49 18 L40 25 L44 30 L57 25 Z M21 43 L27 41 L29 47 L20 55 Z M43 43 L37 41 L35 47 L44 55 Z M29 10 h6 v11 h-6 Z',
    detail:
      'M25 27 a2.2 2.2 0 1 0 4.4 0 a2.2 2.2 0 1 0 -4.4 0 M35 31 a2.2 2.2 0 1 0 4.4 0 a2.2 2.2 0 1 0 -4.4 0 M28 38 a2.2 2.2 0 1 0 4.4 0 a2.2 2.2 0 1 0 -4.4 0',
  },
  dullers: {
    back: 'M0 4 H15 V58 H0 Z M4 56 H60 V58 H4 Z',
    main: 'M22 15 A9 9 0 1 0 40 15 A9 9 0 1 0 22 15 Z M25 24 h12 v25 h-12 Z M26 49 h4 v9 h-4 Z M32 49 h4 v9 h-4 Z M37 26 h6 v24 h-6 Z M6 27 h19 v6 h-19 Z',
    detail: '',
  },
  'the-mangled': {
    back: 'M2 24 C12 16 22 21 31 19 C41 17 53 21 62 28 L62 58 H2 Z',
    main: 'M27 17 A7 7 0 1 0 41 17 A7 7 0 1 0 27 17 Z M29 25 h10 v13 h-10 Z M24 27 h5 v12 h-5 Z M39 27 h5 v12 h-5 Z M30 38 h3 v9 h-3 Z M35 38 h3 v9 h-3 Z',
    detail: 'M31 15 h2 v3 h-2 Z M36 15 h2 v3 h-2 Z',
  },
  'soil-worms': {
    back: 'M2 34 H62 V58 H2 Z',
    main: 'M9 18 h2 v16 h-2 Z M15 22 h2 v12 h-2 Z M21 13 h2 v21 h-2 Z M28 19 h2 v15 h-2 Z M35 15 h2 v19 h-2 Z M42 21 h2 v13 h-2 Z M48 16 h2 v18 h-2 Z M54 20 h2 v14 h-2 Z M7 44 C15 38 19 50 27 44 C33 40 37 50 45 44 L48 48 C40 54 35 46 29 50 C23 54 17 46 9 49 Z',
    detail: '',
  },
  'the-thing-l7': {
    back: 'M0 15 H64 V58 H0 Z',
    main: 'M5 40 C13 28 26 25 36 29 C47 33 57 38 61 46 C52 54 33 56 21 52 C11 49 5 46 5 40 Z',
    detail: 'M29 8 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 M22 15 h20 v3 h-20 Z',
  },
  tiny: {
    back: 'M0 13 H64 V58 H0 Z',
    main: 'M19 30 C25 23 38 23 44 30 C47 35 44 41 38 43 C30 46 21 41 19 36 Z M44 31 L58 24 L56 39 Z',
    detail: 'M25 30 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0',
  },
  smilers: {
    back: 'M13 4 H51 V58 H13 Z',
    main: 'M19 21 L30 19 L30 26 L19 27 Z M34 19 L45 21 L45 27 L34 26 Z M17 33 C25 47 39 47 47 33 L44 30 C38 42 26 42 20 30 Z',
    detail: 'M24 35 h2 v9 h-2 Z M30 37 h2 v9 h-2 Z M36 36 h2 v9 h-2 Z M42 33 h2 v8 h-2 Z',
  },
  'neighborhood-watch': {
    back: 'M27 34 L8 58 H56 L37 34 Z',
    main: 'M6 26 Q32 5 58 26 Q32 47 6 26 Z',
    detail: 'M32 18 a8 8 0 1 0 0.01 0 Z',
  },
  deathmoths: {
    back: '',
    main: 'M32 6 C21 2 14 13 21 19 C14 25 21 36 32 31 C43 36 50 25 43 19 C50 13 43 2 32 6 Z M31 6 h2 v25 h-2 Z M13 36 C7 34 4 40 8 44 C4 48 8 54 13 52 C18 54 22 48 18 44 C22 40 19 34 13 36 Z M12 36 h2 v16 h-2 Z M51 38 C46 36 43 42 46 45 C43 49 46 54 51 52 C55 54 59 49 56 45 C59 42 56 36 51 38 Z M50 38 h2 v14 h-2 Z',
    detail: 'M28 10 h2 v4 h-2 Z M34 10 h2 v4 h-2 Z',
  },
  'skin-stealers': {
    back: 'M4 56 H60 V58 H4 Z',
    main: 'M24 4 h16 v15 h-16 Z M21 20 h22 v25 h-22 Z M24 45 h6 v13 h-6 Z M34 45 h6 v13 h-6 Z M15 21 h6 v25 h-6 Z M43 21 h6 v25 h-6 Z',
    detail:
      'M31 20 h2 v25 h-2 Z M16 25 a1.6 1.6 0 1 0 3.2 0 a1.6 1.6 0 1 0 -3.2 0 M16 32 a1.6 1.6 0 1 0 3.2 0 a1.6 1.6 0 1 0 -3.2 0 M16 39 a1.6 1.6 0 1 0 3.2 0 a1.6 1.6 0 1 0 -3.2 0 M44 25 a1.6 1.6 0 1 0 3.2 0 a1.6 1.6 0 1 0 -3.2 0 M44 32 a1.6 1.6 0 1 0 3.2 0 a1.6 1.6 0 1 0 -3.2 0 M44 39 a1.6 1.6 0 1 0 3.2 0 a1.6 1.6 0 1 0 -3.2 0 M27 9 h3 v4 h-3 Z M34 9 h3 v4 h-3 Z',
  },
  partygoers: {
    back: 'M4 56 H60 V58 H4 Z',
    main: 'M22 5 h20 v18 h-20 Z M24 24 h16 v21 h-16 Z M26 45 h5 v13 h-5 Z M34 45 h5 v13 h-5 Z M24 27 C13 29 8 40 15 49 L19 46 C14 39 17 33 24 32 Z M40 27 C51 29 56 40 49 49 L45 46 C50 39 47 33 40 32 Z',
    detail:
      'M26 13 C29 19 35 19 38 13 L40 15 C36 23 28 23 24 15 Z M27 8 h3 v3 h-3 Z M35 8 h3 v3 h-3 Z',
  },
  windows: {
    back: 'M4 4 H60 V58 H4 Z',
    main: 'M13 13 H51 V47 H13 Z',
    detail:
      'M31 13 h2 v34 h-2 Z M13 29 h38 v2 h-38 Z M20 34 a4.5 4.5 0 1 0 9 0 a4.5 4.5 0 1 0 -9 0 M20 40 h9 v7 h-9 Z',
  },
  wranglers: {
    back: 'M4 56 H60 V58 H4 Z',
    main: 'M6 55 C6 42 16 35 28 37 C36 38 40 35 40 30 C40 24 35 21 28 22 L28 12 C42 11 50 19 50 30 C50 41 41 48 28 47 C19 46 15 50 15 55 Z M22 6 L38 6 L40 14 L24 15 Z',
    detail: 'M26 8 h3 v3 h-3 Z M33 8 h3 v3 h-3 Z M28 12 h6 v2 h-6 Z',
  },
  facelings: {
    back: 'M4 56 H60 V58 H4 Z',
    main: 'M25 10 A7 7 0 1 0 39 10 A7 7 0 1 0 25 10 Z M25 18 h14 v22 h-14 Z M19 19 h6 v21 h-6 Z M39 19 h6 v21 h-6 Z M26 40 h5 v18 h-5 Z M33 40 h5 v18 h-5 Z',
    detail: '',
  },
  'death-rats': {
    back: 'M4 56 H60 V58 H4 Z',
    main: 'M12 40 C16 30 34 28 44 34 C52 39 50 48 42 50 C30 52 14 50 12 40 Z M44 34 L59 31 L59 42 L46 45 Z M45 30 L47 19 L52 30 Z M52 29 L57 21 L59 30 Z M11 44 C3 46 1 52 5 57 L9 55 C5 51 8 48 13 47 Z M19 49 h4 v8 h-4 Z M35 49 h4 v8 h-4 Z',
    detail: 'M51 35 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0',
  },
  'warning-kites': {
    back: 'M30 46 C34 53 27 55 31 58 L35 58 C31 55 38 53 34 46 Z',
    main: 'M32 6 L49 26 L32 47 L15 26 Z',
    detail: 'M31 9 h2 v35 h-2 Z M17 25 h30 v2 h-30 Z',
  },
  'the-observer': {
    back: 'M0 43 H64 V45 H0 Z',
    main: 'M28 19 A4 4 0 1 0 36 19 A4 4 0 1 0 28 19 Z M28 24 h8 v14 h-8 Z M28 38 h3 v7 h-3 Z M33 38 h3 v7 h-3 Z M24 25 h4 v12 h-4 Z M36 25 h4 v12 h-4 Z',
    detail: '',
  },
};

/** One-line plate caption per entity. Original paraphrase of CC BY-SA 3.0 material. */
export const ENTITY_BLURB: Record<GlyphKey, string> = {
  hounds:
    'Gaunt, black-haired, moving on all fours, with far too much mouth. Countered by holding eye contact; running is fatal.',
  wretches:
    'People, formerly. Deprivation transformed them. Enormous strength, and a pack that thinks with one mind.',
  crawlers:
    'A white fungus that takes a host over in five stages. By the last they have severed themselves at the waist and move on their hands.',
  jerry:
    'A small blue-and-white parrot. Genuinely. It chases anyone it has not been introduced to.',
  clumps:
    'A bundle of human limbs with eyes and ears set into it, buried until something walks close, and then very fast.',
  dullers: 'Tall, grey, faceless, long-armed. Reaches through a wall from the corridor next door.',
  'the-mangled': 'Spawned by fog. No account of an encounter exists from anyone who survived one.',
  'soil-worms': 'Packed solid about a metre below the wheat. Only a threat if you dig.',
  'the-thing-l7':
    'Hunts by sound in an ocean with no far side. Recoils from a bright enough light.',
  tiny: 'Territorial, acutely hearing, confined to the lit upper water. The counter is total silence.',
  smilers: 'Invisible but for glowing eyes and a great deal of teeth. Attacks only if you panic.',
  'neighborhood-watch':
    'Enormous floating eyes patrolling suburban streets with a beam that is not survivable.',
  deathmoths: 'Coordinated female swarms that strip flesh. Drawn to bright light.',
  'skin-stealers': 'Tall, pale, sucker-covered. Wears a person’s skin for about a day.',
  partygoers:
    'Leathery, with a smile carved into the face and noodle arms that have mouths. Slow, and short-sighted.',
  windows:
    'A window in an interior wall showing a view that is almost right, and someone almost familiar.',
  wranglers:
    'Enormous serpents with translucent skin and a face too close to human. The movement is hypnotic.',
  facelings:
    'Human-shaped and entirely without a face, going through the motions of ordinary life.',
  'death-rats':
    'Dark-furred, horned, and smarter than a rat should be. Hunts other entities, not you.',
  'warning-kites':
    'Harmless, and on your side: their behaviour changes when something dangerous is near.',
  'the-observer': 'Watches from a distance and never closes it.',
};

/**
 * The wordmark, in a 16-unit square.
 *
 * Two variants because the thinner frame disappears in a tab strip: the display form
 * carries a 2.6-unit frame, the favicon form 3.
 */
export const WORDMARK_PATH = {
  display:
    'M 0 0 H 16 V 16 H 0 Z M 2.6 2.6 V 13.4 H 13.4 V 2.6 Z M 2.6 9.4 L 9.4 2.6 H 13.4 L 2.6 13.4 Z',
  favicon: 'M 0 0 H 16 V 16 H 0 Z M 3 3 V 13 H 13 V 3 Z M 3 10 L 10 3 H 13 L 3 13 Z',
};

// ------------------------------------------------------------------- canvas

/**
 * Path2D per glyph, built once.
 *
 * Constructing a Path2D per entity per frame is pure waste — there are at most a few
 * dozen entities on screen but only twenty-one distinct shapes for the whole run.
 */
const ENTITY_P2D = new Map<GlyphKey, Path2D>();
const STATE_P2D = new Map<string, Path2D>();

function entityPath(glyph: GlyphKey): Path2D {
  let p = ENTITY_P2D.get(glyph);
  if (p === undefined) {
    p = new Path2D(ENTITY_PATH[glyph]);
    ENTITY_P2D.set(glyph, p);
  }
  return p;
}

/**
 * One entity mark.
 *
 * A single filled path for every entity — the old crescent stroked and the old eye
 * drew a second fill, and neither is needed now that the four knocked-out details are
 * carried by `evenodd` instead.
 */
export function drawEntityGlyph(
  ctx: CanvasRenderingContext2D,
  glyph: GlyphKey,
  x: number,
  y: number,
  r: number,
  color: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(r / GLYPH_R, r / GLYPH_R);
  ctx.fillStyle = color;
  ctx.fill(entityPath(glyph), 'evenodd');
  ctx.restore();
}

/** One state icon, centred on (x, y) and drawn at `size` pixels across. */
export function drawStateIcon(
  ctx: CanvasRenderingContext2D,
  state: string,
  x: number,
  y: number,
  size: number,
  color: string,
): void {
  const d = STATE_PATH[state];
  if (d === undefined) return;
  let p = STATE_P2D.get(state);
  if (p === undefined) {
    p = new Path2D(d);
    STATE_P2D.set(state, p);
  }
  ctx.save();
  ctx.translate(x, y);
  const s = size / (STATE_R * 2);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.fill(p, 'evenodd');
  ctx.restore();
}

/**
 * A wanderer dot.
 *
 * Drawn as a filled core with a ring, which is distinct from every entity glyph at
 * any size — and the only stroked mark on the map. Selection and threat rings are
 * drawn separately, AFTER the lighting pass, so you never lose track of a person in
 * the dark.
 */
export function drawWandererDot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  hue: number,
  health: number,
): void {
  // Saturation falls as health does, so a dying wanderer visibly greys out.
  const sat = 25 + health * 45;
  const light = 55 + health * 22;
  ctx.fillStyle = `hsl(${hue} ${sat}% ${light}%)`;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = `hsl(${hue} ${sat}% ${Math.min(92, light + 26)}%)`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, r + 2.2, 0, Math.PI * 2);
  ctx.stroke();
}

/**
 * A text label with a dark halo.
 *
 * `shadowBlur` rather than a stroke: a stroke around small text turns to mud, while
 * a shadow keeps it readable against Level 10's pale wheat and Level 6's pure black
 * alike.
 */
export function drawLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  size = 10,
): void {
  ctx.font = `500 ${size}px "IBM Plex Mono", ui-monospace, monospace`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.95)';
  ctx.shadowBlur = 4;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.shadowBlur = 0;
}
