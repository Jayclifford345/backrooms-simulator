/**
 * Level 9 — "The Suburbs".
 * Source: http://backrooms-wiki.wikidot.com/level-9
 *
 * ATTRIBUTION NOTE: the footer names only Stretchsterz; the in-page box credits
 * Reddit user u/Bart0nius as original author. Both listed.
 *
 * ACCURACY NOTE: this level is Class 5 — the most dangerous in the run by canon
 * rating, well above Level 6 and Level 7, which are the ones people fear. Popular
 * summaries describe it as "moderate", and that is wrong. It is also documented as
 * having NO outposts at all: nowhere to rest, nowhere to resupply, nothing but
 * furnished houses with no power in them.
 *
 * The three things that make Class 5 make sense: giant floating eyes patrolling
 * the only navigable ground with a disintegration beam, fog that is itself the
 * spawning mechanism for something that has taken entire teams, and an ambient
 * effect that turns intrusive thoughts into instructions.
 *
 * All `lore` prose is original writing.
 */
import type { Level } from '../schema';

const level: Level = {
  id: '9',
  displayNumber: '9',
  name: 'The Suburbs',
  aliases: [],
  status: 'authored',
  sortKey: 9,
  parentId: null,
  survivalClass: '5',

  source: {
    wiki: 'backrooms-wiki-wikidot',
    url: 'http://backrooms-wiki.wikidot.com/level-9',
    title: 'Level 9 - "The Suburbs"',
    authors: ['u/Bart0nius', 'Stretchsterz'],
    license: 'CC-BY-SA-3.0',
    retrieved: '2026-07-29',
    loreOriginal: true,
    alternateUrls: ['https://backrooms.fandom.com/wiki/Level_9'],
  },

  lore: {
    summary:
      'An endless suburb at permanent midnight. Wet asphalt, dead leaves, and rows of new-looking houses that are fully furnished, fully wired, and completely without power. Fog arrives without warning, cuts you to ten metres, and is the mechanism by which the thing that takes whole teams appears. Something enormous and ocular patrols the streets with a beam of light that is not survivable. There are no outposts here — nobody has built anything — and the houses occasionally occupy the same space as each other.',
    sensory: [
      'Wet black asphalt and dead leaves under a sky that never changes',
      'Sodium lamps buzzing, pooling amber on an empty street',
      'Windows glowing yellow with nothing behind them',
      'Fog rolling in faster than fog should',
      'Two staircases, in one hallway, at the same time',
    ],
    flavour: [
      'Every house is furnished, wired, and completely dead.',
      'Fog is coming in. Getting off the street.',
      'A light came up the street. It went past. Then it came back.',
      'This house is inside another house.',
      'Keep thinking about going inside. Do not.',
    ],
  },

  sim: {
    // Exits are relatively findable — the streets are signposted and the yards
    // are at the edges. Staying alive long enough to reach one is the problem.
    exitDifficulty: 0.42,
    traversalSpeed: 1000,
    attrition: 1.2,
    dread: 2.1,

    entities: [
      { defId: 'neighborhood-watch', weight: 3, maxConcurrent: 2 },
      { defId: 'the-mangled', weight: 2, maxConcurrent: 1 },
      { defId: 'skin-stealers', weight: 3, maxConcurrent: 3 },
      { defId: 'hounds', weight: 3, maxConcurrent: 3 },
      { defId: 'smilers', weight: 3, maxConcurrent: 2 },
      { defId: 'wretches', weight: 4, maxConcurrent: 4 },
      { defId: 'deathmoths', weight: 2, maxConcurrent: 2 },
      { defId: 'death-rats', weight: 2, maxConcurrent: 2 },
      { defId: 'the-observer', weight: 2, maxConcurrent: 1 },
      { defId: 'warning-kites', weight: 2, maxConcurrent: 2 },
      { defId: 'jerry', weight: 1, maxConcurrent: 1 },
    ],

    phenomena: ['fog-surge', 'house-clipping', 'intrusive-quiet', 'thirst'],
    // The page states outright that none have been recorded.
    outposts: [],
    items: [
      // Houses are furnished, so there is something to find, but nothing that
      // was stocked for survival.
      { defId: 'almond-water', findRate: 0.3 },
      { defId: 'flashlight', findRate: 0.35 },
    ],

    exits: [
      {
        to: '10',
        kind: 'signpost',
        // Canon: the walkways to the grass fields lead to 9.1 or 10 at random.
        rarity: 5,
        label: 'a walkway out to the grass fields',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '9.1',
        kind: 'signpost',
        rarity: 3,
        label: 'a walkway out to the grass fields',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '11',
        kind: 'signpost',
        // A hundred to two hundred miles of walking, per the page.
        rarity: 1.5,
        label: 'the arrow signs, and a very long walk',
        lethalChance: 0.08,
        lethalCause: 'walked out along the arrow signs',
        regressive: false,
      },
      {
        to: '283',
        kind: 'portal',
        rarity: 1.6,
        label: 'a glowing tube structure',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '60',
        kind: 'noclip',
        rarity: 1,
        label: 'the street surface, giving way',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '53',
        kind: 'door',
        rarity: 1,
        label: 'the front door of one of the houses',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '113',
        kind: 'signpost',
        rarity: 0.6,
        label: 'the powerlines, followed far enough',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '36',
        kind: 'door',
        rarity: 0.6,
        label: 'the airport',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
    ],
  },

  theme: {
    palette: {
      void: '#07080A',
      floor: '#1A1A1A',
      wall: '#EDEAE0',
      accent: '#D9A441',
      light: '#D9A441',
      fog: '#6B7280',
      shadow: '#0D0F14',
      hazard: '#F0E68C',
      stain: '#2B221D',
      // Brick accent and blue doors — the houses read as houses from above.
      prop: '#8B4A3C',
      water: '#2F3B2A',
    },
    terrain: {
      painter: 'streetGrid',
      params: {
        blockSize: 620,
        roadWidth: 96,
        houseVariants: 5,
        lampSpacing: 280,
        yardRatio: 0.42,
        doorColor: '#2C4A7C',
        sidewalkWidth: 22,
      },
    },
    lighting: {
      ambient: 0.16,
      fogOpacity: 0.34,
      revealMode: 'soft',
      exploredPunch: 0.3,
      wandererLight: { radius: 175, color: '#D9A441', instability: 0.1 },
      fixtures: 'baked',
      modulators: [
        // The fog MOVES and shrinks the visible radius. It is a predator, not an
        // overlay, and rendering it as a static wash would lose the whole point.
        {
          kind: 'movingFog',
          density: 0.62,
          speed: 12,
          dirX: 0.8,
          dirY: 0.35,
          scale: 620,
          octaves: 2,
        },
        { kind: 'vignette', strength: 0.72, softness: 0.45 },
      ],
    },
    passes: [
      { kind: 'grain', strength: 0.18 },
      { kind: 'particles', style: 'rain', density: 0.14, driftX: 6, driftY: 14 },
    ],
    minimap: 'coarse',
  },
};

export default level;
