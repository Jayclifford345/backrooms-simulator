/**
 * The effect-op interpreter.
 *
 * Content describes what happens as data (`{ op: 'drain', vital: 'sanity', ... }`)
 * rather than as callbacks, which is what lets phenomena, items and infections all
 * be authored, validated and serialised without the engine knowing anything
 * specific about them. This file is the only place that knows what an op means.
 */
import type { EffectOp } from '../../content/schema';
import { getItem } from '../../content/registry';
import type { Rng } from '../rng';
import type { LevelRuntime, Wanderer } from '../types';
import { clamp01 } from './vitals';

export interface EffectContext {
  simSec: number;
  runtime: LevelRuntime | null;
  rng: Rng;
  /** Called when an op kills. The caller owns death bookkeeping. */
  onKill: (cause: string) => void;
  /** Called when an op relocates. The caller owns the level change. */
  onTeleport: (levelId: string) => void;
  /** Called when an op starts an infection, so staging is centralised. */
  onInfect: (infectionId: string) => void;
}

export function applyEffect(op: EffectOp, w: Wanderer, ctx: EffectContext): void {
  switch (op.op) {
    case 'drain':
      w.vitals[op.vital] = clamp01(w.vitals[op.vital] - op.amount);
      break;

    case 'restore':
      w.vitals[op.vital] = clamp01(w.vitals[op.vital] + op.amount);
      break;

    case 'giveItem': {
      const def = getItem(op.itemId);
      const existing = w.inventory.find((e) => e.itemId === op.itemId);
      if (existing !== undefined) {
        existing.count = Math.min(def.maxStack, existing.count + op.count);
      } else {
        w.inventory.push({
          itemId: op.itemId,
          count: Math.min(def.maxStack, op.count),
          hoursLeft: def.durabilitySimHours,
        });
      }
      break;
    }

    case 'loseItem': {
      if (w.inventory.length === 0) break;
      const idx =
        op.itemId === null
          ? ctx.rng.int(0, w.inventory.length - 1)
          : w.inventory.findIndex((e) => e.itemId === op.itemId);
      if (idx < 0) break;
      const entry = w.inventory[idx];
      if (entry === undefined) break;
      entry.count -= 1;
      if (entry.count <= 0) w.inventory.splice(idx, 1);
      break;
    }

    case 'infect':
      ctx.onInfect(op.infectionId);
      break;

    case 'kill':
      ctx.onKill(op.cause);
      break;

    case 'teleport':
      ctx.onTeleport(op.to);
      break;

    case 'grantIntel':
      // null means "the level they are standing on", which is how a camp's local
      // knowledge is expressed without every outpost naming its own level.
      w.intel.add(op.levelId ?? w.levelId);
      break;

    case 'slow':
      w.slowFactor = Math.min(w.slowFactor, op.factor);
      w.slowFor = Math.max(w.slowFor, op.forSimMinutes * 60);
      break;

    case 'blackout':
      // Level-scoped, so it lands on the level runtime rather than the person.
      if (ctx.runtime !== null) {
        ctx.runtime.blackoutFor = Math.max(ctx.runtime.blackoutFor, op.forSimMinutes * 60);
      }
      break;
  }
}

export function applyEffects(ops: readonly EffectOp[], w: Wanderer, ctx: EffectContext): void {
  for (const op of ops) {
    applyEffect(op, w, ctx);
    // A kill or a teleport invalidates everything after it in the list.
    if (!w.alive) break;
  }
}

export function hasItem(w: Wanderer, itemId: string): boolean {
  return w.inventory.some((e) => e.itemId === itemId && e.count > 0);
}

/** Consumes one, returns whether there was one to consume. */
export function consumeItem(w: Wanderer, itemId: string): boolean {
  const idx = w.inventory.findIndex((e) => e.itemId === itemId && e.count > 0);
  if (idx < 0) return false;
  const entry = w.inventory[idx];
  if (entry === undefined) return false;
  entry.count -= 1;
  if (entry.count <= 0) w.inventory.splice(idx, 1);
  return true;
}

/** Any counter item from a list, or null. */
export function findCounterItem(w: Wanderer, itemIds: readonly string[]): string | null {
  for (const id of itemIds) {
    if (hasItem(w, id)) return id;
  }
  return null;
}

/**
 * Ages equipment. A flashlight going brown on Level 6 or 8 is a genuine drama beat
 * that falls straight out of durability bookkeeping, so it is worth doing properly.
 *
 * Returns the ids of anything that failed this tick.
 */
export function tickDurability(w: Wanderer, dtSimSec: number): string[] {
  const hours = dtSimSec / 3600;
  const failed: string[] = [];
  for (let i = w.inventory.length - 1; i >= 0; i--) {
    const e = w.inventory[i];
    if (e === undefined || e.hoursLeft === null) continue;
    e.hoursLeft -= hours;
    if (e.hoursLeft <= 0) {
      failed.push(e.itemId);
      w.inventory.splice(i, 1);
    }
  }
  return failed;
}

/** Whether they are carrying a light that still works. */
export function hasWorkingLight(w: Wanderer): boolean {
  return w.inventory.some(
    (e) => e.itemId === 'flashlight' && e.count > 0 && (e.hoursLeft === null || e.hoursLeft > 0),
  );
}
