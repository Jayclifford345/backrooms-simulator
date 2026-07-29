/**
 * The authoritative sim server.
 *
 * This process owns the world. Browsers observe it; they do not simulate. Leave it
 * running and the descent continues with every tab closed — which is the whole
 * point of the architecture, and it works locally with no hosting at all:
 *
 *     npm run sim     # long-lived, leave it in a terminal
 *     npm run web     # the viewer, restart freely
 *
 * It restarts cleanly too: state is snapshotted to ./.sim-state, and on boot the
 * elapsed wall-clock gap is caught up, so a Ctrl-C does not restart the run.
 */
import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import { World } from '../engine/world';
import { FixedStepDriver, catchUp } from '../engine/clock';
import { duration } from '../engine/narrative';
import { SnapshotStore, deserialize } from './snapshot';
import { Hub } from './hub';
import { getLevel } from '../content/registry';

const PORT = Number(process.env.SIM_PORT ?? 8787);
const STATE_DIR = process.env.SIM_STATE_DIR ?? '.sim-state';
const SEED = Number(process.env.SIM_SEED ?? 20260729);

/** Sim seconds per real second. 60 means one real second is one sim minute. */
const DEFAULT_SIM_SCALE = Number(process.env.SIM_SCALE ?? 60);

/**
 * Whether viewers may change speed or pause.
 *
 * The world is SHARED, so one viewer pausing pauses it for everyone. That is fine
 * on a machine you own and wrong on a public URL, so it is opt-in and defaults on
 * only for local use. If this is ever hosted, leave it unset and the control simply
 * is not there.
 */
const ALLOW_CONTROL = process.env.ALLOW_LOCAL_CONTROL !== '0';

/** Real milliseconds between ticks. */
const TICK_MS = 100;
/** Sim seconds per tick at simScale 60. */
const STEP_SIM_SEC = (TICK_MS / 1000) * DEFAULT_SIM_SCALE;

const SNAPSHOT_EVERY_MS = 60_000;

function main(): void {
  const store = new SnapshotStore(STATE_DIR);
  const existing = store.load();

  const world = new World({
    seed: existing?.seed ?? SEED,
    simScale: existing?.simScale ?? DEFAULT_SIM_SCALE,
    startedAtWallMs: existing?.startedAtWallMs ?? Date.now(),
  });

  let resumeNote = 'new run';
  if (existing !== null) {
    const { relocated } = deserialize(existing, world);
    const gapMs = Math.max(0, Date.now() - existing.savedAtWallMs);
    const report = catchUp(world, gapMs);
    resumeNote =
      `resumed from snapshot, caught up ${duration(report.simSecAdvanced)} of sim time ` +
      `over ${report.steps} steps${report.compressed ? ' (compressed)' : ''}` +
      (relocated > 0 ? `, ${relocated} wanderer(s) relocated after a content change` : '');
    if (existing.contentHash !== world.contentHash) {
      resumeNote += `; content changed since the snapshot (${existing.contentHash} -> ${world.contentHash})`;
    }
  }

  const hub = new Hub(world, ALLOW_CONTROL);

  const http = createServer((req, res) => {
    // A tiny status endpoint, useful for checking the sim is alive without opening
    // the viewer.
    if (req.url === '/api/status') {
      const frame = world.viewFrame([]);
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(
        JSON.stringify({
          runId: frame.counters.runId,
          simSec: frame.simSec,
          simTime: duration(frame.simSec),
          simScale: frame.simScale,
          paused: frame.paused,
          viewers: hub.viewerCount,
          arrivals: frame.counters.totalArrivals,
          deaths: frame.counters.totalDeaths,
          deepest: `Level ${getLevel(frame.counters.deepestLevelId).displayNumber}`,
        }),
      );
      return;
    }
    res.writeHead(404).end();
  });

  const wss = new WebSocketServer({ server: http, path: '/ws' });
  wss.on('connection', (socket) => hub.attach(socket));

  const driver = new FixedStepDriver(STEP_SIM_SEC);
  let lastTickAt = Date.now();
  let lastSnapshotAt = Date.now();

  const timer = setInterval(() => {
    const now = Date.now();
    const elapsed = now - lastTickAt;
    lastTickAt = now;

    // simScale is sim seconds per real second, and a local viewer can change it at
    // runtime, so read it each tick rather than capturing it. At the default 60 this
    // accumulates exactly one 6-sim-second step per 100ms tick; raising it takes
    // more steps per tick rather than making each step larger, which keeps outcomes
    // consistent across speeds.
    driver.advance(elapsed, world.config.simScale, (dt) => world.step(dt));
    hub.broadcast();

    if (now - lastSnapshotAt >= SNAPSHOT_EVERY_MS) {
      lastSnapshotAt = now;
      store.save(world, now);
    }
  }, TICK_MS);

  http.listen(PORT, () => {
    const frame = world.viewFrame([]);
    console.log('');
    console.log('  M.E.G. ARCHIVE — OBSERVATION FEED');
    console.log('  ' + '-'.repeat(60));
    console.log(`  run        ${frame.counters.runId}`);
    console.log(`  state      ${resumeNote}`);
    console.log(`  sim time   ${duration(world.simSec)} elapsed`);
    console.log(
      `  speed      ${world.config.simScale}x  (1 real sec = ${world.config.simScale} sim sec)`,
    );
    console.log(`  listening  ws://localhost:${PORT}/ws`);
    console.log(`  status     http://localhost:${PORT}/api/status`);
    console.log(`  snapshots  ${STATE_DIR}/  every ${SNAPSHOT_EVERY_MS / 1000}s`);
    console.log(`  control    ${ALLOW_CONTROL ? 'enabled (local)' : 'disabled'}`);
    console.log('  ' + '-'.repeat(60));
    console.log('  Leave this running. The descent continues with every tab closed.');
    console.log('');
  });

  // Save on the way out, so a deliberate restart loses at most the current tick
  // rather than up to a minute.
  const shutdown = (signal: string): void => {
    console.log(`\n  ${signal} — saving snapshot...`);
    clearInterval(timer);
    try {
      store.save(world, Date.now());
      console.log(`  saved. sim time ${duration(world.simSec)}.`);
    } catch (err) {
      console.error('  snapshot failed:', err);
    }
    wss.close();
    http.close(() => process.exit(0));
    // Do not let a hung socket keep the process alive forever.
    setTimeout(() => process.exit(0), 1500).unref();
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main();
