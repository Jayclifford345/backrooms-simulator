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

export function themeFor(levelId: string): LevelTheme {
  const t = THEMES.get(levelId);
  if (t !== undefined) return t;
  // A stub level, or an id from a newer server. Neither is renderable as a map, and
  // a magenta screen would be worse than a neutral one.
  const first = THEMES.values().next();
  if (first.done) throw new Error('no themes loaded');
  return first.value;
}
