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
import type { LevelTheme } from './themes';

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
   * maze; `damask` does the same for the hotel. Both are a handful of strokes.
   */
  private paintWallPattern(
    ctx: CanvasRenderingContext2D,
    px: number,
    py: number,
    lx: number,
    ly: number,
  ): void {
    const pattern = this.theme.wallPattern;
    if (pattern === 'none') return;
    const p = this.theme.palette;

    if (pattern === 'wallpaperStripe') {
      ctx.strokeStyle = withAlpha(p.stain, 0.35);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 3; i < CELL_SIZE; i += 5) {
        ctx.moveTo(px + i, py);
        ctx.lineTo(px + i, py + CELL_SIZE);
      }
      ctx.stroke();
    } else if (pattern === 'damask') {
      // A small repeating motif, alternating by cell so it reads as wallpaper.
      if ((lx + ly) % 2 !== 0) return;
      ctx.fillStyle = withAlpha(p.accent, 0.22);
      const cxp = px + CELL_SIZE / 2;
      const cyp = py + CELL_SIZE / 2;
      ctx.beginPath();
      ctx.ellipse(cxp, cyp, 3.2, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (pattern === 'cubicleGrid') {
      ctx.strokeStyle = withAlpha(p.shadow, 0.28);
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, CELL_SIZE - 1, CELL_SIZE - 1);
    } else if (pattern === 'brick') {
      ctx.strokeStyle = withAlpha(p.shadow, 0.4);
      ctx.lineWidth = 1;
      ctx.beginPath();
      const offset = ly % 2 === 0 ? 0 : CELL_SIZE / 2;
      ctx.moveTo(px, py + CELL_SIZE / 2);
      ctx.lineTo(px + CELL_SIZE, py + CELL_SIZE / 2);
      ctx.moveTo(px + offset, py);
      ctx.lineTo(px + offset, py + CELL_SIZE / 2);
      ctx.stroke();
    } else if (pattern === 'siding') {
      // Level 9's houses: horizontal weatherboard.
      ctx.strokeStyle = withAlpha(p.shadow, 0.25);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 4; i < CELL_SIZE; i += 5) {
        ctx.moveTo(px, py + i);
        ctx.lineTo(px + CELL_SIZE, py + i);
      }
      ctx.stroke();
    } else if (pattern === 'hedge') {
      // Level 10's plot lines: mottled rather than a clean edge.
      ctx.fillStyle = withAlpha(p.shadow, 0.3);
      for (let i = 0; i < 4; i++) {
        const jx = px + ((lx * 7 + i * 5) % CELL_SIZE);
        const jy = py + ((ly * 11 + i * 3) % CELL_SIZE);
        ctx.fillRect(jx, jy, 2, 2);
      }
    }
  }

  dispose(): void {
    this.tiles.clear();
  }
}

export function withAlpha(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}
