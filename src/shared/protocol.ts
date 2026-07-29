/**
 * The wire contract between the authoritative sim server and browser viewers.
 *
 * The world is server-authoritative: browsers observe, they do not simulate.
 * Two consequences shape everything here.
 *
 * 1. Geometry is REGENERATED, not transmitted. Levels are effectively infinite,
 *    so shipping map chunks is a non-starter. `LevelWireInfo` carries a seed and
 *    generator params; the client imports the same deterministic generator the
 *    server uses for pathing and bakes terrain locally. A few hundred bytes per
 *    level, once — this is what makes server-authoritative affordable.
 *
 * 2. Threat state is OWNED BY THE ENGINE and shipped on the wire. The client
 *    must not infer "is this thing hunting me" from distance deltas: that is
 *    jittery, and it is outright wrong across level boundaries.
 */
import type { FactionId, GlyphKey, Speed, SurvivalClass } from './types';

export const PROTOCOL_VERSION = 1;

/** Server ticks and broadcasts at this rate. The client lerps across it. */
export const FRAME_INTERVAL_MS = 100;

// ---------------------------------------------------------------------------
// Enumerations mirrored as compact wire integers
// ---------------------------------------------------------------------------

/** Wanderer brain state. Ordinals are wire values — append, never reorder. */
export const WANDERER_STATES = [
  'exploring',
  'resting',
  'scavenging',
  'fleeing',
  'hiding',
  'fighting',
  'lingering',
  'incapacitated',
  'transforming',
  'transiting',
  'uncharted',
  'dead',
] as const;
export type WandererState = (typeof WANDERER_STATES)[number];

/** Entity disposition toward its target. Append, never reorder. */
export const THREAT_STATES = ['idle', 'aware', 'hunting', 'contact'] as const;
export type ThreatState = (typeof THREAT_STATES)[number];

// ---------------------------------------------------------------------------
// Static-ish descriptors, sent once in `hello`
// ---------------------------------------------------------------------------

export interface LevelWireInfo {
  id: string;
  displayNumber: string;
  name: string;
  /**
   * Other names the community uses. Level 0 is "Threshold" on the wiki we cite but
   * "The Lobby" almost everywhere else, and a viewer who knows one name should not
   * think the app has the wrong level.
   */
  aliases: string[];
  status: 'authored' | 'stub';
  survivalClass: SurvivalClass;
  sortKey: number | null;
  /** Seed for this run's instance of the level. Client regenerates geometry from it. */
  seed: number;
  /** Which terrain painter and with what params. Mirrors the content theme. */
  painter: string;
  painterParams: Record<string, number | string | boolean | null>;
  /** Outposts are static per level, so they ride along here rather than per frame. */
  outposts: Array<{
    id: string;
    name: string;
    faction: FactionId;
    hostile: boolean;
    x: number;
    y: number;
  }>;
}

export interface WandererWireInfo {
  id: number;
  /** Subject designation, e.g. "B-07". Stable for the wanderer's life. */
  tag: string;
  name: string;
  archetypeId: string;
  archetypeName: string;
  faction: FactionId;
  /** 0-360. Derived once on the server so every client agrees. */
  hue: number;
  /** Sim-time seconds at which they noclipped in. */
  enteredAtSimSec: number;
}

export interface EntityWireInfo {
  /** Index into this array is the compact wire id used in frames. */
  defId: string;
  name: string;
  designation: string | null;
  glyph: GlyphKey;
  color: string;
  hostility: number;
  behaviour: string;
  /** Shown on the field plate alongside class and hostility. */
  speed: Speed;
  sourceUrl: string;
}

// ---------------------------------------------------------------------------
// Log events
// ---------------------------------------------------------------------------

export type LogSeverity = 'flavour' | 'notable' | 'major' | 'critical';

export interface LogEvent {
  /** Monotonic across the whole run. Clients ack the highest id they have seen. */
  id: number;
  /** Sim-time seconds. */
  t: number;
  levelId: string;
  /** Null for level-wide events with no single subject. */
  wandererId: number | null;
  kind:
    | 'arrival'
    | 'encounter'
    | 'nearMiss'
    | 'phenomenon'
    | 'exitFound'
    | 'exitMissed'
    | 'levelChange'
    | 'itemFound'
    | 'itemUsed'
    | 'outpost'
    | 'infection'
    | 'death'
    | 'uncharted'
    | 'milestone';
  severity: LogSeverity;
  /** Already-rendered found-footage prose. The client never assembles text. */
  text: string;
}

// ---------------------------------------------------------------------------
// Per-frame payloads
// ---------------------------------------------------------------------------

/**
 * Summary for every level, every frame. Cheap (11 rows), and it drives the level
 * rail's occupancy pips, danger chips, heat sparkline and contact pulse — the
 * instrument that answers "which tab should I click".
 */
export interface LevelSummary {
  levelId: string;
  wanderers: number;
  entities: number;
  /** Entities currently in `contact` with someone here. */
  contacts: number;
  /** 0-1 event intensity over the last 60 sim minutes. */
  heat: number;
  deathsHere: number;
  /** Sim seconds since anyone was on this level. -1 if never. */
  lastSeenSimSec: number;
}

/**
 * Positions for one level. Only sent for levels the client has declared interest
 * in — a viewer looking at Level 2 does not need Level 7's entity positions.
 *
 * Parallel arrays rather than objects: they serialise compactly and let the
 * renderer iterate without allocating.
 */
export interface LevelDots {
  levelId: string;
  wanderer: {
    ids: number[];
    /** Interleaved x,y. */
    xy: number[];
    /** Interleaved x,y from the previous tick, for client-side lerp. */
    prevXy: number[];
    /** Ordinal into WANDERER_STATES. */
    state: number[];
    /** 0-255 packed vitals. */
    health: number[];
    sanity: number[];
    /** Ordinal into THREAT_STATES: worst threat currently on them. */
    threat: number[];
    /** Index into EntityWireInfo[] of the thing threatening them, or -1. */
    threatBy: number[];
    /** True when carrying a working light. Drives the reveal radius. */
    lit: boolean[];
  };
  entity: {
    ids: number[];
    xy: number[];
    prevXy: number[];
    /** Index into the run's EntityWireInfo[] table. */
    defIdx: number[];
    /** Ordinal into THREAT_STATES. */
    threat: number[];
    /** Wanderer id being hunted, or -1. */
    targetId: number[];
  };
}

/** Run-wide counters for the ARCHIVE block. */
export interface RunCounters {
  runId: string;
  /** How many wanderers have entered since the run began. */
  totalArrivals: number;
  totalDeaths: number;
  /** Deepest sortKey any wanderer has reached this run. */
  deepestSortKey: number;
  deepestLevelId: string;
  /** Cause -> count, for the causes-of-death leaderboard. */
  causes: Record<string, number>;
  /** Wall-clock ms the sim process has been accumulating time for. */
  uptimeSimSec: number;
}

export interface SimFrame {
  protocol: number;
  tickSeq: number;
  simSec: number;
  /** Server wall-clock ms at which this frame was produced. */
  wallMs: number;
  /** Sim seconds per real second. A shared-world setting, not per-viewer. */
  simScale: number;
  paused: boolean;
  levels: LevelSummary[];
  dots: LevelDots[];
  counters: RunCounters;
  /** Living roster, including those currently off-map in uncharted levels. */
  roster: RosterEntry[];
}

export interface RosterEntry {
  id: number;
  levelId: string;
  state: number;
  health: number;
  sanity: number;
  hydration: number;
  stamina: number;
  threat: number;
  threatBy: number;
  /** Deepest level reached by this individual. */
  deepestLevelId: string;
  enteredAtSimSec: number;
  /** Sim seconds with no contact, for the UNCHARTED group. */
  silentForSimSec: number;
}

// ---------------------------------------------------------------------------
// Wanderer history, fetched on demand
// ---------------------------------------------------------------------------

export interface WandererHistory {
  id: number;
  info: WandererWireInfo;
  /** Bounded ring buffer, oldest first. */
  log: LogEvent[];
  inventory: Array<{ itemId: string; name: string; count: number; broken: boolean }>;
  infections: Array<{ infectionId: string; name: string; stage: number; stages: number }>;
  /** Every level they have set foot on, in order. */
  path: Array<{ levelId: string; atSimSec: number }>;
  /** Present once dead. */
  death: { atSimSec: number; levelId: string; cause: string; entityDefId: string | null } | null;
}

// ---------------------------------------------------------------------------
// Messages
// ---------------------------------------------------------------------------

export interface HelloMessage {
  type: 'hello';
  protocol: number;
  runId: string;
  /** Hash of the loaded content. A mismatch means the viewer should hard-reload. */
  contentHash: string;
  levels: LevelWireInfo[];
  entityTable: EntityWireInfo[];
  wanderers: WandererWireInfo[];
  frame: SimFrame;
  /** Tail of the chronicle so a fresh viewer has context immediately. */
  recentEvents: LogEvent[];
  /** True when this server permits viewers to change speed / pause. */
  allowControl: boolean;
}

export interface FrameMessage {
  type: 'frame';
  frame: SimFrame;
  /** Wanderers who joined since the last frame, so the client can name them. */
  newWanderers: WandererWireInfo[];
  /** Events since the client's acked id. */
  events: LogEvent[];
}

export interface HistoryMessage {
  type: 'history';
  requestId: number;
  history: WandererHistory | null;
}

/** Events the viewer missed while disconnected, for the AWAY DIGEST card. */
export interface AwayDigestMessage {
  type: 'awayDigest';
  sinceEventId: number;
  awaySimSec: number;
  /** Only major/critical events, capped. */
  highlights: LogEvent[];
  eventsMissed: number;
}

export type ServerMessage = HelloMessage | FrameMessage | HistoryMessage | AwayDigestMessage;

export interface SetInterestMessage {
  type: 'setInterest';
  levelIds: string[];
  pinnedWandererId: number | null;
}

export interface RequestHistoryMessage {
  type: 'requestHistory';
  requestId: number;
  wandererId: number;
}

export interface AckMessage {
  type: 'ack';
  eventId: number;
}

/**
 * Speed and pause are SERVER settings — the world is shared, so one viewer
 * changing speed changes it for everyone. The server rejects these unless
 * ALLOW_LOCAL_CONTROL is set, and the UI states the consequence plainly rather
 * than pretending each viewer has their own clock.
 */
export interface ControlMessage {
  type: 'control';
  simScale?: number;
  paused?: boolean;
}

/** Sent on connect so the server can compute the away digest. */
export interface ResumeMessage {
  type: 'resume';
  lastEventId: number;
  lastSeenWallMs: number;
}

export type ClientMessage =
  SetInterestMessage | RequestHistoryMessage | AckMessage | ControlMessage | ResumeMessage;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export function stateName(ordinal: number): WandererState {
  return WANDERER_STATES[ordinal] ?? 'exploring';
}

export function threatName(ordinal: number): ThreatState {
  return THREAT_STATES[ordinal] ?? 'idle';
}

export function stateOrdinal(s: WandererState): number {
  return WANDERER_STATES.indexOf(s);
}

export function threatOrdinal(s: ThreatState): number {
  return THREAT_STATES.indexOf(s);
}

/** Vitals travel as 0-255 bytes; the UI wants 0-1. */
export function unpackVital(byte: number): number {
  return byte / 255;
}

export function packVital(unit: number): number {
  return Math.max(0, Math.min(255, Math.round(unit * 255)));
}
