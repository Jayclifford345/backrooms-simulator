/**
 * Every level, authored and stub, unsorted and unindexed.
 *
 * Split out from `registry.ts` so the validator can read the list without
 * triggering the registry's fail-fast duplicate check.
 */
import type { Level } from '../schema';
import { AUTHORED_LEVELS } from './index';
import { STUB_LEVELS } from './stubs';

export const ALL_LEVELS_RAW: readonly Level[] = [...AUTHORED_LEVELS, ...STUB_LEVELS];
