/**
 * The engine's public API. The server imports this and nothing deeper.
 *
 * Everything under src/engine is pure TypeScript with no platform imports: no DOM,
 * no React, no `Date.now()`, no `Math.random()`. That is the seam. It is what lets
 * the authoritative server run the sim in bare Node, lets a test replay 200,000
 * ticks and compare byte for byte, and would let the whole thing move back into a
 * browser worker later without a rewrite.
 *
 * `src/engine/**` must never import from `src/server/**` or `src/client/**`. A test
 * enforces that too — if it fails, the seam has leaked.
 */
export { World, MAX_WANDERERS, type SimConfig } from './world';
export { FixedStepDriver, catchUp, type CatchUpReport } from './clock';
export { Rng, RngStreams, hashString, hash3 } from './rng';
export { LevelMap } from './map/levelMap';
export {
  CELL_SIZE,
  CHUNK_CELLS,
  CHUNK_SIZE,
  Cell,
  ChunkStore,
  isWalkableCell,
  worldToChunk,
  type Chunk,
} from './map/chunk';
export { GENERATORS, generateChunk, type GenParams } from './map/generators';
export { duration, timecode } from './narrative';
export { searchRatePerSimHour, nominalMedianHours } from './systems/exitDiscovery';
export type { LevelRuntime, Wanderer } from './types';
