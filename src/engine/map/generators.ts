/**
 * The five terrain generators.
 *
 * Eleven levels share these. Genuine per-level character comes from PARAMETERS,
 * not from bespoke code — Level 6's void is Level 0's generator with the lighting
 * turned off, which is the clearest proof the abstraction is doing real work. If a
 * new level needs a sixth generator, that is a signal worth taking seriously.
 *
 * Every generator is a pure function of (levelSeed, cx, cy, params) and must:
 *   - produce identical output on server and client, and
 *   - end by calling `ensurePortConnectivity`, so borders always join up.
 */
import { Rng, hash3, rngForChunk } from '../rng';
import {
  CELL_SIZE,
  CHUNK_CELLS,
  Cell,
  type Chunk,
  cellIndex,
  ensurePortConnectivity,
  solidChunk,
} from './chunk';
import type { PainterId } from '../../shared/types';

export type GenParams = Record<string, number | string | boolean | null>;

export interface GenContext {
  levelSeed: number;
  cx: number;
  cy: number;
  params: GenParams;
}

function num(p: GenParams, key: string, fallback: number): number {
  const v = p[key];
  return typeof v === 'number' ? v : fallback;
}

function str(p: GenParams, key: string, fallback: string): string {
  const v = p[key];
  return typeof v === 'string' ? v : fallback;
}

function bool(p: GenParams, key: string, fallback: boolean): boolean {
  const v = p[key];
  return typeof v === 'boolean' ? v : fallback;
}

function set(cells: Uint8Array, x: number, y: number, cell: Cell): void {
  if (x < 0 || y < 0 || x >= CHUNK_CELLS || y >= CHUNK_CELLS) return;
  cells[cellIndex(x, y)] = cell;
}

function get(cells: Uint8Array, x: number, y: number): Cell {
  if (x < 0 || y < 0 || x >= CHUNK_CELLS || y >= CHUNK_CELLS) return Cell.Wall;
  return (cells[cellIndex(x, y)] ?? Cell.Wall) as Cell;
}

function rect(cells: Uint8Array, x0: number, y0: number, x1: number, y1: number, cell: Cell): void {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) set(cells, x, y, cell);
  }
}

// ---------------------------------------------------------------------------
// roomsAndCorridors — Levels 0, 1, 4, 5, 6
// ---------------------------------------------------------------------------

/**
 * A grid of rooms joined by doorways, with occasional larger halls.
 *
 * `openness` shifts it from tight cellular rooms (Level 6, 0.12) to wide warehouse
 * halls (Level 1, 0.62). `hallFrequency` punches out the ballrooms on Level 5.
 * Light fixtures are placed on a regular spacing so the renderer's baked light
 * pools line up with something structural.
 */
function roomsAndCorridors(ctx: GenContext): Chunk {
  const { levelSeed, cx, cy, params } = ctx;
  const chunk = solidChunk(cx, cy);
  const cells = chunk.cells;
  const rng = rngForChunk(levelSeed, cx, cy);

  const roomCells = Math.max(3, Math.round(num(params, 'roomScale', 220) / CELL_SIZE));
  const openness = num(params, 'openness', 0.4);
  const doorFreq = num(params, 'doorFrequency', 0.6);
  const stainDensity = num(params, 'stainDensity', 0.2);
  const lightSpacingCells = Math.max(0, Math.round(num(params, 'lightSpacing', 240) / CELL_SIZE));
  const hallFreq = num(params, 'hallFrequency', 0);
  const wallThick = Math.max(1, Math.round(num(params, 'wallThickness', 32) / CELL_SIZE));

  // Carve rooms on a grid, sized by roomCells, leaving wallThick between them.
  for (let ry = -1; ry * roomCells < CHUNK_CELLS + roomCells; ry++) {
    for (let rx = -1; rx * roomCells < CHUNK_CELLS + roomCells; rx++) {
      const x0 = rx * roomCells + wallThick;
      const y0 = ry * roomCells + wallThick;
      const x1 = (rx + 1) * roomCells - 1;
      const y1 = (ry + 1) * roomCells - 1;
      if (x1 < 0 || y1 < 0 || x0 >= CHUNK_CELLS || y0 >= CHUNK_CELLS) continue;

      // Deterministic per-room draw: rooms must look the same regardless of which
      // chunk asks about them, so seed on absolute room coordinates.
      const roomHash = hash3(levelSeed ^ 0x1f2e3d4c, cx * 64 + rx, cy * 64 + ry);
      const roomRng = new Rng(roomHash);

      // A room is either present, or (rarely) merged into a hall with neighbours.
      //
      // Note the carve chance is NOT near-certain. Leaving a proportion of the grid
      // solid is what makes the level read as "identical rooms and hallways" rather
      // than as one open floor with pillars in it — the walls have to be the thing
      // you notice, because on Level 0 the walls are the entire experience.
      const isHall = roomRng.chance(hallFreq);
      if (isHall) {
        rect(cells, x0 - wallThick, y0 - wallThick, x1 + roomCells, y1 + roomCells, Cell.Floor);
      } else if (roomRng.chance(0.6 + openness * 0.35)) {
        rect(cells, x0, y0, x1, y1, Cell.Floor);
      } else {
        continue; // Solid block. No doors into a room that is not there.
      }

      // Doorways through the wall to the east and south neighbours. A single cell
      // wide regardless of wall thickness, so a door reads as a door.
      if (roomRng.chance(doorFreq)) {
        const dy = y0 + roomRng.int(1, Math.max(1, y1 - y0 - 1));
        rect(cells, x1 + 1, dy, x1 + wallThick, dy, Cell.Floor);
      }
      if (roomRng.chance(doorFreq)) {
        const dx = x0 + roomRng.int(1, Math.max(1, x1 - x0 - 1));
        rect(cells, dx, y1 + 1, dx, y1 + wallThick, Cell.Floor);
      }

      // High openness turns the wall gaps into genuine open plan, which is what
      // makes Level 1 a warehouse rather than another maze of rooms.
      if (openness > 0.5 && roomRng.chance((openness - 0.5) * 2)) {
        rect(cells, x1 + 1, y0, x1 + wallThick, y1, Cell.Floor);
      }
    }
  }

  // Props: cubicle partitions, furniture, whatever the level's pattern implies.
  const pattern = str(params, 'pattern', '');
  if (pattern === 'cubicleGrid') {
    for (let y = 2; y < CHUNK_CELLS - 2; y += 4) {
      for (let x = 2; x < CHUNK_CELLS - 2; x += 4) {
        if (get(cells, x, y) === Cell.Floor && rng.chance(0.5)) set(cells, x, y, Cell.Prop);
      }
    }
  } else if (pattern === 'damask') {
    // Hotel furniture, clustered along the walls rather than mid-room.
    for (let i = 0; i < 14; i++) {
      const x = rng.int(1, CHUNK_CELLS - 2);
      const y = rng.int(1, CHUNK_CELLS - 2);
      if (get(cells, x, y) !== Cell.Floor) continue;
      const nextToWall =
        get(cells, x - 1, y) === Cell.Wall ||
        get(cells, x + 1, y) === Cell.Wall ||
        get(cells, x, y - 1) === Cell.Wall ||
        get(cells, x, y + 1) === Cell.Wall;
      if (nextToWall) set(cells, x, y, Cell.Prop);
    }
  }

  // Stains: purely visual, but they are what makes Level 0's carpet read as damp.
  const stainCount = Math.round(stainDensity * 26);
  for (let i = 0; i < stainCount; i++) {
    const x = rng.int(0, CHUNK_CELLS - 1);
    const y = rng.int(0, CHUNK_CELLS - 1);
    if (get(cells, x, y) === Cell.Floor) set(cells, x, y, Cell.Hazard);
  }

  // Light fixtures on a regular spacing.
  if (lightSpacingCells > 0) {
    for (let y = 0; y < CHUNK_CELLS; y += lightSpacingCells) {
      for (let x = 0; x < CHUNK_CELLS; x += lightSpacingCells) {
        const jx = x + rng.int(0, 2);
        const jy = y + rng.int(0, 2);
        if (get(cells, jx, jy) === Cell.Floor) set(cells, jx, jy, Cell.Light);
      }
    }
  }

  // Half-width 0 means a single-cell corridor. Wider than that and the carved
  // routes read as boulevards radiating from the chunk centre, which is both ugly
  // and obviously procedural.
  ensurePortConnectivity(cells, levelSeed, cx, cy, 3, 0);
  return chunk;
}

// ---------------------------------------------------------------------------
// tunnelNetwork — Levels 2, 3, 8
// ---------------------------------------------------------------------------

/**
 * A branching maze of corridors.
 *
 * `organic: true` (Level 8) runs a cellular-automaton smoothing pass so the result
 * reads as caves rather than as built tunnels. `impassableBands` (Level 3) lays
 * down bands of indestructible bars, which is that level's defining obstacle —
 * routes that look direct end at a gate.
 */
function tunnelNetwork(ctx: GenContext): Chunk {
  const { levelSeed, cx, cy, params } = ctx;
  const chunk = solidChunk(cx, cy);
  const cells = chunk.cells;
  const rng = rngForChunk(levelSeed, cx, cy);

  const widthCells = Math.max(1, Math.round(num(params, 'corridorWidth', 60) / 16));
  const branchiness = num(params, 'branchiness', 0.6);
  const props = str(params, 'props', 'pipes');
  const poolFreq = num(params, 'poolFrequency', 0.2);
  const lightSpacingCells = Math.round(num(params, 'lightSpacing', 0) / 16);
  const organic = bool(params, 'organic', false);
  const bands = num(params, 'impassableBands', 0);
  const trunkRoad = bool(params, 'trunkRoad', false);

  // Random-walk tunnellers from the centre outward. Cheap, and it produces the
  // dead ends and long detours that make these levels feel like a search.
  const walkers = 3 + Math.round(branchiness * 5);
  for (let w = 0; w < walkers; w++) {
    let x = CHUNK_CELLS >> 1;
    let y = CHUNK_CELLS >> 1;
    let dir = rng.int(0, 3);
    const steps = Math.round(CHUNK_CELLS * (1.4 + branchiness * 1.6));
    for (let s = 0; s < steps; s++) {
      for (let dy = 0; dy < widthCells; dy++) {
        for (let dx = 0; dx < widthCells; dx++) set(cells, x + dx, y + dy, Cell.Floor);
      }
      if (rng.chance(0.22 + branchiness * 0.2)) dir = rng.int(0, 3);
      if (dir === 0) x++;
      else if (dir === 1) x--;
      else if (dir === 2) y++;
      else y--;
      // Wrap rather than stop, so tunnels reach the borders.
      x = ((x % CHUNK_CELLS) + CHUNK_CELLS) % CHUNK_CELLS;
      y = ((y % CHUNK_CELLS) + CHUNK_CELLS) % CHUNK_CELLS;
    }
  }

  if (organic) {
    // One smoothing pass. More than one closes the tunnels up entirely.
    const copy = Uint8Array.from(cells);
    for (let y = 1; y < CHUNK_CELLS - 1; y++) {
      for (let x = 1; x < CHUNK_CELLS - 1; x++) {
        let open = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (get(copy, x + dx, y + dy) !== Cell.Wall) open++;
          }
        }
        if (open >= 6) set(cells, x, y, Cell.Floor);
        else if (open <= 2) set(cells, x, y, Cell.Wall);
      }
    }
  }

  // Level 3's bars: horizontal bands of Barred cells across the chunk. Placed
  // AFTER tunnelling so they genuinely block finished routes, and honoured by
  // ensurePortConnectivity, which refuses to carve through them.
  if (bands > 0) {
    const bandCount = Math.round(bands * 4);
    for (let b = 0; b < bandCount; b++) {
      const bandY = rng.int(2, CHUNK_CELLS - 3);
      const x0 = rng.int(0, CHUNK_CELLS >> 1);
      const x1 = Math.min(CHUNK_CELLS - 1, x0 + rng.int(6, CHUNK_CELLS - 1));
      for (let x = x0; x <= x1; x++) {
        if (get(cells, x, bandY) !== Cell.Wall) set(cells, x, bandY, Cell.Barred);
      }
    }
  }

  // Props along the corridor walls.
  const propCell = props === 'rubble+moss' ? Cell.Prop : Cell.Prop;
  for (let i = 0; i < 22; i++) {
    const x = rng.int(1, CHUNK_CELLS - 2);
    const y = rng.int(1, CHUNK_CELLS - 2);
    if (get(cells, x, y) !== Cell.Floor) continue;
    if (get(cells, x - 1, y) === Cell.Wall || get(cells, x + 1, y) === Cell.Wall) {
      set(cells, x, y, propCell);
    }
  }

  // Standing water, seeping almond water, tar.
  const poolCount = Math.round(poolFreq * 18);
  for (let i = 0; i < poolCount; i++) {
    const x = rng.int(1, CHUNK_CELLS - 2);
    const y = rng.int(1, CHUNK_CELLS - 2);
    if (get(cells, x, y) === Cell.Floor) {
      set(cells, x, y, Cell.Water);
      if (rng.chance(0.5)) set(cells, x + 1, y, Cell.Water);
    }
  }

  if (lightSpacingCells > 0) {
    for (let y = 0; y < CHUNK_CELLS; y += lightSpacingCells) {
      for (let x = 0; x < CHUNK_CELLS; x += lightSpacingCells) {
        if (get(cells, x, y) === Cell.Floor) set(cells, x, y, Cell.Light);
      }
    }
  }

  // The 9th Road: a signposted trunk route straight through the chaos, and the
  // difference between crossing Level 8 and disappearing into it.
  if (trunkRoad) {
    const roadY = CHUNK_CELLS >> 1;
    const wobble = hash3(levelSeed, cx, 0) % 5;
    for (let x = 0; x < CHUNK_CELLS; x++) {
      const y = roadY + ((wobble + ((x * 7) % 5)) % 5) - 2;
      set(cells, x, y, Cell.Road);
      set(cells, x, y + 1, Cell.Road);
    }
  }

  ensurePortConnectivity(cells, levelSeed, cx, cy, 2, Math.max(0, widthCells - 1));
  return chunk;
}

// ---------------------------------------------------------------------------
// openWater — Level 7
// ---------------------------------------------------------------------------

/**
 * Open ocean under a concrete ceiling, with a handful of islands, one submerged
 * platform, and — at the origin chunk only — the furnished entrance room, which is
 * the only solid ground on the level.
 *
 * Depth is not stored in the grid: the renderer derives it radially from the origin
 * via the theme's `depthField` modulator, and the sim reads distance-from-origin
 * directly. That keeps the grid to "what can I stand on".
 */
function openWater(ctx: GenContext): Chunk {
  const { levelSeed, cx, cy, params } = ctx;
  const chunk = solidChunk(cx, cy, Cell.Water);
  const cells = chunk.cells;
  const rng = rngForChunk(levelSeed, cx, cy);

  const islandDensity = num(params, 'islandDensity', 0.06);

  // Connectivity FIRST on this level, unlike every other generator.
  //
  // The base fill is water and water is walkable, so borders already join and this
  // pass is only a safety net. But it carves outward from the chunk centre, which
  // is exactly where the entrance room sits — running it afterwards bulldozed the
  // room's walls and light. Features go on top.
  ensurePortConnectivity(cells, levelSeed, cx, cy, 4, 1, Cell.Water);

  // The entrance room: chunk (0,0) only. Carpet, furniture, a light, and walls —
  // the one place on the level with a floor.
  if (cx === 0 && cy === 0) {
    const x0 = 12;
    const y0 = 12;
    rect(cells, x0 - 1, y0 - 1, x0 + 8, y0 + 7, Cell.Wall);
    rect(cells, x0, y0, x0 + 7, y0 + 6, Cell.Floor);
    set(cells, x0 + 3, y0 + 3, Cell.Light);
    set(cells, x0 + 1, y0 + 1, Cell.Prop);
    set(cells, x0 + 6, y0 + 5, Cell.Prop);
    // The doorway whose gravity occasionally throws people into the water.
    set(cells, x0 + 4, y0 + 7, Cell.Floor);
  }

  // Rocky islands. Sparse by design: the level is meant to feel like there is
  // nowhere to stand.
  if (rng.chance(islandDensity * 8)) {
    const ix = rng.int(4, CHUNK_CELLS - 5);
    const iy = rng.int(4, CHUNK_CELLS - 5);
    const r = rng.int(2, 4);
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy <= r * r) set(cells, ix + dx, iy + dy, Cell.Floor);
      }
    }
  }

  // The underwater mountain that hides the cave to Level 8, and the submerged
  // stone platform with the door to Level 9. Both rare, both landmarks.
  if (rng.chance(0.06)) {
    const mx = rng.int(6, CHUNK_CELLS - 7);
    const my = rng.int(6, CHUNK_CELLS - 7);
    for (let dy = -5; dy <= 5; dy++) {
      for (let dx = -5; dx <= 5; dx++) {
        if (dx * dx + dy * dy <= 25) set(cells, mx + dx, my + dy, Cell.Prop);
      }
    }
    set(cells, mx, my, Cell.Road);
  }

  return chunk;
}

// ---------------------------------------------------------------------------
// streetGrid — Level 9
// ---------------------------------------------------------------------------

/**
 * A suburb: blocks of houses separated by right-angled streets, with sodium lamps
 * along the kerbs and yards between the houses and the road.
 *
 * Houses are Wall (you can stand at the door, not walk through the building), and
 * a fraction of them are deliberately overlapped so the "house clipping" phenomenon
 * has something visible to correspond to.
 */
function streetGrid(ctx: GenContext): Chunk {
  const { levelSeed, cx, cy, params } = ctx;
  const chunk = solidChunk(cx, cy, Cell.Floor);
  const cells = chunk.cells;
  const rng = rngForChunk(levelSeed, cx, cy);

  const blockCells = Math.max(6, Math.round(num(params, 'blockSize', 620) / 16));
  const roadCells = Math.max(2, Math.round(num(params, 'roadWidth', 96) / 16));
  const lampSpacing = Math.max(2, Math.round(num(params, 'lampSpacing', 280) / 16));
  const yardRatio = num(params, 'yardRatio', 0.42);

  // Everything starts as yard, then roads are laid on the block grid.
  const absX = cx * CHUNK_CELLS;
  const absY = cy * CHUNK_CELLS;

  for (let y = 0; y < CHUNK_CELLS; y++) {
    for (let x = 0; x < CHUNK_CELLS; x++) {
      const gx = absX + x;
      const gy = absY + y;
      const onRoadX = ((gx % blockCells) + blockCells) % blockCells < roadCells;
      const onRoadY = ((gy % blockCells) + blockCells) % blockCells < roadCells;
      if (onRoadX || onRoadY) {
        set(cells, x, y, Cell.Road);
      } else {
        // Inside a block: a ring of yard, then the house footprint.
        const inBlockX = (((gx % blockCells) + blockCells) % blockCells) - roadCells;
        const inBlockY = (((gy % blockCells) + blockCells) % blockCells) - roadCells;
        const inner = blockCells - roadCells;
        const margin = Math.max(1, Math.round(inner * yardRatio * 0.5));
        const isHouse =
          inBlockX >= margin &&
          inBlockY >= margin &&
          inBlockX < inner - margin &&
          inBlockY < inner - margin;
        set(cells, x, y, isHouse ? Cell.Wall : Cell.Floor);
      }
    }
  }

  // Sodium lamps along the kerbs, which is where the amber pools come from.
  for (let y = 0; y < CHUNK_CELLS; y++) {
    for (let x = 0; x < CHUNK_CELLS; x++) {
      const gx = absX + x;
      const gy = absY + y;
      if (get(cells, x, y) !== Cell.Road) continue;
      if (
        ((gx % lampSpacing) + lampSpacing) % lampSpacing === 0 &&
        ((gy % blockCells) + blockCells) % blockCells === roadCells - 1
      ) {
        set(cells, x, y, Cell.Light);
      }
    }
  }

  // Front doors: one gap per house side so a wanderer can stand at a threshold.
  for (let i = 0; i < 6; i++) {
    const x = rng.int(1, CHUNK_CELLS - 2);
    const y = rng.int(1, CHUNK_CELLS - 2);
    if (get(cells, x, y) === Cell.Wall) set(cells, x, y, Cell.Prop);
  }

  ensurePortConnectivity(cells, levelSeed, cx, cy, 3, 1, Cell.Road);
  return chunk;
}

// ---------------------------------------------------------------------------
// fieldRows — Level 10
// ---------------------------------------------------------------------------

/**
 * Wheat plots divided by hedgerow, with dirt roads and occasional ponds and barns.
 *
 * The grain itself is walkable — it is a field, not a maze — so the hedges are the
 * only structure. The roads matter mechanically: following one is the documented
 * way off the level.
 */
function fieldRows(ctx: GenContext): Chunk {
  const { levelSeed, cx, cy, params } = ctx;
  const chunk = solidChunk(cx, cy, Cell.Floor);
  const cells = chunk.cells;
  const rng = rngForChunk(levelSeed, cx, cy);

  const plotCells = Math.max(8, Math.round(num(params, 'plotScale', 900) / 16));
  const roadCells = Math.max(1, Math.round(num(params, 'roadWidth', 44) / 16));
  const hedgeDensity = num(params, 'hedgeDensity', 0.3);
  const pondFreq = num(params, 'pondFrequency', 0.14);
  const barnFreq = num(params, 'barnFrequency', 0.08);

  const absX = cx * CHUNK_CELLS;
  const absY = cy * CHUNK_CELLS;

  for (let y = 0; y < CHUNK_CELLS; y++) {
    for (let x = 0; x < CHUNK_CELLS; x++) {
      const gx = absX + x;
      const gy = absY + y;
      const modX = ((gx % plotCells) + plotCells) % plotCells;
      const modY = ((gy % plotCells) + plotCells) % plotCells;
      // Dirt roads run along the plot boundaries.
      if (modX < roadCells || modY < roadCells) {
        set(cells, x, y, Cell.Road);
      } else if (
        // Hedge lines just inside the boundary, broken by hedgeDensity so the
        // plots are divided but not sealed.
        (modX === roadCells || modY === roadCells) &&
        rng.chance(hedgeDensity)
      ) {
        set(cells, x, y, Cell.Wall);
      }
    }
  }

  if (rng.chance(pondFreq * 4)) {
    const px = rng.int(4, CHUNK_CELLS - 5);
    const py = rng.int(4, CHUNK_CELLS - 5);
    const r = rng.int(2, 3);
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy <= r * r) set(cells, px + dx, py + dy, Cell.Water);
      }
    }
  }

  if (rng.chance(barnFreq * 5)) {
    const bx = rng.int(2, CHUNK_CELLS - 8);
    const by = rng.int(2, CHUNK_CELLS - 7);
    rect(cells, bx, by, bx + 5, by + 4, Cell.Wall);
    rect(cells, bx + 1, by + 1, bx + 4, by + 3, Cell.Prop);
    set(cells, bx + 2, by + 4, Cell.Floor);
  }

  ensurePortConnectivity(cells, levelSeed, cx, cy, 3, 1, Cell.Road);
  return chunk;
}

// ---------------------------------------------------------------------------
// Registry
// ---------------------------------------------------------------------------

export type Generator = (ctx: GenContext) => Chunk;

export const GENERATORS: Record<PainterId, Generator> = {
  roomsAndCorridors,
  tunnelNetwork,
  openWater,
  streetGrid,
  fieldRows,
};

export function generateChunk(
  painter: PainterId,
  levelSeed: number,
  cx: number,
  cy: number,
  params: GenParams,
): Chunk {
  const gen = GENERATORS[painter];
  return gen({ levelSeed, cx, cy, params });
}
