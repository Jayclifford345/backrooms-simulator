/**
 * Level 2 — "Abandoned Utility Halls".
 * Source: http://backrooms-wiki.wikidot.com/level-2
 *
 * NAME NOTE: this level is widely called "Pipe Dreams", which is the Fandom
 * mirror's name. The Wikidot wiki we cite titles it "Abandoned Utility Halls",
 * and its survival class is 3 rather than the 2 the mirror gives. Both names are
 * carried so a viewer who knows either is not confused.
 *
 * ATTRIBUTION NOTE: this page's footer citation names only the current page
 * owner ("Greggita Mahayfaio"), while the in-page credit box names the original
 * Reddit author and two rewriters. CC BY-SA attribution wants the whole chain,
 * so all four are listed.
 *
 * All `lore` prose is original writing.
 */
import type { Level } from '../schema';

const level: Level = {
  id: '2',
  displayNumber: '2',
  name: 'Abandoned Utility Halls',
  aliases: ['Pipe Dreams'],
  status: 'authored',
  sortKey: 2,
  parentId: null,
  survivalClass: '3',

  source: {
    wiki: 'backrooms-wiki-wikidot',
    url: 'http://backrooms-wiki.wikidot.com/level-2',
    title: 'Level 2 - "Abandoned Utility Halls"',
    authors: ['u/M654z', '1000dumplings', 'Boring Talking X_X', 'Greggita Mahayfaio'],
    license: 'CC-BY-SA-3.0',
    retrieved: '2026-07-29',
    loreOriginal: true,
    alternateUrls: ['https://backrooms.fandom.com/wiki/Level_2'],
  },

  lore: {
    summary:
      'Narrow service tunnels of chalky concrete, lined with rusted pipe runs carrying something black and hot, going on for a distance the wiki measures in millions of miles. The lighting is intermittent to absent. Near the heavier machinery the air passes forty degrees and water goes twice as fast as it should. It is also the most connected level in the shallow Backrooms — more than twenty documented doors lead out of here, which is the compensation for everything else about it.',
    sensory: [
      'Chalky concrete, rusted pipework, mould along the joins',
      'Hissing and dripping, and long clangs from further in',
      'Rust and burnt dust, and rot where a pipe has failed',
      'Heat that builds as the machinery gets denser',
    ],
    flavour: [
      'The pipes hiss like something breathing.',
      'Every hallway looks the same until it does not.',
      'Cannot stay in this section much longer.',
      'Counted eleven doors. None of them opened.',
    ],
  },

  sim: {
    // Exits are abundant and easy to find — the danger here is not being lost.
    exitDifficulty: 0.22,
    traversalSpeed: 780,
    // The heat is the defining hazard.
    attrition: 1.55,
    dread: 1.2,

    entities: [
      { defId: 'hounds', weight: 4, maxConcurrent: 3 },
      { defId: 'smilers', weight: 3, maxConcurrent: 2 },
      { defId: 'clumps', weight: 3, maxConcurrent: 2 },
      { defId: 'wretches', weight: 3, maxConcurrent: 3 },
      { defId: 'deathmoths', weight: 2, maxConcurrent: 2 },
      { defId: 'facelings', weight: 2, maxConcurrent: 2 },
      { defId: 'death-rats', weight: 3, maxConcurrent: 3 },
      { defId: 'wranglers', weight: 1, maxConcurrent: 1 },
      { defId: 'windows', weight: 1, maxConcurrent: 1 },
      { defId: 'jerry', weight: 1, maxConcurrent: 1 },
    ],

    phenomena: ['steam-burst', 'extreme-heat', 'thirst', 'tainted-bottle'],
    outposts: ['the-survivors', 'office-space-el3a'],
    items: [
      { defId: 'almond-water', findRate: 0.4 },
      { defId: 'flashlight', findRate: 0.34 },
      { defId: 'firesalt', findRate: 0.2 },
      { defId: 'clumpshot', findRate: 0.1 },
    ],

    exits: [
      {
        to: '3',
        kind: 'door',
        rarity: 8,
        label: 'an unlocked door',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '4',
        kind: 'door',
        rarity: 5,
        label: 'an unlocked door',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '1',
        kind: 'door',
        // Canon lists Level 1 among the common exits, which makes a slide back
        // up genuinely likely rather than a rare misfortune.
        rarity: 5,
        label: 'an unlocked door back to the halls',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: true,
      },
      {
        to: '31',
        kind: 'door',
        rarity: 1.2,
        label: 'a plywood door',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '127',
        kind: 'door',
        rarity: 1,
        label: 'a plywood door',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '141',
        kind: 'door',
        rarity: 1,
        label: 'a metal door',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '70',
        kind: 'door',
        rarity: 0.7,
        label: 'an oversized door with 70 engraved on it',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '283',
        kind: 'door',
        rarity: 0.8,
        label: 'an oversized door painted in rainbow colours',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '998',
        kind: 'elevator',
        rarity: 1.5,
        label: 'a pair of elevator-like doors',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '2.1',
        kind: 'noclip',
        rarity: 0.5,
        label: 'a wall in the hottest section',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
    ],
  },

  theme: {
    palette: {
      void: '#0A0A09',
      floor: '#3F3F3C',
      wall: '#4A4A48',
      accent: '#C9A227',
      light: '#C9A227',
      fog: '#C9C9C9',
      shadow: '#0C0D0D',
      hazard: '#6B4423',
      stain: '#4B5320',
      prop: '#6B4423',
      water: '#1A1A1A',
    },
    terrain: {
      painter: 'tunnelNetwork',
      params: {
        corridorWidth: 60,
        branchiness: 0.55,
        props: 'pipes',
        poolFrequency: 0.22,
        lightSpacing: 520,
        junctionScale: 300,
      },
    },
    lighting: {
      // Long stretches of nothing between work lights. A torch matters here.
      ambient: 0.2,
      fogOpacity: 0.62,
      revealMode: 'soft',
      exploredPunch: 0.3,
      wandererLight: { radius: 230, color: '#E8D9A8', instability: 0.1 },
      fixtures: 'baked',
      modulators: [
        { kind: 'vignette', strength: 0.82, softness: 0.4 },
        { kind: 'flicker', hz: 1.1, depth: 0.2 },
      ],
    },
    passes: [
      { kind: 'grain', strength: 0.2 },
      // The steam is the level's signature. It drifts along the corridors.
      { kind: 'particles', style: 'steam', density: 0.42, driftX: 10, driftY: -4 },
    ],
    minimap: 'coarse',
  },
};

export default level;
