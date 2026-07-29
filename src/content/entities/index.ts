/**
 * The entity registry.
 *
 * Split into the numbered canon roster (which has dedicated wiki entries) and
 * the level-specific entities described only within a level's own page. Both are
 * the same shape; the split exists because their attribution differs — the
 * level-specific ones cite the level entry, which is the correct citation.
 */
import type { EntityDef } from '../schema';
import { CANON_ENTITIES } from './canon';
import { LEVEL_SPECIFIC_ENTITIES } from './level-specific';

export const ENTITY_DEFS: readonly EntityDef[] = [...CANON_ENTITIES, ...LEVEL_SPECIFIC_ENTITIES];
