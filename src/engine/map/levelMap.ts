/**
 * A level's traversable world: a chunk store plus the walking logic.
 *
 * Constructed identically on the server (for pathing) and the client (for terrain
 * baking) from nothing but the level's seed and painter params.
 */
import type { Level } from '../../content/schema';
import { Rng } from '../rng';
import { CELL_SIZE, CHUNK_SIZE, Cell, ChunkStore, chunkKey, worldToChunk } from './chunk';
import { generateChunk, type GenParams } from './generators';

export class LevelMap {
  readonly store: ChunkStore;
  readonly levelId: string;

  constructor(
    readonly level: Level,
    readonly seed: number,
    maxChunks = 48,
  ) {
    this.levelId = level.id;
    const painter = level.theme.terrain.painter;
    const params = level.theme.terrain.params as GenParams;
    this.store = new ChunkStore(
      (cx, cy) => generateChunk(painter, seed, cx, cy, params),
      maxChunks,
    );
  }

  cellAt(x: number, y: number): Cell {
    return this.store.cellAt(x, y);
  }

  isWalkable(x: number, y: number): boolean {
    return this.store.isWalkable(x, y);
  }

  /** Chunk key for coverage bookkeeping. */
  chunkKeyAt(x: number, y: number): string {
    const { cx, cy } = worldToChunk(x, y);
    return chunkKey(cx, cy);
  }

  /**
   * A walkable spawn point near (ox, oy).
   *
   * Spirals outward rather than rejection-sampling, because on a level like 6 with
   * 12% openness rejection sampling can miss for a long time, and a spawn that
   * silently fails would leave a wanderer standing inside a wall.
   */
  findOpenNear(ox: number, oy: number, rng: Rng, maxRadius = 900): { x: number; y: number } {
    if (this.isWalkable(ox, oy)) return { x: ox, y: oy };
    const startAngle = rng.range(0, Math.PI * 2);
    for (let r = CELL_SIZE; r <= maxRadius; r += CELL_SIZE) {
      const steps = Math.max(8, Math.round((2 * Math.PI * r) / CELL_SIZE));
      for (let i = 0; i < steps; i++) {
        const a = startAngle + (i / steps) * Math.PI * 2;
        const x = ox + Math.cos(a) * r;
        const y = oy + Math.sin(a) * r;
        if (this.isWalkable(x, y)) return { x, y };
      }
    }
    // Every generator guarantees a connected centre via ensurePortConnectivity, so
    // the chunk centre is walkable by construction.
    const { cx, cy } = worldToChunk(ox, oy);
    return { x: (cx + 0.5) * CHUNK_SIZE, y: (cy + 0.5) * CHUNK_SIZE };
  }

  /**
   * Advance a walker by `dist`, steering to stay on walkable ground.
   *
   * Deliberately not A*. A wanderer is lost — they do not know where the exit is,
   * so pathfinding toward one would be wrong both mechanically and narratively.
   * What they do is push in a direction, follow walls when blocked, and drift
   * toward ground they have not covered. `frontierBias` is what stops them
   * circling a single room forever, which is the difference between a simulation
   * and a screensaver.
   */
  step(
    pos: { x: number; y: number; heading: number },
    dist: number,
    rng: Rng,
    frontierBias: (x: number, y: number) => number,
  ): void {
    let remaining = dist;
    const stride = CELL_SIZE * 0.75;

    while (remaining > 0) {
      const move = Math.min(stride, remaining);
      remaining -= move;

      // Small random walk on the heading, so paths curve rather than ruler-straight.
      pos.heading += rng.signedUnit() * 0.28;

      let nx = pos.x + Math.cos(pos.heading) * move;
      let ny = pos.y + Math.sin(pos.heading) * move;

      if (!this.isWalkable(nx, ny)) {
        // Blocked: try a spread of alternative headings, preferring the one that
        // leads toward less-explored ground. Wall-following behaviour falls out of
        // this naturally.
        let best: { h: number; score: number } | null = null;
        for (let i = 0; i < 12; i++) {
          const h = pos.heading + (i % 2 === 0 ? 1 : -1) * (0.3 + Math.floor(i / 2) * 0.45);
          const tx = pos.x + Math.cos(h) * move;
          const ty = pos.y + Math.sin(h) * move;
          if (!this.isWalkable(tx, ty)) continue;
          const score = frontierBias(tx, ty) + rng.next() * 0.25;
          if (best === null || score > best.score) best = { h, score };
        }
        if (best === null) {
          // Fully enclosed for this stride: reverse and try again next tick. This
          // should be rare given ensurePortConnectivity, and reversing beats
          // freezing.
          pos.heading += Math.PI + rng.signedUnit() * 0.4;
          continue;
        }
        pos.heading = best.h;
        nx = pos.x + Math.cos(pos.heading) * move;
        ny = pos.y + Math.sin(pos.heading) * move;
      } else if (rng.chance(0.08)) {
        // Occasionally reconsider even when unobstructed, biased toward new ground.
        let best: { h: number; score: number } | null = null;
        for (let i = 0; i < 5; i++) {
          const h = pos.heading + rng.signedUnit() * 1.2;
          const tx = pos.x + Math.cos(h) * move * 3;
          const ty = pos.y + Math.sin(h) * move * 3;
          if (!this.isWalkable(tx, ty)) continue;
          const score = frontierBias(tx, ty);
          if (best === null || score > best.score) best = { h, score };
        }
        if (best !== null && best.score > frontierBias(nx, ny)) {
          pos.heading = best.h;
          nx = pos.x + Math.cos(pos.heading) * move;
          ny = pos.y + Math.sin(pos.heading) * move;
        }
      }

      pos.x = nx;
      pos.y = ny;
    }
  }
}
