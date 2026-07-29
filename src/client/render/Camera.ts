/**
 * The camera.
 *
 * The hard problem is that levels are infinite. Two wanderers forty thousand units
 * apart cannot both be framed at a usable zoom — attempting it produces a grey
 * rectangle with two invisible pixels. So `auto` mode clusters the occupants, frames
 * the most interesting cluster, and the renderer signposts everyone else with edge
 * chevrons. That is the honest answer rather than a pretence.
 */
export type CameraMode = 'auto' | 'follow' | 'free';

const MIN_ZOOM = 0.3;
const MAX_ZOOM = 2.6;
/** Auto never zooms past this, or a lone wanderer fills the screen and the level's texture disappears. */
const AUTO_MAX_ZOOM = 1.5;
/** World units within which two wanderers count as the same cluster. */
const CLUSTER_DIST = 1600;

export interface Focusable {
  x: number;
  y: number;
  /** Higher wins when choosing which cluster to frame. */
  interest: number;
}

export class Camera {
  x = 0;
  y = 0;
  zoom = 1;
  mode: CameraMode = 'auto';
  shake = 0;

  private vx = 0;
  private vy = 0;
  private vLogZoom = 0;
  private logZoom = 0;
  vw = 800;
  vh = 450;
  /** Zoom the user set by hand in follow/free; remembered for the session. */
  private manualZoom: number | null = null;

  resize(vw: number, vh: number): void {
    this.vw = vw;
    this.vh = vh;
  }

  snapTo(x: number, y: number, zoom: number): void {
    this.x = x;
    this.y = y;
    this.zoom = clamp(zoom, MIN_ZOOM, MAX_ZOOM);
    this.logZoom = Math.log2(this.zoom);
    this.vx = 0;
    this.vy = 0;
    this.vLogZoom = 0;
  }

  /**
   * Compute the target for `auto` mode.
   *
   * Single-link clustering, then pick by interest score. Returns null when there is
   * nothing to look at, so the caller can leave the camera where it is rather than
   * snapping to the origin — an empty level should still show its terrain.
   */
  autoTarget(points: readonly Focusable[]): { x: number; y: number; zoom: number } | null {
    if (points.length === 0) return null;

    const clusters: Focusable[][] = [];
    for (const p of points) {
      let placed = false;
      for (const c of clusters) {
        if (c.some((q) => Math.hypot(q.x - p.x, q.y - p.y) <= CLUSTER_DIST)) {
          c.push(p);
          placed = true;
          break;
        }
      }
      if (!placed) clusters.push([p]);
    }

    let best: Focusable[] | null = null;
    let bestScore = -Infinity;
    for (const c of clusters) {
      const score = c.reduce((sum, p) => sum + p.interest, 0) + c.length * 0.5;
      if (score > bestScore) {
        bestScore = score;
        best = c;
      }
    }
    if (best === null) return null;

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const p of best) {
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
    }
    // Inflate so dots are not pinned to the frame edge.
    const padW = Math.max(420, (maxX - minX) * 0.28);
    const padH = Math.max(300, (maxY - minY) * 0.28);
    const w = maxX - minX + padW * 2;
    const h = maxY - minY + padH * 2;

    return {
      x: (minX + maxX) / 2,
      y: (minY + maxY) / 2,
      zoom: clamp(Math.min(this.vw / w, this.vh / h), MIN_ZOOM, AUTO_MAX_ZOOM),
    };
  }

  /**
   * Ease toward a target.
   *
   * Zoom interpolates in log space, which is what makes it feel smooth rather than
   * lurching — linear zoom interpolation always looks wrong.
   *
   * Position needs a target; zoom does not. Gating both on one meant free mode — which
   * has no target by definition, because the viewer is driving — never applied a
   * hand-set zoom at all, so the wheel did nothing.
   */
  update(
    dt: number,
    target: { x: number; y: number; zoom: number } | null,
    reducedMotion: boolean,
  ): void {
    const smooth = reducedMotion ? 0.12 : 0.38;
    if (target !== null) {
      [this.x, this.vx] = smoothDamp(this.x, target.x, this.vx, smooth, dt);
      [this.y, this.vy] = smoothDamp(this.y, target.y, this.vy, smooth, dt);
    }
    const wanted = this.manualZoom ?? target?.zoom;
    if (wanted !== undefined) {
      [this.logZoom, this.vLogZoom] = smoothDamp(
        this.logZoom,
        Math.log2(clamp(wanted, MIN_ZOOM, MAX_ZOOM)),
        this.vLogZoom,
        smooth * 1.35,
        dt,
      );
      this.zoom = 2 ** this.logZoom;
    }
    if (this.shake > 0.01) this.shake *= Math.exp(-7 * dt);
    else this.shake = 0;
  }

  nudgeZoom(factor: number): void {
    this.manualZoom = clamp((this.manualZoom ?? this.zoom) * factor, MIN_ZOOM, MAX_ZOOM);
  }

  clearManualZoom(): void {
    this.manualZoom = null;
  }

  pan(dxScreen: number, dyScreen: number): void {
    this.x -= dxScreen / this.zoom;
    this.y -= dyScreen / this.zoom;
    this.vx = 0;
    this.vy = 0;
  }

  /**
   * Shake is applied here, inside the world transform, so the world moves but DOM
   * overlays, labels and the minimap do not. That reads as a camera impact rather
   * than as a broken layout.
   */
  worldToScreen(wx: number, wy: number): { x: number; y: number } {
    const s = this.shake;
    const jx = s > 0 ? (Math.random() - 0.5) * s : 0;
    const jy = s > 0 ? (Math.random() - 0.5) * s : 0;
    return {
      x: (wx - this.x) * this.zoom + this.vw / 2 + jx,
      y: (wy - this.y) * this.zoom + this.vh / 2 + jy,
    };
  }

  screenToWorld(sx: number, sy: number): { x: number; y: number } {
    return {
      x: (sx - this.vw / 2) / this.zoom + this.x,
      y: (sy - this.vh / 2) / this.zoom + this.y,
    };
  }

  /** World-space rect currently visible, with a margin for tile prefetch. */
  visibleWorldRect(margin = 0): { x0: number; y0: number; x1: number; y1: number } {
    const hw = this.vw / 2 / this.zoom + margin;
    const hh = this.vh / 2 / this.zoom + margin;
    return { x0: this.x - hw, y0: this.y - hh, x1: this.x + hw, y1: this.y + hh };
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/** Critically-damped spring. No overshoot, which is what stops it feeling bouncy. */
function smoothDamp(
  current: number,
  target: number,
  velocity: number,
  smoothTime: number,
  dt: number,
): [number, number] {
  const omega = 2 / Math.max(0.0001, smoothTime);
  const x = omega * dt;
  const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = current - target;
  const temp = (velocity + omega * change) * dt;
  const newVelocity = (velocity - omega * temp) * exp;
  const newValue = target + (change + temp) * exp;
  return [newValue, newVelocity];
}
