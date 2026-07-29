/**
 * The tests that keep the engine trustworthy.
 *
 * Determinism is the load-bearing one. Without it the snapshot/resume path cannot
 * be verified, a content change cannot be regression-tested, and any bug that only
 * appears after four sim hours is unreproducible.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { World } from './world';
import { catchUp } from './clock';
import { nominalMedianHours } from './systems/exitDiscovery';
import { PLAYABLE_LEVELS, getLevel } from '../content/registry';

const STEP = 6;

function run(seed: number, steps: number): World {
  const w = new World({ seed, simScale: 60, startedAtWallMs: 0 });
  for (let i = 0; i < steps; i++) w.step(STEP);
  return w;
}

/** A comparable fingerprint of everything that should be reproducible. */
function fingerprint(w: World): string {
  const frame = w.viewFrame(PLAYABLE_LEVELS.map((l) => l.id));
  const parts: string[] = [
    `t=${frame.simSec}`,
    `tick=${frame.tickSeq}`,
    `arr=${frame.counters.totalArrivals}`,
    `d=${frame.counters.totalDeaths}`,
    `deep=${frame.counters.deepestLevelId}`,
  ];
  for (const r of frame.roster) {
    parts.push(`${r.id}@${r.levelId}:${r.state}:${r.health}:${r.sanity}:${r.hydration}`);
  }
  for (const d of frame.dots) {
    parts.push(`${d.levelId}|${d.wanderer.xy.map((n) => n.toFixed(2)).join(',')}`);
    parts.push(`${d.levelId}#${d.entity.defIdx.join(',')}`);
  }
  return parts.join(';');
}

describe('engine determinism', () => {
  it('produces identical state from the same seed', () => {
    const a = run(4242, 3000);
    const b = run(4242, 3000);
    expect(fingerprint(a)).toBe(fingerprint(b));
  });

  it('produces different state from different seeds', () => {
    const a = run(1, 2000);
    const b = run(2, 2000);
    expect(fingerprint(a)).not.toBe(fingerprint(b));
  });

  it('stays stable over a long run', () => {
    // 20,000 ticks at 6 sim seconds is a bit over 33 sim hours. Long enough for
    // deaths, respawns, level changes and uncharted transits to all have happened.
    const a = run(31337, 20000);
    const b = run(31337, 20000);
    expect(fingerprint(a)).toBe(fingerprint(b));
    expect(a.viewFrame([]).counters.totalArrivals).toBeGreaterThan(10);
  });
});

describe('engine invariants', () => {
  it('never produces NaN or out-of-range vitals', () => {
    const w = run(777, 8000);
    const frame = w.viewFrame(PLAYABLE_LEVELS.map((l) => l.id));
    for (const r of frame.roster) {
      for (const v of [r.health, r.sanity, r.hydration, r.stamina]) {
        expect(Number.isFinite(v)).toBe(true);
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(255);
      }
    }
    for (const d of frame.dots) {
      for (const n of d.wanderer.xy) expect(Number.isFinite(n)).toBe(true);
      for (const n of d.entity.xy) expect(Number.isFinite(n)).toBe(true);
    }
  });

  it('keeps ten living wanderers', () => {
    const w = run(9090, 6000);
    expect(w.viewFrame([]).roster.length).toBe(10);
  });

  it('spawns new arrivals on level 0', () => {
    // "If one dies, a new one gets noclipped in at floor zero once again."
    const w = new World({ seed: 5, simScale: 60, startedAtWallMs: 0 });
    for (const r of w.viewFrame([]).roster) expect(r.levelId).toBe('0');
  });

  it('bounds memory over a long run', () => {
    // Every growing structure has a cap. This is the cheap proxy for the soak
    // test: if a ring buffer had no ceiling, the chronicle would be far larger.
    const w = run(1234, 30000);
    expect(w.chronicle.size).toBeLessThanOrEqual(2000);
    for (const x of w.wanderers) {
      expect(x.log.size).toBeLessThanOrEqual(120);
      expect(x.visited.size).toBeLessThanOrEqual(256);
      expect(x.path.length).toBeLessThanOrEqual(60);
    }
    for (const rt of w.runtimes.values()) {
      expect(rt.recentEventTimes.length).toBeLessThanOrEqual(240);
      expect(rt.entities.length).toBeLessThan(80);
    }
    // Chunk caches are LRU-capped per level.
    for (const m of w.maps.values()) expect(m.store.size).toBeLessThanOrEqual(48);
  });

  it('lets somebody get deep within a couple of sim days', () => {
    // Not an assertion about a specific level — the run is stochastic. But if
    // nobody ever gets past Level 2 in two sim days, the pacing is broken and the
    // product does not work.
    let best = 0;
    for (const seed of [11, 22, 33]) {
      const w = run(seed, 28800); // 48 sim hours
      best = Math.max(best, w.viewFrame([]).counters.deepestSortKey);
    }
    expect(best).toBeGreaterThanOrEqual(4);
  });

  it('does not count uncharted levels as depth', () => {
    // Canon numbering is not depth. A marked door out of Level 1 leads to Level
    // 998, and counting that would make the headline stat meaningless.
    const w = run(20260729, 28800);
    const deepest = getLevel(w.viewFrame([]).counters.deepestLevelId);
    expect(deepest.status).toBe('authored');
    for (const x of w.wanderers) {
      expect(getLevel(x.deepestLevelId).status).toBe('authored');
    }
  });
});

describe('catch-up', () => {
  it('advances the world by a wall-clock gap', () => {
    const w = new World({ seed: 8, simScale: 60, startedAtWallMs: 0 });
    const before = w.simSec;
    // Twenty real minutes at 60x is twenty sim hours.
    const report = catchUp(w, 20 * 60 * 1000);
    expect(report.simSecAdvanced).toBeCloseTo(20 * 60 * 60, 0);
    expect(w.simSec).toBeGreaterThan(before);
    expect(report.compressed).toBe(false);
  });

  it('compresses rather than refusing a very long gap', () => {
    const w = new World({ seed: 9, simScale: 60, startedAtWallMs: 0 });
    // Ten real days.
    const report = catchUp(w, 10 * 86400 * 1000, { maxSteps: 500 });
    expect(report.compressed).toBe(true);
    expect(Number.isFinite(w.simSec)).toBe(true);
    // And the world is still coherent afterwards.
    expect(w.viewFrame([]).roster.length).toBe(10);
  });

  it('leaves vitals sane over a compressed gap', () => {
    const w = new World({ seed: 10, simScale: 60, startedAtWallMs: 0 });
    catchUp(w, 3 * 86400 * 1000, { maxSteps: 400 });
    for (const r of w.viewFrame([]).roster) {
      expect(r.health).toBeGreaterThan(0);
      expect(Number.isFinite(r.health)).toBe(true);
    }
  });
});

describe('exit pacing', () => {
  it('orders levels by how hard they are to leave, matching canon', () => {
    const h = (id: string): number => nominalMedianHours(getLevel(id));
    // Level 6 (dark, no acoustics) and Level 7 (Exit 4/5) must be the walls.
    expect(h('6')).toBeGreaterThan(h('0') * 4);
    expect(h('7')).toBeGreaterThan(h('0') * 4);
    // Level 8 is rated Exit 4/5 too, but the signposted 9th Road helps.
    expect(h('8')).toBeGreaterThan(h('2'));
    // The safe resupply levels are quick.
    expect(h('4')).toBeLessThan(h('3'));
    expect(h('0')).toBeLessThan(h('6'));
  });

  it('keeps every level leavable in a plausible time', () => {
    for (const lvl of PLAYABLE_LEVELS) {
      const hours = nominalMedianHours(lvl);
      expect(Number.isFinite(hours), `level ${lvl.id} is unleavable`).toBe(true);
      // Nothing should take more than a couple of sim weeks at the median, or a
      // wanderer effectively never leaves and the roster stalls.
      expect(hours, `level ${lvl.id} median ${hours}h`).toBeLessThan(24 * 14);
    }
  });
});

describe('engine purity', () => {
  // The seam. If these fail, the engine has picked up a dependency that would stop
  // it running in bare Node on the server, or stop it being reproducible.
  function walk(dir: string): string[] {
    const out: string[] = [];
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      if (statSync(full).isDirectory()) out.push(...walk(full));
      else if (full.endsWith('.ts') && !full.endsWith('.test.ts')) out.push(full);
    }
    return out;
  }

  const files = walk('src/engine');

  /**
   * Strip comments before scanning.
   *
   * Without this the test fails on its own documentation: several files explain in
   * prose that they must not call `Date.now()`, and a naive text search cannot tell
   * a prohibition from a violation.
   */
  function code(src: string): string {
    return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  }

  it('never calls Date.now() or Math.random()', () => {
    for (const f of files) {
      const src = code(readFileSync(f, 'utf8'));
      expect(src, `${f} calls Date.now()`).not.toMatch(/\bDate\.now\s*\(/);
      expect(src, `${f} calls Math.random()`).not.toMatch(/\bMath\.random\s*\(/);
      expect(src, `${f} constructs a Date`).not.toMatch(/\bnew Date\s*\(/);
    }
  });

  it('never imports from the server or the client', () => {
    for (const f of files) {
      const src = code(readFileSync(f, 'utf8'));
      expect(src, `${f} imports from server`).not.toMatch(/from '[^']*server/);
      expect(src, `${f} imports from client`).not.toMatch(/from '[^']*client/);
      expect(src, `${f} imports react`).not.toMatch(/from 'react/);
    }
  });
});
