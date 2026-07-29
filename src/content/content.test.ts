import { describe, expect, it } from 'vitest';
import { formatResult, validateContent } from './validate';
import {
  ALL_LEVELS,
  ENTITIES,
  LEVELS,
  LEVELS_SORTED,
  PLAYABLE_LEVELS,
  contentHash,
  getLevel,
} from './registry';

describe('content', () => {
  it('passes validation with no errors', () => {
    const result = validateContent();
    expect(result.errors, `\n${formatResult(result)}`).toEqual([]);
  });

  it('has no validation warnings', () => {
    // Warnings are things we chose to allow but should know about. Keeping this
    // green means a new warning shows up as a test failure rather than as noise
    // scrolling past in CI.
    const result = validateContent();
    expect(result.warnings, `\n${formatResult(result)}`).toEqual([]);
  });

  it('registry indexes every level', () => {
    expect(LEVELS.size).toBe(ALL_LEVELS.length);
    expect(LEVELS_SORTED.length).toBe(ALL_LEVELS.length);
  });

  it('authors levels 0 through 10', () => {
    for (let i = 0; i <= 10; i++) {
      const lvl = getLevel(String(i));
      expect(lvl.status, `level ${i}`).toBe('authored');
    }
    expect(PLAYABLE_LEVELS.length).toBe(11);
  });

  it('sorts levels by sortKey with nulls last', () => {
    const keys = LEVELS_SORTED.map((l) => l.sortKey);
    const nonNull = keys.filter((k): k is number => k !== null);
    expect([...nonNull]).toEqual([...nonNull].sort((a, b) => a - b));
    const firstNull = keys.indexOf(null);
    if (firstNull !== -1) {
      expect(keys.slice(firstNull).every((k) => k === null)).toBe(true);
    }
  });

  it('reaches level 10 from level 0 through authored levels only', () => {
    // The descent is the product. This walk deliberately ignores stub
    // resurfacing, so it proves a wanderer can get all the way down without ever
    // needing to be spat back out of an uncharted level.
    const seen = new Set(['0']);
    const queue = ['0'];
    while (queue.length > 0) {
      const lvl = getLevel(queue.pop()!);
      if (lvl.status !== 'authored') continue;
      for (const ex of lvl.sim.exits) {
        if (!seen.has(ex.to)) {
          seen.add(ex.to);
          queue.push(ex.to);
        }
      }
    }
    expect(seen.has('10')).toBe(true);
  });

  it('gives every authored level a forward exit', () => {
    for (const lvl of PLAYABLE_LEVELS) {
      const forward = lvl.sim.exits.filter((e) => !e.regressive);
      expect(forward.length, `level ${lvl.id} has no forward exit`).toBeGreaterThan(0);
    }
  });

  it('names original authors on every record, with no placeholders', () => {
    // CC BY-SA 3.0 requires this, and it is the field most likely to be skipped.
    for (const lvl of ALL_LEVELS) {
      expect(lvl.source.authors.length, `level ${lvl.id}`).toBeGreaterThan(0);
      for (const a of lvl.source.authors) {
        expect(a).not.toMatch(/TODO/i);
      }
    }
    for (const e of ENTITIES.values()) {
      expect(e.source.authors.length, `entity ${e.id}`).toBeGreaterThan(0);
    }
  });

  it('cites only the Wikidot wiki as the canonical source', () => {
    for (const lvl of ALL_LEVELS) {
      expect(new URL(lvl.source.url).host).toBe('backrooms-wiki.wikidot.com');
    }
  });

  it('produces a stable content hash', () => {
    expect(contentHash()).toBe(contentHash());
    expect(contentHash()).toMatch(/^[0-9a-f]{8}$/);
  });

  it('keeps level 6 free of entities, as its page states', () => {
    // Guarding a specific accuracy decision that would be easy to "fix" later by
    // someone who assumes the empty list is an oversight. It is not: the wiki
    // says outright that no entities have been found on Level 6, and everything
    // dangerous there is a phenomenon or a group of people.
    expect(getLevel('6').sim.entities).toEqual([]);
    expect(getLevel('6').sim.phenomena.length).toBeGreaterThan(0);
  });

  it('keeps levels 9 and 10 free of outposts, as their pages state', () => {
    expect(getLevel('9').sim.outposts).toEqual([]);
    expect(getLevel('10').sim.outposts).toEqual([]);
  });

  it('rates level 6 as pending rather than a number', () => {
    expect(getLevel('6').survivalClass).toBe('pending');
  });

  it('gives level 5 an exit that can kill in transit', () => {
    // The elevator above the twelfth floor. The only exit in the shallow levels
    // that kills you for finding it, and worth protecting from a tidy-up.
    const lethal = getLevel('5').sim.exits.filter((e) => e.lethalChance > 0);
    expect(lethal.length).toBeGreaterThan(0);
  });
});
