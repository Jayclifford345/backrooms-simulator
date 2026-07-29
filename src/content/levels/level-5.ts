/**
 * Level 5 — "Terror Hotel".
 * Source: http://backrooms-wiki.wikidot.com/level-5
 *
 * ATTRIBUTION NOTE: the footer citation names only Stretchsterz; the in-page
 * credit box names Fandom user Discord13 as original author and ratscrapz for
 * ideas, code and the Entity 18 section. All three listed.
 *
 * The structural surprise of the whole graph lives here: Level 5 has a documented
 * door straight to Level 9, skipping 6, 7 and 8 entirely. A wanderer who finds it
 * jumps most of the descent, and a wanderer who takes the elevator instead lands
 * back on Level 3. Same level, wildly different runs — which is exactly the
 * variance the simulation needs.
 *
 * All `lore` prose is original writing.
 */
import type { Level } from '../schema';

const level: Level = {
  id: '5',
  displayNumber: '5',
  name: 'Terror Hotel',
  aliases: [],
  status: 'authored',
  sortKey: 5,
  parentId: null,
  survivalClass: '2',

  source: {
    wiki: 'backrooms-wiki-wikidot',
    url: 'http://backrooms-wiki.wikidot.com/level-5',
    title: 'Level 5 - "Terror Hotel"',
    authors: ['Discord13', 'Stretchsterz', 'ratscrapz'],
    license: 'CC-BY-SA-3.0',
    retrieved: '2026-07-29',
    loreOriginal: true,
    alternateUrls: ['https://backrooms.fandom.com/wiki/Level_5'],
  },

  lore: {
    summary:
      'An endless 1930s hotel — lounges, ballrooms, guest wings, a swimming pool, a boiler room underneath all of it — kept immaculate by nobody. The doors are numbered and the numbers mean nothing: a room that opened onto a corridor yesterday opens onto a ballroom today, and people who stay long enough lose the ability to find anything. Smooth jazz plays from turntables no one wound. It is only Class 2, and the danger is almost entirely that it is extremely pleasant to stop here.',
    sensory: [
      'Mahogany and tarnished gold, patterned carpet, marble underfoot',
      'Jazz from a turntable in an empty room',
      'Dust turning slowly in lamplight',
      'Polish, and machine oil nearer the boiler halls',
    ],
    flavour: [
      'The floors are cleaner than they have any right to be.',
      'Someone touched my shoulder. The corridor is empty.',
      'Room 1104 opened onto a ballroom this time.',
      'Third night at the Homely. Will move on tomorrow.',
    ],
  },

  sim: {
    // Many documented doors, but the shifting numbering makes finding a specific
    // one unreliable. Moderate difficulty, high variance in destination.
    exitDifficulty: 0.3,
    traversalSpeed: 880,
    attrition: 0.85,
    dread: 1.1,

    entities: [
      { defId: 'deathmoths', weight: 5, maxConcurrent: 4 },
      { defId: 'hounds', weight: 3, maxConcurrent: 2 },
      { defId: 'skin-stealers', weight: 3, maxConcurrent: 2 },
      { defId: 'death-rats', weight: 2, maxConcurrent: 2 },
      { defId: 'wranglers', weight: 0.6, maxConcurrent: 1 },
    ],

    phenomena: ['shifting-doors', 'boiler-heat', 'phantom-touch', 'thirst'],
    outposts: ['housekeeping', 'homely-hotel', 'the-originals'],
    items: [
      { defId: 'almond-water', findRate: 0.72 },
      { defId: 'royal-rations', findRate: 0.1 },
      { defId: 'flashlight', findRate: 0.3 },
      { defId: 'deathmoth-repellent', findRate: 0.18 },
    ],

    exits: [
      {
        to: '6',
        kind: 'door',
        rarity: 4,
        label: 'a door at the far end of the boiler maze',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '9',
        kind: 'door',
        // The big shortcut. Rare enough to be a genuine event when it happens.
        rarity: 1.6,
        label: 'a dark wooden door',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '4',
        kind: 'stairwell',
        rarity: 3,
        label: 'an old-fashioned stairway going up',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: true,
      },
      {
        to: '3',
        kind: 'elevator',
        // Canon: the elevator is only safe to floor 12. Above that people die or
        // simply do not arrive. This is the one exit in the shallow levels that
        // kills you for finding it.
        rarity: 3,
        label: 'the elevator',
        lethalChance: 0.22,
        lethalCause: 'took the elevator past the twelfth floor',
        regressive: true,
      },
      {
        to: '98',
        kind: 'door',
        rarity: 1.2,
        label: 'a metal door in the main hall',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '63',
        kind: 'door',
        rarity: 1,
        label: 'an open door with forest beyond it',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '78',
        kind: 'door',
        rarity: 0.8,
        label: 'an airlock off the boiler room',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '40',
        kind: 'portal',
        rarity: 0.7,
        label: 'an arcade cabinet in the boiler room',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '171',
        kind: 'door',
        rarity: 0.8,
        label: 'the wing the M.E.G. keeps locked',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '427',
        kind: 'door',
        rarity: 0.5,
        label: 'a door that appears when the lights fall into sync',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '84',
        kind: 'door',
        rarity: 0.4,
        label: 'a large wooden gate in the Beverly Room',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
    ],
  },

  theme: {
    palette: {
      void: '#100B08',
      floor: '#3B2412',
      wall: '#6B2E26',
      accent: '#B8860B',
      light: '#F2C879',
      fog: '#4A3325',
      shadow: '#1C120B',
      hazard: '#8B1E3F',
      stain: '#5A3A28',
      prop: '#8B1E3F',
      water: '#2F4A52',
    },
    terrain: {
      painter: 'roomsAndCorridors',
      params: {
        // Guest corridors with numbered doors, punctuated by ballrooms.
        roomScale: 155,
        wallThickness: 32,
        pattern: 'damask',
        stainDensity: 0.06,
        doorFrequency: 0.88,
        lightSpacing: 150,
        openness: 0.3,
        // The Beverly Room and the ballrooms: occasional large open chambers.
        hallFrequency: 0.16,
      },
    },
    lighting: {
      // Warm, low-contrast, pooled around lamps with long dim stretches. The
      // most inviting-looking level in the run, which is the trap.
      ambient: 0.4,
      fogOpacity: 0.3,
      revealMode: 'soft',
      exploredPunch: 0.45,
      wandererLight: null,
      fixtures: 'baked',
      modulators: [{ kind: 'vignette', strength: 0.62, softness: 0.65 }],
    },
    passes: [
      { kind: 'grain', strength: 0.12 },
      { kind: 'particles', style: 'dust', density: 0.34, driftX: 2, driftY: 3 },
    ],
    minimap: 'full',
  },
};

export default level;
