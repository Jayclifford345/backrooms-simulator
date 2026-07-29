/**
 * Seeded randomness.
 *
 * The engine must be deterministic: same seed, same run, tick for tick. That is
 * what makes the snapshot/resume path trustworthy and what makes a content change
 * testable. So `Math.random()` is never called anywhere in src/engine — a test
 * enforces that — and every draw comes from here.
 *
 * sfc32 rather than mulberry32: four words of state instead of one, which means
 * the whole generator serialises to four integers and restores exactly, and its
 * statistical quality is good enough that nobody will ever have to think about it
 * again.
 *
 * STREAMS are the other half of the idea. `rng.get('encounter:2')` returns a
 * generator seeded from the run seed plus that label, so adding a new phenomenon
 * to Level 8 does not reshuffle every encounter roll on Level 2. Without that,
 * tuning one number invalidates every recorded outcome and regression-testing
 * content becomes impossible.
 */

export interface RngState {
  a: number;
  b: number;
  c: number;
  d: number;
}

/** String -> 32-bit seed. xmur3, so seeds from labels are well distributed. */
export function hashString(str: string): number {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^= h >>> 16) >>> 0;
}

/**
 * Deterministic hash of three integers, for "what does chunk (x, y) of level L
 * look like". Pure, stateless, and identical on server and client — this is what
 * lets the client regenerate geometry instead of downloading it.
 */
export function hash3(a: number, b: number, c: number): number {
  let h = 2166136261 >>> 0;
  h = Math.imul(h ^ (a | 0), 16777619);
  h = Math.imul(h ^ (b | 0), 16777619);
  h = Math.imul(h ^ (c | 0), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  return (h >>> 0) as number;
}

export class Rng {
  private a: number;
  private b: number;
  private c: number;
  private d: number;

  constructor(seed: number) {
    // Spread one 32-bit seed across four words, then discard the first few draws
    // so low-entropy seeds (0, 1, 2...) do not correlate.
    this.a = seed >>> 0;
    this.b = (seed ^ 0x9e3779b9) >>> 0;
    this.c = (seed ^ 0x85ebca6b) >>> 0;
    this.d = (seed ^ 0xc2b2ae35) >>> 0;
    for (let i = 0; i < 12; i++) this.next();
  }

  /** Uniform in [0, 1). */
  next(): number {
    // sfc32
    const t = (((this.a + this.b) | 0) + this.d) | 0;
    this.d = (this.d + 1) | 0;
    this.a = this.b ^ (this.b >>> 9);
    this.b = (this.c + (this.c << 3)) | 0;
    this.c = (this.c << 21) | (this.c >>> 11);
    this.c = (this.c + t) | 0;
    return (t >>> 0) / 4294967296;
  }

  /** Uniform in [min, max). */
  range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  /** Uniform integer in [min, max]. */
  int(min: number, max: number): number {
    return Math.floor(this.range(min, max + 1));
  }

  /** True with probability p. */
  chance(p: number): boolean {
    return this.next() < p;
  }

  pick<T>(items: readonly T[]): T {
    if (items.length === 0) throw new Error('pick() on an empty array');
    return items[Math.floor(this.next() * items.length)] as T;
  }

  /** Weighted pick. Returns null for an empty list or all-zero weights. */
  weighted<T>(items: readonly T[], weightOf: (item: T) => number): T | null {
    let total = 0;
    for (const it of items) {
      const w = weightOf(it);
      if (w > 0) total += w;
    }
    if (total <= 0) return null;
    let roll = this.next() * total;
    for (const it of items) {
      const w = weightOf(it);
      if (w <= 0) continue;
      roll -= w;
      if (roll <= 0) return it;
    }
    return items[items.length - 1] as T;
  }

  /** Approximately normal, via the sum of three uniforms. Clamped to +/-1. */
  signedUnit(): number {
    return ((this.next() + this.next() + this.next()) / 1.5 - 1) as number;
  }

  /**
   * Poisson draw, for "how many times did a thing with this hourly rate happen
   * over this many hours". Used by the catch-up path, which folds long absences
   * into single large timesteps.
   */
  poisson(lambda: number): number {
    if (lambda <= 0) return 0;
    // Knuth for small lambda; the rates here never get large enough to need the
    // rejection method, but cap the loop anyway so a bad number cannot hang a tick.
    if (lambda < 30) {
      const limit = Math.exp(-lambda);
      let k = 0;
      let p = 1;
      do {
        k++;
        p *= this.next();
      } while (p > limit && k < 200);
      return k - 1;
    }
    // Normal approximation, which is more than good enough this far out.
    return Math.max(0, Math.round(lambda + Math.sqrt(lambda) * this.signedUnit() * 1.7));
  }

  save(): RngState {
    return { a: this.a, b: this.b, c: this.c, d: this.d };
  }

  restore(s: RngState): void {
    this.a = s.a;
    this.b = s.b;
    this.c = s.c;
    this.d = s.d;
  }
}

/**
 * A named collection of independent generators.
 *
 * Streams are created lazily and cached, so `get('encounter:2')` returns the same
 * advancing generator every tick while `get('exit:6')` is untouched by it.
 */
export class RngStreams {
  private readonly streams = new Map<string, Rng>();

  constructor(private readonly rootSeed: number) {}

  get(label: string): Rng {
    let rng = this.streams.get(label);
    if (rng === undefined) {
      rng = new Rng(hashString(`${this.rootSeed}:${label}`));
      this.streams.set(label, rng);
    }
    return rng;
  }

  save(): Record<string, RngState> {
    const out: Record<string, RngState> = {};
    for (const [label, rng] of this.streams) out[label] = rng.save();
    return out;
  }

  restore(saved: Record<string, RngState>): void {
    this.streams.clear();
    for (const [label, state] of Object.entries(saved)) {
      const rng = new Rng(hashString(`${this.rootSeed}:${label}`));
      rng.restore(state);
      this.streams.set(label, rng);
    }
  }
}

/** A one-shot generator for a deterministic (level, chunk) coordinate. */
export function rngForChunk(levelSeed: number, cx: number, cy: number): Rng {
  return new Rng(hash3(levelSeed, cx, cy));
}

/**
 * Draws without replacement until the bag empties, then refills and reshuffles.
 *
 * Used for narrative lines. Plain random picking from six templates shows a
 * repeat about a third of the time, and a viewer reads a repeated sentence as the
 * simulation being shallow. A shuffle bag guarantees all six before any repeats.
 */
export class ShuffleBag<T> {
  private bag: T[] = [];

  constructor(private readonly items: readonly T[]) {}

  draw(rng: Rng): T {
    if (this.items.length === 0) throw new Error('ShuffleBag with no items');
    if (this.bag.length === 0) {
      this.bag = [...this.items];
      // Fisher-Yates
      for (let i = this.bag.length - 1; i > 0; i--) {
        const j = rng.int(0, i);
        const tmp = this.bag[i] as T;
        this.bag[i] = this.bag[j] as T;
        this.bag[j] = tmp;
      }
    }
    return this.bag.pop() as T;
  }
}
