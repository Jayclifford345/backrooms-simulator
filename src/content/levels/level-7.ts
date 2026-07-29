/**
 * Level 7 — "Thalassophobia".
 * Source: http://backrooms-wiki.wikidot.com/level-7
 *
 * ATTRIBUTION NOTE: the footer names only Bart0nius; the in-page box also credits
 * u/M654z for filling gaps in the original entry. Both listed.
 *
 * A structural fact worth preserving: Level 6 is the ONLY documented entrance to
 * this level. So the run has a genuine bottleneck — to reach Level 7 you must
 * first survive Level 6, or take the Level 5 shortcut and skip both.
 *
 * Only two entities live here, and the page says so explicitly. As with Level 6,
 * the environment does most of the work: cold water, a ceiling four metres above
 * the waterline, depth zones that go fully black, and a doorway whose gravity
 * occasionally throws you out of the one safe room on the level.
 *
 * All `lore` prose is original writing.
 */
import type { Level } from '../schema';

const level: Level = {
  id: '7',
  displayNumber: '7',
  name: 'Thalassophobia',
  aliases: [],
  status: 'authored',
  sortKey: 7,
  parentId: null,
  survivalClass: '4',

  source: {
    wiki: 'backrooms-wiki-wikidot',
    url: 'http://backrooms-wiki.wikidot.com/level-7',
    title: 'Level 7 - "Thalassophobia"',
    authors: ['Bart0nius', 'u/M654z'],
    license: 'CC-BY-SA-3.0',
    retrieved: '2026-07-29',
    loreOriginal: true,
    alternateUrls: ['https://backrooms.fandom.com/wiki/Level_7'],
  },

  lore: {
    summary:
      'A furnished room with a carpet and a nightstand, and then an ocean with no far side, under a concrete ceiling about four and a half metres above the water. Light comes from nowhere in particular and gives out with depth: past the Midnight Zone there is nothing at all. The water is cold enough to put a clock on any attempt. There are two entities in the whole level and both hunt by sound. The floor of the ocean, when anyone reaches it, is carpeted, and there are a lot of people down there.',
    sensory: [
      'A bare concrete ceiling, close overhead, going on as far as the water',
      'Cold that stops being painful, which is worse',
      'Salt, damp concrete, and rot',
      'Distant splashes with long silences between them',
      'Carpet, on the sea floor, littered with what is left of people',
    ],
    flavour: [
      'The ceiling only ever watches the water.',
      'Stopped swimming. Floated. Counted to two hundred.',
      'Something moved under me.',
      'Stopped shivering an hour ago. Need to get out.',
    ],
  },

  sim: {
    // The other wall of the descent. Canon rates exit 4/5, and both routes out
    // require diving in the dark past something that hunts by sound.
    exitDifficulty: 0.82,
    traversalSpeed: 520,
    // Cold water and constant swimming.
    attrition: 1.7,
    dread: 2.4,

    entities: [
      // The page states these two are the only entities in the level.
      { defId: 'the-thing-l7', weight: 3, maxConcurrent: 1 },
      { defId: 'tiny', weight: 3, maxConcurrent: 1 },
    ],

    phenomena: ['cold-water', 'inverted-threshold', 'abyss-blackout', 'thirst'],
    outposts: ['fort-surrender'],
    items: [
      // The entrance room's furniture restocks. It is the only supply here, and
      // the room has no exit of its own, so people keep coming back to it.
      { defId: 'almond-water', findRate: 0.45 },
      { defId: 'flashlight', findRate: 0.25 },
    ],

    exits: [
      {
        to: '8',
        kind: 'swim',
        rarity: 5,
        label: 'an underwater cave beneath a tall mountain',
        // Diving to the bottom of the Midnight Zone to find it.
        lethalChance: 0.12,
        lethalCause: 'did not surface',
        regressive: false,
      },
      {
        to: '9',
        kind: 'swim',
        rarity: 2,
        label: 'a wooden door on a submerged stone platform',
        lethalChance: 0.1,
        lethalCause: 'did not surface',
        regressive: false,
      },
      {
        to: '83',
        kind: 'swim',
        // Canon calls this strongly discouraged: you get here by diving into the
        // Abyss and losing consciousness.
        rarity: 1,
        label: 'the Abyss, and whatever is on the other side of blacking out',
        lethalChance: 0.3,
        lethalCause: 'went into the Abyss',
        regressive: false,
      },
      {
        to: '880',
        kind: 'swim',
        rarity: 0.3,
        label: 'open water, far to the west, on a rumour',
        lethalChance: 0.25,
        lethalCause: 'sailed west and was not seen again',
        regressive: false,
      },
      {
        to: '6',
        kind: 'stairwell',
        rarity: 1.2,
        label: 'the staircase back up into the dark',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: true,
      },
    ],
  },

  theme: {
    palette: {
      void: '#03080E',
      // "Floor" is water here; the painter reads it as the open surface.
      floor: '#0A1A2E',
      wall: '#8A8A82',
      accent: '#D8E4E8',
      light: '#D8E4E8',
      fog: '#1C2B38',
      shadow: '#03080E',
      hazard: '#3A5F4A',
      stain: '#123044',
      // The entrance room's carpet — the only warm colour on the level, and the
      // only solid ground.
      prop: '#6B4A35',
      water: '#0A1A2E',
    },
    terrain: {
      painter: 'openWater',
      params: {
        islandDensity: 0.06,
        entranceNode: true,
        ceilingHeight: 4.5,
        mountainCount: 1,
        platformCount: 1,
      },
    },
    lighting: {
      ambient: 0.5,
      fogOpacity: 0.28,
      revealMode: 'soft',
      exploredPunch: 0.2,
      wandererLight: { radius: 150, color: '#D8E4E8', instability: 0.12 },
      fixtures: 'none',
      modulators: [
        // The four depth zones: Daylight, Twilight, Midnight, Abyss. Fog ramps
        // from nearly clear at the surface to almost opaque at depth.
        {
          kind: 'depthField',
          rings: [900, 2200, 4200, 7000],
          from: 0.1,
          to: 0.9,
          tints: ['#D8E4E8', '#2B4A5E', '#0A1A2E', '#03080E'],
        },
        { kind: 'vignette', strength: 0.7, softness: 0.5 },
      ],
    },
    passes: [
      { kind: 'grain', strength: 0.1 },
      { kind: 'particles', style: 'bubbles', density: 0.3, driftX: 1, driftY: -8 },
    ],
    minimap: 'coarse',
  },
};

export default level;
