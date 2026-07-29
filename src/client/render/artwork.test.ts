/**
 * Artwork coverage and the accessibility rules the artwork exists to satisfy.
 *
 * These are cheap invariants that a content edit can silently break: adding an entity,
 * item, archetype or faction without a mark leaves a hole in the UI that typechecking
 * only catches for the ones keyed by a closed union. The silhouette-uniqueness test is
 * the important one — it is the whole reason there is one mark per entity rather than a
 * pool of nine shared shapes.
 */
import { describe, expect, it } from 'vitest';
import { ARCHETYPE_DEFS } from '../../content/archetypes';
import { ENTITY_DEFS } from '../../content/entities';
import { FACTION_DEFS } from '../../content/factions';
import { ITEM_DEFS } from '../../content/items';
import { WANDERER_STATES } from '../../shared/protocol';
import { GLYPH_KEYS } from '../../shared/types';
import {
  ARCHETYPE_PORTRAIT,
  ENTITY_BLURB,
  ENTITY_FIGURE,
  ENTITY_PATH,
  FACTION_PATH,
  ITEM_PATH,
  STATE_PATH,
} from './glyphs';
import { THEMES, markColorOn, type LevelTheme } from './themes';

describe('entity marks', () => {
  it('gives every entity its own mark, figure and blurb', () => {
    for (const key of GLYPH_KEYS) {
      expect(ENTITY_PATH[key], key).toBeTruthy();
      expect(ENTITY_FIGURE[key].main, key).toBeTruthy();
      expect(ENTITY_BLURB[key], key).toBeTruthy();
    }
  });

  it('never lets two entities share a silhouette', () => {
    const seen = new Map<string, string>();
    for (const key of GLYPH_KEYS) {
      const path = ENTITY_PATH[key];
      const clash = seen.get(path);
      expect(clash, `${key} has the same silhouette as ${clash ?? ''}`).toBeUndefined();
      seen.set(path, key);
    }
  });

  it('keys every entity definition to its own mark', () => {
    for (const def of ENTITY_DEFS) {
      expect(ENTITY_PATH[def.glyph], def.id).toBeTruthy();
    }
  });
});

describe('panel marks', () => {
  it('gives every item an icon', () => {
    for (const def of ITEM_DEFS) expect(ITEM_PATH[def.id], def.id).toBeTruthy();
  });

  it('gives every archetype a portrait', () => {
    for (const def of ARCHETYPE_DEFS) expect(ARCHETYPE_PORTRAIT[def.id], def.id).toBeTruthy();
  });

  it('gives every organised faction an insignia', () => {
    // `hostile` is a faction in the vocabulary but not an organisation with a badge.
    for (const def of FACTION_DEFS) {
      if (def.id === 'hostile') continue;
      expect(FACTION_PATH[def.id], def.id).toBeTruthy();
    }
  });

  it('gives every wanderer state an icon', () => {
    for (const state of WANDERER_STATES) expect(STATE_PATH[state], state).toBeTruthy();
  });
});

describe('mark contrast', () => {
  const luminance = (hex: string): number => {
    const lin = (v: number): number => {
      const s = v / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    return (
      0.2126 * lin(parseInt(hex.slice(1, 3), 16)) +
      0.7152 * lin(parseInt(hex.slice(3, 5), 16)) +
      0.0722 * lin(parseInt(hex.slice(5, 7), 16))
    );
  };
  const contrast = (a: string, b: string): number => {
    const [la, lb] = [luminance(a), luminance(b)];
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  };

  /** Contrast against whichever of wall and floor is harder — see `markColorOn`. */
  const worst = (hex: string, theme: LevelTheme): number =>
    Math.min(contrast(hex, theme.palette.wall), contrast(hex, theme.palette.floor));

  /**
   * The guarantee, and the one that matters most.
   *
   * An earlier version of `markColorOn` optimised against the brightest surface alone
   * and made 49 of these 231 pairings worse — Smilers on Level 0 fell from 2.95:1 to
   * 1.18:1 against the floor they stand on. A tint that can make things worse is worse
   * than no tint.
   */
  it('never makes a mark harder to see than its authored colour', () => {
    for (const theme of THEMES.values()) {
      for (const def of ENTITY_DEFS) {
        const before = worst(def.color, theme);
        const after = worst(markColorOn(theme, def.color), theme);
        expect(after, `${def.id} on level ${theme.id}`).toBeGreaterThanOrEqual(before - 1e-9);
      }
    }
  });

  it('clears every genuinely invisible pairing', () => {
    // Below 1.5:1 a solid silhouette is not readable at 12px at all. As authored, 72 of
    // the 231 entity/level pairings are in that state; the tint clears all of them.
    //
    // The last five to go were dark reds and browns on Levels 5 and 8, which sit between
    // floor and wall luminance and so gain nothing from darkening — they are the reason
    // `markColorOn` has a second ramp toward `light`. This is a hard zero rather than a
    // pinned count: every pairing is now reachable, so any regression is a real one.
    let before = 0;
    let after = 0;
    for (const theme of THEMES.values()) {
      for (const def of ENTITY_DEFS) {
        if (worst(def.color, theme) < 1.5) before++;
        if (worst(markColorOn(theme, def.color), theme) < 1.5) after++;
      }
    }
    expect(before).toBeGreaterThan(40);
    expect(after).toBe(0);
  });

  it('rescues the marks that darkening cannot reach', () => {
    // The five pairings the darker ramp tops out on. Each sits between its level's floor
    // and wall, so `shadow` buys nothing and the escape has to be toward `light`.
    const cases: Array<[string, string]> = [
      ['5', '#7A4B2A'], // Death Rats
      ['5', '#8E3B46'], // Wretches
      ['5', '#2A5D5A'], // the Thing
      ['5', '#6B2737'], // the Mangled — 1.04:1 as authored, the worst on any level
      ['8', '#6B2737'],
    ];
    for (const [id, authored] of cases) {
      const theme = THEMES.get(id);
      if (theme === undefined) throw new Error(`level ${id} theme missing`);
      expect(worst(authored, theme), `${authored} on level ${id}`).toBeLessThan(1.5);
      const fixed = markColorOn(theme, authored);
      expect(worst(fixed, theme), `${authored} on level ${id}`).toBeGreaterThan(2.2);
      // The direction is the point: `shadow` tops these out at 1.27:1 or worse, so the
      // mark it settles on has to be lighter than the colour it was authored as.
      expect(luminance(fixed), `${authored} on level ${id}`).toBeGreaterThan(luminance(authored));
    }
  });

  it('fixes the two entities the handoff flagged on Level 4', () => {
    const l4 = THEMES.get('4');
    if (l4 === undefined) throw new Error('level 4 theme missing');
    // Crawlers #E0E0E0 on #E8E4D8 walls is 1.04:1 as authored — invisible rather than
    // badly drawn. Facelings are no better. Both reach 2.07:1, which is as far as this
    // palette's own `shadow` can carry them.
    for (const authored of ['#E0E0E0', '#E8B999']) {
      expect(worst(authored, l4)).toBeLessThan(1.5);
      expect(worst(markColorOn(l4, authored), l4)).toBeGreaterThan(2);
    }
  });

  it('leaves authored colours untouched where they already hold', () => {
    // Level 6 is dark enough that every mark clears on its own, so the adjustment is a
    // complete no-op there. Level 8 used to be listed here too, but only because nothing
    // could be done for it: the Mangled is 1.34:1 on its walls and darkening had nowhere
    // to go, so "untouched" was a description of the failure rather than of a level that
    // did not need help. It is touched now, and its other twenty marks still are not.
    const theme = THEMES.get('6');
    if (theme === undefined) throw new Error('level 6 theme missing');
    for (const def of ENTITY_DEFS) {
      expect(markColorOn(theme, def.color), `${def.id} on level 6`).toBe(def.color);
    }

    const l8 = THEMES.get('8');
    if (l8 === undefined) throw new Error('level 8 theme missing');
    const moved = ENTITY_DEFS.filter((d) => markColorOn(l8, d.color) !== d.color);
    expect(moved.map((d) => d.id)).toEqual(['the-mangled']);
  });

  it('keeps colour working as a secondary channel on every level', () => {
    // Tinting is a nudge, not a repaint. If a level's marks collapse into a handful of
    // tones then colour has stopped distinguishing anything, which is a worse outcome
    // than the contrast problem it was solving.
    for (const theme of THEMES.values()) {
      const distinct = new Set(ENTITY_DEFS.map((d) => markColorOn(theme, d.color)));
      expect(distinct.size, `level ${theme.id}`).toBeGreaterThanOrEqual(12);
    }
  });
});
