/**
 * Bakes level terrain into cached offscreen tiles.
 *
 * This is where the "regenerate, do not transmit" decision pays off: the client
 * imports the same generator the server paths against, seeded from the level seed it
 * received in `hello`, so the map it draws is byte-identical to the one wanderers are
 * actually walking through. No geometry crosses the wire.
 *
 * Baking matters for frame budget. Terrain is static per level, so painting cells
 * every frame would be thousands of fill operations at 60fps. Baked once per tile
 * and blitted, it is a handful of drawImage calls.
 */
import { CELL_SIZE, CHUNK_CELLS, CHUNK_SIZE, Cell } from '../../engine/map/chunk';
import { generateChunk, type GenParams } from '../../engine/map/generators';
import type { PainterId } from '../../shared/types';
import type { LevelTheme, WallPattern } from './themes';

/** One baked tile covers one chunk. */
interface Tile {
  key: string;
  canvas: HTMLCanvasElement;
  /**
   * Where this chunk's light fixtures are, as soft white blobs on transparent.
   *
   * Baked alongside the terrain so the lighting pass can punch pools that sit exactly
   * on the fixtures the painter drew. The alternative — punching a regular grid from
   * the level's `lightSpacing` — produced large hard-edged rectangles of brightness
   * that had nothing to do with the terrain underneath.
   *
   * Null when the level has no fixtures at all (Levels 6, 7, 10).
   */
  lightMask: HTMLCanvasElement | null;
  cx: number;
  cy: number;
}

export class TileBaker {
  private readonly tiles = new Map<string, Tile>();

  constructor(
    private readonly levelSeed: number,
    private readonly painter: PainterId,
    private readonly params: GenParams,
    private readonly theme: LevelTheme,
    private readonly maxTiles = 40,
  ) {}

  /** Every visible tile, baking any that are missing. */
  visibleTiles(rect: { x0: number; y0: number; x1: number; y1: number }): Tile[] {
    const cx0 = Math.floor(rect.x0 / CHUNK_SIZE);
    const cy0 = Math.floor(rect.y0 / CHUNK_SIZE);
    const cx1 = Math.floor(rect.x1 / CHUNK_SIZE);
    const cy1 = Math.floor(rect.y1 / CHUNK_SIZE);

    const out: Tile[] = [];
    // Cap how many tiles a single frame will bake. Panning fast across a level
    // should drop detail briefly rather than stall the frame.
    let budget = 4;
    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        const key = `${cx},${cy}`;
        let tile = this.tiles.get(key);
        if (tile === undefined) {
          if (budget <= 0) continue;
          budget--;
          tile = this.bake(cx, cy);
          this.tiles.set(key, tile);
          if (this.tiles.size > this.maxTiles) {
            const oldest = this.tiles.keys().next();
            if (!oldest.done) this.tiles.delete(oldest.value);
          }
        } else {
          // Refresh recency for the LRU.
          this.tiles.delete(key);
          this.tiles.set(key, tile);
        }
        out.push(tile);
      }
    }
    return out;
  }

  /**
   * Paint one chunk.
   *
   * Rendered at one device pixel per world unit at zoom 1, then scaled by the
   * camera. `imageSmoothingEnabled = false` when blitting keeps the cell grid crisp
   * rather than muddy, which matters for the wallpaper and cubicle patterns.
   */
  private bake(cx: number, cy: number): Tile {
    const chunk = generateChunk(this.painter, this.levelSeed, cx, cy, this.params);
    const canvas = document.createElement('canvas');
    canvas.width = CHUNK_SIZE;
    canvas.height = CHUNK_SIZE;
    const ctx = canvas.getContext('2d');
    if (ctx === null) return { key: `${cx},${cy}`, canvas, lightMask: null, cx, cy };

    // Collected while walking the cells, then blurred into the mask below.
    const lights: Array<{ x: number; y: number }> = [];

    const p = this.theme.palette;
    ctx.imageSmoothingEnabled = false;

    // Base fill, so gaps between cells never show the page through.
    ctx.fillStyle = p.void;
    ctx.fillRect(0, 0, CHUNK_SIZE, CHUNK_SIZE);

    for (let ly = 0; ly < CHUNK_CELLS; ly++) {
      for (let lx = 0; lx < CHUNK_CELLS; lx++) {
        const cell = chunk.cells[ly * CHUNK_CELLS + lx] as Cell;
        const px = lx * CELL_SIZE;
        const py = ly * CELL_SIZE;

        let fill: string;
        switch (cell) {
          case Cell.Wall:
            fill = p.wall;
            break;
          case Cell.Floor:
            fill = p.floor;
            break;
          case Cell.Light:
            fill = p.floor;
            break;
          case Cell.Hazard:
            fill = p.stain;
            break;
          case Cell.Prop:
            fill = p.prop;
            break;
          case Cell.Water:
            fill = p.water;
            break;
          case Cell.Road:
            fill = p.road ?? p.floor;
            break;
          case Cell.Barred:
            fill = p.hazard;
            break;
          default:
            fill = p.void;
        }
        ctx.fillStyle = fill;
        ctx.fillRect(px, py, CELL_SIZE, CELL_SIZE);

        // Per-cell detail. This is the difference between a tile map and a place.
        if (cell === Cell.Light) {
          // The fixture itself. Its glow is punched in the lighting pass.
          ctx.fillStyle = p.light;
          ctx.globalAlpha = 0.85;
          ctx.fillRect(px + 4, py + 5, CELL_SIZE - 8, CELL_SIZE - 10);
          ctx.globalAlpha = 1;
          lights.push({ x: px + CELL_SIZE / 2, y: py + CELL_SIZE / 2 });
        } else if (cell === Cell.Barred) {
          // Level 3's indestructible bars, drawn as bars so the viewer can see why
          // a route that looked direct just ended.
          ctx.strokeStyle = p.shadow;
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let i = 2; i < CELL_SIZE; i += 4) {
            ctx.moveTo(px + i, py);
            ctx.lineTo(px + i, py + CELL_SIZE);
          }
          ctx.stroke();
        } else if (cell === Cell.Wall) {
          this.paintWallPattern(ctx, px, py, lx, ly);
        }
      }
    }

    // A soft outline on walls, which is what stops the whole thing reading flat.
    ctx.strokeStyle = withAlpha(this.theme.palette.shadow, 0.5);
    ctx.lineWidth = 1;
    for (let ly = 0; ly < CHUNK_CELLS; ly++) {
      for (let lx = 0; lx < CHUNK_CELLS; lx++) {
        const cell = chunk.cells[ly * CHUNK_CELLS + lx] as Cell;
        if (cell !== Cell.Wall) continue;
        const below = chunk.cells[(ly + 1) * CHUNK_CELLS + lx];
        if (below !== undefined && below !== Cell.Wall) {
          ctx.beginPath();
          ctx.moveTo(lx * CELL_SIZE, (ly + 1) * CELL_SIZE - 0.5);
          ctx.lineTo((lx + 1) * CELL_SIZE, (ly + 1) * CELL_SIZE - 0.5);
          ctx.stroke();
        }
      }
    }

    return { key: `${cx},${cy}`, canvas, lightMask: this.bakeLightMask(lights), cx, cy };
  }

  /**
   * A soft white blob per fixture, on transparent.
   *
   * Drawn with `lighten` so overlapping pools take the brighter value rather than
   * summing — summing is what turned a corridor of evenly-spaced lights into one
   * uniformly blown-out region.
   */
  private bakeLightMask(lights: Array<{ x: number; y: number }>): HTMLCanvasElement | null {
    if (lights.length === 0) return null;
    const c = document.createElement('canvas');
    c.width = CHUNK_SIZE;
    c.height = CHUNK_SIZE;
    const ctx = c.getContext('2d');
    if (ctx === null) return null;

    // Generous enough that pools join into lit stretches, small enough that unlit
    // gaps survive between them — the unevenness is the whole point on Level 0.
    const radius = CELL_SIZE * 5.5;
    ctx.globalCompositeOperation = 'lighten';
    for (const l of lights) {
      const g = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, radius);
      g.addColorStop(0, 'rgba(255,255,255,0.95)');
      g.addColorStop(0.5, 'rgba(255,255,255,0.45)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(l.x - radius, l.y - radius, radius * 2, radius * 2);
    }
    return c;
  }

  /**
   * Wall surface detail, selected by the theme.
   *
   * `wallpaperStripe` is what makes Level 0 read as Level 0 rather than as a beige
   * maze; `damask` does the same for the hotel. See `WALL_PATTERN_FN` below.
   */
  private paintWallPattern(
    ctx: CanvasRenderingContext2D,
    px: number,
    py: number,
    lx: number,
    ly: number,
  ): void {
    const fn = WALL_PATTERN_FN[this.theme.wallPattern];
    if (fn !== undefined) fn(ctx, px, py, lx, ly, this.theme.palette);
  }

  dispose(): void {
    this.tiles.clear();
  }
}

/**
 * The six wall patterns.
 *
 * Every operation is a fillRect, a strokeRect or an ellipse in cell space, so the
 * baker stays a handful of primitives per cell and tiles cache exactly as before.
 * Nothing reads outside its own cell except through `(lx, ly)`, and only as a
 * deterministic seed — so tiles stay independent and bakeable in any order.
 *
 *   wallpaperStripe  Level 0.  A 4px stripe unit of alternating weight — a 1.4px
 *                    primary and a 0.8px hairline between — plus three seeded mottles
 *                    for damp. The alternating weight is what stops it reading as
 *                    graph paper; the mottle is what makes it read as wallpaper that
 *                    has been somewhere humid for a long time.
 *   damask           Level 5.  A four-petal motif on the cell with quarter-motifs at
 *                    all four corners, so the tile is seamless in both axes rather
 *                    than alternating by cell parity — which is what made the old one
 *                    read as polka dots.
 *   cubicleGrid      Level 4.  Fabric weave hairlines every 2px inside a panel frame,
 *                    with two fixing dots. Flat and joyless on purpose.
 *   brick            Level 3.  Three courses per cell, offset half a brick per course
 *                    using `(ly * 3 + course)` so the offset continues correctly
 *                    across the cell boundary, with a faint highlight above each
 *                    mortar line.
 *   siding           Level 9.  Lap boards every 4px: a 1px shadow under each board and
 *                    a 0.6px lip highlight above it. That pairing is what makes it
 *                    read as overlapping weatherboard rather than horizontal stripes.
 *   hedge            Level 10. Fourteen deterministic mottles per cell at two alphas
 *                    and three sizes, mixing shadow and accent. Organic; never an edge.
 */
type PatternFn = (
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  lx: number,
  ly: number,
  p: LevelTheme['palette'],
) => void;

const WALL_PATTERN_FN: Partial<Record<WallPattern, PatternFn>> = {
  wallpaperStripe(ctx, px, py, lx, ly, p) {
    ctx.fillStyle = withAlpha(p.stain, 0.3);
    for (let i = 1; i < CELL_SIZE; i += 4) ctx.fillRect(px + i, py, 1.4, CELL_SIZE);
    ctx.fillStyle = withAlpha(p.stain, 0.14);
    for (let i = 3; i < CELL_SIZE; i += 4) ctx.fillRect(px + i, py, 0.8, CELL_SIZE);
    ctx.fillStyle = withAlpha(p.shadow, 0.1);
    const r = mulberry32((lx * 73856093) ^ (ly * 19349663));
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(px + Math.floor(r() * 14), py + Math.floor(r() * 14), 2, 2);
    }
  },

  damask(ctx, px, py, _lx, _ly, p) {
    const petal = (cx: number, cy: number, s: number): void => {
      ctx.beginPath();
      ctx.ellipse(cx, cy - 2.4 * s, 1.5 * s, 2.6 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx, cy + 2.4 * s, 1.5 * s, 2.6 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 2.4 * s, cy, 2.6 * s, 1.5 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 2.4 * s, cy, 2.6 * s, 1.5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    ctx.fillStyle = withAlpha(p.accent, 0.2);
    petal(px + CELL_SIZE / 2, py + CELL_SIZE / 2, 1);
    ctx.fillStyle = withAlpha(p.accent, 0.13);
    petal(px, py, 0.62);
    petal(px + CELL_SIZE, py, 0.62);
    petal(px, py + CELL_SIZE, 0.62);
    petal(px + CELL_SIZE, py + CELL_SIZE, 0.62);
  },

  cubicleGrid(ctx, px, py, _lx, _ly, p) {
    ctx.fillStyle = withAlpha(p.shadow, 0.07);
    for (let i = 1; i < CELL_SIZE; i += 2) ctx.fillRect(px, py + i, CELL_SIZE, 0.6);
    ctx.strokeStyle = withAlpha(p.shadow, 0.24);
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, CELL_SIZE - 1, CELL_SIZE - 1);
    ctx.fillStyle = withAlpha(p.shadow, 0.3);
    ctx.fillRect(px + 2, py + 2, 1.4, 1.4);
    ctx.fillRect(px + CELL_SIZE - 3.4, py + CELL_SIZE - 3.4, 1.4, 1.4);
  },

  brick(ctx, px, py, _lx, ly, p) {
    const h = CELL_SIZE / 3;
    ctx.fillStyle = withAlpha(p.shadow, 0.42);
    for (let course = 0; course < 3; course++) ctx.fillRect(px, py + course * h, CELL_SIZE, 1);
    for (let course = 0; course < 3; course++) {
      // Offset by absolute course index, not by cell, so the bond continues across
      // the cell boundary instead of restarting at every chunk-local row.
      const off = ((ly * 3 + course) % 2) * (CELL_SIZE / 2);
      ctx.fillRect(px + off, py + course * h, 1, h);
      ctx.fillRect(px + ((off + CELL_SIZE / 2) % CELL_SIZE), py + course * h, 1, h);
    }
    ctx.fillStyle = withAlpha(p.accent, 0.07);
    for (let course = 0; course < 3; course++) {
      ctx.fillRect(px, py + course * h + 1, CELL_SIZE, 0.6);
    }
  },

  siding(ctx, px, py, _lx, _ly, p) {
    for (let i = 0; i < CELL_SIZE; i += 4) {
      ctx.fillStyle = withAlpha(p.shadow, 0.26);
      ctx.fillRect(px, py + i + 3, CELL_SIZE, 1);
      ctx.fillStyle = withAlpha(p.accent, 0.1);
      ctx.fillRect(px, py + i, CELL_SIZE, 0.6);
    }
  },

  hedge(ctx, px, py, lx, ly, p) {
    const r = mulberry32(((lx * 374761393) ^ (ly * 668265263)) >>> 0);
    for (let i = 0; i < 14; i++) {
      const s = 1 + Math.floor(r() * 3);
      ctx.fillStyle = withAlpha(r() > 0.5 ? p.shadow : p.accent, r() > 0.6 ? 0.24 : 0.12);
      ctx.fillRect(px + r() * (CELL_SIZE - s), py + r() * (CELL_SIZE - s), s, s);
    }
  },
};

/**
 * mulberry32.
 *
 * The patterns need jitter that is identical every time a tile is baked, so a seeded
 * generator rather than `Math.random()` — a tile evicted from the LRU and re-baked has
 * to come back looking the same.
 */
function mulberry32(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function withAlpha(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}
