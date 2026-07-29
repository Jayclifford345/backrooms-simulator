/**
 * What a wanderer decides to do next.
 *
 * A utility softmax rather than a rule table. The difference matters for the
 * product: rules produce ten dots behaving identically, whereas scoring each option
 * and sampling proportionally means a Scavenger and a Veteran in the same corridor
 * with the same vitals visibly make different choices, and the same person makes a
 * different choice twice. That is what reads as personality rather than as state
 * machine output.
 *
 * Archetype `bias` multiplies the scores, so content tunes behaviour without
 * touching this file.
 */
import type { Level, OutpostDef } from '../../content/schema';
import { getArchetype, getOutpost } from '../../content/registry';
import type { Rng } from '../rng';
import type { Wanderer } from '../types';
import type { WandererState } from '../../shared/protocol';
import { hasItem } from './effects';

export interface BrainContext {
  level: Level;
  /** Nearest outpost on this level and how far away it is, if any. */
  nearestOutpost: { def: OutpostDef; dist: number } | null;
  /** True when something is hunting them right now. */
  threatened: boolean;
  /** True when something is on them right now. */
  inContact: boolean;
  /** True when the level is currently blacked out (Level 1's Flickering). */
  blackout: boolean;
}

/** How long a chosen state sticks before reconsidering, in sim seconds. */
const STATE_DURATION: Record<string, [number, number]> = {
  exploring: [900, 3600],
  resting: [1800, 7200],
  scavenging: [600, 1800],
  hiding: [300, 1200],
  fleeing: [120, 420],
  fighting: [60, 180],
  lingering: [7200, 43200],
};

export function stateDuration(state: WandererState, rng: Rng): number {
  const range = STATE_DURATION[state] ?? [600, 1800];
  return rng.range(range[0] as number, range[1] as number);
}

/**
 * Pick the next state.
 *
 * Contact and threat short-circuit the softmax — someone with a Hound on them is
 * not weighing whether to tidy their pack — but which of fight/flee/hide they
 * choose still runs through the scoring, so archetype still shows.
 */
export function chooseState(w: Wanderer, ctx: BrainContext, rng: Rng): WandererState {
  const arch = getArchetype(w.archetypeId);
  const bias = arch.bias;
  const v = w.vitals;

  // --- Reactive: something is on them ------------------------------------
  if (ctx.inContact || ctx.threatened) {
    const scores: Array<[WandererState, number]> = [
      // Fighting is mostly a bad idea and some archetypes do it anyway.
      ['fighting', 0.35 * bias.fight * (0.3 + w.stats.grit) * (ctx.inContact ? 1.6 : 0.5)],
      ['fleeing', 1.0 * (0.4 + v.stamina) * (ctx.inContact ? 1.4 : 1)],
      ['hiding', 0.8 * bias.hide * (0.4 + w.stats.stealth)],
    ];
    return softmaxPick(scores, rng, 1.4);
  }

  // --- Lingering: already at a camp and in no hurry ----------------------
  if (w.atOutpostId !== null) {
    const op = getOutpost(w.atOutpostId);
    // Affinity, boosted by how much they need what the camp offers. Someone who
    // arrives at Tom's Diner half-dead stays considerably longer.
    const need = 1 - Math.min(v.health, v.hydration, v.sanity);
    const stay = op.lingerAffinity * bias.linger * (0.7 + need);
    if (rng.chance(Math.min(0.94, stay))) return 'lingering';
  }

  // --- Deliberate ---------------------------------------------------------
  const thirsty = 1 - v.hydration;
  const tired = 1 - v.stamina;
  const rattled = 1 - v.sanity;
  const hurt = 1 - v.health;

  const scores: Array<[WandererState, number]> = [
    [
      'exploring',
      // The default. Falls off as vitals fail, because a dying person stops
      // pressing on.
      (1.15 * bias.explore * (0.35 + v.stamina * 0.65) * (0.4 + v.sanity * 0.6)) as number,
    ],
    [
      'resting',
      // Rest when tired, hurt or rattled — but blackouts and darkness make it a
      // much worse idea, and archetypes with low composure keep moving instead.
      (0.5 + tired * 1.9 + hurt * 1.3 + rattled * 0.8) *
        bias.rest *
        (ctx.blackout ? 0.35 : 1) *
        (ctx.level.sim.dread > 2 ? 0.5 : 1),
    ],
    [
      'scavenging',
      // Search when thirsty, or when there is something worth finding here.
      (0.35 + thirsty * 2.2) *
        bias.scavenge *
        (0.5 + w.stats.scavenging) *
        (ctx.level.sim.items.length > 0 ? 1 : 0.15),
    ],
    [
      'hiding',
      // Some people just hole up, more so in the dark and when barely holding on.
      (0.12 + rattled * 0.7) * bias.hide * (ctx.level.sim.dread > 1.6 ? 1.5 : 1),
    ],
  ];

  // Heading for a nearby camp reads as exploring — the roster shows them moving,
  // and arrival is handled by the outpost system when they get close enough.
  if (ctx.nearestOutpost !== null && !ctx.nearestOutpost.def.hostile) {
    const services = ctx.nearestOutpost.def.services;
    const draw =
      (services.includes('heal') ? hurt * 1.4 : 0) +
      (services.includes('resupply') ? thirsty * 1.2 : 0) +
      (services.includes('rest') ? tired * 0.8 : 0) +
      (services.includes('intel') && !w.intel.has(ctx.level.id) ? 0.6 : 0);
    if (draw > 0) {
      const entry = scores[0];
      if (entry !== undefined) entry[1] += draw * 0.9;
    }
  }

  return softmaxPick(scores, rng, 1.25);
}

/**
 * Sample proportionally to score^temperature.
 *
 * Temperature above 1 sharpens toward the best option; the values used here are
 * mild on purpose, so behaviour stays varied without becoming random.
 */
function softmaxPick(
  scores: Array<[WandererState, number]>,
  rng: Rng,
  temperature: number,
): WandererState {
  let total = 0;
  const weights: number[] = [];
  for (const [, s] of scores) {
    const w = Math.pow(Math.max(0, s), temperature);
    weights.push(w);
    total += w;
  }
  if (total <= 0) return 'exploring';
  let roll = rng.next() * total;
  for (let i = 0; i < scores.length; i++) {
    roll -= weights[i] as number;
    if (roll <= 0) return (scores[i] as [WandererState, number])[0];
  }
  return (scores[scores.length - 1] as [WandererState, number])[0];
}

/**
 * Should they drink or use something right now?
 *
 * Returns an item id to consume, or null. Kept separate from state selection
 * because using a bottle is not an activity that occupies a wanderer for an hour.
 *
 * The Liquid Pain check is the interesting part: a thirsty wanderer carrying a
 * bottle they picked up unsealed will drink it, because that is exactly what canon
 * describes happening. There is no way to tell before swallowing.
 */
export function chooseItemToUse(w: Wanderer, rng: Rng): string | null {
  const v = w.vitals;

  // Liquid Pain is indistinguishable from Almond Water, so it gets drunk on the
  // same trigger. This is the trap firing, not a bug.
  if (hasItem(w, 'liquid-pain') && v.hydration < 0.5 && rng.chance(0.5)) {
    return 'liquid-pain';
  }

  if (v.hydration < 0.55 && hasItem(w, 'almond-water')) return 'almond-water';

  // Royal Rations are a luxury and a liability — saved for genuine trouble, and
  // more likely to be eaten by someone whose composure has already gone.
  if (
    (v.health < 0.4 || v.hydration < 0.2) &&
    hasItem(w, 'royal-rations') &&
    rng.chance(0.6 + (1 - w.stats.composure) * 0.3)
  ) {
    return 'royal-rations';
  }

  return null;
}
