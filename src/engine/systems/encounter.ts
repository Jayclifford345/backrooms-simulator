/**
 * Encounter resolution — the single function every contact goes through.
 *
 * One function, deliberately. Ambush, chase, mimicry and lure all end up here, so
 * there is exactly one place where "did this kill them" is decided, and tuning
 * lethality is one edit rather than seven.
 *
 * The composure branch is the mechanic that makes the canon counters real. Hounds
 * are beaten by holding eye contact, Smilers by not panicking, Windows by saying
 * something true and walking away — all of which are the same thing mechanically:
 * a check against sanity and the archetype's composure. A wanderer whose nerve has
 * gone loses fights they would have survived an hour earlier, which is why the
 * sanity bar is worth watching.
 */
import type { EntityDef, Level } from '../../content/schema';
import type { Rng } from '../rng';
import type { Wanderer } from '../types';
import { clamp01 } from './vitals';
import { consumeItem, findCounterItem } from './effects';

export type EncounterKind =
  'escape' | 'nearMiss' | 'injury' | 'itemLoss' | 'infection' | 'death' | 'tamed' | 'ignored';

export interface EncounterResult {
  kind: EncounterKind;
  /** Item consumed to survive, if any. */
  usedItem: string | null;
  /** Item dropped, if any. */
  lostItem: string | null;
  /** Infection started, if any. */
  infectionId: string | null;
  /** Cause of death, if any. */
  cause: string | null;
}

const NOTHING: EncounterResult = {
  kind: 'ignored',
  usedItem: null,
  lostItem: null,
  infectionId: null,
  cause: null,
};

export function resolveEncounter(
  w: Wanderer,
  def: EntityDef,
  lvl: Level,
  rng: Rng,
): EncounterResult {
  if (!w.alive) return NOTHING;

  // Passive entities mostly do not care. Facelings and Death Rats pass by, which
  // is both canon and useful: it means not every coloured dot on the map is a
  // death sentence, so the ones that are read as more serious.
  if (def.behaviour === 'passive' && rng.chance(0.82)) {
    return { ...NOTHING, kind: 'ignored' };
  }

  // --- Item counters ------------------------------------------------------
  // Firesalt against a Wrangler, Smiler Repellent against a Smiler, sunflower
  // seeds for Jerry. Consumed on use, and decisive.
  const counter = findCounterItem(w, def.counterItems);
  if (counter !== null) {
    // Jerry is the special case worth honouring: the counter tames him
    // permanently rather than driving him off.
    if (def.id === 'jerry') {
      consumeItem(w, counter);
      return { ...NOTHING, kind: 'tamed', usedItem: counter };
    }
    // Repellents and weapons work most of the time, not always.
    if (rng.chance(0.82)) {
      consumeItem(w, counter);
      return { ...NOTHING, kind: 'escape', usedItem: counter };
    }
  }

  // --- Composure -----------------------------------------------------------
  // The canon behavioural counters. Only some entities have one, and it only works
  // if the wanderer still has the nerve to use it.
  if (def.composureCounter) {
    const nerve = w.vitals.sanity * 0.6 + w.stats.composure * 0.4;
    // Panicking makes it worse than not trying: canon is explicit that running from
    // a Hound or a Smiler is what gets you killed.
    if (rng.chance(nerve * 0.9)) {
      return { ...NOTHING, kind: 'nearMiss' };
    }
    // Nerve failed. Sanity takes the hit for having tried and failed.
    w.vitals.sanity = clamp01(w.vitals.sanity - 0.12);
  }

  // --- Getting away -------------------------------------------------------
  // Stamina and stealth against the entity's hostility. Hiding helps considerably.
  //
  // The baseline is deliberately generous. Most contacts should end with somebody
  // shaken rather than dead: a roster that turns over every couple of sim hours
  // never lets a viewer get attached to anyone, and getting attached is the entire
  // point of naming the dots. Deaths land harder when they are the exception.
  const evade =
    (0.46 + w.vitals.stamina * 0.22 + w.stats.stealth * 0.24) *
    (w.state === 'hiding' ? 1.35 : 1) *
    (1 - def.hostility / 22);

  if (rng.chance(clamp01(evade))) {
    // Often you get away having dropped something in the process.
    if (w.inventory.length > 0 && rng.chance(0.3)) {
      const entry = w.inventory[rng.int(0, w.inventory.length - 1)];
      if (entry !== undefined) {
        const id = entry.itemId;
        consumeItem(w, id);
        return { ...NOTHING, kind: 'itemLoss', lostItem: id };
      }
    }
    return { ...NOTHING, kind: 'nearMiss' };
  }

  // --- It got them --------------------------------------------------------
  // Grit reduces the lethal chance; a fighting stance raises it, because picking a
  // fight with a Clump is worse than being caught by one.
  const lethal =
    def.baseLethalChance *
    (1.2 - w.stats.grit * 0.45) *
    (w.state === 'fighting' ? 1.25 : 1) *
    // Already badly hurt people do not survive much.
    (1 + (1 - w.vitals.health) * 0.6) *
    // A level rated for extreme hostile presence is more dangerous per contact.
    (0.85 + lvl.sim.dread * 0.15);

  if (rng.chance(clamp01(lethal))) {
    return { ...NOTHING, kind: 'death', cause: causeFor(def) };
  }

  // Survived, but not intact. Entities with an infection start it here — which is
  // the more interesting outcome, because it gives the viewer an hour of watching
  // someone deteriorate and their friends try to reach them in time.
  if (def.infectionId !== null && rng.chance(0.62)) {
    return { ...NOTHING, kind: 'infection', infectionId: def.infectionId };
  }

  const wound = rng.range(0.14, 0.42) * (1.15 - w.stats.grit * 0.3);
  w.vitals.health = clamp01(w.vitals.health - wound);
  w.vitals.sanity = clamp01(w.vitals.sanity - rng.range(0.06, 0.2));
  if (w.vitals.health <= 0) {
    return { ...NOTHING, kind: 'death', cause: causeFor(def) };
  }
  return { ...NOTHING, kind: 'injury' };
}

/** A readable cause of death, from the entity's canon lethality. */
function causeFor(def: EntityDef): string {
  switch (def.lethality) {
    case 'maul':
      return `mauled by ${def.name}`;
    case 'consume':
      return `taken by ${def.name}`;
    case 'capture':
      return `captured by ${def.name}`;
    case 'absorb':
      return `absorbed by ${def.name}`;
    case 'infect':
      return `infected by ${def.name}`;
    case 'transform':
      return `transformed by ${def.name}`;
    case 'drown':
      return `drowned by ${def.name}`;
    case 'disintegrate':
      return `caught in the light of ${def.name}`;
    case 'minor':
    case 'none':
      return `killed by ${def.name}`;
  }
}
