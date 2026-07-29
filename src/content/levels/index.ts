/**
 * The level registry.
 *
 * ADDING A LEVEL: create `level-<id>.ts`, import it here, add it to the array.
 * `npm run new:level <id>` does all three for you.
 *
 * Why an explicit index rather than `import.meta.glob`: glob is Vite-only, and the
 * authoritative sim server loads this same registry under tsx. An explicit list
 * behaves identically in both, needs no dual loader, and the scaffolder inserts the
 * import line — so the cost of the extra line is zero in practice.
 */
import type { Level } from '../schema';

import level0 from './level-0';
import level1 from './level-1';
import level2 from './level-2';
import level3 from './level-3';
import level4 from './level-4';
import level5 from './level-5';
import level6 from './level-6';
import level7 from './level-7';
import level8 from './level-8';
import level9 from './level-9';
import level10 from './level-10';

/** Authored levels, unsorted — ordering happens in the registry. */
export const AUTHORED_LEVELS: Level[] = [
  level0,
  level1,
  level2,
  level3,
  level4,
  level5,
  level6,
  level7,
  level8,
  level9,
  level10,
];
