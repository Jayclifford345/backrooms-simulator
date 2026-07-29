/**
 * Dot and glyph drawing.
 *
 * SHAPE IS THE PRIMARY CHANNEL, colour is secondary. That is what makes the map
 * legible to a colourblind viewer, and it is also the pedagogy: after ten minutes
 * watching, a viewer knows a triangle means Hound without ever reading the legend.
 * If entities were all circles in different colours the whole thing would collapse
 * into a scatter plot.
 *
 * Wanderers are deliberately a different shape from every entity — a filled ring —
 * so "person" and "thing hunting a person" are never confusable at a glance.
 */
import type { GlyphKey } from '../../shared/types';

export function drawEntityGlyph(
  ctx: CanvasRenderingContext2D,
  glyph: GlyphKey,
  x: number,
  y: number,
  r: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.beginPath();

  switch (glyph) {
    case 'triangle':
      // Chasers. Pointed, which reads as directional and aggressive.
      ctx.moveTo(x, y - r);
      ctx.lineTo(x + r * 0.92, y + r * 0.72);
      ctx.lineTo(x - r * 0.92, y + r * 0.72);
      ctx.closePath();
      ctx.fill();
      break;

    case 'diamond':
      // Ambushers.
      ctx.moveTo(x, y - r);
      ctx.lineTo(x + r, y);
      ctx.lineTo(x, y + r);
      ctx.lineTo(x - r, y);
      ctx.closePath();
      ctx.fill();
      break;

    case 'crescent':
      // Stalkers. Drawn as an arc so it reads as watching rather than charging.
      ctx.arc(x, y, r, Math.PI * 0.15, Math.PI * 1.15);
      ctx.lineWidth = Math.max(2, r * 0.5);
      ctx.stroke();
      break;

    case 'cluster': {
      // Swarmers. Several small bodies rather than one, which is the whole idea.
      const off = r * 0.55;
      for (const [dx, dy] of [
        [0, -off],
        [-off, off * 0.6],
        [off, off * 0.6],
      ] as const) {
        ctx.beginPath();
        ctx.arc(x + dx, y + dy, r * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'hexagon': {
      // Mimics. A regular shape that almost looks like something else.
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
        const px = x + Math.cos(a) * r;
        const py = y + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'square':
      // Lurers and anything stationary.
      ctx.rect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7);
      ctx.fill();
      break;

    case 'circle':
      // Passive. The least alarming shape on the map, on purpose.
      ctx.arc(x, y, r * 0.8, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'star': {
      // Apex and unique entities. Visually loud because they should be.
      const spikes = 5;
      for (let i = 0; i < spikes * 2; i++) {
        const rr = i % 2 === 0 ? r * 1.15 : r * 0.48;
        const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
        const px = x + Math.cos(a) * rr;
        const py = y + Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'eye':
      // Watchers. An eye shape with a pupil — unmistakable, and the right read for
      // the Neighborhood Watch and the Observer.
      ctx.ellipse(x, y, r * 1.15, r * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.fillStyle = '#0E100F';
      ctx.arc(x, y, r * 0.3, 0, Math.PI * 2);
      ctx.fill();
      break;
  }
}

/** SVG path for the same shape, so the legend and the map agree exactly. */
export function glyphSvgPath(glyph: GlyphKey): string {
  const r = 5;
  switch (glyph) {
    case 'triangle':
      return `M 0 ${-r} L ${r * 0.92} ${r * 0.72} L ${-r * 0.92} ${r * 0.72} Z`;
    case 'diamond':
      return `M 0 ${-r} L ${r} 0 L 0 ${r} L ${-r} 0 Z`;
    case 'crescent':
      return `M ${-r} 0 A ${r} ${r} 0 0 1 ${r} 0`;
    case 'cluster':
      return `M 0 ${-r * 0.9} m ${-1.8} 0 a 1.8 1.8 0 1 0 3.6 0 a 1.8 1.8 0 1 0 ${-3.6} 0 M ${-r * 0.6} ${r * 0.5} m ${-1.8} 0 a 1.8 1.8 0 1 0 3.6 0 a 1.8 1.8 0 1 0 ${-3.6} 0 M ${r * 0.6} ${r * 0.5} m ${-1.8} 0 a 1.8 1.8 0 1 0 3.6 0 a 1.8 1.8 0 1 0 ${-3.6} 0`;
    case 'hexagon': {
      const pts: string[] = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
        pts.push(`${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`);
      }
      return `M ${pts.join(' L ')} Z`;
    }
    case 'square':
      return `M ${-r * 0.85} ${-r * 0.85} h ${r * 1.7} v ${r * 1.7} h ${-r * 1.7} Z`;
    case 'circle':
      return `M ${-r * 0.8} 0 a ${r * 0.8} ${r * 0.8} 0 1 0 ${r * 1.6} 0 a ${r * 0.8} ${r * 0.8} 0 1 0 ${-r * 1.6} 0`;
    case 'star': {
      const pts: string[] = [];
      for (let i = 0; i < 10; i++) {
        const rr = i % 2 === 0 ? r * 1.15 : r * 0.48;
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        pts.push(`${(Math.cos(a) * rr).toFixed(2)} ${(Math.sin(a) * rr).toFixed(2)}`);
      }
      return `M ${pts.join(' L ')} Z`;
    }
    case 'eye':
      return `M ${-r * 1.15} 0 a ${r * 1.15} ${r * 0.7} 0 1 0 ${r * 2.3} 0 a ${r * 1.15} ${r * 0.7} 0 1 0 ${-r * 2.3} 0`;
  }
}

/**
 * State icons above a wanderer's dot.
 *
 * "What is this person doing" answered without a click. Under forty lines, and one
 * of the three cheap things that turns a dot into a character.
 */
export const STATE_ICON: Record<string, string> = {
  exploring: '↑',
  resting: '▪',
  scavenging: '?',
  fleeing: '!',
  hiding: '◌',
  fighting: '×',
  lingering: '⌂',
  incapacitated: '~',
  transforming: '✳',
  transiting: '→',
  uncharted: '∅',
  dead: '☠',
};

/**
 * A wanderer dot.
 *
 * Drawn as a filled core with a ring, which is distinct from every entity glyph at
 * any size. Selection and threat rings are drawn separately, AFTER the lighting
 * pass, so you never lose track of a person in the dark.
 */
export function drawWandererDot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  hue: number,
  health: number,
): void {
  // Saturation falls as health does, so a dying wanderer visibly greys out.
  const sat = 25 + health * 45;
  const light = 55 + health * 22;
  ctx.fillStyle = `hsl(${hue} ${sat}% ${light}%)`;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = `hsl(${hue} ${sat}% ${Math.min(92, light + 26)}%)`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, r + 2.2, 0, Math.PI * 2);
  ctx.stroke();
}

/**
 * A text label with a dark halo.
 *
 * `shadowBlur` rather than a stroke: a stroke around small text turns to mud, while
 * a shadow keeps it readable against Level 10's pale wheat and Level 6's pure black
 * alike.
 */
export function drawLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  size = 10,
): void {
  ctx.font = `500 ${size}px "IBM Plex Mono", ui-monospace, monospace`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.95)';
  ctx.shadowBlur = 4;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.shadowBlur = 0;
}
