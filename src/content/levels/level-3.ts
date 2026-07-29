/**
 * Level 3 — "Electrical Station".
 * Source: http://backrooms-wiki.wikidot.com/level-3
 *
 * ATTRIBUTION NOTE: the footer citation names only Natedagreat563; the in-page
 * credit box names Reddit user u/M654z as the original author. Both listed.
 *
 * The shape of this level in play: a Class 4 hazard with very few ways out
 * (two elevators and a rare car), wrapped around the single best place to be in
 * the shallow Backrooms. People come here for Base Gamma and then have trouble
 * leaving, which is both canon and good drama.
 *
 * All `lore` prose is original writing.
 */
import type { Level } from '../schema';

const level: Level = {
  id: '3',
  displayNumber: '3',
  name: 'Electrical Station',
  aliases: [],
  status: 'authored',
  sortKey: 3,
  parentId: null,
  survivalClass: '4',

  source: {
    wiki: 'backrooms-wiki-wikidot',
    url: 'http://backrooms-wiki.wikidot.com/level-3',
    title: 'Level 3 - "Electrical Station"',
    authors: ['u/M654z', 'Natedagreat563'],
    license: 'CC-BY-SA-3.0',
    retrieved: '2026-07-29',
    loreOriginal: true,
    alternateUrls: ['https://backrooms.fandom.com/wiki/Level_3'],
  },

  lore: {
    summary:
      'Brick corridors over dusty concrete, lined with transformers and exposed wiring, humming constantly and rearranging themselves when nobody is looking. Most of it is sealed behind metal bars that have resisted everything anyone has tried, so a route that looks direct ends at a gate. It is rated Class 4 and the entities here are noticeably smarter than their counterparts elsewhere. It is also where most of the supplies keeping the shallow levels alive come from, and it holds Base Gamma, which is the closest thing to a city that anyone has managed down here.',
    sensory: [
      'Red and brown brick, grey concrete, wiring run along everything',
      'A constant electrical hum under whirring and crackling',
      'Pipes carrying something black and scalding',
      'Bars, set into concrete, with the corridor visible beyond them',
    ],
    flavour: [
      'The hum never really stops, even in the quiet.',
      'Barred again. Back the way I came.',
      'Something down here still remembers being a person.',
      'Gamma has walls. Actual walls, with a gate.',
    ],
  },

  sim: {
    // Only three documented ways out, two of which are the same pair of
    // elevators. Getting off this level is genuinely a problem.
    exitDifficulty: 0.44,
    traversalSpeed: 760,
    attrition: 1.15,
    dread: 1.5,

    entities: [
      // Canon: the versions here are hyper-intelligent variants. Expressed as
      // higher concurrency rather than as separate definitions.
      { defId: 'hounds', weight: 5, maxConcurrent: 4 },
      { defId: 'clumps', weight: 4, maxConcurrent: 3 },
      { defId: 'facelings', weight: 4, maxConcurrent: 3 },
      { defId: 'wretches', weight: 3, maxConcurrent: 3 },
      { defId: 'deathmoths', weight: 3, maxConcurrent: 3 },
      { defId: 'skin-stealers', weight: 3, maxConcurrent: 2 },
      { defId: 'smilers', weight: 2, maxConcurrent: 2 },
      { defId: 'death-rats', weight: 3, maxConcurrent: 3 },
    ],

    phenomena: ['barred-passage', 'sludge-fumes', 'thirst', 'tainted-bottle'],
    outposts: ['base-gamma', 'storage-unit', 'blue-salvation', 'scylla-colony'],
    items: [
      // Roughly 70% of the M.E.G. supply chain originates here, and it shows.
      { defId: 'almond-water', findRate: 0.8 },
      { defId: 'firesalt', findRate: 0.4 },
      { defId: 'clumpshot', findRate: 0.28 },
      { defId: 'royal-rations', findRate: 0.14 },
      { defId: 'flashlight', findRate: 0.36 },
      { defId: 'smiler-repellent', findRate: 0.05 },
    ],

    exits: [
      {
        to: '4',
        kind: 'elevator',
        // Canon: the elevators lead to 4 or 5 at random.
        rarity: 5,
        label: 'an elevator that opens onto carpet',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '5',
        kind: 'elevator',
        rarity: 5,
        label: 'an elevator that smells of polish',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '11',
        kind: 'door',
        // A door inside Base Gamma. Effectively the far end of the run, so it is
        // rare, and canon frames it as a base facility rather than a find.
        rarity: 0.8,
        label: 'a door inside Base Gamma',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '69',
        kind: 'vehicle',
        rarity: 0.4,
        label: 'a room with a car in it',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '2',
        kind: 'door',
        // Canon lists Level 2's many doors as the main entrance here, most of
        // them barricaded and signposted as warnings — so going back up is
        // possible and clearly discouraged.
        rarity: 2,
        label: 'a barricaded door somebody has written on',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: true,
      },
    ],
  },

  theme: {
    palette: {
      void: '#0B0A08',
      floor: '#4D4D4D',
      wall: '#8A3324',
      accent: '#D4C483',
      light: '#D4C483',
      fog: '#3A3632',
      shadow: '#1A1A1A',
      hazard: '#2E2B1F',
      stain: '#6B4226',
      prop: '#7A6A55',
      water: '#2E2B1F',
    },
    terrain: {
      painter: 'tunnelNetwork',
      params: {
        corridorWidth: 74,
        branchiness: 0.62,
        props: 'conduit+bars',
        poolFrequency: 0.14,
        lightSpacing: 440,
        junctionScale: 360,
        // The bars are the level's defining feature: large impassable regions
        // that force long detours.
        impassableBands: 0.34,
      },
    },
    lighting: {
      ambient: 0.3,
      fogOpacity: 0.55,
      revealMode: 'soft',
      exploredPunch: 0.34,
      wandererLight: { radius: 210, color: '#E8DCA8', instability: 0.08 },
      fixtures: 'baked',
      modulators: [
        { kind: 'vignette', strength: 0.7, softness: 0.45 },
        { kind: 'flicker', hz: 1.6, depth: 0.24 },
      ],
    },
    passes: [
      { kind: 'grain', strength: 0.18 },
      // The one level besides 6 that earns scanlines, and only because its
      // electrical system is visibly failing. Capped very low.
      { kind: 'scanlines', strength: 0.028 },
      { kind: 'particles', style: 'chaff', density: 0.2, driftX: 2, driftY: 6 },
    ],
    minimap: 'coarse',
  },
};

export default level;
