/**
 * Entity behaviour and detection.
 *
 * Seven behaviours cover the whole canon roster. They are deliberately cheap —
 * steering rules, not planners — because the interesting part is not the pathing,
 * it is whether the thing has noticed you and how the encounter resolves.
 *
 * Threat state (`idle | aware | hunting | contact`) is computed HERE and shipped on
 * the wire. The client must never infer it from distance deltas: that flickers when
 * two entities swap which is closest, and it is outright wrong the moment a
 * wanderer changes level.
 */
import type { EntityDef, Level } from '../../content/schema';
import { getEntity } from '../../content/registry';
import { SPEED_UNITS_PER_SIM_HOUR } from '../../shared/types';
import type { Rng } from '../rng';
import type { EntityInstance, LevelRuntime, Wanderer } from '../types';
import type { LevelMap } from '../map/levelMap';
import { hasWorkingLight } from './effects';

/**
 * How detectable a wanderer is to a given entity right now, 0..1+.
 *
 * This is where several canon details become mechanics rather than flavour:
 *   - Smilers and Deathmoths are drawn to LIGHT, so carrying a working torch makes
 *     you more visible to them, not less.
 *   - Sound-hunters (The Thing, Tiny, Wranglers) key off movement, so Tiny's
 *     documented counter — hold still and make no noise — genuinely works.
 *   - Stealth reduces everything, which is what a Scavenger's build is for.
 *   - Darkness suppresses sight but does nothing for sound.
 */
export function detectability(w: Wanderer, def: EntityDef, lvl: Level, blackout: boolean): number {
  const lit = hasWorkingLight(w);
  const moving = w.state === 'exploring' || w.state === 'scavenging' || w.state === 'fleeing';
  const loud = w.state === 'fleeing' || w.state === 'fighting';
  const hidden = w.state === 'hiding';

  // A level that is dark by nature, or dark right now because the lights failed.
  const dark = blackout || lvl.theme.lighting.ambient < 0.25;

  let best = 0;
  for (const sense of def.senses) {
    let s = 0;
    switch (sense) {
      case 'sight':
        s = dark ? (lit ? 0.7 : 0.15) : 1;
        break;
      case 'light':
        // Only detects you if you are carrying one, and then very well.
        s = lit ? 1.25 : dark ? 0.1 : 0.5;
        break;
      case 'sound':
        s = loud ? 1.3 : moving ? 0.85 : hidden ? 0.15 : 0.4;
        break;
      case 'vibration':
        s = moving ? 0.95 : 0.25;
        break;
      case 'smell':
        s = 0.7;
        break;
      case 'thought':
        // Windows and Partygoers. Composure is the only defence.
        s = 1.1 - w.stats.composure * 0.5;
        break;
    }
    if (s > best) best = s;
  }

  if (hidden) best *= 0.45;
  best *= 1 - w.stats.stealth * 0.4;
  return best;
}

/** Squared distance, to keep sqrt out of the inner loop. */
function dist2(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export interface AITickResult {
  /** Instances whose contact range was reached this tick, ready to resolve. */
  contacts: Array<{ instance: EntityInstance; wanderer: Wanderer }>;
}

/**
 * Advance every entity on a level by one tick.
 *
 * Behaviours differ in how they acquire a target and how they close, not in the
 * bookkeeping, so the shared parts live here and the switch is small.
 */
export function tickEntities(
  runtime: LevelRuntime,
  lvl: Level,
  map: LevelMap,
  wanderers: Wanderer[],
  dtSimSec: number,
  rng: Rng,
): AITickResult {
  const result: AITickResult = { contacts: [] };
  const blackout = runtime.blackoutFor > 0;
  const hours = dtSimSec / 3600;

  for (let i = runtime.entities.length - 1; i >= 0; i--) {
    const inst = runtime.entities[i];
    if (inst === undefined) continue;
    const def = getEntity(inst.defId);

    inst.prevX = inst.x;
    inst.prevY = inst.y;
    if (inst.cooldown > 0) inst.cooldown -= dtSimSec;

    // --- Acquire or keep a target ---------------------------------------
    let target: Wanderer | null = null;
    if (inst.targetId !== null) {
      target = wanderers.find((w) => w.id === inst.targetId && w.alive) ?? null;
      if (target === null) inst.targetId = null;
    }

    if (target === null) {
      let bestScore = 0;
      for (const w of wanderers) {
        if (!w.alive) continue;
        const d2 = dist2(inst.x, inst.y, w.x, w.y);
        const detect = detectability(w, def, lvl, blackout);
        const range = def.detectRange * detect;
        if (d2 > range * range) continue;
        // Prefer closer and more detectable prey. Skin-Stealers additionally
        // prefer the isolated, per canon; approximated by ignoring anyone at a camp.
        if (def.behaviour === 'mimic' && w.atOutpostId !== null) continue;
        const score = detect * (1 - Math.sqrt(d2) / Math.max(1, range));
        if (score > bestScore) {
          bestScore = score;
          target = w;
        }
      }
      if (target !== null) inst.targetId = target.id;
    }

    // --- Threat state ----------------------------------------------------
    if (target === null) {
      inst.threat = 'idle';
    } else {
      const d = Math.sqrt(dist2(inst.x, inst.y, target.x, target.y));
      if (d <= def.contactRange) inst.threat = 'contact';
      else if (d <= def.detectRange * 0.55) inst.threat = 'hunting';
      else inst.threat = 'aware';
    }

    // --- Move -------------------------------------------------------------
    const speedUnits = SPEED_UNITS_PER_SIM_HOUR[def.speed] * hours;
    if (speedUnits > 0) {
      if (target !== null && (inst.threat === 'hunting' || inst.threat === 'contact')) {
        // Close on the target. Ambushers hold still until genuinely close, which is
        // what makes them ambushers rather than slow chasers.
        const holdStill = def.behaviour === 'ambusher' && inst.threat !== 'contact';
        if (!holdStill) {
          moveToward(inst, target.x, target.y, speedUnits, map);
        }
      } else if (def.behaviour !== 'lurer') {
        // Lurers are stationary by nature — Windows do not roam. Everything else
        // wanders.
        const a = rng.range(0, Math.PI * 2);
        moveToward(
          inst,
          inst.x + Math.cos(a) * 200,
          inst.y + Math.sin(a) * 200,
          speedUnits * 0.4,
          map,
        );
      }
    }

    // --- Contact ---------------------------------------------------------
    if (target !== null && inst.threat === 'contact' && inst.cooldown <= 0) {
      result.contacts.push({ instance: inst, wanderer: target });
      // Half a sim hour. A chase should be one dramatic beat, not the same entity
      // mauling somebody four times before they get out of the corridor.
      inst.cooldown = 1800;
    }

    // --- Despawn ---------------------------------------------------------
    // TTL always runs down, including while hunting. Otherwise an entity that
    // acquires a target it can never quite reach lives forever, and levels silt up
    // with immortal pursuers over a multi-day run.
    inst.ttl -= dtSimSec;
    if (inst.ttl <= 0) {
      // Something mid-chase gets a grace period rather than vanishing off the map
      // in front of the viewer, which would read as a bug.
      if (inst.threat === 'contact' || inst.threat === 'hunting') {
        inst.ttl = 300;
        if (rng.chance(0.25)) {
          inst.targetId = null;
          inst.threat = 'idle';
        }
      } else {
        runtime.entities.splice(i, 1);
      }
    }
  }

  return result;
}

function moveToward(
  inst: EntityInstance,
  tx: number,
  ty: number,
  dist: number,
  map: LevelMap,
): void {
  const dx = tx - inst.x;
  const dy = ty - inst.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-3) return;
  const nx = inst.x + (dx / len) * dist;
  const ny = inst.y + (dy / len) * dist;
  if (map.isWalkable(nx, ny)) {
    inst.x = nx;
    inst.y = ny;
    return;
  }
  // Blocked: slide along whichever axis is still open, so entities round corners
  // instead of grinding against a wall.
  if (map.isWalkable(nx, inst.y)) {
    inst.x = nx;
  } else if (map.isWalkable(inst.x, ny)) {
    inst.y = ny;
  }
}

/**
 * How densely each survival class populates, relative to its content caps.
 *
 * The canon classes have to mean something mechanically or they are decoration.
 * A Class 1 level carries a fraction of the population a Class 5 one does, which is
 * what makes Level 4 a place people genuinely recover and Level 9 a place they die.
 */
const SPAWN_DENSITY_BY_CLASS: Record<string, number> = {
  '0': 0.2,
  '1': 0.35,
  '2': 0.6,
  '3': 0.85,
  '4': 1,
  '5': 1.2,
  habitable: 0.3,
  deadzone: 1.1,
  // Level 6 is "pending" and has no entities at all, so this never applies to it.
  pending: 0.8,
  unknown: 0.8,
};

/**
 * Spawn entities around the wanderers on a level, up to each definition's cap.
 *
 * Spawning in a ring rather than on screen matters: an entity that pops into
 * existence next to someone reads as unfair, whereas one that appears at the edge
 * of the viewport and closes reads as a threat the viewer got to see coming. That
 * is the whole point of the "entities approaching them" requirement.
 */
export function spawnEntities(
  runtime: LevelRuntime,
  lvl: Level,
  map: LevelMap,
  wanderers: Wanderer[],
  dtSimSec: number,
  nextId: () => number,
  rng: Rng,
): void {
  if (lvl.sim.entities.length === 0 || wanderers.length === 0) return;

  const counts = new Map<string, number>();
  for (const e of runtime.entities) {
    counts.set(e.defId, (counts.get(e.defId) ?? 0) + 1);
  }

  const hours = dtSimSec / 3600;
  // Class 1 levels are documented as safe, and a safe level has to actually be
  // safe or the survival classes mean nothing. This scales how densely a level
  // populates, so Level 1 and Level 4 are genuinely calmer than Level 3 and 9.
  const density = SPAWN_DENSITY_BY_CLASS[lvl.survivalClass] ?? 1;

  for (const ref of lvl.sim.entities) {
    const have = counts.get(ref.defId) ?? 0;
    const cap = Math.max(1, Math.round(ref.maxConcurrent * density));
    if (have >= cap) continue;

    // A RATE, per sim hour, not a per-tick probability. This was the single worst
    // tuning bug in the engine: expressed per tick, at six sim seconds a tick, it
    // fired six hundred times an sim hour and turned every level into a meat
    // grinder regardless of its class.
    const ratePerHour = ref.weight * 0.14 * density * (cap - have);
    if (!rng.chance(1 - Math.exp(-ratePerHour * hours))) continue;

    const anchor = rng.pick(wanderers);
    const def = getEntity(ref.defId);
    // Just outside detection range, so it has to close before it notices anyone.
    const radius = def.detectRange * rng.range(1.1, 1.8);
    const a = rng.range(0, Math.PI * 2);
    const spot = map.findOpenNear(
      anchor.x + Math.cos(a) * radius,
      anchor.y + Math.sin(a) * radius,
      rng,
    );

    runtime.entities.push({
      id: nextId(),
      defId: ref.defId,
      levelId: lvl.id,
      x: spot.x,
      y: spot.y,
      prevX: spot.x,
      prevY: spot.y,
      threat: 'idle',
      targetId: null,
      ttl: rng.range(1800, 10800),
      cooldown: 0,
    });
  }
}
