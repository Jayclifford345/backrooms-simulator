/**
 * Level 4 — "Abandoned Office".
 * Source: http://backrooms-wiki.wikidot.com/level-4
 * Footer credit: 'Level 4 - "Abandoned Office"' by u/M654zy on Reddit,
 * licensed CC-BY-SA-3.0. (This page has no separate in-page credit box.)
 *
 * The safest level in the shallow Backrooms, and the staging post for the two
 * worst. That juxtaposition is the whole character of the place: people arrive
 * here to resupply before Level 6 or Level 7 and a lot of them never leave, which
 * is what the high linger affinity on Base Omega is modelling.
 *
 * All `lore` prose is original writing.
 */
import type { Level } from '../schema';

const level: Level = {
  id: '4',
  displayNumber: '4',
  name: 'Abandoned Office',
  aliases: [],
  status: 'authored',
  sortKey: 4,
  parentId: null,
  survivalClass: '1',

  source: {
    wiki: 'backrooms-wiki-wikidot',
    url: 'http://backrooms-wiki.wikidot.com/level-4',
    title: 'Level 4 - "Abandoned Office"',
    authors: ['u/M654zy'],
    license: 'CC-BY-SA-3.0',
    retrieved: '2026-07-29',
    loreOriginal: true,
    alternateUrls: ['https://backrooms.fandom.com/wiki/Level_4'],
  },

  lore: {
    summary:
      'An office building emptied of its furniture but not of the dents the furniture left in the carpet. Most of the ceiling lights are dead and the wall switches are missing, so the light comes through the windows, which is worth thinking about in a place with no outside. It is the safest level anyone has charted: two entities, no environmental hazard, water coolers in the hallways, and a heavily guarded M.E.G. base. It also sits directly above the stairways down into the two levels people least want to go to.',
    sensory: [
      'Beige carpet with rectangular indentations in it',
      'Grey cubicle partitions, most of them empty',
      'Flat daylight through windows, and no sound at all',
      'Stale dust, and a water cooler that still works',
    ],
    flavour: [
      'Carpet dents where the desks used to be.',
      'Quietest place I have been down here.',
      'There is a window that is not painted over.',
      'Omega has water fountains. Actual fountains.',
    ],
  },

  sim: {
    // Easy to leave — office stairwells and elevators, plainly signposted.
    exitDifficulty: 0.15,
    traversalSpeed: 1050,
    // The one place a wanderer can genuinely recover.
    attrition: 0.7,
    dread: 0.6,

    entities: [
      // Canon is specific: Hounds and Dullers are the only confirmed residents,
      // plus a single unverified Smiler sighting. Kept to exactly that.
      { defId: 'hounds', weight: 3, maxConcurrent: 2 },
      { defId: 'dullers', weight: 3, maxConcurrent: 2 },
      { defId: 'smilers', weight: 0.4, maxConcurrent: 1 },
    ],

    phenomena: ['lethal-window', 'vanishing-stairwell', 'thirst'],
    outposts: ['base-omega', 'amor-incrementum-l4', 'tbd'],
    items: [
      { defId: 'almond-water', findRate: 0.9 },
      { defId: 'flashlight', findRate: 0.42 },
      { defId: 'firesalt', findRate: 0.18 },
      { defId: 'deathmoth-repellent', findRate: 0.12 },
    ],

    exits: [
      {
        to: '5',
        kind: 'stairwell',
        rarity: 6,
        label: 'an office stairway going down',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '6',
        kind: 'stairwell',
        rarity: 5,
        label: 'a stairway that the light does not follow',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '3',
        kind: 'elevator',
        rarity: 2,
        label: 'an elevator that goes back to the brick corridors',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: true,
      },
      {
        to: '71',
        kind: 'stairwell',
        rarity: 0.6,
        label: 'stairs down to a basement',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
    ],
  },

  theme: {
    palette: {
      void: '#15151A',
      floor: '#C9C2AE',
      wall: '#E8E4D8',
      accent: '#F2E9B8',
      light: '#F2E9B8',
      fog: '#DDD8C8',
      shadow: '#8A8577',
      // The lethal windows. Rendered as a distinct hazard colour so a viewer
      // can see the thing that is about to kill someone on the safest level.
      hazard: '#2B2B2E',
      stain: '#B5AE99',
      prop: '#8A8577',
      water: '#9FAEA8',
    },
    terrain: {
      painter: 'roomsAndCorridors',
      params: {
        roomScale: 210,
        wallThickness: 30,
        pattern: 'cubicleGrid',
        stainDensity: 0.12,
        doorFrequency: 0.7,
        lightSpacing: 200,
        openness: 0.5,
      },
    },
    lighting: {
      // Flat, evenly diffused, shadowless-ish. The only bright level so far, and
      // the contrast with 3 and 6 either side of it is the point.
      ambient: 0.86,
      fogOpacity: 0.1,
      revealMode: 'none',
      exploredPunch: 0.6,
      wandererLight: null,
      fixtures: 'baked',
      modulators: [{ kind: 'vignette', strength: 0.28, softness: 0.8 }],
    },
    passes: [
      { kind: 'grain', strength: 0.08 },
      { kind: 'particles', style: 'dust', density: 0.1, driftX: 2, driftY: 1 },
    ],
    minimap: 'full',
  },
};

export default level;
