/**
 * Engine-internal state shapes.
 *
 * These are the mutable objects the simulation advances. They are NOT the wire
 * format — `src/shared/protocol.ts` owns that, and `world.viewFrame()` projects
 * from these into it. Keeping them separate means the engine can carry as much
 * bookkeeping as it likes without inflating what every viewer downloads ten times
 * a second.
 */
import type { LogSeverity, ThreatState, WandererState } from '../shared/protocol';
import type { ArchetypeStats } from '../content/schema';

export type WandererId = number;
export type EntityInstanceId = number;

export interface Vitals {
  /** All 0..1. Health at 0 is death; the others kill by draining health. */
  health: number;
  hydration: number;
  stamina: number;
  sanity: number;
}

export interface InventoryEntry {
  itemId: string;
  count: number;
  /** Equipment only: sim hours of use remaining. Null for consumables. */
  hoursLeft: number | null;
}

export interface ActiveInfection {
  infectionId: string;
  stage: number;
  /** Sim seconds until the next stage. */
  nextStageIn: number;
}

export interface LogEntry {
  id: number;
  t: number;
  levelId: string;
  kind: string;
  severity: LogSeverity;
  text: string;
}

/**
 * A fixed-capacity ring buffer.
 *
 * Every wanderer keeps a log and the global chronicle keeps everything, so both
 * would grow without bound over a multi-day run. Bounding them is what makes an
 * unattended run cost flat memory, which the soak test asserts.
 */
export class RingBuffer<T> {
  private readonly items: (T | undefined)[];
  private head = 0;
  private count = 0;

  constructor(readonly capacity: number) {
    this.items = new Array<T | undefined>(capacity);
  }

  push(item: T): void {
    this.items[this.head] = item;
    this.head = (this.head + 1) % this.capacity;
    if (this.count < this.capacity) this.count++;
  }

  get size(): number {
    return this.count;
  }

  /** Oldest first. */
  toArray(): T[] {
    const out: T[] = [];
    const start = (this.head - this.count + this.capacity) % this.capacity;
    for (let i = 0; i < this.count; i++) {
      const v = this.items[(start + i) % this.capacity];
      if (v !== undefined) out.push(v);
    }
    return out;
  }

  /** Newest first, at most `n`. */
  latest(n: number): T[] {
    const all = this.toArray();
    return all.slice(Math.max(0, all.length - n)).reverse();
  }

  clear(): void {
    this.items.fill(undefined);
    this.head = 0;
    this.count = 0;
  }
}

export interface Wanderer {
  id: WandererId;
  /** Subject designation, e.g. "B-07". */
  tag: string;
  name: string;
  archetypeId: string;
  /** Copied from the archetype at spawn so per-individual variation can be added. */
  stats: ArchetypeStats;
  /** 0..360, derived from the id so every client agrees without being told. */
  hue: number;

  levelId: string;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /** Heading in radians. Kept so movement reads as walking, not teleporting. */
  heading: number;

  state: WandererState;
  /** Sim seconds remaining in the current state, when it is time-boxed. */
  stateFor: number;

  vitals: Vitals;
  inventory: InventoryEntry[];
  infections: ActiveInfection[];

  /** Outpost id when lingering, else null. */
  atOutpostId: string | null;
  /** Level ids this wanderer has intel for. Doubles exit-search rate. */
  intel: Set<string>;

  /** Fraction of this level explored, 0..1. Feeds exit discovery. */
  coverage: number;
  /** Chunk keys visited on the current level, for coverage. Bounded. */
  visited: Set<string>;

  /** Worst threat currently on them, and what is causing it. */
  threat: ThreatState;
  threatBy: EntityInstanceId | null;

  enteredAtSimSec: number;
  arrivedOnLevelAtSimSec: number;
  deepestSortKey: number;
  deepestLevelId: string;
  /** Every level set foot on, in order. Bounded. */
  path: Array<{ levelId: string; atSimSec: number }>;

  log: RingBuffer<LogEntry>;

  /** Set while off-map in an uncharted level. */
  uncharted: { levelId: string; sinceSimSec: number; dwellSec: number } | null;

  alive: boolean;
  death: {
    atSimSec: number;
    levelId: string;
    cause: string;
    entityDefId: string | null;
  } | null;

  /** Movement multiplier from a `slow` effect, with an expiry. */
  slowFactor: number;
  slowFor: number;
}

export interface EntityInstance {
  id: EntityInstanceId;
  defId: string;
  levelId: string;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  threat: ThreatState;
  targetId: WandererId | null;
  /** Sim seconds before despawn when it has nothing to do. */
  ttl: number;
  /** Sim seconds until it may resolve another encounter, so contact is not spammy. */
  cooldown: number;
}

export interface LevelRuntime {
  levelId: string;
  seed: number;
  entities: EntityInstance[];
  /** Sim seconds of blackout remaining. Level 1's Flickering. */
  blackoutFor: number;
  deathsHere: number;
  lastSeenSimSec: number;
  /** Timestamps of recent events, for the level rail's heat sparkline. Bounded. */
  recentEventTimes: number[];
  /** Positions for this level's outposts, generated once from the level seed. */
  outpostPos: Map<string, { x: number; y: number }>;
}

export interface RunStats {
  runId: string;
  totalArrivals: number;
  totalDeaths: number;
  deepestSortKey: number;
  deepestLevelId: string;
  causes: Record<string, number>;
}
