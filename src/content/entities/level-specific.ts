/**
 * Entities described only inside a single level's wiki entry, with no numbered
 * page of their own. Their attribution is that level page's, which is the
 * correct citation since that is where they were authored.
 *
 * DELIBERATE OMISSIONS. The level pages name many more creatures than appear
 * here — Nguithr'xurhs, Cannibal Cuisines, Photoshop, Swindlebirds, Woodlins,
 * Transporters, curabitur birds, scits, dunks, camo crawlers and others. They are
 * left out because describing them accurately needs their own pages, and
 * inventing behaviour for a named canon creature is worse than omitting it.
 *
 * "Growlers" is a specific case worth recording: it is named as present on the
 * Level 2 and Level 5 pages, but it has NO entity entry anywhere on the wiki, so
 * there is nothing to attribute a description to. Omitted for that reason, not
 * by oversight.
 */
import type { EntityDef, Source } from '../schema';

const L7: Source = {
  wiki: 'backrooms-wiki-wikidot',
  url: 'http://backrooms-wiki.wikidot.com/level-7',
  title: 'Level 7 - "Thalassophobia"',
  authors: ['Bart0nius', 'u/M654z'],
  license: 'CC-BY-SA-3.0',
  retrieved: '2026-07-29',
  loreOriginal: true,
  alternateUrls: [],
};

const L9: Source = {
  wiki: 'backrooms-wiki-wikidot',
  url: 'http://backrooms-wiki.wikidot.com/level-9',
  title: 'Level 9 - "The Suburbs"',
  authors: ['u/Bart0nius', 'Stretchsterz'],
  license: 'CC-BY-SA-3.0',
  retrieved: '2026-07-29',
  loreOriginal: true,
  alternateUrls: [],
};

const L10: Source = {
  wiki: 'backrooms-wiki-wikidot',
  url: 'http://backrooms-wiki.wikidot.com/level-10',
  title: 'Level 10 - "Bumper Crop"',
  authors: ['scutoid studios', 'egglord', 'u/Hertz3241', 'Stretchsterz'],
  license: 'CC-BY-SA-3.0',
  retrieved: '2026-07-29',
  loreOriginal: true,
  alternateUrls: [],
};

export const LEVEL_SPECIFIC_ENTITIES: readonly EntityDef[] = [
  // --- Level 7 -----------------------------------------------------------
  {
    id: 'the-thing-l7',
    designation: null,
    name: 'The Thing On Level 7',
    behaviour: 'ambusher',
    hostility: 9,
    speed: 'fast',
    senses: ['sound', 'vibration'],
    detectRange: 460,
    contactRange: 26,
    lethality: 'drown',
    baseLethalChance: 0.72,
    counterItems: ['flashlight'],
    composureCounter: false,
    infectionId: null,
    glyph: 'the-thing-l7',
    color: '#2A5D5A',
    source: L7,
    lore: {
      summary:
        'One of only two things living in an ocean that has no business existing, and the reason nobody dives past the Midnight Zone twice. It hunts by sound and by the movement of water, waits in the dark below where the light stops reaching, and is documented as recoiling from a bright enough beam. There is a small congregation on the nearest island that reportedly worships it.',
      sensory: ['A pressure change, from below, in water you cannot see through'],
      flavour: ['Something moved under me. Kept the beam pointed down.'],
    },
  },
  {
    id: 'tiny',
    designation: null,
    name: 'Tiny',
    behaviour: 'ambusher',
    hostility: 8,
    speed: 'medium',
    senses: ['sound'],
    // Extremely sensitive hearing, and confined to the upper zones — so a wide
    // detection radius but only near the surface.
    detectRange: 520,
    contactRange: 22,
    lethality: 'drown',
    baseLethalChance: 0.6,
    counterItems: [],
    // Silence is the counter, which maps onto keeping your composure.
    composureCounter: true,
    infectionId: null,
    glyph: 'tiny',
    color: '#7FB3A8',
    source: L7,
    lore: {
      summary:
        'Territorial, present since April 2019, and confined to the lit upper water — which is exactly where anyone entering the level has to swim. Its hearing is acute enough that the recorded survival method is simply to make no noise at all, in open water, for as long as it takes.',
      sensory: ['Absolute stillness, held longer than feels survivable'],
      flavour: ['Stopped swimming. Floated. Counted to two hundred.'],
    },
  },

  // --- Level 9 -----------------------------------------------------------
  {
    id: 'neighborhood-watch',
    designation: null,
    name: 'The Neighborhood Watch',
    behaviour: 'stalker',
    hostility: 9,
    speed: 'slow',
    senses: ['sight'],
    detectRange: 500,
    contactRange: 30,
    lethality: 'disintegrate',
    baseLethalChance: 0.8,
    counterItems: [],
    composureCounter: false,
    infectionId: null,
    glyph: 'neighborhood-watch',
    color: '#F0E68C',
    source: L9,
    lore: {
      summary:
        'Enormous floating eyes that drift the streets at walking pace, sweeping a beam of light across the asphalt. Being caught in it is not survivable. They are slow, they are visible from a long way off, and they patrol the only open ground on the level, which is the trade the suburbs offer you.',
      sensory: ['A light coming up the street, unhurried'],
      flavour: ['Got behind a hedge. The light went past. Then it came back.'],
    },
  },
  {
    id: 'the-mangled',
    designation: null,
    name: 'The Mangled',
    behaviour: 'ambusher',
    hostility: 9,
    speed: 'fast',
    senses: ['sound'],
    detectRange: 300,
    contactRange: 24,
    lethality: 'consume',
    baseLethalChance: 0.75,
    counterItems: [],
    composureCounter: false,
    infectionId: null,
    glyph: 'the-mangled',
    color: '#6B2737',
    source: L9,
    lore: {
      summary:
        'The fog is its spawning mechanism, which is the detail that makes the weather on this level a threat rather than a mood. Entire exploration teams have gone into a fog bank and not come out, and there is no account of an encounter from anyone who survived one.',
      sensory: ['Fog thickening faster than fog should'],
      flavour: ['Fog came in. Nobody has heard from the others.'],
    },
  },
  {
    id: 'the-observer',
    designation: null,
    name: 'The Observer',
    behaviour: 'passive',
    hostility: 4,
    speed: 'slow',
    senses: ['sight'],
    detectRange: 600,
    contactRange: 14,
    lethality: 'none',
    baseLethalChance: 0.02,
    counterItems: [],
    composureCounter: false,
    infectionId: null,
    glyph: 'the-observer',
    color: '#B0A8C0',
    source: L9,
    lore: {
      summary:
        'Watches from a distance and does not close it. Nobody has established what it wants or what it does with what it sees, and nobody has been harmed by one, which has not made anyone comfortable about being followed for six hours by something taking notes.',
      sensory: ['A figure at the end of the street that is still there'],
      flavour: ['It has not moved closer. It has not gone away either.'],
    },
  },
  {
    id: 'warning-kites',
    designation: null,
    name: 'Warning Kites',
    behaviour: 'passive',
    hostility: 1,
    speed: 'slow',
    senses: ['sight'],
    detectRange: 400,
    contactRange: 10,
    lethality: 'none',
    baseLethalChance: 0,
    counterItems: [],
    composureCounter: false,
    infectionId: null,
    glyph: 'warning-kites',
    color: '#8FB8C8',
    source: L9,
    lore: {
      summary:
        'Harmless, and one of the few things down here that is actively on your side: their behaviour changes when something dangerous is nearby. People who have learned to read them treat a kite going still as an instruction.',
      sensory: ['Something pale riding air that is not moving'],
      flavour: ['The kites all dropped at once. Getting indoors.'],
    },
  },

  // --- Level 10 ----------------------------------------------------------
  {
    id: 'soil-worms',
    designation: null,
    name: 'Soil Worms',
    behaviour: 'ambusher',
    hostility: 2,
    speed: 'slow',
    senses: ['vibration'],
    // Only a threat if you dig, so a very short detection radius.
    detectRange: 70,
    contactRange: 12,
    lethality: 'minor',
    baseLethalChance: 0.04,
    counterItems: [],
    composureCounter: false,
    infectionId: null,
    glyph: 'soil-worms',
    color: '#A0522D',
    source: L10,
    lore: {
      summary:
        'Packed solid about a metre below the wheat, and entirely uninterested in anyone who leaves them there. Dig deeper than that and they come up all at once. The level is rated as having no hostile entities, and the worms are the reason that rating comes with an asterisk about shovels.',
      sensory: ['Soil that gives, then moves on its own'],
      flavour: ['Dug for water. Stopped at a metre. Good.'],
    },
  },
];
