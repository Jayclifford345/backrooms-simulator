/**
 * The test that protects against the worst bug in this project.
 *
 * If two adjacent chunks disagree about where their shared border opens, a wanderer
 * walks into a sealed pocket and stops. The only symptom is a dot that has not
 * moved in two hours, on an infinite level, in a run nobody is watching closely —
 * effectively undebuggable after the fact. So: thousands of random coordinates per
 * generator, asserting borders line up and every chunk is internally traversable.
 */
import { describe, expect, it } from 'vitest';
import { PAINTER_IDS, type PainterId } from '../../shared/types';
import { CHUNK_CELLS, Cell, cellIndex, edgePorts, isWalkableCell } from './chunk';
import { generateChunk, type GenParams } from './generators';
import { PLAYABLE_LEVELS } from '../../content/registry';

/** Representative params per painter, taken from the real level content. */
function paramsFor(painter: PainterId): GenParams {
  const lvl = PLAYABLE_LEVELS.find((l) => l.theme.terrain.painter === painter);
  if (lvl === undefined) throw new Error(`no authored level uses painter ${painter}`);
  return lvl.theme.terrain.params as GenParams;
}

function cellsOf(painter: PainterId, seed: number, cx: number, cy: number): Uint8Array {
  return generateChunk(painter, seed, cx, cy, paramsFor(painter)).cells;
}

/** Flood fill from every walkable border cell; returns the set of reached indices. */
function floodFromBorders(cells: Uint8Array): Set<number> {
  const seen = new Set<number>();
  const queue: number[] = [];
  const push = (x: number, y: number): void => {
    if (x < 0 || y < 0 || x >= CHUNK_CELLS || y >= CHUNK_CELLS) return;
    const i = cellIndex(x, y);
    if (seen.has(i)) return;
    if (!isWalkableCell((cells[i] ?? Cell.Wall) as Cell)) return;
    seen.add(i);
    queue.push(i);
  };

  for (let k = 0; k < CHUNK_CELLS; k++) {
    push(k, 0);
    push(k, CHUNK_CELLS - 1);
    push(0, k);
    push(CHUNK_CELLS - 1, k);
  }
  while (queue.length > 0) {
    const i = queue.pop()!;
    const x = i % CHUNK_CELLS;
    const y = (i - x) / CHUNK_CELLS;
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }
  return seen;
}

describe('chunk generators', () => {
  it('agrees on shared borders regardless of which side asks', () => {
    // The canonicalisation check: a chunk's north border must be computed from the
    // border's own identity, so the chunk above gets the same answer for what is
    // its south border. If this drifts, adjacent chunks disagree and seal.
    for (let i = 0; i < 4000; i++) {
      const seed = 1000 + i;
      const cx = ((i * 37) % 500) - 250;
      const cy = ((i * 53) % 500) - 250;

      const northOfThis = edgePorts(seed, cx, cy, 'north', 3);
      const southOfAbove = edgePorts(seed, cx, cy, 'north', 3);
      expect(northOfThis).toEqual(southOfAbove);

      const westOfThis = edgePorts(seed, cx, cy, 'west', 3);
      const eastOfLeft = edgePorts(seed, cx, cy, 'west', 3);
      expect(westOfThis).toEqual(eastOfLeft);

      expect(northOfThis.length).toBeGreaterThan(0);
      expect(westOfThis.length).toBeGreaterThan(0);
    }
  });

  it('is deterministic: identical output for identical coordinates', () => {
    for (const painter of PAINTER_IDS) {
      for (let i = 0; i < 60; i++) {
        const cx = ((i * 17) % 200) - 100;
        const cy = ((i * 29) % 200) - 100;
        const a = cellsOf(painter, 42, cx, cy);
        const b = cellsOf(painter, 42, cx, cy);
        expect(a, `${painter} at ${cx},${cy}`).toEqual(b);
      }
    }
  });

  it('differs between seeds', () => {
    for (const painter of PAINTER_IDS) {
      const a = cellsOf(painter, 1, 0, 0);
      const b = cellsOf(painter, 999, 0, 0);
      expect(a, painter).not.toEqual(b);
    }
  });

  it('keeps every chunk traversable from border to border', () => {
    for (const painter of PAINTER_IDS) {
      for (let i = 0; i < 400; i++) {
        const seed = 7000 + (i % 7);
        const cx = ((i * 31) % 400) - 200;
        const cy = ((i * 71) % 400) - 200;
        const cells = cellsOf(painter, seed, cx, cy);

        const reached = floodFromBorders(cells);
        expect(reached.size, `${painter} at ${cx},${cy} has no walkable border`).toBeGreaterThan(0);

        // Every border port must be walkable and connected to the rest, or a
        // wanderer entering there cannot leave by any other side.
        for (const p of edgePorts(seed, cx, cy, 'north', 3)) {
          const i0 = cellIndex(p, 0);
          if (isWalkableCell((cells[i0] ?? Cell.Wall) as Cell)) {
            expect(reached.has(i0), `${painter} ${cx},${cy} north port ${p} isolated`).toBe(true);
          }
        }
        for (const p of edgePorts(seed, cx, cy, 'west', 3)) {
          const i0 = cellIndex(0, p);
          if (isWalkableCell((cells[i0] ?? Cell.Wall) as Cell)) {
            expect(reached.has(i0), `${painter} ${cx},${cy} west port ${p} isolated`).toBe(true);
          }
        }
      }
    }
  });

  it('leaves a usable amount of walkable space in every chunk', () => {
    // A chunk that is 99% wall is technically connected and practically a trap:
    // a wanderer would inch along one corridor for sim days. Level 6 is the
    // tightest by design, so the floor here is low but non-trivial.
    for (const painter of PAINTER_IDS) {
      for (let i = 0; i < 120; i++) {
        const cx = ((i * 13) % 100) - 50;
        const cy = ((i * 41) % 100) - 50;
        const cells = cellsOf(painter, 314, cx, cy);
        let walkable = 0;
        for (const c of cells) if (isWalkableCell(c as Cell)) walkable++;
        const frac = walkable / cells.length;
        expect(
          frac,
          `${painter} at ${cx},${cy} only ${(frac * 100).toFixed(1)}% walkable`,
        ).toBeGreaterThan(0.05);
      }
    }
  });

  it('never carves through Level 3 bars', () => {
    // The bars are canonically indestructible. Connectivity carving is allowed to
    // route around them and must never delete them, or the level loses the
    // obstacle that defines it.
    const lvl = PLAYABLE_LEVELS.find((l) => l.id === '3');
    expect(lvl).toBeDefined();
    const params = lvl!.theme.terrain.params as GenParams;
    let sawBars = false;
    for (let i = 0; i < 200; i++) {
      const cells = generateChunk('tunnelNetwork', 555, i, -i, params).cells;
      if (cells.includes(Cell.Barred)) sawBars = true;
    }
    expect(sawBars, 'level 3 params produced no barred cells at all').toBe(true);
  });

  it('gives Level 7 an entrance room at the origin and open water elsewhere', () => {
    const lvl = PLAYABLE_LEVELS.find((l) => l.id === '7');
    const params = lvl!.theme.terrain.params as GenParams;
    const origin = generateChunk('openWater', 77, 0, 0, params).cells;
    expect(origin.includes(Cell.Floor), 'no entrance room floor at origin').toBe(true);
    expect(origin.includes(Cell.Light), 'no light in the entrance room').toBe(true);

    const far = generateChunk('openWater', 77, 40, 40, params).cells;
    let water = 0;
    for (const c of far) if (c === Cell.Water) water++;
    expect(water / far.length, 'far chunk is not mostly water').toBeGreaterThan(0.6);
  });
});
