/**
 * Vitals, and the slow ways the Backrooms kills people.
 *
 * Most deaths down here are not dramatic. A wanderer runs out of water on a level
 * with nothing hostile on it, or their sanity goes and they stop being able to find
 * a door they have walked past four times. Modelling that properly is what makes
 * Level 0 — safe, entity-devoid, class 1 — a place people actually die.
 */
import type { Level } from '../../content/schema';
import type { Vitals, Wanderer } from '../types';

export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** Per sim hour, at attrition/dread 1. */
const HYDRATION_DRAIN = 0.055;
const STAMINA_DRAIN_EXPLORING = 0.075;
const STAMINA_RECOVER_RESTING = 0.22;
const SANITY_DRAIN = 0.022;
const SANITY_RECOVER_RESTING = 0.05;

/** Health loss per sim hour once a vital has bottomed out. */
const DEHYDRATION_DAMAGE = 0.09;
const EXHAUSTION_DAMAGE = 0.03;
const DESPAIR_DAMAGE = 0.05;

export function freshVitals(): Vitals {
  return { health: 1, hydration: 1, stamina: 1, sanity: 1 };
}

/**
 * Advance vitals for one tick.
 *
 * Returns a cause-of-death string when this tick killed them, else null. The caller
 * owns the actual death bookkeeping — this function only decides.
 */
export function tickVitals(w: Wanderer, lvl: Level, dtSimSec: number): string | null {
  const hours = dtSimSec / 3600;
  const v = w.vitals;

  const resting = w.state === 'resting' || w.state === 'lingering';
  const moving = w.state === 'exploring' || w.state === 'scavenging' || w.state === 'fleeing';

  // Hydration always falls; hot levels (Level 2's machinery, Level 7's cold water)
  // multiply it through `attrition`.
  v.hydration = clamp01(v.hydration - HYDRATION_DRAIN * lvl.sim.attrition * hours);

  if (resting) {
    v.stamina = clamp01(v.stamina + STAMINA_RECOVER_RESTING * hours);
  } else if (moving) {
    const exertion = w.state === 'fleeing' ? 2.6 : 1;
    v.stamina = clamp01(v.stamina - STAMINA_DRAIN_EXPLORING * exertion * lvl.sim.attrition * hours);
  }

  // Sanity. `dread` is the per-level multiplier, and it is the number that makes
  // Level 6 the worst place in the run despite containing nothing at all.
  //
  // Resting only helps somewhere that is actually restful: sitting down in the dark
  // on Level 6 does not restore anyone's composure, so recovery is scaled down by
  // dread rather than being a flat bonus.
  if (resting) {
    v.sanity = clamp01(v.sanity + (SANITY_RECOVER_RESTING / lvl.sim.dread) * hours);
  } else {
    // Composure resists it. An archetype with high composure lasts markedly longer
    // in the dark than one without.
    const resist = 0.45 + 0.55 * (1 - w.stats.composure);
    v.sanity = clamp01(v.sanity - SANITY_DRAIN * lvl.sim.dread * resist * hours);
  }

  // Bottomed-out vitals convert into health loss, which is what actually kills.
  let damage = 0;
  if (v.hydration <= 0) damage += DEHYDRATION_DAMAGE;
  if (v.stamina <= 0) damage += EXHAUSTION_DAMAGE;
  if (v.sanity <= 0) damage += DESPAIR_DAMAGE;
  if (damage > 0) {
    // Grit buys time, not immunity.
    v.health = clamp01(v.health - damage * (1.25 - 0.5 * w.stats.grit) * hours);
  } else if (resting && v.hydration > 0.3) {
    // Slow natural recovery, only somewhere safe enough to stop and with water.
    v.health = clamp01(v.health + 0.035 * hours);
  }

  if (v.health <= 0) {
    if (v.hydration <= 0) return 'ran out of water';
    if (v.sanity <= 0) return 'stopped looking for a way out';
    if (v.stamina <= 0) return 'could not go any further';
    return 'succumbed to injuries';
  }
  return null;
}

/** 0..1 urgency of the wanderer's worst problem. Drives the brain's choices. */
export function distress(w: Wanderer): number {
  const v = w.vitals;
  return clamp01(Math.max(1 - v.health, 1 - v.hydration, 1 - v.stamina, 1 - v.sanity));
}
