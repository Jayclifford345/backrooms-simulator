/**
 * Level 8 — "Cave Systems".
 * Source: http://backrooms-wiki.wikidot.com/level-8
 *
 * ATTRIBUTION NOTE: the footer names C-Graph and kai4C; the in-page box also
 * credits Bart0nius, Reddit user u/avolded and Stretchsterz across earlier
 * versions, plus four further thanked contributors. The five substantive authors
 * are listed.
 *
 * This is one of two levels whose survival block is actually filled in on the
 * page rather than left as template placeholders: Exit 4/5 "Very Difficult to
 * Exit", Environment 4/5, Entities 4/5.
 *
 * A conflict worth recording: Level 8's own page lists its floor-collapse exit as
 * going to Level 69, while Level 9's page names Level 8's floor collapse as its
 * MAIN entrance. Both are honoured as separate weighted exits — a collapse drops
 * you to one or the other — since that is the only reading consistent with both
 * pages.
 *
 * All `lore` prose is original writing.
 */
import type { Level } from '../schema';

const level: Level = {
  id: '8',
  displayNumber: '8',
  name: 'Cave Systems',
  aliases: ['The Hypogeal Plane'],
  status: 'authored',
  sortKey: 8,
  parentId: null,
  survivalClass: '4',

  source: {
    wiki: 'backrooms-wiki-wikidot',
    url: 'http://backrooms-wiki.wikidot.com/level-8',
    title: 'Level 8 - "Cave Systems"',
    authors: ['C-Graph', 'kai4C', 'Bart0nius', 'u/avolded', 'Stretchsterz'],
    license: 'CC-BY-SA-3.0',
    retrieved: '2026-07-29',
    loreOriginal: true,
    alternateUrls: ['https://backrooms.fandom.com/wiki/Level_8'],
  },

  lore: {
    summary:
      'Natural caverns with nothing built in them: breakdown chambers, crawlways, vertical shafts, and named biomes with their own weather. Torches work at a fraction of their output, so most of the light comes from red moss and pale fungus the size of trees. Air pockets carry hydrogen sulphide, gravity changes between chambers, and time behaves badly enough that batteries flatten and food spoils faster than use explains. Running through all of it is the 9th Road, signposted every fifty metres by the M.E.G., and it is the difference between crossing this level and disappearing into it.',
    sensory: [
      'Jagged rock, rubble underfoot, no straight lines anywhere',
      'Blood-red moss glowing in patches, and mushrooms taller than people',
      'Rotten eggs, then nothing, which is the problem',
      'Chittering and dripping carrying for miles through stone',
      'A painted marker, and then another one, fifty metres on',
    ],
    flavour: [
      'Keep to the marked road or lose yourself entirely.',
      'Second set of batteries gone. We have been in here two hours.',
      'Air went bad in the low chamber.',
      'Fell sideways into the next chamber.',
      'Back on the marked road. Not leaving it again.',
    ],
  },

  sim: {
    // Exit 4/5 per the page: very difficult, but the 9th Road grants intel that
    // meaningfully improves the odds, which is the mechanic worth having.
    exitDifficulty: 0.7,
    traversalSpeed: 560,
    attrition: 1.45,
    dread: 1.8,

    entities: [
      { defId: 'wranglers', weight: 4, maxConcurrent: 2 },
      { defId: 'wretches', weight: 3, maxConcurrent: 3 },
      { defId: 'deathmoths', weight: 3, maxConcurrent: 3 },
      { defId: 'death-rats', weight: 4, maxConcurrent: 4 },
      { defId: 'smilers', weight: 2, maxConcurrent: 2 },
      { defId: 'crawlers', weight: 2, maxConcurrent: 2 },
    ],

    phenomena: ['toxic-gas', 'entropic-decay', 'the-ninth-road', 'gravity-shift', 'thirst'],
    outposts: [
      'hollow-nest',
      'harmouth-society',
      'amor-incrementum-temple',
      'extraction-facility-3',
      'cerberus-facility',
    ],
    items: [
      // Bitter but drinkable almond water seeps through the rock here.
      { defId: 'almond-water', findRate: 0.5 },
      { defId: 'flashlight', findRate: 0.4 },
      { defId: 'firesalt', findRate: 0.22 },
    ],

    exits: [
      {
        to: '9',
        kind: 'collapse',
        // Level 9's page names this its main entrance.
        rarity: 5,
        label: 'a floor that gave way',
        lethalChance: 0.06,
        lethalCause: 'the floor gave way',
        regressive: false,
      },
      {
        to: '69',
        kind: 'collapse',
        rarity: 1.5,
        label: 'a floor that gave way onto something else',
        lethalChance: 0.06,
        lethalCause: 'the floor gave way',
        regressive: false,
      },
      {
        to: '2',
        kind: 'vent',
        // The great humiliation of the descent: ceiling vents in the Rottnest
        // Jungle take you all the way back to the utility halls.
        rarity: 2,
        label: 'a ceiling vent the death rats use',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: true,
      },
      {
        to: '41',
        kind: 'portal',
        rarity: 1,
        label: 'a tar pit',
        lethalChance: 0.1,
        lethalCause: 'went into the tar',
        regressive: false,
      },
      {
        to: '91',
        kind: 'portal',
        rarity: 1,
        label: 'a tar pit',
        lethalChance: 0.1,
        lethalCause: 'went into the tar',
        regressive: false,
      },
      {
        to: '75',
        kind: 'noclip',
        rarity: 0.5,
        label: 'a tight silvery passage',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '93',
        kind: 'noclip',
        rarity: 0.6,
        label: 'a cave wall that gave way',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '205',
        kind: 'noclip',
        rarity: 0.5,
        label: 'the ceiling, deliberately',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '203',
        kind: 'door',
        // Canon flags this as ill-advised because Level 203 has no exit.
        rarity: 0.4,
        label: 'a door near Harmouth Camp 4',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '7',
        kind: 'swim',
        rarity: 0.6,
        label: 'a puddle on the cave floor that is deeper than it looks',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: true,
      },
    ],
  },

  theme: {
    palette: {
      void: '#08070A',
      floor: '#1C1A17',
      wall: '#2B2A2F',
      accent: '#A3122B',
      light: '#1FA9B0',
      fog: '#4D5A52',
      shadow: '#08070A',
      hazard: '#4D5A52',
      stain: '#A3122B',
      prop: '#1FA9B0',
      water: '#CBB98F',
    },
    terrain: {
      painter: 'tunnelNetwork',
      params: {
        corridorWidth: 96,
        branchiness: 0.78,
        props: 'rubble+moss',
        poolFrequency: 0.3,
        lightSpacing: 0,
        junctionScale: 520,
        // The 9th Road, drawn as a signposted trunk path through the chaos.
        trunkRoad: true,
        organic: true,
      },
    },
    lighting: {
      // Near black with small radial pools around moss and fungus. Torches work
      // at reduced output, which is why the wanderer light is dimmer here than on
      // Level 2 despite the same equipment.
      ambient: 0.08,
      fogOpacity: 0.8,
      revealMode: 'hard',
      exploredPunch: 0.22,
      wandererLight: { radius: 130, color: '#CBB98F', instability: 0.2 },
      fixtures: 'baked',
      modulators: [{ kind: 'vignette', strength: 0.92, softness: 0.35 }],
    },
    passes: [
      { kind: 'grain', strength: 0.24 },
      { kind: 'particles', style: 'spores', density: 0.36, driftX: 2, driftY: -3 },
    ],
    minimap: 'signalLost',
  },
};

export default level;
