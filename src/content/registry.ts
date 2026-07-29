/**
 * Assembles all content into frozen lookup tables and exposes the accessors the
 * engine and renderer use. Nothing else should reach into the content folders.
 */
import type {
  ArchetypeDef,
  EntityDef,
  FactionDef,
  InfectionDef,
  ItemDef,
  Level,
  NarrativeTemplate,
  OutpostDef,
  PhenomenonDef,
} from './schema';

import { AUTHORED_LEVELS } from './levels/index';
import { STUB_LEVELS } from './levels/stubs';
import { ENTITY_DEFS } from './entities/index';
import { PHENOMENON_DEFS } from './phenomena/index';
import { ITEM_DEFS } from './items/index';
import { OUTPOST_DEFS } from './outposts/index';
import { INFECTION_DEFS } from './infections';
import { ARCHETYPE_DEFS } from './archetypes';
import { FACTION_DEFS } from './factions';
import { NARRATIVE_TEMPLATES } from './narrative/index';

function index<T extends { id: string }>(defs: readonly T[], what: string): ReadonlyMap<string, T> {
  const map = new Map<string, T>();
  for (const d of defs) {
    if (map.has(d.id)) throw new Error(`duplicate ${what} id: ${d.id}`);
    map.set(d.id, d);
  }
  return map;
}

export const ALL_LEVELS: readonly Level[] = Object.freeze([...AUTHORED_LEVELS, ...STUB_LEVELS]);

export const LEVELS = index(ALL_LEVELS, 'level');
export const ENTITIES = index(ENTITY_DEFS, 'entity');
export const PHENOMENA = index(PHENOMENON_DEFS, 'phenomenon');
export const ITEMS = index(ITEM_DEFS, 'item');
export const OUTPOSTS = index(OUTPOST_DEFS, 'outpost');
export const INFECTIONS = index(INFECTION_DEFS, 'infection');
export const ARCHETYPES = index(ARCHETYPE_DEFS, 'archetype');
export const FACTIONS = index(FACTION_DEFS, 'faction');
export const TEMPLATES = index(NARRATIVE_TEMPLATES, 'narrative template');

/**
 * Levels in display order. Null sortKey sorts last — canon includes anomalous
 * ids like "Level √2" that have no numeric position.
 */
export const LEVELS_SORTED: readonly Level[] = Object.freeze(
  [...ALL_LEVELS].sort((a, b) => {
    if (a.sortKey === null && b.sortKey === null) return a.id.localeCompare(b.id);
    if (a.sortKey === null) return 1;
    if (b.sortKey === null) return -1;
    return a.sortKey - b.sortKey;
  }),
);

/** Only authored levels get rendered and simulated in place. */
export const PLAYABLE_LEVELS: readonly Level[] = Object.freeze(
  LEVELS_SORTED.filter((l) => l.status === 'authored'),
);

export const ENTITY_LIST: readonly EntityDef[] = Object.freeze([...ENTITY_DEFS]);
export const ARCHETYPE_LIST: readonly ArchetypeDef[] = Object.freeze([...ARCHETYPE_DEFS]);

// --- Accessors that throw loudly rather than returning undefined -------------
// A missing id is a content bug, and `npm run validate:content` should have
// caught it. Failing fast here beats a silent `undefined` propagating into the
// sim, where it would surface hours later as an unexplained frozen wanderer.

function must<T>(map: ReadonlyMap<string, T>, id: string, what: string): T {
  const v = map.get(id);
  if (v === undefined) throw new Error(`unknown ${what} id: ${id}`);
  return v;
}

export const getLevel = (id: string): Level => must(LEVELS, id, 'level');
export const getEntity = (id: string): EntityDef => must(ENTITIES, id, 'entity');
export const getPhenomenon = (id: string): PhenomenonDef => must(PHENOMENA, id, 'phenomenon');
export const getItem = (id: string): ItemDef => must(ITEMS, id, 'item');
export const getOutpost = (id: string): OutpostDef => must(OUTPOSTS, id, 'outpost');
export const getInfection = (id: string): InfectionDef => must(INFECTIONS, id, 'infection');
export const getArchetype = (id: string): ArchetypeDef => must(ARCHETYPES, id, 'archetype');
export const getFaction = (id: string): FactionDef => must(FACTIONS, id, 'faction');

export const findLevel = (id: string): Level | undefined => LEVELS.get(id);
export const findTemplate = (id: string): NarrativeTemplate | undefined => TEMPLATES.get(id);

/**
 * A stable hash of the loaded content. The server sends it in `hello`; a viewer
 * whose hash differs is looking at a stale bundle and should hard-reload.
 */
export function contentHash(): string {
  // Cheap FNV-1a over the ids and a few shape-defining numbers. It does not need
  // to be cryptographic, only to change when content changes.
  let h = 0x811c9dc5;
  const feed = (s: string) => {
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
  };
  for (const l of LEVELS_SORTED) {
    feed(l.id);
    feed(l.status);
    feed(String(l.sim.exitDifficulty));
    for (const e of l.sim.exits) feed(e.to + e.kind + e.rarity);
  }
  for (const e of ENTITY_DEFS) feed(e.id + e.behaviour + e.hostility);
  return h.toString(16).padStart(8, '0');
}
