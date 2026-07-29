/**
 * Level 10 — "Bumper Crop". The goal of the run.
 * Source: http://backrooms-wiki.wikidot.com/level-10
 *
 * ATTRIBUTION NOTE: the footer names scutoid studios and egglord; the in-page box
 * also credits Reddit user u/Hertz3241 as original author and Stretchsterz for the
 * previous rewrite. All four listed.
 *
 * One of two levels whose survival block is filled in rather than left as template
 * placeholders: Exit 2/5 "Somewhat Difficult to Exit", Environment 1/5 "Low
 * Environmental Risk", Entities 0/5 "No Hostile Entities".
 *
 * That rating is why this is the right place to end the descent. After Level 6's
 * dark and Level 7's water and Level 9's streets, a wanderer walks out into a
 * wheat field where nothing wants to hurt them, the grain does not rot, and the
 * ponds are safe to drink. There are no outposts, no people, and no sun — just
 * flat grey light and roads that eventually lead somewhere else.
 *
 * All `lore` prose is original writing.
 */
import type { Level } from '../schema';

const level: Level = {
  id: '10',
  displayNumber: '10',
  name: 'Bumper Crop',
  aliases: [],
  status: 'authored',
  sortKey: 10,
  parentId: null,
  survivalClass: '1',

  source: {
    wiki: 'backrooms-wiki-wikidot',
    url: 'http://backrooms-wiki.wikidot.com/level-10',
    title: 'Level 10 - "Bumper Crop"',
    authors: ['scutoid studios', 'egglord', 'u/Hertz3241', 'Stretchsterz'],
    license: 'CC-BY-SA-3.0',
    retrieved: '2026-07-29',
    loreOriginal: true,
    alternateUrls: ['https://backrooms.fandom.com/wiki/Level_10'],
  },

  lore: {
    summary:
      'Wheat and barley without end, divided into plots by lines of trees and hedgerow, under a permanently overcast sky with no sun behind it and occasional light rain. Wooden sheds and barns sit in the fields holding nothing but timber and nails. Dirt roads carry tyre tracks from vehicles nobody sees. The ponds are clear and safe and taste of soil, the cut grain never rots, and the level is rated as having no hostile entities at all. The only thing here that will hurt you lives a metre down and will not be disturbed if you leave the ground alone.',
    sensory: [
      'Golden grain to the horizon, plot-lines of dark hedge between',
      'Flat grey light, no shadow to read the hour from',
      'Wind moving through the crop and nothing else moving',
      'Clear ponds that taste faintly of earth',
      'Tyre tracks on a dirt road, and no vehicle anywhere',
    ],
    flavour: [
      'Fields without end under a sky that never changes.',
      'No idea how long I have been in this field.',
      'Ate. Drank. Sat down. First time in weeks.',
      'Dug for water. Stopped at a metre.',
      'Following the road. It has to go somewhere.',
    ],
  },

  sim: {
    // Exit 2/5 per the page. Roads lead onward reliably; the difficulty is that
    // an infinite field gives you almost nothing to navigate by.
    exitDifficulty: 0.35,
    traversalSpeed: 1080,
    // The one level that actively sustains you.
    attrition: 0.55,
    dread: 0.7,

    entities: [
      // Entities 0/5. The soil worms are the only thing here and they are not
      // hostile unless you dig.
      { defId: 'soil-worms', weight: 2, maxConcurrent: 2 },
    ],

    phenomena: ['timeless-overcast', 'wheat-harvest', 'thirst'],
    // The page states outright that there are none.
    outposts: [],
    items: [{ defId: 'almond-water', findRate: 0.2 }],

    exits: [
      {
        to: '11',
        kind: 'signpost',
        rarity: 6,
        label: 'a dirt road, followed far enough',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '184',
        kind: 'smooth',
        rarity: 1.2,
        label: 'a patch of canola among the wheat',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '9',
        kind: 'signpost',
        rarity: 1,
        label: 'a back road toward the streetlights',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: true,
      },
    ],
  },

  theme: {
    palette: {
      void: '#7E7E76',
      floor: '#C9A94C',
      wall: '#2F4029',
      accent: '#D8D4C0',
      light: '#D8D4C0',
      fog: '#C8C8C0',
      shadow: '#8A7A3C',
      hazard: '#8A6A2A',
      stain: '#A88C3E',
      prop: '#6B5433',
      water: '#5B7065',
    },
    terrain: {
      painter: 'fieldRows',
      params: {
        rowSpacing: 26,
        rowAngle: 0.18,
        hedgeDensity: 0.3,
        pondFrequency: 0.14,
        plotScale: 900,
        roadWidth: 44,
        barnFrequency: 0.08,
      },
    },
    lighting: {
      // Flat, shadowless overcast. No fixtures, no reveal mask, no vignette to
      // speak of — the visual opposite of Level 6, and the run ends here.
      ambient: 0.92,
      fogOpacity: 0.14,
      revealMode: 'none',
      exploredPunch: 0.7,
      wandererLight: null,
      fixtures: 'none',
      modulators: [{ kind: 'vignette', strength: 0.2, softness: 0.9 }],
    },
    passes: [
      { kind: 'grain', strength: 0.1 },
      { kind: 'particles', style: 'chaff', density: 0.26, driftX: 9, driftY: 3 },
    ],
    minimap: 'full',
  },
};

export default level;
