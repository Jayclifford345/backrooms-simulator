/**
 * Chunked infinite level geometry.
 *
 * Levels are effectively infinite, so geometry is generated on demand in fixed
 * chunks and keyed purely on `(levelSeed, chunkX, chunkY)`. Two consequences:
 *
 *   1. No storage. A wanderer can walk for sim weeks and memory stays flat,
 *      because chunks are evicted and regenerate identically when revisited.
 *   2. No transmission. The client imports this exact module and bakes terrain
 *      from the same seed the server paths against, so the wire carries a seed
 *      instead of a map. This is the single decision that makes a
 *      server-authoritative build affordable.
 *
 * EDGE PORTS are the part that has to be right. Two adjacent chunks are generated
 * independently and must still connect, or a wanderer gets sealed into a pocket
 * and stops moving — a bug whose only symptom is a dot that has not budged in two
 * hours, which is near-impossible to spot live. So the openings along a shared
 * border are derived from a hash of the border itself (canonicalised so both sides
 * compute the same thing) rather than from either chunk. A test walks 10,000
 * random coordinates per generator asserting continuity.
 */
import { hash3 } from '../rng';

/** Cells per chunk edge. */
export const CHUNK_CELLS = 32;
/** World units per cell. */
export const CELL_SIZE = 16;
/** World units per chunk edge. */
export const CHUNK_SIZE = CHUNK_CELLS * CELL_SIZE;

export const enum Cell {
  /** Impassable structure — wall, rock face, hedge, house. */
  Wall = 0,
  /** Ordinary walkable ground. */
  Floor = 1,
  /** Walkable, and a light fixture sits here. */
  Light = 2,
  /** Walkable but harmful — hazard cells drive per-level effects. */
  Hazard = 3,
  /** Walkable decoration: pipes, cubicles, furniture, rubble. */
  Prop = 4,
  /** Water. Walkable only on levels whose painter says so. */
  Water = 5,
  /** A marked route. Level 8's 9th Road, Level 9/10's streets and dirt roads. */
  Road = 6,
  /** Impassable and unbreakable. Level 3's metal bars. */
  Barred = 7,
}

/** Cells a wanderer can occupy. Water is walkable — Level 7 is all water. */
const WALKABLE: readonly boolean[] = [
  false, // Wall
  true, // Floor
  true, // Light
  true, // Hazard
  true, // Prop
  true, // Water
  true, // Road
  false, // Barred
];

export function isWalkableCell(cell: Cell): boolean {
  return WALKABLE[cell] ?? false;
}

export interface Chunk {
  cx: number;
  cy: number;
  /** CHUNK_CELLS * CHUNK_CELLS, row-major. */
  cells: Uint8Array;
}

export function chunkKey(cx: number, cy: number): string {
  return `${cx},${cy}`;
}

export function worldToChunk(x: number, y: number): { cx: number; cy: number } {
  return { cx: Math.floor(x / CHUNK_SIZE), cy: Math.floor(y / CHUNK_SIZE) };
}

export function worldToCell(x: number, y: number): { gx: number; gy: number } {
  return { gx: Math.floor(x / CELL_SIZE), gy: Math.floor(y / CELL_SIZE) };
}

export function cellIndex(lx: number, ly: number): number {
  return ly * CHUNK_CELLS + lx;
}

/**
 * Where the openings are along one border of a chunk.
 *
 * Both chunks sharing a border must agree, so the hash input is canonicalised to
 * the border's own identity — the coordinates of the chunk on the lower/left side
 * plus an axis flag — never to the calling chunk. Getting this wrong is the
 * "wanderer walled in forever" bug.
 *
 * Returns cell offsets along the border, always at least one.
 */
export function edgePorts(
  levelSeed: number,
  cx: number,
  cy: number,
  side: 'north' | 'west',
  portCount: number,
): number[] {
  // Canonical: a chunk's north border is the same border as the chunk above's
  // south border, so key it on the northern chunk. Same for west/east.
  const axis = side === 'north' ? 0 : 1;
  let h = hash3(levelSeed ^ 0x5bf03635, cx * 2 + axis, cy);

  const n = Math.max(1, Math.min(portCount, CHUNK_CELLS - 2));
  const ports = new Set<number>();
  for (let i = 0; i < n; i++) {
    // Advance the hash without needing an Rng instance — this runs in the
    // generator hot path and is called for every chunk border.
    h = (Math.imul(h ^ (h >>> 15), 2246822507) ^ (i + 1)) >>> 0;
    ports.add(1 + (h % (CHUNK_CELLS - 2)));
  }
  return [...ports].sort((a, b) => a - b);
}

/**
 * Guarantees a chunk is internally connected and reaches all four borders.
 *
 * Generators produce interesting shapes; this makes them traversable. It carves
 * straight corridors from the chunk centre to each border port, which is crude but
 * has the property that matters: every port is reachable from every other port, so
 * a wanderer entering any border can leave by any other.
 */
export function ensurePortConnectivity(
  cells: Uint8Array,
  levelSeed: number,
  cx: number,
  cy: number,
  portCount: number,
  corridorHalfWidth = 1,
  fill: Cell = Cell.Floor,
): void {
  const mid = CHUNK_CELLS >> 1;

  const carveTo = (tx: number, ty: number): void => {
    // A dog-legged path from the centre to the target rather than a clean L.
    //
    // A single L from the centre to every port makes each chunk a visible asterisk,
    // and at low zoom the repetition across chunks is unmistakably procedural. One
    // deterministic bend, seeded on the destination, breaks that up for free while
    // keeping the guarantee that every port reaches every other port.
    const bendSeed = hash3(levelSeed ^ 0x27d4eb2f, cx * 131 + tx, cy * 131 + ty);
    const bendAt = 4 + (bendSeed % Math.max(1, CHUNK_CELLS - 8));
    const horizontalFirst = (bendSeed >>> 7) % 2 === 0;

    let x = mid;
    let y = mid;
    const stepTo = (targetX: number, targetY: number): void => {
      const sx = Math.sign(targetX - x);
      while (x !== targetX) {
        paintBlob(cells, x, y, corridorHalfWidth, fill);
        x += sx;
      }
      const sy = Math.sign(targetY - y);
      while (y !== targetY) {
        paintBlob(cells, x, y, corridorHalfWidth, fill);
        y += sy;
      }
    };

    if (horizontalFirst) {
      stepTo(bendAt, mid);
      stepTo(bendAt, ty);
      stepTo(tx, ty);
    } else {
      stepTo(mid, bendAt);
      stepTo(tx, bendAt);
      stepTo(tx, ty);
    }
    paintBlob(cells, tx, ty, corridorHalfWidth, fill);
  };

  for (const p of edgePorts(levelSeed, cx, cy, 'north', portCount)) carveTo(p, 0);
  for (const p of edgePorts(levelSeed, cx, cy + 1, 'north', portCount)) {
    carveTo(p, CHUNK_CELLS - 1);
  }
  for (const p of edgePorts(levelSeed, cx, cy, 'west', portCount)) carveTo(0, p);
  for (const p of edgePorts(levelSeed, cx + 1, cy, 'west', portCount)) {
    carveTo(CHUNK_CELLS - 1, p);
  }
}

function paintBlob(cells: Uint8Array, x: number, y: number, half: number, fill: Cell): void {
  for (let dy = -half; dy <= half; dy++) {
    for (let dx = -half; dx <= half; dx++) {
      const px = x + dx;
      const py = y + dy;
      if (px < 0 || py < 0 || px >= CHUNK_CELLS || py >= CHUNK_CELLS) continue;
      // Never carve through Barred: Level 3's bars are canonically indestructible,
      // and letting connectivity punch through them would erase the level's
      // defining obstacle.
      if (cells[cellIndex(px, py)] === Cell.Barred) continue;
      cells[cellIndex(px, py)] = fill;
    }
  }
}

/** A chunk of solid wall, the starting point for every generator. */
export function solidChunk(cx: number, cy: number, fill: Cell = Cell.Wall): Chunk {
  const cells = new Uint8Array(CHUNK_CELLS * CHUNK_CELLS);
  if (fill !== Cell.Wall) cells.fill(fill);
  return { cx, cy, cells };
}

/**
 * Bounded LRU chunk cache.
 *
 * Chunks are cheap to regenerate and identical every time, so eviction is free
 * and the cap is what keeps a multi-day run's memory flat.
 */
export class ChunkStore {
  private readonly cache = new Map<string, Chunk>();

  constructor(
    private readonly generate: (cx: number, cy: number) => Chunk,
    private readonly maxChunks = 64,
  ) {}

  get(cx: number, cy: number): Chunk {
    const key = chunkKey(cx, cy);
    const hit = this.cache.get(key);
    if (hit !== undefined) {
      // Refresh recency: delete and reinsert puts it at the end of the Map order.
      this.cache.delete(key);
      this.cache.set(key, hit);
      return hit;
    }
    const chunk = this.generate(cx, cy);
    this.cache.set(key, chunk);
    if (this.cache.size > this.maxChunks) {
      const oldest = this.cache.keys().next();
      if (!oldest.done) this.cache.delete(oldest.value);
    }
    return chunk;
  }

  cellAt(x: number, y: number): Cell {
    const { cx, cy } = worldToChunk(x, y);
    const chunk = this.get(cx, cy);
    const lx = Math.floor((x - cx * CHUNK_SIZE) / CELL_SIZE);
    const ly = Math.floor((y - cy * CHUNK_SIZE) / CELL_SIZE);
    const i = cellIndex(
      Math.max(0, Math.min(CHUNK_CELLS - 1, lx)),
      Math.max(0, Math.min(CHUNK_CELLS - 1, ly)),
    );
    return (chunk.cells[i] ?? Cell.Wall) as Cell;
  }

  isWalkable(x: number, y: number): boolean {
    return isWalkableCell(this.cellAt(x, y));
  }

  get size(): number {
    return this.cache.size;
  }

  clear(): void {
    this.cache.clear();
  }
}
