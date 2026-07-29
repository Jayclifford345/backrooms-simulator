/**
 * `npm run descend [simHours] [seed]`
 *
 * Runs the sim headlessly and prints the chronicle. This is the earliest honest
 * signal on whether the thing is any good: if the log does not read like a set of
 * people getting into trouble, no amount of atmosphere in the renderer will fix it.
 *
 * It is also the fastest way to see whether the pacing numbers are sane — how long
 * people spend per level, whether Level 6 is really a wall, whether anyone ever
 * reaches Level 10.
 */
import { World } from '../src/engine/world';
import { duration, timecode } from '../src/engine/narrative';
import { getLevel } from '../src/content/registry';

const simHours = Number(process.argv[2] ?? 48);
const seed = Number(process.argv[3] ?? 20260729);

const world = new World({ seed, simScale: 60, startedAtWallMs: 0 });

const STEP = 6; // sim seconds per tick, matching the server
const totalSteps = Math.round((simHours * 3600) / STEP);

let lastEventId = 0;
const SEV_MARK: Record<string, string> = {
  flavour: '  ',
  notable: ' ·',
  major: ' >',
  critical: ' !',
};

for (let i = 0; i < totalSteps; i++) {
  world.step(STEP);
  for (const ev of world.eventsSince(lastEventId, 500)) {
    lastEventId = Math.max(lastEventId, ev.id);
    // Flavour lines are the majority and would drown the interesting ones.
    if (ev.severity === 'flavour') continue;
    const lvl = getLevel(ev.levelId);
    console.log(
      `${timecode(ev.t)} ${SEV_MARK[ev.severity] ?? '  '} L${lvl.displayNumber.padEnd(4)} ${ev.text}`,
    );
  }
}

// --- Summary ---------------------------------------------------------------
const frame = world.viewFrame([]);
console.log('');
console.log('='.repeat(78));
console.log(`RUN ${frame.counters.runId}   ${simHours}h simulated   seed ${seed}`);
console.log('='.repeat(78));
console.log(`arrivals ${frame.counters.totalArrivals}   deaths ${frame.counters.totalDeaths}`);
console.log(
  `deepest reached: Level ${getLevel(frame.counters.deepestLevelId).displayNumber} "${getLevel(frame.counters.deepestLevelId).name}"`,
);
console.log('');

console.log('OCCUPANCY');
for (const s of frame.levels) {
  const lvl = getLevel(s.levelId);
  const bar = '#'.repeat(s.wanderers) + '.'.repeat(Math.max(0, 10 - s.wanderers));
  const seen =
    s.lastSeenSimSec < 0
      ? 'never visited'
      : `last seen ${duration(frame.simSec - s.lastSeenSimSec)} ago`;
  console.log(
    `  L${lvl.displayNumber.padEnd(4)} ${lvl.name.padEnd(26)} ${bar} ` +
      `${String(s.wanderers).padStart(2)} here, ${String(s.deathsHere).padStart(2)} died   ${seen}`,
  );
}
console.log('');

console.log('CAUSES OF DEATH');
const causes = Object.entries(frame.counters.causes).sort((a, b) => b[1] - a[1]);
if (causes.length === 0) console.log('  (nobody died)');
for (const [cause, n] of causes.slice(0, 14)) {
  console.log(`  ${String(n).padStart(3)}  ${cause}`);
}
console.log('');

console.log('LIVING ROSTER');
for (const r of frame.roster) {
  const info = world.wandererWire.get(r.id);
  if (info === undefined) continue;
  const lvl = getLevel(r.levelId);
  const pct = (b: number): string => String(Math.round((b / 255) * 100)).padStart(3);
  const where = r.silentForSimSec > 0 ? `UNCHARTED L${lvl.displayNumber}` : `L${lvl.displayNumber}`;
  console.log(
    `  ${info.tag} ${info.name.padEnd(24)} ${where.padEnd(16)} ` +
      `hp${pct(r.health)}% san${pct(r.sanity)}% hyd${pct(r.hydration)}%   ` +
      `deepest L${getLevel(r.deepestLevelId).displayNumber}   ` +
      `survived ${duration(frame.simSec - r.enteredAtSimSec)}`,
  );
}
console.log('');
