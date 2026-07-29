/**
 * The single source of truth for all content types.
 *
 * Adding Level 11..100 must be one new file plus one import line — no engine
 * change, no renderer change. Everything a level needs lives in one record:
 * sim data, visual theme, and provenance. Splitting those would halve the
 * benefit of "drop in one file".
 *
 * Enum vocabularies come from src/shared/types.ts so the wire protocol and the
 * renderer can use them without importing zod. Types here are derived with
 * z.infer, so schema and types cannot drift.
 */
import { z } from 'zod';
import {
  BEHAVIOURS,
  COLOR_KEYS,
  EXIT_KINDS,
  FACTION_IDS,
  GLYPH_KEYS,
  PAINTER_IDS,
  SENSES,
  SPEEDS,
  SURVIVAL_CLASSES,
  VITALS,
} from '../shared/types';

// ---------------------------------------------------------------------------
// Primitives
// ---------------------------------------------------------------------------

/**
 * Level ids are STRINGS, always. Canon includes "2.1", "998.2", "Level √2" and
 * "The Hub" — deriving anything from an integer id would break within a dozen
 * levels of authoring. Dots are legal so "2.1" reads naturally.
 */
export const LevelIdSchema = z
  .string()
  .min(1)
  .regex(/^[a-z0-9][a-z0-9.-]*$/, 'level id must be lowercase alphanumeric with dots or dashes');

export const HexColor = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, 'must be a 6-digit hex colour like #C9B458');

const Unit = z.number().min(0).max(1);

/** ISO date (YYYY-MM-DD) recording when a paraphrase was written. */
const IsoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const SurvivalClassSchema = z.enum(SURVIVAL_CLASSES);
export const FactionIdSchema = z.enum(FACTION_IDS);
export const BehaviourSchema = z.enum(BEHAVIOURS);
export const SpeedSchema = z.enum(SPEEDS);
export const SenseSchema = z.enum(SENSES);
export const GlyphSchema = z.enum(GLYPH_KEYS);
export const ExitKindSchema = z.enum(EXIT_KINDS);
export const PainterIdSchema = z.enum(PAINTER_IDS);
export const ColorKeySchema = z.enum(COLOR_KEYS);
export const VitalSchema = z.enum(VITALS);

// ---------------------------------------------------------------------------
// Provenance — CC BY-SA 3.0 compliance, enforced at validate time
// ---------------------------------------------------------------------------

/**
 * The Backrooms is collaborative fiction licensed CC BY-SA 3.0. That licence
 * mandates naming the original authors, which is the one field a contributor
 * would skip — so the schema makes it impossible to omit.
 */
export const SourceSchema = z.object({
  /**
   * The Wikidot original is the canonical, attributable source. Fandom mirrors
   * are rejected: they are mirrors, and they return HTTP 402 to automated
   * fetches, so their content cannot be verified. Put them in alternateUrls.
   */
  wiki: z.literal('backrooms-wiki-wikidot'),
  url: z.string().url(),
  title: z.string().min(1),
  authors: z.array(z.string().min(1)).min(1),
  license: z.literal('CC-BY-SA-3.0'),
  retrieved: IsoDate,
  /**
   * A literal `true`, not a boolean. A boolean would let someone set it false
   * and ship pasted wiki prose; a literal makes that a type error. The only way
   * to satisfy this schema is to assert the prose in `lore` is your own.
   */
  loreOriginal: z.literal(true),
  alternateUrls: z.array(z.string().url()).default([]),
});
export type Source = z.infer<typeof SourceSchema>;

/**
 * Length caps are the enforceable proxy for "paraphrase, don't paste". You
 * cannot automatically detect a paraphrase, but you can make pasting a wall of
 * wiki prose structurally impossible.
 */
export const LoreSchema = z.object({
  summary: z.string().min(20).max(600),
  sensory: z.array(z.string().max(120)).max(6).default([]),
  /** Short atmospheric lines usable verbatim as in-sim log flavour. */
  flavour: z.array(z.string().max(90)).max(8).default([]),
});
export type Lore = z.infer<typeof LoreSchema>;

/** Archetypes and factions need a summary but no sensory detail. */
export const BriefLoreSchema = z.object({ summary: z.string().min(20).max(600) });

// ---------------------------------------------------------------------------
// Effects — a tiny op language, so content stays pure data
// ---------------------------------------------------------------------------

export const EffectOpSchema = z.discriminatedUnion('op', [
  z.object({ op: z.literal('drain'), vital: VitalSchema, amount: z.number() }),
  z.object({ op: z.literal('restore'), vital: VitalSchema, amount: z.number() }),
  z.object({
    op: z.literal('giveItem'),
    itemId: z.string(),
    count: z.number().int().positive().default(1),
  }),
  /** null means "whatever they are carrying", chosen at random. */
  z.object({ op: z.literal('loseItem'), itemId: z.string().nullable() }),
  z.object({ op: z.literal('infect'), infectionId: z.string() }),
  z.object({ op: z.literal('kill'), cause: z.string() }),
  z.object({ op: z.literal('teleport'), to: LevelIdSchema }),
  /** null means "the level they are on". Intel doubles exit-search rate. */
  z.object({ op: z.literal('grantIntel'), levelId: LevelIdSchema.nullable() }),
  z.object({ op: z.literal('slow'), factor: Unit, forSimMinutes: z.number().positive() }),
  z.object({ op: z.literal('blackout'), forSimMinutes: z.number().positive() }),
]);
export type EffectOp = z.infer<typeof EffectOpSchema>;

// ---------------------------------------------------------------------------
// Entities
// ---------------------------------------------------------------------------

/**
 * What happens when an encounter goes badly. `resolveEncounter` maps these to
 * effects; content picks the flavour rather than the engine hardcoding it.
 */
export const LethalitySchema = z.enum([
  'maul',
  'consume',
  'capture',
  'absorb',
  'infect',
  'transform',
  'drown',
  'disintegrate',
  'minor',
  'none',
]);
export type Lethality = z.infer<typeof LethalitySchema>;

export const EntityDefSchema = z.object({
  id: z.string().min(1),
  /** Canon designation, e.g. "Entity 8". Null for entities without one. */
  designation: z.string().nullable().default(null),
  name: z.string().min(1),
  behaviour: BehaviourSchema,
  /** 0-10 canon hostility. Scales encounter severity. */
  hostility: z.number().min(0).max(10),
  speed: SpeedSchema,
  senses: z.array(SenseSchema).min(1),
  /** World units at which it can notice a wanderer under ideal conditions. */
  detectRange: z.number().positive(),
  /** World units at which an encounter resolves. */
  contactRange: z.number().positive().default(14),
  lethality: LethalitySchema,
  /** Probability an encounter kills, before wanderer skill and items apply. */
  baseLethalChance: Unit,
  /** Item ids that repel or defeat it. Carrying one dramatically improves odds. */
  counterItems: z.array(z.string()).default([]),
  /**
   * A counter that needs no item — "hold eye contact", "stay calm", "do not
   * run". Applied when the wanderer's composure holds, which makes sanity
   * mechanically load-bearing rather than decorative.
   */
  composureCounter: z.boolean().default(false),
  /** Infection started on a non-fatal bad outcome. */
  infectionId: z.string().nullable().default(null),
  glyph: GlyphSchema,
  color: HexColor,
  source: SourceSchema,
  lore: LoreSchema,
});
export type EntityDef = z.infer<typeof EntityDefSchema>;

// ---------------------------------------------------------------------------
// Phenomena — the non-entity hazards and processes
// ---------------------------------------------------------------------------

export const PhenomenonDefSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  /** Expected occurrences per sim hour, per wanderer, before modifiers. */
  ratePerSimHour: z.number().min(0),
  /**
   * A level-scoped phenomenon fires once for everyone present (a blackout);
   * a personal one fires per wanderer (a pipe bursting on you specifically).
   */
  scope: z.enum(['personal', 'level']),
  effects: z.array(EffectOpSchema).min(1),
  /** Only fires in one of these wanderer states. Empty means any. */
  requiresState: z.array(z.string()).default([]),
  templateId: z.string().min(1),
  source: SourceSchema,
  lore: LoreSchema,
});
export type PhenomenonDef = z.infer<typeof PhenomenonDefSchema>;

// ---------------------------------------------------------------------------
// Items
// ---------------------------------------------------------------------------

export const ItemDefSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  kind: z.enum(['consumable', 'equipment', 'weapon', 'repellent']),
  effects: z.array(EffectOpSchema).default([]),
  maxStack: z.number().int().positive().default(4),
  /** Equipment only: sim hours of use before it fails (a flashlight battery). */
  durabilitySimHours: z.number().positive().nullable().default(null),
  source: SourceSchema,
  lore: LoreSchema,
});
export type ItemDef = z.infer<typeof ItemDefSchema>;

// ---------------------------------------------------------------------------
// Outposts
// ---------------------------------------------------------------------------

export const OutpostServiceSchema = z.enum([
  'heal',
  'resupply',
  'rest',
  'intel',
  'recruit',
  'trade',
]);
export type OutpostService = z.infer<typeof OutpostServiceSchema>;

export const OutpostDefSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  levelId: LevelIdSchema,
  faction: FactionIdSchema,
  population: z.number().int().min(0),
  /**
   * Hostile outposts LOOK like salvation on the map and are not — Scylla
   * Colony, Fort Surrender, Amor Incrementum, Cerberus Research Facility.
   */
  hostile: z.boolean().default(false),
  services: z.array(OutpostServiceSchema).default([]),
  /**
   * 0-1. How strongly a wanderer wants to stay. This is the "people linger at
   * camps" mechanic — a high-affinity outpost can hold someone for sim days.
   */
  lingerAffinity: Unit,
  source: SourceSchema,
  lore: LoreSchema,
});
export type OutpostDef = z.infer<typeof OutpostDefSchema>;

// ---------------------------------------------------------------------------
// Infections
// ---------------------------------------------------------------------------

export const InfectionDefSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  /** Sim minutes per stage. */
  stageMinutes: z.number().positive(),
  stages: z.number().int().min(2).max(8),
  /** Past this stage, nothing reverses it. */
  reversibleUntilStage: z.number().int().min(0),
  cureItems: z.array(z.string()).default([]),
  terminal: z.enum(['death', 'becomeEntity']),
  becomesEntityId: z.string().nullable().default(null),
  perStageEffects: z.array(EffectOpSchema).default([]),
  source: SourceSchema,
  lore: LoreSchema,
});
export type InfectionDef = z.infer<typeof InfectionDefSchema>;

// ---------------------------------------------------------------------------
// Archetypes — who ends up in the Backrooms, and how they behave
// ---------------------------------------------------------------------------

export const ArchetypeStatsSchema = z.object({
  /** Finds exits faster; recognises dead ends. */
  knowledge: Unit,
  /** Resists sanity loss, and holds the nerve that counters Hounds and Smilers. */
  composure: Unit,
  /** Survives encounters. */
  grit: Unit,
  /** Moves faster, further. */
  stamina: Unit,
  /** Finds items more often. */
  scavenging: Unit,
  /** Avoids being detected at all. */
  stealth: Unit,
});
export type ArchetypeStats = z.infer<typeof ArchetypeStatsSchema>;

export const ArchetypeDefSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  faction: FactionIdSchema,
  stats: ArchetypeStatsSchema,
  /**
   * Multiplies the utility of each brain state, so behaviour reads as
   * personality rather than as a rule table. >1 means "does this more".
   */
  bias: z
    .object({
      explore: z.number().positive().default(1),
      rest: z.number().positive().default(1),
      scavenge: z.number().positive().default(1),
      linger: z.number().positive().default(1),
      hide: z.number().positive().default(1),
      fight: z.number().positive().default(1),
    })
    .prefault({}),
  lore: BriefLoreSchema,
});
export type ArchetypeDef = z.infer<typeof ArchetypeDefSchema>;

// ---------------------------------------------------------------------------
// Factions
// ---------------------------------------------------------------------------

export const FactionDefSchema = z.object({
  id: FactionIdSchema,
  name: z.string().min(1),
  abbrev: z.string().min(1),
  color: HexColor,
  lore: BriefLoreSchema,
});
export type FactionDef = z.infer<typeof FactionDefSchema>;

// ---------------------------------------------------------------------------
// Visual theme — consumed only by the renderer
// ---------------------------------------------------------------------------

export const LightSpecSchema = z.object({
  radius: z.number().positive(),
  color: HexColor,
  /** 0-1 flicker depth. A dying flashlight on L6 is a drama beat for free. */
  instability: Unit.default(0),
});
export type LightSpec = z.infer<typeof LightSpecSchema>;

export const ModulatorSpecSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('vignette'), strength: Unit, softness: Unit }),
  /** L7's four depth zones: Daylight, Twilight, Midnight, Abyss. */
  z.object({
    kind: z.literal('depthField'),
    rings: z.array(z.number().positive()).min(2),
    from: Unit,
    to: Unit,
    tints: z.array(HexColor).min(2),
  }),
  /** L9's fog must MOVE and shrink the visible radius, not sit as an overlay. */
  z.object({
    kind: z.literal('movingFog'),
    density: Unit,
    speed: z.number(),
    dirX: z.number(),
    dirY: z.number(),
    scale: z.number().positive(),
    octaves: z.union([z.literal(1), z.literal(2)]).default(2),
  }),
  z.object({ kind: z.literal('flicker'), hz: z.number().positive(), depth: Unit }),
]);
export type ModulatorSpec = z.infer<typeof ModulatorSpecSchema>;

export const PassSpecSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('grain'), strength: Unit }),
  /**
   * Only ever motivated by a failing electrical system, and capped at 0.04.
   * Scanlines over UI text are the fastest way to look like a downloaded theme.
   */
  z.object({ kind: z.literal('scanlines'), strength: z.number().min(0).max(0.04) }),
  z.object({
    kind: z.literal('particles'),
    style: z.enum(['dust', 'steam', 'spores', 'rain', 'bubbles', 'chaff']),
    density: Unit,
    driftX: z.number().default(0),
    driftY: z.number().default(0),
  }),
]);
export type PassSpec = z.infer<typeof PassSpecSchema>;

export const ThemeSchema = z.object({
  /** Every ColorKey must be present; the validator checks completeness. */
  palette: z.record(ColorKeySchema, HexColor),
  terrain: z.object({
    painter: PainterIdSchema,
    params: z.record(z.string(), z.union([z.number(), z.string(), z.boolean(), z.null()])),
  }),
  lighting: z.object({
    /** Brightness of terrain outside any light pool. L6 sets this near 0.02. */
    ambient: Unit,
    /** Opacity of the darkness sheet. L6 sets 0.995. */
    fogOpacity: Unit,
    /**
     * none — fully lit, no reveal mask.
     * soft — darkness lifts gradually near wanderers and over explored ground.
     * hard — everything outside the reveal radius is pure black (L6, L8).
     */
    revealMode: z.enum(['none', 'soft', 'hard']),
    /** How much previously-explored ground stays visible. */
    exploredPunch: Unit.default(0.35),
    wandererLight: LightSpecSchema.nullable().default(null),
    /** Whether the painter's baked light fixtures emit glow. */
    fixtures: z.enum(['baked', 'dynamic', 'none']).default('baked'),
    modulators: z.array(ModulatorSpecSchema).default([]),
  }),
  passes: z.array(PassSpecSchema).default([]),
  /** L6 and L8 render 'signalLost' as static. You do not get a map of the dark. */
  minimap: z.enum(['full', 'coarse', 'signalLost']).default('full'),
});
export type Theme = z.infer<typeof ThemeSchema>;

// ---------------------------------------------------------------------------
// Exits
// ---------------------------------------------------------------------------

export const ExitDefSchema = z.object({
  to: LevelIdSchema,
  kind: ExitKindSchema,
  /**
   * Relative weight among this level's exits once a breakthrough happens.
   * NOT a probability — the weights need not sum to 1.
   */
  rarity: z.number().positive(),
  /** Shown in the log: "a green fire-escape sign". */
  label: z.string().min(1),
  /**
   * Some exits kill. Level 5's elevator above floor 12 is the canon example:
   * you find the way out, you take it, and you do not arrive.
   */
  lethalChance: Unit.default(0),
  lethalCause: z.string().default('lost in transit'),
  /** True when this exit goes back up the graph. Used for log tone. */
  regressive: z.boolean().default(false),
});
export type ExitDef = z.infer<typeof ExitDefSchema>;

// ---------------------------------------------------------------------------
// Uncharted policy — an exit never points at nothing
// ---------------------------------------------------------------------------

/**
 * Canon exits from Levels 0-10 target levels we have not authored. Dropping
 * those edges would flatten the graph into a ladder, so each target gets a
 * `stub` level whose behaviour is DATA. The engine has exactly one branch on
 * `status`; authoring the level later deletes this block and nothing else.
 */
export const UnchartedPolicySchema = z.object({
  /**
   * transit — off-map for a while, then resurface somewhere or be lost.
   * deadend — canon says there is no way out (Level 2.1). Always lost.
   */
  policy: z.enum(['transit', 'deadend']),
  minDwellMinutes: z.number().positive().default(40),
  maxDwellMinutes: z.number().positive().default(600),
  resurfaceTo: z.array(z.object({ to: LevelIdSchema, weight: z.number().positive() })).default([]),
  /** Probability the wanderer is never heard from again. */
  lostChance: Unit.default(0.15),
});
export type UnchartedPolicy = z.infer<typeof UnchartedPolicySchema>;

// ---------------------------------------------------------------------------
// Level
// ---------------------------------------------------------------------------

export const LevelSimSchema = z.object({
  /**
   * 0 = walk straight out, 1 = effectively never. The PRIMARY dial for "levels
   * are infinite and you linger". Normalised in exitDiscovery so the number
   * means what it says regardless of the other modifiers.
   */
  exitDifficulty: Unit,
  /** World units a healthy wanderer covers per sim hour while exploring. */
  traversalSpeed: z.number().positive().default(900),
  /** Multiplies hydration and stamina drain. Hot levels run above 1. */
  attrition: z.number().positive().default(1),
  /** Multiplies sanity drain. Dark, isolating levels run well above 1. */
  dread: z.number().positive().default(1),
  entities: z
    .array(
      z.object({
        defId: z.string().min(1),
        weight: z.number().positive(),
        maxConcurrent: z.number().int().min(0).default(3),
      }),
    )
    .default([]),
  phenomena: z.array(z.string()).default([]),
  outposts: z.array(z.string()).default([]),
  items: z.array(z.object({ defId: z.string().min(1), findRate: z.number().min(0) })).default([]),
  exits: z.array(ExitDefSchema).min(1),
});
export type LevelSim = z.infer<typeof LevelSimSchema>;

export const LevelSchema = z.object({
  id: LevelIdSchema,
  /** Canon display number, e.g. "0", "2.1". Kept separate from the slug id. */
  displayNumber: z.string().min(1),
  /** The name used by the CITED source page, so the UI never contradicts its own link. */
  name: z.string().min(1),
  /**
   * Other names the community uses. Level 0 is "Threshold" on the Wikidot wiki
   * we cite but "The Lobby" almost everywhere else, and a viewer who knows one
   * name should not think the app has the wrong level.
   */
  aliases: z.array(z.string().min(1)).default([]),
  status: z.enum(['authored', 'stub']),
  /** Numeric sort position. Null sorts last (anomalous levels). */
  sortKey: z.number().nullable(),
  /** For sub-levels like 2.1, the level they hang off. */
  parentId: LevelIdSchema.nullable().default(null),
  survivalClass: SurvivalClassSchema,
  source: SourceSchema,
  lore: LoreSchema,
  sim: LevelSimSchema,
  theme: ThemeSchema,
  /** Stubs only. The validator enforces that pairing in both directions. */
  uncharted: UnchartedPolicySchema.optional(),
});
export type Level = z.infer<typeof LevelSchema>;

/** A level id known to exist in the registry. Documentation, not enforcement. */
export type LevelId = string;

// ---------------------------------------------------------------------------
// Narrative templates
// ---------------------------------------------------------------------------

/**
 * Log lines are templates with slots, resolved by specificity so an encounter
 * with a Hound reads differently from a generic chaser encounter:
 *
 *   encounter.chaser.hounds  ->  encounter.chaser  ->  encounter
 *
 * Drawn from shuffle bags so phrasing does not repeat quickly. All prose is
 * ours; none of it is wiki text.
 */
export const NarrativeTemplateSchema = z.object({
  id: z.string().min(1),
  /** Slots: {who} {entity} {level} {item} {exit} {outpost} {cause} {stage} */
  lines: z.array(z.string().min(1)).min(1),
  severity: z.enum(['flavour', 'notable', 'major', 'critical']).default('notable'),
});
export type NarrativeTemplate = z.infer<typeof NarrativeTemplateSchema>;
