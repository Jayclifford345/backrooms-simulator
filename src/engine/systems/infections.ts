/**
 * Staged transformations.
 *
 * The reason these exist rather than folding into instant death: the best beats in
 * the sim are the ones with a window. Someone at stage one of the Wretched Cycle
 * has ninety sim minutes before it is irreversible, they are visible in the roster
 * deteriorating, and the fix — Almond Water, Royal Rations, a Wall Mask — is
 * something they might be carrying or might find. A death is over; a transformation
 * is a story with an outcome still in doubt.
 */
import { getInfection } from '../../content/registry';
import type { Rng } from '../rng';
import type { ActiveInfection, Wanderer } from '../types';
import { consumeItem, findCounterItem } from './effects';

export type InfectionEvent =
  | { kind: 'started'; infectionId: string }
  | { kind: 'progressed'; infectionId: string; stage: number }
  | { kind: 'cured'; infectionId: string; usedItem: string }
  | { kind: 'terminal'; infectionId: string; becomesEntityId: string | null; cause: string };

export function startInfection(w: Wanderer, infectionId: string): InfectionEvent | null {
  // Already carrying it — a second exposure does not restart the clock.
  if (w.infections.some((i) => i.infectionId === infectionId)) return null;
  const def = getInfection(infectionId);
  const active: ActiveInfection = {
    infectionId,
    stage: 1,
    nextStageIn: def.stageMinutes * 60,
  };
  w.infections.push(active);
  return { kind: 'started', infectionId };
}

/**
 * Advance every active infection.
 *
 * Cure attempts happen here rather than in the brain, because reaching for the
 * bottle when you can feel it spreading is not a considered decision.
 */
export function tickInfections(w: Wanderer, dtSimSec: number, rng: Rng): InfectionEvent[] {
  if (w.infections.length === 0) return [];
  const events: InfectionEvent[] = [];

  for (let i = w.infections.length - 1; i >= 0; i--) {
    const active = w.infections[i];
    if (active === undefined) continue;
    const def = getInfection(active.infectionId);

    // Try to cure, while there is still a window.
    if (active.stage <= def.reversibleUntilStage && def.cureItems.length > 0) {
      const item = findCounterItem(w, def.cureItems);
      if (item !== null && rng.chance(0.55)) {
        consumeItem(w, item);
        w.infections.splice(i, 1);
        events.push({ kind: 'cured', infectionId: active.infectionId, usedItem: item });
        continue;
      }
    }

    active.nextStageIn -= dtSimSec;
    while (active.nextStageIn <= 0 && active.stage < def.stages) {
      active.stage += 1;
      active.nextStageIn += def.stageMinutes * 60;
      events.push({ kind: 'progressed', infectionId: active.infectionId, stage: active.stage });
    }

    if (active.stage >= def.stages) {
      w.infections.splice(i, 1);
      events.push({
        kind: 'terminal',
        infectionId: active.infectionId,
        becomesEntityId: def.terminal === 'becomeEntity' ? def.becomesEntityId : null,
        cause:
          def.terminal === 'becomeEntity'
            ? `became ${def.becomesEntityId === null ? 'something else' : def.name}`
            : `died of ${def.name}`,
      });
    }
  }

  return events;
}
