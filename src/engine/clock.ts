/**
 * Fixed-timestep driving, and catching up after time has passed unobserved.
 *
 * Two separate problems.
 *
 * FIXED STEP. The sim must advance in equal increments regardless of how punctually
 * the host calls it, or outcomes depend on event-loop jitter and the run stops being
 * reproducible. An accumulator handles that. It also caps how many steps one call
 * can take, so a stalled process cannot come back and spend a minute in a loop
 * trying to make up two thousand ticks — it takes a bounded number of large steps
 * instead, which is what `catchUp` is for.
 *
 * CATCH-UP. The server is authoritative and long-lived, but processes do restart.
 * On boot it resumes from a snapshot and needs to advance by however long it was
 * down. Because every probabilistic roll in the engine uses `1 - exp(-rate * dt)`
 * rather than `rate * dt`, a single one-hour step produces statistically sane
 * outcomes rather than nonsense, which is what makes this affordable.
 */
import type { World } from './world';

/** Sim tick length in sim seconds at simScale 60 with a 100ms real interval. */
export const DEFAULT_TICK_SIM_SEC = 6;

export class FixedStepDriver {
  private accumulator = 0;

  constructor(
    /** Sim seconds per step. */
    readonly stepSimSec: number,
    /** Most steps a single advance() call may take before it gives up and drops time. */
    readonly maxStepsPerCall = 40,
  ) {}

  /**
   * Feed elapsed real milliseconds; runs whole steps.
   *
   * Returns how many steps ran. Time beyond `maxStepsPerCall` is deliberately
   * DROPPED rather than queued: if the host is that far behind, queueing guarantees
   * it stays behind forever, and a long gap is `catchUp`'s job.
   */
  advance(elapsedRealMs: number, simScale: number, run: (dtSimSec: number) => void): number {
    this.accumulator += (elapsedRealMs / 1000) * simScale;
    let steps = 0;
    while (this.accumulator >= this.stepSimSec && steps < this.maxStepsPerCall) {
      run(this.stepSimSec);
      this.accumulator -= this.stepSimSec;
      steps++;
    }
    if (this.accumulator > this.stepSimSec * this.maxStepsPerCall) {
      this.accumulator = 0;
    }
    return steps;
  }

  reset(): void {
    this.accumulator = 0;
  }
}

export interface CatchUpReport {
  /** Sim seconds actually simulated. */
  simSecAdvanced: number;
  steps: number;
  /** True when the gap exceeded the cap and was compressed rather than simulated. */
  compressed: boolean;
}

/**
 * Advance the world by a wall-clock gap.
 *
 * Steps are coarse (`coarseStepSimSec`) because fidelity is not the point — nobody
 * watched this happen. What matters is that the outcomes are plausible and that a
 * week-long gap does not take two minutes of CPU. Beyond `maxSteps` the remaining
 * time is folded into progressively larger steps, which is why this is marked
 * `compressed`: the UI says so rather than pretending it was simulated tick by tick.
 */
export function catchUp(
  world: World,
  elapsedRealMs: number,
  opts: { coarseStepSimSec?: number; maxSteps?: number } = {},
): CatchUpReport {
  const coarse = opts.coarseStepSimSec ?? 300;
  const maxSteps = opts.maxSteps ?? 4000;

  const totalSimSec = (elapsedRealMs / 1000) * world.config.simScale;
  if (totalSimSec <= 0) return { simSecAdvanced: 0, steps: 0, compressed: false };

  let remaining = totalSimSec;
  let steps = 0;
  let compressed = false;

  while (remaining > 0 && steps < maxSteps) {
    const dt = Math.min(coarse, remaining);
    world.step(dt);
    remaining -= dt;
    steps++;
  }

  if (remaining > 0) {
    // Too long to walk step by step. Fold the rest into a small number of very
    // large steps: outcomes stay statistically reasonable because every roll is
    // exponential in dt, and the alternative is refusing to resume at all.
    compressed = true;
    const bigStep = remaining / 12;
    for (let i = 0; i < 12; i++) {
      world.step(bigStep);
      steps++;
    }
    remaining = 0;
  }

  return { simSecAdvanced: totalSimSec, steps, compressed };
}
