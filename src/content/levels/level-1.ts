/**
 * Level 1 — "Habitable Zone".
 * Source: http://backrooms-wiki.wikidot.com/level-1
 * Footer credit: 'Level 1 - "Habitable Zone"' by Praetor3005 and DivineAtlas,
 * licensed CC-BY-SA-3.0.
 *
 * The great connector. Canon documents exits to roughly seventeen levels from
 * here, which is why almost every uncharted stub resurfaces onto Level 1: it is
 * where the Backrooms puts people back. The exits below are the common ones plus
 * a sample of the marked doors — see the note in levels/stubs.ts.
 *
 * All `lore` prose is original writing.
 */
import type { Level } from '../schema';

const level: Level = {
  id: '1',
  displayNumber: '1',
  name: 'Habitable Zone',
  aliases: [],
  status: 'authored',
  sortKey: 1,
  parentId: null,
  survivalClass: '1',

  source: {
    wiki: 'backrooms-wiki-wikidot',
    url: 'http://backrooms-wiki.wikidot.com/level-1',
    title: 'Level 1 - "Habitable Zone"',
    authors: ['Praetor3005', 'DivineAtlas'],
    license: 'CC-BY-SA-3.0',
    retrieved: '2026-07-29',
    loreOriginal: true,
    alternateUrls: ['https://backrooms.fandom.com/wiki/Level_1'],
  },

  lore: {
    summary:
      'Grey concrete and standing water, somewhere between a warehouse and an underground car park, running further than any warehouse needs to. This is where the Backrooms stops being only unsettling and starts being inhabited: five separate groups keep outposts here, there is a working diner, and someone will hand you a bottle and explain the rules. It is also where the lights go out at random, and where more doors lead somewhere else than on any other level in the shallow Backrooms.',
    sensory: [
      'Water-stained concrete, oil on the floor, pipes dripping overhead',
      'Fluorescent tubes that buzz and then, occasionally, all stop',
      'Humid air that smells faintly of plastic',
      'Voices from a long way off that turn out to be real',
    ],
    flavour: [
      'There are other people here. Actual people.',
      'Lights went out across the whole hall.',
      'Crates keep turning up where nothing left them.',
      'Somebody has chalked directions on a pillar.',
    ],
  },

  sim: {
    // Safe, populous, and generously supplied with ways onward.
    exitDifficulty: 0.2,
    traversalSpeed: 1000,
    attrition: 0.95,
    dread: 0.85,

    entities: [
      { defId: 'smilers', weight: 3, maxConcurrent: 2 },
      { defId: 'dullers', weight: 3, maxConcurrent: 2 },
      { defId: 'skin-stealers', weight: 2, maxConcurrent: 2 },
      { defId: 'hounds', weight: 2, maxConcurrent: 2 },
      { defId: 'death-rats', weight: 4, maxConcurrent: 3 },
      { defId: 'facelings', weight: 3, maxConcurrent: 3 },
      { defId: 'wretches', weight: 1, maxConcurrent: 2 },
      { defId: 'jerry', weight: 1, maxConcurrent: 1 },
    ],

    phenomena: ['the-flickering', 'crate-manifestation', 'thirst', 'tainted-bottle'],
    outposts: ['base-alpha', 'traders-keep', 'hippocrates-1', 'cornucopia', 'toms-diner'],
    items: [
      { defId: 'almond-water', findRate: 0.7 },
      { defId: 'flashlight', findRate: 0.3 },
      { defId: 'firesalt', findRate: 0.16 },
      { defId: 'sunflower-seeds', findRate: 0.12 },
    ],

    exits: [
      {
        to: '2',
        kind: 'smooth',
        // By far the dominant route: the halls simply become utility tunnels.
        rarity: 12,
        label: 'a hall that stops being a hall',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '19',
        kind: 'door',
        rarity: 0.45,
        label: 'a marked door',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '22',
        kind: 'door',
        rarity: 0.45,
        label: 'a marked door',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '154',
        kind: 'door',
        rarity: 0.35,
        label: 'a marked door',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '218',
        kind: 'door',
        rarity: 0.35,
        label: 'a marked door',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '998',
        kind: 'door',
        rarity: 0.25,
        label: 'a marked door nobody recommends',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      // Wall noclips: canon describes them as unpredictable and requiring an
      // unusual mental state, so they are rare and they scatter widely.
      {
        to: '128',
        kind: 'noclip',
        rarity: 0.22,
        label: 'a wall that gave way',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '305',
        kind: 'noclip',
        rarity: 0.18,
        label: 'a wall that gave way',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '389',
        kind: 'noclip',
        rarity: 0.18,
        label: 'a wall that gave way',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '817',
        kind: 'noclip',
        rarity: 0.14,
        label: 'a wall that gave way',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
    ],
  },

  theme: {
    palette: {
      void: '#0F1010',
      floor: '#5C5C52',
      wall: '#4A4A48',
      accent: '#B8B8AC',
      light: '#D9C98A',
      fog: '#B8B8AC',
      shadow: '#0E0F0E',
      hazard: '#5C4632',
      stain: '#3A3A34',
      prop: '#63635A',
      water: '#43443E',
    },
    terrain: {
      painter: 'roomsAndCorridors',
      params: {
        // Wide warehouse halls interlaced with tighter corridors — the six
        // sectors canon describes, expressed as high openness with variation.
        roomScale: 360,
        wallThickness: 48,
        pattern: null,
        stainDensity: 0.55,
        doorFrequency: 0.45,
        lightSpacing: 240,
        openness: 0.62,
      },
    },
    lighting: {
      ambient: 0.44,
      fogOpacity: 0.4,
      revealMode: 'soft',
      exploredPunch: 0.42,
      wandererLight: { radius: 190, color: '#D9C98A', instability: 0.06 },
      fixtures: 'baked',
      modulators: [
        { kind: 'vignette', strength: 0.6, softness: 0.55 },
        // The Flickering: shallow most of the time, and the phenomenon drives
        // the actual blackouts.
        { kind: 'flicker', hz: 0.5, depth: 0.14 },
      ],
    },
    passes: [
      { kind: 'grain', strength: 0.14 },
      { kind: 'particles', style: 'dust', density: 0.16, driftX: 3, driftY: 1 },
    ],
    minimap: 'full',
  },
};

export default level;
