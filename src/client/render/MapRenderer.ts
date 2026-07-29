/**
 * The map.
 *
 * Owns its own requestAnimationFrame loop and reads from `SimSource` directly.
 * React never participates in a frame — a test enforces that this directory does not
 * import it. The panels re-render at tick rate; this draws at frame rate; they never
 * touch.
 *
 * PASS ORDER, and why it is this order:
 *
 *   terrain -> outposts -> trails -> entities -> wanderers
 *     -> LIGHTING -> glow -> threat overlays -> labels -> atmosphere -> chevrons
 *
 * Actors are drawn BEFORE the lighting composite, so a wanderer walking out of a
 * light pool visibly dims. Their rings and labels are drawn AFTER it, so you never
 * lose track of a person in the dark. That split is the entire
 * atmosphere-versus-legibility compromise, and it is the reason Level 6 works at all
 * rather than being an unreadable black rectangle.
 */
import type { SimFrame, LevelDots } from '../../shared/protocol';
import { stateName, threatName, unpackVital } from '../../shared/protocol';
import { CHUNK_SIZE } from '../../engine/map/chunk';
import type { SimSource } from '../source/SimSource';
import type { CameraMode } from '../state/store';
import { Camera, type Focusable } from './Camera';
import { TileBaker, withAlpha } from './TileBaker';
import { markColorOn, themeFor, type LevelTheme } from './themes';
import { drawEntityGlyph, drawLabel, drawStateIcon, drawWandererDot } from './glyphs';

export interface RenderHostState {
  activeLevelId: string;
  selectedWandererId: number | null;
  cameraMode: CameraMode;
  reducedMotion: boolean;
  /**
   * Bumped when the viewer explicitly asks to re-frame. Drops any hand-set zoom, so
   * "Frame all" can actually frame all rather than honouring a wheel from ten minutes
   * ago. A counter rather than a flag: the host does not have to clear it.
   */
  refitSeq: number;
}

export interface PickResult {
  kind: 'wanderer' | 'entity';
  id: number;
  /** Entity table index, for entities. */
  defIdx: number;
}

/** Recent positions per wanderer, for trails. */
interface Trail {
  xs: number[];
  ys: number[];
}

const TRAIL_LEN = 26;

export class MapRenderer {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly camera = new Camera();
  private raf = 0;
  private lastFrameMs = 0;

  private bakers = new Map<string, TileBaker>();
  private theme: LevelTheme;
  private levelId = '0';

  private host: RenderHostState = {
    activeLevelId: '0',
    selectedWandererId: null,
    cameraMode: 'auto',
    reducedMotion: false,
    refitSeq: 0,
  };

  private readonly trails = new Map<number, Trail>();
  /** Explored-ground memory per level, at low resolution, for the reveal pass. */
  private readonly memory = new Map<string, Set<string>>();

  private pointer: { x: number; y: number } | null = null;
  private hover: PickResult | null = null;
  private lastPickables: Array<{
    kind: 'wanderer' | 'entity';
    id: number;
    defIdx: number;
    sx: number;
    sy: number;
    r: number;
  }> = [];

  /** Death markers, so a level remembers what happened on it. */
  private readonly deathMarks = new Map<string, Array<{ x: number; y: number; at: number }>>();
  private seenDeaths = new Set<number>();

  onPick: ((pick: PickResult | null) => void) | null = null;
  onHoverChange: ((pick: PickResult | null) => void) | null = null;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly source: SimSource,
  ) {
    const ctx = canvas.getContext('2d', { alpha: false });
    if (ctx === null) throw new Error('2d context unavailable');
    this.ctx = ctx;
    this.theme = themeFor('0');
    this.attachInput();
    this.raf = requestAnimationFrame(this.loop);
  }

  /** True until the first frame carrying dots for the newly-selected level. */
  private needsSnap = true;

  setHostState(next: RenderHostState): void {
    if (next.activeLevelId !== this.host.activeLevelId) {
      this.levelId = next.activeLevelId;
      this.theme = themeFor(next.activeLevelId);
      this.camera.clearManualZoom();
      this.trails.clear();
      // Snap rather than ease, but NOT yet: the server only sends dot positions for
      // levels a viewer has subscribed to, and the subscription changes a beat after
      // the click. Snapping now would use stale or absent data and leave the camera
      // sitting on the previous level's coordinates while it eases across thousands
      // of world units — which looked exactly like a broken camera.
      this.needsSnap = true;
    }
    if (next.refitSeq !== this.host.refitSeq) this.camera.clearManualZoom();
    this.host = next;
  }

  dispose(): void {
    cancelAnimationFrame(this.raf);
    for (const b of this.bakers.values()) b.dispose();
    this.bakers.clear();
  }

  // -----------------------------------------------------------------------
  // Input
  // -----------------------------------------------------------------------

  private attachInput(): void {
    const c = this.canvas;

    c.addEventListener('pointermove', (e) => {
      const rect = c.getBoundingClientRect();
      this.pointer = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      if (e.buttons === 1) {
        // Dragging pans, and that is an explicit request for manual control.
        this.camera.pan(e.movementX, e.movementY);
        this.host = { ...this.host, cameraMode: 'free' };
        this.onFreePan?.();
      }
    });

    c.addEventListener('pointerleave', () => {
      this.pointer = null;
      if (this.hover !== null) {
        this.hover = null;
        this.onHoverChange?.(null);
      }
    });

    c.addEventListener('pointerdown', (e) => {
      c.setPointerCapture(e.pointerId);
    });

    c.addEventListener('click', () => {
      // Resolve against the positions computed during the last frame rather than
      // hit-testing in the event: pointer events fire faster than frames, and the
      // screen positions already exist.
      this.onPick?.(this.hover);
    });

    c.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        // Zoom only. Deliberately NOT a mode change: dropping to free mode to zoom
        // abandoned the auto framing or the person you were following, so one wheel
        // tick cost you the subject — and since free mode has no target, it also froze
        // the zoom you had just asked for. Scale is the viewer's, framing stays the
        // app's until they actually pan.
        this.camera.nudgeZoom(e.deltaY > 0 ? 0.9 : 1.1);
      },
      { passive: false },
    );
  }

  /** Set by the host so a manual pan can flip the camera mode chip. */
  onFreePan: (() => void) | null = null;

  // -----------------------------------------------------------------------
  // Frame loop
  // -----------------------------------------------------------------------

  private loop = (nowMs: number): void => {
    this.raf = requestAnimationFrame(this.loop);
    const dt = this.lastFrameMs === 0 ? 0.016 : Math.min(0.05, (nowMs - this.lastFrameMs) / 1000);
    this.lastFrameMs = nowMs;

    const frame = this.source.getFrame();
    this.resizeToDisplay();

    if (frame === null) {
      this.drawWaiting();
      return;
    }
    this.draw(frame, nowMs, dt);
  };

  private resizeToDisplay(): void {
    // Cap dpr at 2. Beyond that the cost is real and the difference is not.
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    if (this.canvas.width !== w * dpr || this.canvas.height !== h * dpr) {
      this.canvas.width = w * dpr;
      this.canvas.height = h * dpr;
    }
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.camera.resize(w, h);
  }

  private drawWaiting(): void {
    const { ctx, camera } = this;
    ctx.fillStyle = '#0E100F';
    ctx.fillRect(0, 0, camera.vw, camera.vh);
    ctx.fillStyle = '#4E5654';
    ctx.font = '500 11px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ACQUIRING SIGNAL', camera.vw / 2, camera.vh / 2);
  }

  private dotsFor(frame: SimFrame, levelId: string): LevelDots | null {
    return frame.dots.find((d) => d.levelId === levelId) ?? null;
  }

  private focusPoints(dots: LevelDots): Focusable[] {
    const out: Focusable[] = [];
    const w = dots.wanderer;
    for (let i = 0; i < w.ids.length; i++) {
      const threat = w.threat[i] ?? 0;
      out.push({
        x: w.xy[i * 2] ?? 0,
        y: w.xy[i * 2 + 1] ?? 0,
        // Contact and low health pull the camera. This is what makes the default
        // view land on whatever is most worth watching.
        interest: 1 + threat * 1.6 + (1 - unpackVital(w.health[i] ?? 255)) * 2,
      });
    }
    return out;
  }

  private baker(): TileBaker {
    let b = this.bakers.get(this.levelId);
    if (b === undefined) {
      const info = this.source.getLevels().find((l) => l.id === this.levelId);
      if (info === undefined) {
        // Should not happen — `hello` carries every authored level — but a missing
        // descriptor must not take the frame loop down.
        b = new TileBaker(0, this.theme.painter, {}, this.theme);
      } else {
        b = new TileBaker(info.seed, this.theme.painter, info.painterParams, this.theme);
      }
      this.bakers.set(this.levelId, b);
      // Bound how many levels' tiles we keep baked.
      if (this.bakers.size > 4) {
        const oldest = this.bakers.keys().next();
        if (!oldest.done) {
          this.bakers.get(oldest.value)?.dispose();
          this.bakers.delete(oldest.value);
        }
      }
    }
    return b;
  }

  // -----------------------------------------------------------------------
  // Draw
  // -----------------------------------------------------------------------

  private draw(frame: SimFrame, nowMs: number, dt: number): void {
    const { ctx, camera, theme } = this;
    const t = nowMs / 1000;
    const dots = this.dotsFor(frame, this.levelId);

    // --- Camera ----------------------------------------------------------
    let target: { x: number; y: number; zoom: number } | null = null;
    if (dots !== null) {
      const followIdx =
        this.host.cameraMode === 'follow' && this.host.selectedWandererId !== null
          ? dots.wanderer.ids.indexOf(this.host.selectedWandererId)
          : -1;
      if (followIdx >= 0) {
        target = {
          x: dots.wanderer.xy[followIdx * 2] ?? 0,
          y: dots.wanderer.xy[followIdx * 2 + 1] ?? 0,
          zoom: 1.15,
        };
      } else if (this.host.cameraMode !== 'free') {
        // Auto, or follow with the subject somewhere else entirely — the viewer has
        // navigated away from them, or they are off-map. Frame whoever IS here rather
        // than holding a dead camera on an empty stretch of corridor.
        target = camera.autoTarget(this.focusPoints(dots));
      }
    }

    // The deferred snap: the first frame that actually carries positions for this
    // level is the first moment we know where to look.
    if (this.needsSnap && dots !== null) {
      const snapTo = target ?? camera.autoTarget(this.focusPoints(dots));
      if (snapTo !== null) {
        camera.snapTo(snapTo.x, snapTo.y, snapTo.zoom);
        this.needsSnap = false;
      } else if (dots.wanderer.ids.length === 0) {
        // Nobody here to frame. Show the origin rather than wherever the previous
        // level happened to leave us, so an empty level still shows its terrain.
        camera.snapTo(0, 0, 0.85);
        this.needsSnap = false;
      }
    }

    camera.update(dt, target, this.host.reducedMotion);

    // --- Terrain ---------------------------------------------------------
    ctx.fillStyle = theme.palette.void;
    ctx.fillRect(0, 0, camera.vw, camera.vh);

    const rect = camera.visibleWorldRect(CHUNK_SIZE * 0.5);
    const tiles = this.baker().visibleTiles(rect);
    ctx.imageSmoothingEnabled = false;
    for (const tile of tiles) {
      const p = camera.worldToScreen(tile.cx * CHUNK_SIZE, tile.cy * CHUNK_SIZE);
      const size = CHUNK_SIZE * camera.zoom;
      ctx.drawImage(tile.canvas, p.x, p.y, size + 1, size + 1);
    }
    ctx.imageSmoothingEnabled = true;

    // --- Outposts ---------------------------------------------------------
    this.drawOutposts();

    // --- Death markers ----------------------------------------------------
    this.drawDeathMarkers(frame);

    // Hit targets are rebuilt from scratch here, every frame, before anything pushes
    // to them. They are screen positions: last frame's are wrong the moment the camera
    // or the world moves. Keeping them accumulated left hundreds of ghost circles per
    // second lying over the map, and since a person's circle is bigger than a
    // creature's and wins ties, clicking a creature kept resolving to whichever
    // wanderer had passed near it — which read as "entities are not clickable".
    this.lastPickables.length = 0;

    if (dots !== null) {
      this.updateTrails(dots);
      this.updateMemory(dots);
      this.drawTrails(dots);
      this.drawEntities(dots, t);
      this.drawWanderers(dots);
    }

    // --- LIGHTING ---------------------------------------------------------
    this.drawLighting(dots, t, tiles);

    // --- Additive glow ----------------------------------------------------
    this.drawGlow(dots, t);

    // --- Overlays that must survive the dark ------------------------------
    if (dots !== null) {
      this.drawThreatOverlays(dots, t);
      this.drawWandererLabels(dots);
    }

    // --- Atmosphere -------------------------------------------------------
    this.drawPasses(t);

    // --- Off-screen indicators and framing --------------------------------
    if (dots !== null) this.drawOffscreenChevrons(dots);
    this.drawLetterbox(frame);

    // --- Hover resolution for the next click ------------------------------
    this.resolveHover();
  }

  private drawOutposts(): void {
    const info = this.source.getLevels().find((l) => l.id === this.levelId);
    if (info === undefined) return;
    const { ctx, camera } = this;

    for (const op of info.outposts) {
      const p = camera.worldToScreen(op.x, op.y);
      if (p.x < -60 || p.y < -60 || p.x > camera.vw + 60 || p.y > camera.vh + 60) continue;
      const r = Math.max(9, 220 * camera.zoom);

      // A hostile outpost is drawn EXACTLY like a safe one, because canon says it
      // looks like salvation and is not. The viewer gets to watch someone walk
      // toward Scylla Colony with no way to warn them, which is the point.
      ctx.strokeStyle = withAlpha(op.hostile ? '#8E3B46' : '#2E7D32', 0.5);
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = op.hostile ? '#8E3B46' : '#2E7D32';
      ctx.beginPath();
      ctx.rect(p.x - 4, p.y - 4, 8, 8);
      ctx.fill();

      if (camera.zoom > 0.55) {
        drawLabel(ctx, op.name.toUpperCase(), p.x + 8, p.y, '#8FA89B', 9);
      }
    }
  }

  private drawDeathMarkers(frame: SimFrame): void {
    // Collect from the feed: a death event carries the level, and the marker is
    // placed where the roster last had them. Approximate by design — the point is
    // that a level accumulates visible history.
    for (const ev of this.source.getFeed()) {
      if (ev.kind !== 'death' || this.seenDeaths.has(ev.id)) continue;
      this.seenDeaths.add(ev.id);
      const dots = this.dotsFor(frame, ev.levelId);
      const idx =
        dots === null || ev.wandererId === null ? -1 : dots.wanderer.ids.indexOf(ev.wandererId);
      const list = this.deathMarks.get(ev.levelId) ?? [];
      list.push({
        x: idx >= 0 ? (dots?.wanderer.xy[idx * 2] ?? 0) : this.camera.x,
        y: idx >= 0 ? (dots?.wanderer.xy[idx * 2 + 1] ?? 0) : this.camera.y,
        at: ev.t,
      });
      // Bounded, so a multi-day run does not accumulate thousands of crosses.
      if (list.length > 40) list.shift();
      this.deathMarks.set(ev.levelId, list);
      if (ev.levelId === this.levelId && !this.host.reducedMotion) this.camera.shake = 7;
    }

    const marks = this.deathMarks.get(this.levelId);
    if (marks === undefined) return;
    const { ctx, camera } = this;
    ctx.strokeStyle = 'rgba(193,68,58,0.4)';
    ctx.lineWidth = 1.5;
    for (const m of marks) {
      const p = camera.worldToScreen(m.x, m.y);
      if (p.x < 0 || p.y < 0 || p.x > camera.vw || p.y > camera.vh) continue;
      ctx.beginPath();
      ctx.moveTo(p.x - 4, p.y - 4);
      ctx.lineTo(p.x + 4, p.y + 4);
      ctx.moveTo(p.x + 4, p.y - 4);
      ctx.lineTo(p.x - 4, p.y + 4);
      ctx.stroke();
    }
  }

  private updateTrails(dots: LevelDots): void {
    const w = dots.wanderer;
    const live = new Set(w.ids);
    for (let i = 0; i < w.ids.length; i++) {
      const id = w.ids[i] as number;
      let tr = this.trails.get(id);
      if (tr === undefined) {
        tr = { xs: [], ys: [] };
        this.trails.set(id, tr);
      }
      const x = w.xy[i * 2] ?? 0;
      const y = w.xy[i * 2 + 1] ?? 0;
      const lastX = tr.xs[tr.xs.length - 1];
      // Only sample on real movement, so a resting wanderer does not accumulate a
      // stack of identical points.
      if (lastX === undefined || Math.hypot(x - lastX, y - (tr.ys[tr.ys.length - 1] ?? 0)) > 6) {
        tr.xs.push(x);
        tr.ys.push(y);
        if (tr.xs.length > TRAIL_LEN) {
          tr.xs.shift();
          tr.ys.shift();
        }
      }
    }
    for (const id of [...this.trails.keys()]) {
      if (!live.has(id)) this.trails.delete(id);
    }
  }

  /**
   * Remember where wanderers have been, coarsely, so `soft` reveal can lift the
   * darkness over explored ground. Level 6 sets `exploredPunch` near zero, because
   * you do not build a mental map of a place you cannot see.
   */
  private updateMemory(dots: LevelDots): void {
    if (this.theme.revealMode === 'none' || this.theme.exploredPunch <= 0.01) return;
    let mem = this.memory.get(this.levelId);
    if (mem === undefined) {
      mem = new Set();
      this.memory.set(this.levelId, mem);
    }
    const w = dots.wanderer;
    const grid = 220;
    for (let i = 0; i < w.ids.length; i++) {
      const gx = Math.round((w.xy[i * 2] ?? 0) / grid);
      const gy = Math.round((w.xy[i * 2 + 1] ?? 0) / grid);
      mem.add(`${gx},${gy}`);
    }
    // Bounded: a long run on one level would otherwise grow this without limit.
    if (mem.size > 4000) {
      const it = mem.values();
      for (let i = 0; i < 500; i++) {
        const n = it.next();
        if (n.done) break;
        mem.delete(n.value);
      }
    }
  }

  private drawTrails(dots: LevelDots): void {
    const { ctx, camera } = this;
    const w = dots.wanderer;
    for (let i = 0; i < w.ids.length; i++) {
      const id = w.ids[i] as number;
      const tr = this.trails.get(id);
      if (tr === undefined || tr.xs.length < 2) continue;
      const info = this.source.getWanderer(id);
      const hue = info?.hue ?? 200;

      for (let k = 1; k < tr.xs.length; k++) {
        const a = camera.worldToScreen(tr.xs[k - 1] as number, tr.ys[k - 1] as number);
        const b = camera.worldToScreen(tr.xs[k] as number, tr.ys[k] as number);
        // Taper: older segments are fainter and thinner, which is what makes the dot
        // read as travelling rather than jittering.
        const f = k / tr.xs.length;
        ctx.strokeStyle = `hsla(${hue} 40% 62% / ${(0.06 + f * 0.34).toFixed(3)})`;
        ctx.lineWidth = 0.8 + f * 1.6;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
  }

  private drawEntities(dots: LevelDots, t: number): void {
    const { ctx, camera } = this;
    const table = this.source.getEntityTable();
    const e = dots.entity;

    for (let i = 0; i < e.ids.length; i++) {
      const defIdx = e.defIdx[i] ?? 0;
      const def = table[defIdx];
      if (def === undefined) continue;
      const p = camera.worldToScreen(e.xy[i * 2] ?? 0, e.xy[i * 2 + 1] ?? 0);
      if (p.x < -40 || p.y < -40 || p.x > camera.vw + 40 || p.y > camera.vh + 40) continue;

      const threat = threatName(e.threat[i] ?? 0);
      const r = 5 + (threat === 'contact' ? 2 : 0);
      // Tinted toward this level's shadow when the authored colour cannot hold against
      // its walls. A no-op on every level where it already can.
      const color = markColorOn(this.theme, def.color);

      // AWARE: a subtle outline pulse. The gentlest of the three telegraphy tiers,
      // and enough to make a viewer notice something has clocked them.
      if (threat === 'aware') {
        ctx.strokeStyle = withAlpha(color, 0.25 + 0.25 * Math.sin(t * 3.8));
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 4, 0, Math.PI * 2);
        ctx.stroke();
      }

      drawEntityGlyph(ctx, def.glyph, p.x, p.y, r, color);
      this.lastPickables.push({
        kind: 'entity',
        id: e.ids[i] as number,
        defIdx,
        sx: p.x,
        sy: p.y,
        r: r + 5,
      });
    }
  }

  private drawWanderers(dots: LevelDots): void {
    const { ctx, camera } = this;
    const w = dots.wanderer;
    for (let i = 0; i < w.ids.length; i++) {
      const id = w.ids[i] as number;
      const info = this.source.getWanderer(id);
      const p = camera.worldToScreen(w.xy[i * 2] ?? 0, w.xy[i * 2 + 1] ?? 0);
      const health = unpackVital(w.health[i] ?? 255);
      drawWandererDot(ctx, p.x, p.y, 5.5, info?.hue ?? 200, health);
      this.lastPickables.push({ kind: 'wanderer', id, defIdx: -1, sx: p.x, sy: p.y, r: 12 });
    }
  }

  /**
   * The darkness sheet.
   *
   * Built on a separate buffer, punched through by light sources and explored
   * memory, then composited over the world. This one pass is what produces every
   * level's atmosphere — from Level 0's uneven yellow pools to Level 6's true black —
   * from nothing but theme parameters.
   */
  private drawLighting(
    dots: LevelDots | null,
    t: number,
    tiles: ReadonlyArray<{ lightMask: HTMLCanvasElement | null; cx: number; cy: number }>,
  ): void {
    const { ctx, camera, theme } = this;
    if (theme.revealMode === 'none' && theme.fogOpacity < 0.02) return;

    const scratch = getScratch(camera.vw, camera.vh);
    const s = scratch.getContext('2d');
    if (s === null) return;
    s.setTransform(1, 0, 0, 1, 0, 0);
    s.clearRect(0, 0, camera.vw, camera.vh);

    // Base darkness uses `shadow`, NOT `fog`.
    //
    // This distinction matters: `fog` is the colour of visible atmosphere — Level
    // 2's steam, Level 9's rolling murk — and several levels set it to something
    // light. Using it as the darkness colour turned Level 2 into a grey white-out
    // rather than a dim tunnel. `shadow` is the level's dark, which is what a
    // darkness sheet should be made of. Atmosphere is added separately by the
    // modulators and the particle passes.
    const base = theme.fogOpacity * (1 - theme.ambient * 0.55);
    s.fillStyle = withAlpha(theme.palette.shadow, Math.min(1, base));
    s.fillRect(0, 0, camera.vw, camera.vh);

    // A much lighter tint of the level's own haze colour on top, so a level whose
    // atmosphere is genuinely pale (Level 0's yellow murk, Level 10's overcast)
    // still reads as tinted rather than merely dark.
    if (theme.fogOpacity > 0.05) {
      s.fillStyle = withAlpha(theme.palette.fog, Math.min(0.3, theme.fogOpacity * 0.22));
      s.fillRect(0, 0, camera.vw, camera.vh);
    }

    // Modulators layer additional darkness on top.
    for (const m of theme.modulators) {
      if (m.kind === 'vignette') {
        const g = s.createRadialGradient(
          camera.vw / 2,
          camera.vh / 2,
          Math.min(camera.vw, camera.vh) * (0.18 + m.softness * 0.3),
          camera.vw / 2,
          camera.vh / 2,
          Math.max(camera.vw, camera.vh) * 0.78,
        );
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(1, withAlpha(theme.palette.shadow, m.strength));
        s.fillStyle = g;
        s.fillRect(0, 0, camera.vw, camera.vh);
      } else if (m.kind === 'depthField') {
        // Level 7. Concentric depth zones from the origin: Daylight, Twilight,
        // Midnight, Abyss. Fog ramps from nearly clear to almost opaque.
        const origin = camera.worldToScreen(0, 0);
        const maxR = (m.rings[m.rings.length - 1] as number) * camera.zoom;
        const g = s.createRadialGradient(origin.x, origin.y, 0, origin.x, origin.y, maxR);
        // An explicit stop at zero. Without it the surface takes whatever the first
        // ring's colour is across the whole Daylight Zone, which loses the gradient
        // exactly where the level is supposed to be brightest.
        g.addColorStop(0, withAlpha(m.tints[0] as string, m.from));
        for (let i = 0; i < m.rings.length; i++) {
          const stop = ((m.rings[i] as number) * camera.zoom) / maxR;
          const frac = i / Math.max(1, m.rings.length - 1);
          const tint = m.tints[Math.min(i, m.tints.length - 1)] as string;
          g.addColorStop(Math.min(1, stop), withAlpha(tint, m.from + (m.to - m.from) * frac));
        }
        s.fillStyle = g;
        s.fillRect(0, 0, camera.vw, camera.vh);
        // No separate "beyond the last ring" fill: a canvas radial gradient already
        // extends its final stop outward indefinitely. Painting the Abyss tint as an
        // extra `destination-over` pass applied it behind the ENTIRE sheet rather
        // than only past the outer ring, which flattened the whole level to black and
        // erased the depth zones the modulator exists to create.
      } else if (m.kind === 'movingFog') {
        // Level 9. The fog MOVES and shrinks the visible radius — it is the spawning
        // mechanism for the thing that takes whole teams, so rendering it as a
        // static wash would lose the point entirely.
        const scale = m.scale * camera.zoom;
        const driftX = ((t * m.speed * m.dirX * camera.zoom) % scale) - scale;
        const driftY = ((t * m.speed * m.dirY * camera.zoom) % scale) - scale;
        s.fillStyle = withAlpha(theme.palette.fog, m.density * 0.5);
        for (let oy = driftY; oy < camera.vh + scale; oy += scale) {
          for (let ox = driftX; ox < camera.vw + scale; ox += scale) {
            const r = scale * 0.62;
            const g = s.createRadialGradient(ox + r, oy + r, 0, ox + r, oy + r, r);
            g.addColorStop(0, withAlpha(theme.palette.fog, m.density * 0.55));
            g.addColorStop(1, 'rgba(0,0,0,0)');
            s.fillStyle = g;
            s.fillRect(ox, oy, scale, scale);
          }
        }
      } else if (m.kind === 'flicker') {
        // Buzzing fluorescents. Shallow, and deterministic in t so it does not
        // strobe — a real strobe would be both ugly and an accessibility problem.
        const amt = m.depth * (0.5 + 0.5 * Math.sin(t * m.hz * Math.PI * 2));
        s.fillStyle = withAlpha(theme.palette.shadow, amt * 0.5);
        s.fillRect(0, 0, camera.vw, camera.vh);
      }
    }

    // --- Build the reveal mask -------------------------------------------
    //
    // Everything that lifts the darkness — explored memory, baked fixtures, each
    // wanderer's own light — is drawn onto a SEPARATE mask with `lighten`, so
    // overlapping sources take the brightest value instead of summing. Punching them
    // straight into the sheet one after another accumulated alpha, and a corridor of
    // evenly-spaced lights added up to a single fully-erased region with hard edges
    // where the loop stopped. Compositing the finished mask once fixes that.
    const mask = getMask(camera.vw, camera.vh);
    const mctx = mask.getContext('2d');
    if (mctx !== null) {
      mctx.setTransform(1, 0, 0, 1, 0, 0);
      mctx.globalCompositeOperation = 'source-over';
      mctx.clearRect(0, 0, camera.vw, camera.vh);
      mctx.globalCompositeOperation = 'lighten';

      // Explored memory. Low strength, and near zero on Level 6 — you do not build
      // a mental map of a place you have never been able to see.
      const mem = this.memory.get(this.levelId);
      if (mem !== undefined && theme.exploredPunch > 0.01) {
        const grid = 220;
        for (const key of mem) {
          const comma = key.indexOf(',');
          const gx = Number(key.slice(0, comma));
          const gy = Number(key.slice(comma + 1));
          const p = camera.worldToScreen(gx * grid, gy * grid);
          const r = grid * camera.zoom * 0.9;
          if (p.x < -r || p.y < -r || p.x > camera.vw + r || p.y > camera.vh + r) continue;
          const g = mctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
          g.addColorStop(0, `rgba(255,255,255,${theme.exploredPunch})`);
          g.addColorStop(1, 'rgba(255,255,255,0)');
          mctx.fillStyle = g;
          mctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
        }
      }

      // Baked fixture pools, blitted from the tiles so they land exactly on the
      // fixtures the painter drew.
      if (theme.fixtures !== 'none') {
        const fixtureAlpha = 0.5 + theme.ambient * 0.35;
        mctx.globalAlpha = fixtureAlpha;
        for (const tile of tiles) {
          if (tile.lightMask === null) continue;
          const p = camera.worldToScreen(tile.cx * CHUNK_SIZE, tile.cy * CHUNK_SIZE);
          const size = CHUNK_SIZE * camera.zoom;
          mctx.drawImage(tile.lightMask, p.x, p.y, size + 1, size + 1);
        }
        mctx.globalAlpha = 1;
      }

      // Each wanderer's own light. On Level 6 this is tiny and unstable, and it is
      // the only thing separating the map from a black rectangle.
      if (dots !== null && theme.wandererLight !== null) {
        const spec = theme.wandererLight;
        const w = dots.wanderer;
        for (let i = 0; i < w.ids.length; i++) {
          const lit = w.lit[i] === true;
          const p = camera.worldToScreen(w.xy[i * 2] ?? 0, w.xy[i * 2 + 1] ?? 0);
          // A working torch is a much bigger radius. A dying battery in the dark is
          // a real, visible drama beat that costs nothing to render.
          const flicker = 1 - spec.instability * (0.5 + 0.5 * Math.sin(t * 9.1 + i));
          const r = spec.radius * camera.zoom * (lit ? 1 : 0.42) * flicker;
          if (r < 1) continue;
          const g = mctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
          g.addColorStop(0, 'rgba(255,255,255,0.96)');
          g.addColorStop(0.55, 'rgba(255,255,255,0.5)');
          g.addColorStop(1, 'rgba(255,255,255,0)');
          mctx.fillStyle = g;
          mctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
        }
      }

      // Punch the finished mask through the darkness in one operation.
      s.globalCompositeOperation = 'destination-out';
      s.drawImage(mask, 0, 0);
      s.globalCompositeOperation = 'source-over';
    }

    ctx.drawImage(scratch, 0, 0);
  }

  /** Coloured additive glow, so lit areas take on the level's light colour. */
  private drawGlow(dots: LevelDots | null, t: number): void {
    const { ctx, camera, theme } = this;
    if (theme.fixtures === 'none' && theme.wandererLight === null) return;
    ctx.globalCompositeOperation = 'lighter';

    if (dots !== null && theme.wandererLight !== null) {
      const spec = theme.wandererLight;
      const w = dots.wanderer;
      for (let i = 0; i < w.ids.length; i++) {
        const lit = w.lit[i] === true;
        const p = camera.worldToScreen(w.xy[i * 2] ?? 0, w.xy[i * 2 + 1] ?? 0);
        const flicker = 1 - spec.instability * (0.5 + 0.5 * Math.sin(t * 9.1 + i));
        const r = spec.radius * camera.zoom * (lit ? 0.8 : 0.35) * flicker;
        if (r < 1) continue;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        g.addColorStop(0, withAlpha(spec.color, 0.16));
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
      }
    }

    ctx.globalCompositeOperation = 'source-over';
  }

  /**
   * Threat telegraphy, drawn after the lighting pass so it survives the dark.
   *
   * The important design choice is the ARC ARROW anchored on the wanderer's own ring
   * rather than a straight line from the entity: on an infinite level the threat is
   * usually off-screen, and an arrow on the person still tells you which way to
   * worry. Pulse RATE encodes proximity, so a viewer feels a chase accelerating
   * without reading a number.
   */
  private drawThreatOverlays(dots: LevelDots, t: number): void {
    const { ctx, camera } = this;
    const w = dots.wanderer;
    const e = dots.entity;

    for (let i = 0; i < w.ids.length; i++) {
      const threat = threatName(w.threat[i] ?? 0);
      if (threat === 'idle') continue;
      const wx = w.xy[i * 2] ?? 0;
      const wy = w.xy[i * 2 + 1] ?? 0;
      const p = camera.worldToScreen(wx, wy);

      // Find the closest hunter targeting them, for the arrow direction.
      let hx = 0;
      let hy = 0;
      let bestD = Infinity;
      const id = w.ids[i] as number;
      for (let k = 0; k < e.ids.length; k++) {
        if (e.targetId[k] !== id) continue;
        const ex = e.xy[k * 2] ?? 0;
        const ey = e.xy[k * 2 + 1] ?? 0;
        const d = Math.hypot(ex - wx, ey - wy);
        if (d < bestD) {
          bestD = d;
          hx = ex;
          hy = ey;
        }
      }

      const contact = threat === 'contact';
      const color = contact ? '#C1443A' : '#C08A3E';
      // Pulse rate rises as the threat closes.
      const norm = bestD === Infinity ? 1 : Math.min(1, bestD / 500);
      const hz = contact ? 2 : 0.8 + 2.2 * (1 - norm);
      const pulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * hz * Math.PI * 2));

      ctx.strokeStyle = withAlpha(color, pulse);
      ctx.lineWidth = contact ? 2 : 1.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 11 + (contact ? 2 : 0), 0, Math.PI * 2);
      ctx.stroke();

      if (bestD < Infinity) {
        // The connecting line, dashed while closing and solid on contact.
        const h = camera.worldToScreen(hx, hy);
        ctx.strokeStyle = withAlpha(color, contact ? 0.55 : 0.28);
        ctx.setLineDash(contact ? [] : [3, 4]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(h.x, h.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // The arc arrow on the wanderer's ring, pointing at the threat. Works when
        // the entity is far off-screen, which on an infinite level is most of the time.
        const a = Math.atan2(hy - wy, hx - wx);
        const rr = 15;
        ctx.fillStyle = withAlpha(color, pulse);
        ctx.beginPath();
        ctx.moveTo(p.x + Math.cos(a) * (rr + 5), p.y + Math.sin(a) * (rr + 5));
        ctx.lineTo(p.x + Math.cos(a + 0.34) * rr, p.y + Math.sin(a + 0.34) * rr);
        ctx.lineTo(p.x + Math.cos(a - 0.34) * rr, p.y + Math.sin(a - 0.34) * rr);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  /**
   * Names, state icons, and the selection ring.
   *
   * Always on, always after the lighting pass. Anonymous dots are a chart; named
   * dots are people, and the whole "I can watch these characters" effect depends on
   * this being non-negotiable.
   */
  private drawWandererLabels(dots: LevelDots): void {
    const { ctx, camera } = this;
    const w = dots.wanderer;

    for (let i = 0; i < w.ids.length; i++) {
      const id = w.ids[i] as number;
      const info = this.source.getWanderer(id);
      const p = camera.worldToScreen(w.xy[i * 2] ?? 0, w.xy[i * 2 + 1] ?? 0);
      const selected = id === this.host.selectedWandererId;

      if (selected) {
        ctx.strokeStyle = '#C9CFCB';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 17, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      const state = stateName(w.state[i] ?? 0);
      drawStateIcon(ctx, state, p.x, p.y - 13, 9, 'rgba(201,207,203,0.8)');

      const label = info === undefined ? `#${id}` : `${info.tag} ${info.name.split(' ')[0]}`;
      drawLabel(
        ctx,
        label.toUpperCase(),
        p.x + 11,
        p.y + 1,
        selected ? '#E6EAE7' : 'rgba(201,207,203,0.72)',
        10,
      );
    }
  }

  /** Grain, scanlines and particles. Restrained, and capped in the schema. */
  private drawPasses(t: number): void {
    const { ctx, camera, theme } = this;
    for (const pass of theme.passes) {
      if (pass.kind === 'grain') {
        // A cached noise tile, tiled. Generating noise per pixel per frame would be
        // the single most expensive thing in the renderer for no visible gain.
        const tile = getNoiseTile();
        ctx.globalAlpha = pass.strength * 0.5;
        for (let y = 0; y < camera.vh; y += 128) {
          for (let x = 0; x < camera.vw; x += 128) ctx.drawImage(tile, x, y);
        }
        ctx.globalAlpha = 1;
      } else if (pass.kind === 'scanlines') {
        // Only on the map canvas, only on levels with a failing electrical system,
        // and capped at 0.04 by the schema. Never over UI text.
        ctx.fillStyle = `rgba(0,0,0,${pass.strength})`;
        for (let y = 0; y < camera.vh; y += 3) ctx.fillRect(0, y, camera.vw, 1);
      } else if (pass.kind === 'particles') {
        this.drawParticles(pass.style, pass.density, pass.driftX, pass.driftY, t);
      }
    }
  }

  /**
   * Deterministic particles.
   *
   * Positions come from an index-based hash rather than stored state, so there is no
   * per-particle bookkeeping and no allocation per frame.
   */
  private drawParticles(
    style: string,
    density: number,
    driftX: number,
    driftY: number,
    t: number,
  ): void {
    const { ctx, camera, theme } = this;
    const count = Math.round(density * 90);
    const color =
      style === 'steam' || style === 'bubbles'
        ? 'rgba(220,225,225,'
        : style === 'spores'
          ? 'rgba(180,140,190,'
          : style === 'rain'
            ? 'rgba(190,205,215,'
            : `rgba(${hexToRgb(theme.palette.accent)},`;

    for (let i = 0; i < count; i++) {
      const seed = i * 2654435761;
      const phase = ((seed >>> 8) % 1000) / 1000;
      const speed = 0.35 + phase * 0.9;
      const x = mod(((seed >>> 3) % camera.vw) + t * driftX * speed, camera.vw);
      const y = mod(((seed >>> 11) % camera.vh) + t * driftY * speed, camera.vh);
      const r = style === 'rain' ? 0.7 : 0.6 + phase * 1.4;
      const alpha = 0.05 + phase * 0.14;
      ctx.fillStyle = `${color}${alpha.toFixed(3)})`;
      if (style === 'rain') {
        ctx.fillRect(x, y, 1, 5);
      } else {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  /**
   * Edge chevrons for wanderers outside the viewport.
   *
   * This is what stops "infinite level" meaning "lost characters". Two people forty
   * thousand units apart cannot both be framed, so the ones off-screen get an arrow
   * with a distance instead.
   */
  private drawOffscreenChevrons(dots: LevelDots): void {
    const { ctx, camera } = this;
    const w = dots.wanderer;
    const inset = 20;
    let shown = 0;

    for (let i = 0; i < w.ids.length && shown < 6; i++) {
      const wx = w.xy[i * 2] ?? 0;
      const wy = w.xy[i * 2 + 1] ?? 0;
      const p = camera.worldToScreen(wx, wy);
      if (p.x > 0 && p.y > 0 && p.x < camera.vw && p.y < camera.vh) continue;
      shown++;

      const id = w.ids[i] as number;
      const info = this.source.getWanderer(id);
      const threat = threatName(w.threat[i] ?? 0);
      const color = threat === 'contact' ? '#C1443A' : threat !== 'idle' ? '#C08A3E' : '#8FA89B';

      const cx = Math.max(inset, Math.min(camera.vw - inset, p.x));
      const cy = Math.max(inset, Math.min(camera.vh - inset, p.y));
      const a = Math.atan2(p.y - camera.vh / 2, p.x - camera.vw / 2);

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 7, cy + Math.sin(a) * 7);
      ctx.lineTo(cx + Math.cos(a + 2.4) * 7, cy + Math.sin(a + 2.4) * 7);
      ctx.lineTo(cx + Math.cos(a - 2.4) * 7, cy + Math.sin(a - 2.4) * 7);
      ctx.closePath();
      ctx.fill();

      const dist = Math.hypot(wx - camera.x, wy - camera.y);
      const label = `${info?.tag ?? id} ${dist > 1000 ? `${(dist / 1000).toFixed(1)}k` : Math.round(dist)}`;
      const tx = cx < camera.vw / 2 ? cx + 11 : cx - 11 - label.length * 6;
      drawLabel(ctx, label, tx, cy, withAlpha(color, 0.85), 9);
    }
  }

  /** The found-footage frame: a thin inner border and a corner burn-in. */
  private drawLetterbox(frame: SimFrame): void {
    const { ctx, camera, theme } = this;
    ctx.strokeStyle = withAlpha(theme.palette.accent, 0.18);
    ctx.lineWidth = 1;
    ctx.strokeRect(6.5, 6.5, camera.vw - 13, camera.vh - 13);

    const hh = Math.floor(frame.simSec / 3600);
    const mm = Math.floor((frame.simSec % 3600) / 60);
    const ss = Math.floor(frame.simSec % 60);
    const stamp = `L${theme.displayNumber} // CAM-${theme.displayNumber.padStart(2, '0')} // ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
    drawLabel(ctx, stamp, 14, 18, withAlpha(theme.palette.accent, 0.5), 9);

    // An honest empty state. A blank rectangle reads as a bug, not as an empty place.
    const summary = frame.levels.find((l) => l.levelId === this.levelId);
    if (summary !== undefined && summary.wanderers === 0) {
      ctx.textAlign = 'center';
      const msg =
        summary.lastSeenSimSec < 0
          ? 'NO SUBJECTS HAVE REACHED THIS LEVEL'
          : 'NO SUBJECTS ON THIS LEVEL';
      drawLabel(ctx, msg, camera.vw / 2 - 100, camera.vh - 22, 'rgba(126,135,131,0.7)', 10);
      ctx.textAlign = 'left';
    }
  }

  /** Brute-force hit test against last frame's screen positions. ~100 candidates. */
  private resolveHover(): void {
    if (this.pointer === null) {
      if (this.hover !== null) {
        this.hover = null;
        this.onHoverChange?.(null);
      }
      return;
    }
    let best: PickResult | null = null;
    let bestD = Infinity;
    for (const p of this.lastPickables) {
      const d = Math.hypot(p.sx - this.pointer.x, p.sy - this.pointer.y);
      // Wanderers win ties: clicking a person is far more likely to be the intent
      // than clicking the thing chasing them.
      const effective = p.kind === 'wanderer' ? d - 4 : d;
      if (d <= p.r && effective < bestD) {
        bestD = effective;
        best = { kind: p.kind, id: p.id, defIdx: p.defIdx };
      }
    }
    const changed =
      (best === null) !== (this.hover === null) ||
      (best !== null &&
        this.hover !== null &&
        (best.id !== this.hover.id || best.kind !== this.hover.kind));
    this.hover = best;
    if (changed) {
      this.canvas.style.cursor = best === null ? 'default' : 'pointer';
      this.onHoverChange?.(best);
    }
  }
}

// ---------------------------------------------------------------------------
// Shared scratch surfaces
// ---------------------------------------------------------------------------

let scratchCanvas: HTMLCanvasElement | null = null;
function getScratch(w: number, h: number): HTMLCanvasElement {
  if (scratchCanvas === null) scratchCanvas = document.createElement('canvas');
  if (scratchCanvas.width !== w || scratchCanvas.height !== h) {
    scratchCanvas.width = w;
    scratchCanvas.height = h;
  }
  return scratchCanvas;
}

let maskCanvas: HTMLCanvasElement | null = null;
/**
 * The reveal mask, kept separate from `scratch` because both are live at the same
 * moment: the sheet is being composited while the mask is being punched through it.
 */
function getMask(w: number, h: number): HTMLCanvasElement {
  if (maskCanvas === null) maskCanvas = document.createElement('canvas');
  if (maskCanvas.width !== w || maskCanvas.height !== h) {
    maskCanvas.width = w;
    maskCanvas.height = h;
  }
  return maskCanvas;
}

let noiseTile: HTMLCanvasElement | null = null;
function getNoiseTile(): HTMLCanvasElement {
  if (noiseTile !== null) return noiseTile;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx !== null) {
    const img = ctx.createImageData(128, 128);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 120 + Math.floor(Math.random() * 80);
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 26;
    }
    ctx.putImageData(img, 0, 0);
  }
  noiseTile = c;
  return c;
}

function hexToRgb(hex: string): string {
  return `${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)}`;
}

function mod(v: number, m: number): number {
  return ((v % m) + m) % m;
}
