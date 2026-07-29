/**
 * Finding a way out.
 *
 * This is the mechanic the whole product rests on. Levels are infinite; the drama
 * is in the search, and the payoff has to feel like a hard-won breakthrough rather
 * than a timer expiring.
 *
 * The design constraint that shapes everything here: `exitDifficulty` is authored
 * per level in content, and it has to MEAN something. If the modifier stack
 * multiplies out to an arbitrary factor, then setting Level 6 to 0.88 tells you
 * nothing about how long a wanderer will spend there, and tuning one level's
 * number silently changes every other level's pacing.
 *
 * So the stack is normalised by the product of its own mid-range values
 * (`NOMINAL_MODIFIER_PRODUCT`). A wanderer with average stats, average vitals, half
 * the level covered and no intel searches at exactly the rate `exitDifficulty`
 * implies. Everything else is a legible deviation from that baseline.
 */
import type { ExitDef, Level } from '../../content/schema';
import type { Rng } from '../rng';
import type { Wanderer } from '../types';

/**
 * Expected breakthroughs per sim hour for a nominal wanderer on a level with
 * `exitDifficulty` 0. Tuned so an easy level (0.15-0.2) takes a couple of sim
 * hours and a wall (0.88) takes sim days.
 */
const BASE_RATE = 1.35;

/**
 * The product of every modifier at its nominal value. Dividing by this is what
 * makes `exitDifficulty` a real dial rather than one input among seven.
 *
 * nominal: coverage 0.5, knowledge 0.5, sanity 0.75, stamina 0.75, no intel,
 * exploring.
 */
const NOMINAL_MODIFIER_PRODUCT =
  (0.4 + 0.6 * 0.5) * // coverage
  (0.5 + 0.5 * 0.5) * // knowledge
  lerp(0.35, 1.0, 0.75) * // sanity
  lerp(0.5, 1.0, 0.75); // stamina

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

/**
 * How hard a wanderer is currently searching, in expected finds per sim hour.
 *
 * Every factor here is deliberately legible in the UI: a viewer watching someone's
 * sanity fall should be able to understand why they have stopped making progress.
 */
export function searchRatePerSimHour(w: Wanderer, lvl: Level): number {
  // You do not find exits while asleep, hiding, fighting, or sitting in a diner.
  const stateFactor =
    w.state === 'exploring'
      ? 1
      : w.state === 'scavenging'
        ? 0.45
        : w.state === 'fleeing'
          ? 0.2
          : 0.05;
  if (stateFactor <= 0) return 0;

  const raw =
    BASE_RATE *
    (1 - lvl.sim.exitDifficulty) *
    // Covering new ground pays off; circling a room you know does not.
    (0.4 + 0.6 * w.coverage) *
    // Hermits and veterans read a level faster than a rookie ever will.
    (0.5 + 0.5 * w.stats.knowledge) *
    // Panic makes you walk past the door. This is what makes sanity load-bearing.
    lerp(0.35, 1.0, w.vitals.sanity) *
    lerp(0.5, 1.0, w.vitals.stamina) *
    // Camp intel is the single biggest legitimate boost, and the reason reaching a
    // base is a visible win rather than a flavour note.
    (w.intel.has(lvl.id) ? 2.2 : 1) *
    stateFactor;

  return raw / NOMINAL_MODIFIER_PRODUCT;
}

export interface ExitOutcome {
  kind: 'none' | 'nearMiss' | 'found';
  exit?: ExitDef;
  /** True when the chosen exit killed them in transit. */
  lethal?: boolean;
}

/**
 * Roll for a breakthrough over `dtSimSec`.
 *
 * Near-misses matter as much as hits. Without them a level is silent for sim hours
 * and then abruptly resolves, and a viewer reads that as nothing happening. With
 * them the log shows effort — a stairwell that led back to the start, a corridor
 * walked twice — so the eventual find lands as a payoff.
 */
export function rollExit(w: Wanderer, lvl: Level, dtSimSec: number, rng: Rng): ExitOutcome {
  const ratePerHour = searchRatePerSimHour(w, lvl);
  if (ratePerHour <= 0) return { kind: 'none' };

  const hours = dtSimSec / 3600;
  // Poisson: probability of at least one success over the interval. Correct for
  // long catch-up timesteps, where a naive rate*dt would exceed 1.
  const pFind = 1 - Math.exp(-ratePerHour * hours);

  if (rng.chance(pFind)) {
    const exit = rng.weighted(lvl.sim.exits, (e) => e.rarity);
    if (exit === null) return { kind: 'none' };
    const lethal = exit.lethalChance > 0 && rng.chance(exit.lethalChance);
    return { kind: 'found', exit, lethal };
  }

  // Near-misses fire at a multiple of the real rate, so the search is audible.
  const pNear = 1 - Math.exp(-ratePerHour * hours * 2.5);
  if (rng.chance(pNear)) return { kind: 'nearMiss' };

  return { kind: 'none' };
}

/**
 * Median sim hours to leave a level for a nominal wanderer. Used by
 * `npm run calibrate` and guarded by a test, so the multiplicative stack cannot
 * drift into nonsense without something failing.
 */
export function nominalMedianHours(lvl: Level): number {
  const rate = (BASE_RATE * (1 - lvl.sim.exitDifficulty)) / 1;
  if (rate <= 0) return Infinity;
  return Math.LN2 / rate;
}
