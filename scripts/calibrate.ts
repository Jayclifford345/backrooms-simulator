/**
 * `npm run calibrate`
 *
 * Prints the pacing table: how long a nominal wanderer takes to leave each level, in
 * theory and in a measured cohort.
 *
 * The exit-discovery rate is a product of seven factors, and that kind of stack drifts
 * in ways that only show up after hours of watching — a level that was meant to take
 * twenty minutes quietly becomes a dead end, and nobody notices until the roster stalls.
 * This makes the numbers legible in one command, and `engine.test.ts` guards the
 * ordering so a content change cannot silently invert Level 4 and Level 6.
 */
import { PLAYABLE_LEVELS, getLevel } from '../src/content/registry';
import { nominalMedianHours } from '../src/engine/systems/exitDiscovery';
import { World } from '../src/engine/world';
import { duration } from '../src/engine/narrative';

const COHORT_SEEDS = [11, 29, 47, 83, 101];
const STEP = 6;
const MAX_SIM_HOURS = 24 * 20;

/**
 * Measured median time-to-leave, by watching real wanderers.
 *
 * Differs from the theoretical figure because vitals decay, entities interrupt, camps
 * hold people, and phenomena reset exploration progress — all of which the closed-form
 * number cannot know about. The gap between the two columns is the interesting part.
 */
function measure(): Map<string, { samples: number[]; deaths: number }> {
  const out = new Map<string, { samples: number[]; deaths: number }>();
  for (const lvl of PLAYABLE_LEVELS) out.set(lvl.id, { samples: [], deaths: 0 });

  for (const seed of COHORT_SEEDS) {
    const world = new World({ seed, simScale: 60, startedAtWallMs: 0 });
    const arrivedAt = new Map<number, { levelId: string; at: number }>();
    // Dead wanderers stay in the list until they are culled, so without this the
    // death counter increments every tick for every corpse and reports millions.
    const countedDead = new Set<number>();
    const steps = Math.round((MAX_SIM_HOURS * 3600) / STEP);

    for (let i = 0; i < steps; i++) {
      world.step(STEP);
      for (const w of world.wanderers) {
        if (!w.alive) {
          if (!countedDead.has(w.id)) {
            countedDead.add(w.id);
            const where = w.death?.levelId ?? arrivedAt.get(w.id)?.levelId;
            if (where !== undefined) {
              const bucket = out.get(where);
              if (bucket !== undefined) bucket.deaths++;
            }
          }
          arrivedAt.delete(w.id);
          continue;
        }
        // Off-map in an uncharted level: not on any level we are measuring.
        if (w.uncharted !== null) continue;

        const prev = arrivedAt.get(w.id);
        if (prev === undefined) {
          arrivedAt.set(w.id, { levelId: w.levelId, at: w.arrivedOnLevelAtSimSec });
          continue;
        }
        if (prev.levelId !== w.levelId) {
          const bucket = out.get(prev.levelId);
          if (bucket !== undefined) bucket.samples.push((world.simSec - prev.at) / 3600);
          arrivedAt.set(w.id, { levelId: w.levelId, at: w.arrivedOnLevelAtSimSec });
        }
      }
    }
  }
  return out;
}

function median(xs: number[]): number {
  if (xs.length === 0) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 0
    ? ((s[mid - 1] as number) + (s[mid] as number)) / 2
    : (s[mid] as number);
}

console.log('');
console.log(
  `  exit pacing — ${COHORT_SEEDS.length} cohorts, up to ${MAX_SIM_HOURS / 24} sim days each`,
);
console.log('  ' + '-'.repeat(84));
console.log('  lvl  name                        difficulty   theory      measured    left   died');
console.log('  ' + '-'.repeat(84));

const measured = measure();
for (const lvl of PLAYABLE_LEVELS) {
  const m = measured.get(lvl.id);
  const theory = nominalMedianHours(lvl);
  const med = median(m?.samples ?? []);
  console.log(
    `  L${lvl.displayNumber.padEnd(4)} ${lvl.name.padEnd(26)} ` +
      `${lvl.sim.exitDifficulty.toFixed(2).padStart(9)}   ` +
      `${duration(theory * 3600).padEnd(11)} ` +
      `${(Number.isNaN(med) ? '—' : duration(med * 3600)).padEnd(11)} ` +
      `${String(m?.samples.length ?? 0).padStart(5)}  ` +
      `${String(m?.deaths ?? 0).padStart(5)}`,
  );
}

console.log('  ' + '-'.repeat(84));
console.log('');
console.log('  Level 6 and Level 7 should be the two walls. Levels 0 and 4 should be quick.');
console.log('  A level with n = 0 is one nobody reached, which is worth knowing too.');
console.log('');

// A quick sanity read on where runs actually end up.
const depths = new Map<string, number>();
for (const seed of COHORT_SEEDS) {
  const world = new World({ seed, simScale: 60, startedAtWallMs: 0 });
  for (let i = 0; i < Math.round((48 * 3600) / STEP); i++) world.step(STEP);
  const id = world.viewFrame([]).counters.deepestLevelId;
  depths.set(id, (depths.get(id) ?? 0) + 1);
}
console.log('  deepest level reached in 48 sim hours, per cohort:');
for (const [id, n] of [...depths.entries()].sort()) {
  console.log(`    Level ${getLevel(id).displayNumber.padEnd(4)} ${'#'.repeat(n)}`);
}
console.log('');
