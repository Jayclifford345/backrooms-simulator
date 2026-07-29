/**
 * Vocabulary shared by the content schema, the engine, the wire protocol, and
 * the renderer.
 *
 * These live here, as plain const arrays, rather than in the zod schema so that
 * `src/shared/protocol.ts` and the renderer can import them without pulling zod
 * into the client bundle. `src/content/schema.ts` builds its zod enums from
 * these arrays, so there is exactly one definition of each vocabulary.
 */

export const SURVIVAL_CLASSES = [
  '0',
  '1',
  '2',
  '3',
  '4',
  '5',
  'unknown',
  'habitable',
  'deadzone',
  'pending',
] as const;
export type SurvivalClass = (typeof SURVIVAL_CLASSES)[number];

export const FACTION_IDS = [
  'meg',
  'bntg',
  'argos',
  'jerry',
  'ariane',
  'independent',
  'hostile',
] as const;
export type FactionId = (typeof FACTION_IDS)[number];

/**
 * Shape is the PRIMARY channel for telling entities apart; colour is secondary.
 * That is what makes the map colourblind-legible, and it is also the pedagogy —
 * after ten minutes a viewer knows a silhouette means Hound.
 *
 * One key per entity rather than a pool of nine shared shapes. A pool meant five
 * entities were the same star and four the same circle, separable by colour alone,
 * which broke the rule above. Behaviour stays its own field (`BEHAVIOURS`), so
 * "which shapes are a family" remains data rather than something encoded in a name.
 *
 * Grouped by behaviour class below purely for reading; nothing depends on the order.
 */
export const GLYPH_KEYS = [
  'hounds',
  'wretches',
  'crawlers',
  'jerry', // chasers
  'clumps',
  'dullers',
  'the-mangled',
  'soil-worms',
  'the-thing-l7',
  'tiny', // ambushers
  'smilers',
  'neighborhood-watch', // stalkers
  'deathmoths', // swarmers
  'skin-stealers',
  'partygoers', // mimics
  'windows',
  'wranglers', // lurers
  'facelings',
  'death-rats',
  'warning-kites',
  'the-observer', // passive
] as const;
export type GlyphKey = (typeof GLYPH_KEYS)[number];

export const BEHAVIOURS = [
  'chaser',
  'ambusher',
  'stalker',
  'swarmer',
  'mimic',
  'lurer',
  'passive',
] as const;
export type Behaviour = (typeof BEHAVIOURS)[number];

export const SPEEDS = ['static', 'slow', 'medium', 'fast', 'veryfast'] as const;
export type Speed = (typeof SPEEDS)[number];

/** World units per sim hour, by speed band. Wanderers walk ~900. */
export const SPEED_UNITS_PER_SIM_HOUR: Record<Speed, number> = {
  static: 0,
  slow: 620,
  medium: 1000,
  fast: 1650,
  veryfast: 2400,
};

export const SENSES = ['sight', 'sound', 'light', 'smell', 'vibration', 'thought'] as const;
export type Sense = (typeof SENSES)[number];

export const EXIT_KINDS = [
  'door',
  'elevator',
  'stairwell',
  'noclip',
  'smooth',
  'swim',
  'signpost',
  'portal',
  'collapse',
  'vent',
  /** Level 3's room with a car in it. Getting in is the transition. */
  'vehicle',
] as const;
export type ExitKind = (typeof EXIT_KINDS)[number];

export const PAINTER_IDS = [
  'roomsAndCorridors',
  'tunnelNetwork',
  'openWater',
  'streetGrid',
  'fieldRows',
] as const;
export type PainterId = (typeof PAINTER_IDS)[number];

export const COLOR_KEYS = [
  'void',
  'floor',
  'wall',
  'accent',
  'light',
  'fog',
  'shadow',
  'hazard',
  'stain',
  'prop',
  'water',
] as const;
export type ColorKey = (typeof COLOR_KEYS)[number];

export const VITALS = ['health', 'hydration', 'stamina', 'sanity'] as const;
export type Vital = (typeof VITALS)[number];

/** How the level rail chips a survival class. */
export type DangerLabel = 'SAFE' | 'CAUTION' | 'UNSAFE' | 'DEADLY' | 'UNKNOWN';

export const DANGER_LABEL: Record<SurvivalClass, DangerLabel> = {
  '0': 'SAFE',
  '1': 'SAFE',
  '2': 'CAUTION',
  '3': 'UNSAFE',
  '4': 'UNSAFE',
  '5': 'DEADLY',
  habitable: 'SAFE',
  deadzone: 'DEADLY',
  unknown: 'UNKNOWN',
  pending: 'UNKNOWN',
};
