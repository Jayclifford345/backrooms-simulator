/**
 * The renderer's view of a level's look.
 *
 * Derived from the level content's `theme` block, with a couple of additions the
 * renderer needs and the sim does not care about (a wall pattern, a road colour).
 * Kept as a separate shape so the content schema stays about the world rather than
 * about canvas details.
 */
import { PLAYABLE_LEVELS } from '../../content/registry';
import type { ModulatorSpec, PassSpec } from '../../content/schema';
import type { PainterId } from '../../shared/types';

export type WallPattern =
  'none' | 'wallpaperStripe' | 'damask' | 'cubicleGrid' | 'brick' | 'siding' | 'hedge';

export interface LevelTheme {
  id: string;
  displayNumber: string;
  name: string;
  aliases: string[];
  painter: PainterId;
  palette: {
    void: string;
    floor: string;
    wall: string;
    accent: string;
    light: string;
    fog: string;
    shadow: string;
    hazard: string;
    stain: string;
    prop: string;
    water: string;
    road?: string;
  };
  wallPattern: WallPattern;
  ambient: number;
  fogOpacity: number;
  revealMode: 'none' | 'soft' | 'hard';
  exploredPunch: number;
  wandererLight: { radius: number; color: string; instability: number } | null;
  fixtures: 'baked' | 'dynamic' | 'none';
  modulators: ModulatorSpec[];
  passes: PassSpec[];
  minimap: 'full' | 'coarse' | 'signalLost';
}

/**
 * Wall surface detail per level.
 *
 * Kept here rather than in content because it is purely a canvas concern, and
 * because deriving it from the painter's `pattern` param plus the level's identity
 * is the one place where "the renderer knows a little about specific levels" is
 * cheaper than threading another field through the schema.
 */
const WALL_PATTERN: Record<string, WallPattern> = {
  '0': 'wallpaperStripe',
  '1': 'none',
  '2': 'none',
  '3': 'brick',
  '4': 'cubicleGrid',
  '5': 'damask',
  '6': 'none',
  '7': 'none',
  '8': 'none',
  '9': 'siding',
  '10': 'hedge',
};

/** Levels whose Road cells want a distinct colour rather than the floor colour. */
const ROAD_COLOR: Record<string, string> = {
  // Level 8's 9th Road: the marked trunk route, and visibly worth staying on.
  '8': '#6E5A3E',
  // Level 9's asphalt is already the floor colour, so its roads read as pavement.
  '9': '#242424',
  // Level 10's dirt tracks between the wheat plots.
  '10': '#8A7048',
};

function build(): Map<string, LevelTheme> {
  const out = new Map<string, LevelTheme>();
  for (const lvl of PLAYABLE_LEVELS) {
    const p = lvl.theme.palette;
    const need = (key: keyof typeof p): string => p[key] ?? '#FF00FF';
    out.set(lvl.id, {
      id: lvl.id,
      displayNumber: lvl.displayNumber,
      name: lvl.name,
      aliases: lvl.aliases,
      painter: lvl.theme.terrain.painter,
      palette: {
        void: need('void'),
        floor: need('floor'),
        wall: need('wall'),
        accent: need('accent'),
        light: need('light'),
        fog: need('fog'),
        shadow: need('shadow'),
        hazard: need('hazard'),
        stain: need('stain'),
        prop: need('prop'),
        water: need('water'),
        ...(ROAD_COLOR[lvl.id] === undefined ? {} : { road: ROAD_COLOR[lvl.id] }),
      },
      wallPattern: WALL_PATTERN[lvl.id] ?? 'none',
      ambient: lvl.theme.lighting.ambient,
      fogOpacity: lvl.theme.lighting.fogOpacity,
      revealMode: lvl.theme.lighting.revealMode,
      exploredPunch: lvl.theme.lighting.exploredPunch,
      wandererLight: lvl.theme.lighting.wandererLight,
      fixtures: lvl.theme.lighting.fixtures,
      modulators: lvl.theme.lighting.modulators,
      passes: lvl.theme.passes,
      minimap: lvl.theme.minimap,
    });
  }
  return out;
}

export const THEMES: ReadonlyMap<string, LevelTheme> = build();

// ------------------------------------------------------- mark contrast

/**
 * The colour an entity mark is actually filled with on a given level.
 *
 * Entity colours are canon and level palettes are canon, and on two levels they
 * collide: Crawlers are `#E0E0E0` and Level 4's walls are `#E8E4D8`, which is 1.04:1.
 * No silhouette survives that — the mark is genuinely invisible rather than badly
 * drawn, and Facelings on the same level are not much better at ~1.4:1.
 *
 * Rather than edit either palette, the mark is tinted toward one of the level's own
 * palette values until it clears a floor. That keeps every authored colour intact, fixes
 * the whole class of problem rather than the two entities that happen to hit it today
 * (Smilers on Level 4 are just as bad), and needs no content change when a new entity
 * or level arrives.
 *
 * The score being maximised is the contrast against whichever surface is HARDER, not
 * against the brightest one. An entity stands on floor, but a mark 5-7px across sits
 * against wall as often as not, and optimising for the wall alone is actively harmful:
 * darkening Smilers far enough to clear Level 0's pale wallpaper drops them from 2.95:1
 * to 1.18:1 against the floor they are standing on. Both surfaces or neither.
 *
 * `MIN_CONTRAST` is the target, not a guarantee — on Level 4 the best available is about
 * 2.07:1, because `shadow` is `#8A8577` and that is as dark as this palette goes. Two
 * rules keep the adjustment from doing more harm than good when the target is out of
 * reach:
 *
 *   THE SMALLEST TINT THAT WORKS. The first step to clear the target wins, not the
 *   darkest one, so a mark stays as close to its authored hue as legibility allows.
 *
 *   NO TINT FOR A ROUNDING ERROR. Where nothing reaches the target, the best step is
 *   taken only if it is worth the colour it costs. Without this, a mark already at
 *   1.96:1 gets pushed all the way to `shadow` for a gain of 0.2 — and since that
 *   happens to almost everything on the mid-tone levels, all twenty-one marks collapse
 *   to a single grey and colour stops being a secondary channel at all. Below
 *   `CRITICAL` that trade flips: a mark nobody can see has no hue worth protecting, so
 *   any improvement at all is taken.
 *
 * A mark that fails badly and cannot be rescued does end up at or near `shadow`, which
 * on Level 4 means Crawlers and Facelings land on the same tone. That is acceptable
 * precisely because shape is the primary channel: two entities sharing a colour still
 * read apart, whereas two invisible marks do not read at all.
 *
 * DARKENING IS NOT ALWAYS THE ESCAPE. `shadow` only helps a mark that is lighter than
 * the surfaces it sits on. Level 5's hotel is dark brown floor over dark red wall, and
 * the Mangled, Wretches, Death Rats and the Thing are dark reds and browns sitting
 * *between* the two: every step toward `shadow` gains against the wall exactly as fast
 * as it loses against the floor, so the darker ramp tops out at 1.27:1 and four marks
 * stay invisible. Those need to move the other way, so a second ramp runs toward the
 * level's `light` — its own lamp colour, which is as level-coherent a direction as its
 * own shadow, and needs no new palette value.
 *
 * The lighter ramp is gated on `CRITICAL` rather than offered alongside the darker one,
 * because it is the more expensive of the two. A level's `light` is usually a saturated
 * or near-white tone, so escaping toward it costs far more hue than nudging toward
 * shadow: on Level 7, whose `light` is the near-white `#D8E4E8`, letting it compete
 * freely drags eighteen of twenty-one marks into indistinguishable pale greys — and
 * those marks were already readable at 2.03:1 or better. That is the collapse the rule
 * above exists to prevent, paid for a contrast gain nobody needed. Gating it on
 * `CRITICAL` spends the hue only where the same reasoning already applies: there is no
 * hue worth protecting in a mark nobody can see.
 */
const MIN_CONTRAST = 2.2;

/** How much contrast a tint has to buy to be worth the hue it costs. */
const MIN_GAIN = 0.6;

/** Below this a solid silhouette is not readable at 12px at all, so hue stops mattering. */
const CRITICAL = 1.5;

/** Per (level, colour). At most 21 entities x 11 levels, and stable for the run. */
const MARK_COLOR_CACHE = new Map<string, string>();

export function markColorOn(theme: LevelTheme, hex: string): string {
  const key = `${theme.id}:${hex}`;
  const hit = MARK_COLOR_CACHE.get(key);
  if (hit !== undefined) return hit;

  const wall = luminance(theme.palette.wall);
  const floor = luminance(theme.palette.floor);
  const score = (c: string): number => {
    const l = luminance(c);
    return Math.min(contrast(l, wall), contrast(l, floor));
  };

  const base = score(hex);
  let out = hex;

  if (base < MIN_CONTRAST) {
    // Scoring every candidate rather than assuming the target always helps is what keeps
    // dark levels alone: on Level 6 shadow is pure black, no step beats the authored
    // colour, and nothing moves.
    const ramp = (target: string): { hex: string; score: number } => {
      let bestScore = base;
      let bestHex = hex;
      for (let m = 0.1; m <= 1.0001; m += 0.1) {
        const cand = mix(hex, target, m);
        const c = score(cand);
        if (c > bestScore) {
          bestScore = c;
          bestHex = cand;
        }
        if (c >= MIN_CONTRAST) break;
      }
      return { hex: bestHex, score: bestScore };
    };

    const darker = ramp(theme.palette.shadow);
    const worthIt =
      darker.score >= MIN_CONTRAST ||
      darker.score - base >= MIN_GAIN ||
      (base < CRITICAL && darker.score > base);
    if (worthIt) out = darker.hex;

    // Still invisible after the cheap ramp, so there is no hue left to protect.
    if (score(out) < CRITICAL) {
      const lighter = ramp(theme.palette.light);
      if (lighter.score > score(out)) out = lighter.hex;
    }
  }

  MARK_COLOR_CACHE.set(key, out);
  return out;
}

function rgb(hex: string): [number, number, number] {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

/** Relative luminance, WCAG 2.x. */
function luminance(hex: string): number {
  const [r, g, b] = rgb(hex);
  const lin = (v: number): number => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(a: number, b: number): number {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** Linear blend in sRGB space. Good enough for a nudge; not a colour-managed mix. */
function mix(from: string, to: string, m: number): string {
  const [r1, g1, b1] = rgb(from);
  const [r2, g2, b2] = rgb(to);
  const ch = (a: number, b: number): string =>
    Math.round(a + (b - a) * m)
      .toString(16)
      .padStart(2, '0');
  return `#${ch(r1, r2)}${ch(g1, g2)}${ch(b1, b2)}`;
}

export function themeFor(levelId: string): LevelTheme {
  const t = THEMES.get(levelId);
  if (t !== undefined) return t;
  // A stub level, or an id from a newer server. Neither is renderable as a map, and
  // a magenta screen would be worse than a neutral one.
  const first = THEMES.values().next();
  if (first.done) throw new Error('no themes loaded');
  return first.value;
}
