/**
 * Unindexed re-exports of every content array, for the validator only.
 *
 * `registry.ts` throws at module load on a duplicate id — which is correct for
 * the running sim, but useless for a validator whose job is to *report* that
 * duplicate with a file and a hint. So validation reads the raw arrays from
 * here, and only well-formed content ever reaches the registry.
 */
export { ALL_LEVELS_RAW as ALL_LEVELS } from './levels/all';
export { ENTITY_DEFS as ENTITY_DEFS_RAW } from './entities/index';
export { PHENOMENON_DEFS as PHENOMENON_DEFS_RAW } from './phenomena/index';
export { ITEM_DEFS as ITEM_DEFS_RAW } from './items/index';
export { OUTPOST_DEFS as OUTPOST_DEFS_RAW } from './outposts/index';
export { INFECTION_DEFS as INFECTION_DEFS_RAW } from './infections';
export { ARCHETYPE_DEFS as ARCHETYPE_DEFS_RAW } from './archetypes';
export { FACTION_DEFS as FACTION_DEFS_RAW } from './factions';
export { NARRATIVE_TEMPLATES as NARRATIVE_TEMPLATES_RAW } from './narrative/index';
