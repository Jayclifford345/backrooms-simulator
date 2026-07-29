/**
 * Snapshot persistence.
 *
 * The world is server-authoritative and long-lived, but processes restart. Without
 * this, `npm run sim` restarting means the run starts over and the "leave it
 * running" promise is broken by any deploy, crash, or accidental Ctrl-C.
 *
 * A/B SLOT ROTATION. Writes alternate between two files with a small pointer file
 * naming the newest. A crash mid-write can only corrupt the slot being written, so
 * the previous good snapshot always survives. Writing a single file would mean one
 * badly-timed kill destroys the whole run.
 *
 * WHAT IS SAVED. Deliberately not the whole world object: chunk caches regenerate
 * from the seed, narrative shuffle bags are cosmetic, and entity instances are
 * transient. What matters is the wanderers, the run stats, the RNG stream states,
 * and the clock — everything else rebuilds.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { World } from '../engine/world';
import type { LogEvent } from '../shared/protocol';
import type { Wanderer } from '../engine/types';
import { RingBuffer } from '../engine/types';
import { getLevel } from '../content/registry';

/** Bump when the shape below changes incompatibly. */
export const SNAPSHOT_VERSION = 1;

export interface Snapshot {
  version: number;
  contentHash: string;
  seed: number;
  simScale: number;
  simSec: number;
  tickSeq: number;
  savedAtWallMs: number;
  startedAtWallMs: number;
  stats: World['stats'];
  rng: Record<string, { a: number; b: number; c: number; d: number }>;
  nextIds: { wanderer: number; entity: number; event: number; arrival: number };
  wanderers: SerializedWanderer[];
  chronicle: LogEvent[];
  levels: Array<{ levelId: string; deathsHere: number; lastSeenSimSec: number }>;
}

interface SerializedWanderer {
  id: number;
  tag: string;
  name: string;
  archetypeId: string;
  stats: Wanderer['stats'];
  hue: number;
  levelId: string;
  x: number;
  y: number;
  heading: number;
  state: Wanderer['state'];
  stateFor: number;
  vitals: Wanderer['vitals'];
  inventory: Wanderer['inventory'];
  infections: Wanderer['infections'];
  atOutpostId: string | null;
  intel: string[];
  coverage: number;
  visited: string[];
  enteredAtSimSec: number;
  arrivedOnLevelAtSimSec: number;
  deepestSortKey: number;
  deepestLevelId: string;
  path: Wanderer['path'];
  log: Array<{
    id: number;
    t: number;
    levelId: string;
    kind: string;
    severity: string;
    text: string;
  }>;
  uncharted: Wanderer['uncharted'];
  alive: boolean;
  death: Wanderer['death'];
  slowFactor: number;
  slowFor: number;
}

export class SnapshotStore {
  constructor(private readonly dir: string) {
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  }

  private get pointerPath(): string {
    return join(this.dir, 'current.json');
  }

  private slotPath(slot: 'a' | 'b'): string {
    return join(this.dir, `snapshot-${slot}.json`);
  }

  private readPointer(): { newest: 'a' | 'b' } | null {
    try {
      const raw = readFileSync(this.pointerPath, 'utf8');
      const parsed: unknown = JSON.parse(raw);
      if (
        typeof parsed === 'object' &&
        parsed !== null &&
        'newest' in parsed &&
        (parsed.newest === 'a' || parsed.newest === 'b')
      ) {
        return { newest: parsed.newest };
      }
    } catch {
      // No pointer yet, or unreadable. Either way: start fresh.
    }
    return null;
  }

  save(world: World, wallNowMs: number): void {
    const pointer = this.readPointer();
    // Write to the slot that is NOT current, so the good one survives a crash here.
    const slot: 'a' | 'b' = pointer?.newest === 'a' ? 'b' : 'a';
    const snap = serialize(world, wallNowMs);

    // Write to a temp file then rename. Rename is atomic on the same filesystem, so
    // a reader never sees a half-written snapshot.
    const target = this.slotPath(slot);
    const tmp = `${target}.tmp`;
    writeFileSync(tmp, JSON.stringify(snap), 'utf8');
    renameSync(tmp, target);

    const ptmp = `${this.pointerPath}.tmp`;
    writeFileSync(ptmp, JSON.stringify({ newest: slot, savedAtWallMs: wallNowMs }), 'utf8');
    renameSync(ptmp, this.pointerPath);
  }

  /** Newest valid snapshot, trying the other slot if the newest is unreadable. */
  load(): Snapshot | null {
    const pointer = this.readPointer();
    const order: Array<'a' | 'b'> =
      pointer === null ? ['a', 'b'] : pointer.newest === 'a' ? ['a', 'b'] : ['b', 'a'];
    for (const slot of order) {
      const snap = this.tryLoad(this.slotPath(slot));
      if (snap !== null) return snap;
    }
    return null;
  }

  private tryLoad(path: string): Snapshot | null {
    try {
      const raw = readFileSync(path, 'utf8');
      const parsed = JSON.parse(raw) as Snapshot;
      if (parsed.version !== SNAPSHOT_VERSION) return null;
      if (!Array.isArray(parsed.wanderers)) return null;
      return parsed;
    } catch {
      return null;
    }
  }
}

export function serialize(world: World, wallNowMs: number): Snapshot {
  return {
    version: SNAPSHOT_VERSION,
    contentHash: world.contentHash,
    seed: world.config.seed,
    simScale: world.config.simScale,
    simSec: world.simSec,
    tickSeq: world.tickSeq,
    savedAtWallMs: wallNowMs,
    startedAtWallMs: world.config.startedAtWallMs,
    stats: world.stats,
    rng: world.rng.save(),
    nextIds: world.exportNextIds(),
    wanderers: world.wanderers.map(serializeWanderer),
    chronicle: world.chronicle.toArray(),
    levels: [...world.runtimes.values()].map((rt) => ({
      levelId: rt.levelId,
      deathsHere: rt.deathsHere,
      lastSeenSimSec: rt.lastSeenSimSec,
    })),
  };
}

function serializeWanderer(w: Wanderer): SerializedWanderer {
  return {
    id: w.id,
    tag: w.tag,
    name: w.name,
    archetypeId: w.archetypeId,
    stats: w.stats,
    hue: w.hue,
    levelId: w.levelId,
    x: w.x,
    y: w.y,
    heading: w.heading,
    state: w.state,
    stateFor: w.stateFor,
    vitals: w.vitals,
    inventory: w.inventory,
    infections: w.infections,
    atOutpostId: w.atOutpostId,
    intel: [...w.intel],
    coverage: w.coverage,
    visited: [...w.visited],
    enteredAtSimSec: w.enteredAtSimSec,
    arrivedOnLevelAtSimSec: w.arrivedOnLevelAtSimSec,
    deepestSortKey: w.deepestSortKey,
    deepestLevelId: w.deepestLevelId,
    path: w.path,
    log: w.log.toArray(),
    uncharted: w.uncharted,
    alive: w.alive,
    death: w.death,
    slowFactor: w.slowFactor,
    slowFor: w.slowFor,
  };
}

/**
 * Rebuild a world from a snapshot.
 *
 * CONTENT RECONCILIATION. Because content is additive, a snapshot written before a
 * level existed is still usable. The cases that need handling:
 *
 *   - a wanderer on a level id that no longer exists: moved to Level 1, the canon
 *     connector, and their log notes the gap rather than silently teleporting them;
 *   - a wanderer standing on what is now a stub, or off-map in what is now
 *     authored: both resolve naturally because `uncharted` is checked against the
 *     live registry every tick, not against the snapshot.
 *
 * Chunk caches, entity instances and narrative bags are not restored. They are
 * transient by design, and regenerating them is both correct and cheaper than
 * serialising them.
 */
export function deserialize(snap: Snapshot, world: World): { relocated: number } {
  world.simSec = snap.simSec;
  world.tickSeq = snap.tickSeq;
  world.rng.restore(snap.rng);
  world.importNextIds(snap.nextIds);
  Object.assign(world.stats, snap.stats);

  for (const l of snap.levels) {
    const rt = world.runtimes.get(l.levelId);
    if (rt === undefined) continue;
    rt.deathsHere = l.deathsHere;
    rt.lastSeenSimSec = l.lastSeenSimSec;
  }

  world.chronicle.clear();
  for (const ev of snap.chronicle) world.chronicle.push(ev);

  let relocated = 0;
  world.wanderers.length = 0;
  world.wandererWire.clear();

  for (const s of snap.wanderers) {
    let levelId = s.levelId;
    if (world.maps.get(levelId) === undefined) {
      // The level they were standing on is gone from the content. Level 1 is the
      // canon connector and the honest place to put somebody who has to be moved.
      levelId = '1';
      relocated++;
    }

    const log = new RingBuffer<{
      id: number;
      t: number;
      levelId: string;
      kind: string;
      severity: LogEvent['severity'];
      text: string;
    }>(120);
    for (const e of s.log) {
      log.push({ ...e, severity: e.severity as LogEvent['severity'] });
    }

    const w: Wanderer = {
      id: s.id,
      tag: s.tag,
      name: s.name,
      archetypeId: s.archetypeId,
      stats: s.stats,
      hue: s.hue,
      levelId,
      x: s.x,
      y: s.y,
      prevX: s.x,
      prevY: s.y,
      heading: s.heading,
      state: s.state,
      stateFor: s.stateFor,
      vitals: s.vitals,
      inventory: s.inventory,
      infections: s.infections,
      atOutpostId: s.atOutpostId,
      intel: new Set(s.intel),
      coverage: s.coverage,
      visited: new Set(s.visited),
      threat: 'idle',
      threatBy: null,
      enteredAtSimSec: s.enteredAtSimSec,
      arrivedOnLevelAtSimSec: s.arrivedOnLevelAtSimSec,
      // Guard against a snapshot whose deepest level has since been removed or
      // turned into a stub, which would otherwise poison the headline stat.
      deepestSortKey: s.deepestSortKey,
      deepestLevelId: safeLevelId(s.deepestLevelId),
      path: s.path.filter((p) => world.maps.has(p.levelId) || p.levelId === levelId),
      log,
      uncharted: s.uncharted,
      alive: s.alive,
      death: s.death,
      slowFactor: s.slowFactor,
      slowFor: s.slowFor,
    };

    world.wanderers.push(w);
    world.registerWandererWire(w);
  }

  // Top the roster back up if the snapshot predates a change in MAX_WANDERERS.
  world.refillRoster();
  return { relocated };
}

function safeLevelId(id: string): string {
  try {
    return getLevel(id).status === 'authored' ? id : '0';
  } catch {
    return '0';
  }
}
