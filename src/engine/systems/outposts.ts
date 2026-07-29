/**
 * Camps, and why people stop at them.
 *
 * Two requirements land here. "People may linger at some of the camps" is
 * `lingerAffinity`, and it is what stops the roster marching downward at a uniform
 * rate — someone who reaches Base Gamma or the Homely Hotel may still be there sim
 * days later, which is both canon and much more interesting to watch.
 *
 * The other is that hostile outposts look exactly like safe ones. Scylla Colony,
 * Fort Surrender, Amor Incrementum and the Cerberus facility are all documented
 * traps, and preserving that means a wanderer walking toward what the viewer can
 * see is a hostile camp — with no way to warn them.
 */
import type { Level, OutpostDef } from '../../content/schema';
import { getOutpost } from '../../content/registry';
import { Rng, hash3 } from '../rng';
import type { LevelRuntime, Wanderer } from '../types';
import type { LevelMap } from '../map/levelMap';
import { clamp01 } from './vitals';

/** How close a wanderer has to get to count as arrived. */
export const OUTPOST_RADIUS = 220;

/**
 * Place a level's outposts deterministically from its seed.
 *
 * Positions are part of the level's identity, so they are derived from the seed and
 * shipped to viewers in `hello` — the client needs them to draw the map, and the
 * server needs them to decide who has arrived.
 */
export function placeOutposts(
  lvl: Level,
  seed: number,
  map: LevelMap,
): Map<string, { x: number; y: number }> {
  const out = new Map<string, { x: number; y: number }>();
  lvl.sim.outposts.forEach((id, i) => {
    const rng = new Rng(hash3(seed ^ 0x0a71c057, i, id.length));
    // Spread them out enough that a wanderer does not stumble between two by
    // accident, but close enough to the origin that they are findable.
    const angle = (i / Math.max(1, lvl.sim.outposts.length)) * Math.PI * 2 + rng.range(-0.4, 0.4);
    const radius = rng.range(1200, 5200);
    const spot = map.findOpenNear(Math.cos(angle) * radius, Math.sin(angle) * radius, rng);
    out.set(id, spot);
  });
  return out;
}

export interface NearestOutpost {
  def: OutpostDef;
  dist: number;
  x: number;
  y: number;
}

export function nearestOutpost(w: Wanderer, runtime: LevelRuntime): NearestOutpost | null {
  let best: NearestOutpost | null = null;
  for (const [id, pos] of runtime.outpostPos) {
    const d = Math.hypot(pos.x - w.x, pos.y - w.y);
    if (best === null || d < best.dist) {
      best = { def: getOutpost(id), dist: d, x: pos.x, y: pos.y };
    }
  }
  return best;
}

export type OutpostEvent =
  | { kind: 'arrive'; outpostId: string }
  | { kind: 'hostile'; outpostId: string; lethal: boolean }
  | { kind: 'intel'; outpostId: string }
  | { kind: 'leave'; outpostId: string };

/**
 * Handle arriving at, benefiting from, and leaving a camp.
 *
 * Services are applied on arrival rather than per tick, so a camp is a step change
 * in someone's prospects — which is what makes reaching one feel like a win.
 */
export function tickOutpost(w: Wanderer, runtime: LevelRuntime, rng: Rng): OutpostEvent[] {
  const events: OutpostEvent[] = [];

  // Already at one: leave when the brain stops choosing to linger.
  if (w.atOutpostId !== null) {
    if (w.state !== 'lingering' && w.state !== 'resting') {
      events.push({ kind: 'leave', outpostId: w.atOutpostId });
      w.atOutpostId = null;
    }
    return events;
  }

  const near = nearestOutpost(w, runtime);
  if (near === null || near.dist > OUTPOST_RADIUS) return events;

  const op = near.def;

  if (op.hostile) {
    // Whatever happens here, it is bad. Lethality scales with how bad the page
    // says the place is — Cerberus uses lethal force, Blue Salvation just does not
    // want you knocking.
    const lethal = rng.chance(op.faction === 'hostile' ? 0.42 : 0.12);
    events.push({ kind: 'hostile', outpostId: op.id, lethal });
    if (!lethal) {
      w.vitals.health = clamp01(w.vitals.health - rng.range(0.15, 0.4));
      w.vitals.sanity = clamp01(w.vitals.sanity - rng.range(0.1, 0.3));
      // Pushed back out, and not inclined to try again.
      const away = rng.range(0, Math.PI * 2);
      w.x += Math.cos(away) * OUTPOST_RADIUS * 2.5;
      w.y += Math.sin(away) * OUTPOST_RADIUS * 2.5;
    }
    return events;
  }

  w.atOutpostId = op.id;
  events.push({ kind: 'arrive', outpostId: op.id });

  for (const service of op.services) {
    switch (service) {
      case 'heal':
        w.vitals.health = clamp01(w.vitals.health + 0.55);
        break;
      case 'resupply':
        // Handled by the caller, which owns the item registry side of things.
        break;
      case 'rest':
        w.vitals.stamina = clamp01(w.vitals.stamina + 0.5);
        w.vitals.sanity = clamp01(w.vitals.sanity + 0.3);
        break;
      case 'intel':
        // The biggest mechanical gift a camp gives: doubles exit-search rate.
        if (!w.intel.has(w.levelId)) {
          w.intel.add(w.levelId);
          events.push({ kind: 'intel', outpostId: op.id });
        }
        break;
      case 'trade':
      case 'recruit':
        w.vitals.sanity = clamp01(w.vitals.sanity + 0.12);
        break;
    }
  }

  return events;
}
