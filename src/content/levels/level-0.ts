/**
 * Level 0 — the worked example for every level file that follows.
 *
 * Source: http://backrooms-wiki.wikidot.com/level-0
 * Footer credit, verbatim: 'Level 0 - "Threshold"' by DivineAtlas, DrAkimoto,
 * and RobertGoerman, licensed under CC-BY-SA-3.0.
 *
 * Note on the name: the Wikidot wiki we cite calls this level "Threshold".
 * "The Lobby" is the name used by the Fandom mirror and by the video games, and
 * it is far better known — so it rides along in `aliases` and the UI shows both.
 *
 * All prose in `lore` is original writing. None of it is copied from the source.
 */
import type { Level } from '../schema';

const level: Level = {
  id: '0',
  displayNumber: '0',
  name: 'Threshold',
  aliases: ['The Lobby'],
  status: 'authored',
  sortKey: 0,
  parentId: null,
  survivalClass: '1',

  source: {
    wiki: 'backrooms-wiki-wikidot',
    url: 'http://backrooms-wiki.wikidot.com/level-0',
    title: 'Level 0 - "Threshold"',
    authors: ['DivineAtlas', 'DrAkimoto', 'RobertGoerman'],
    license: 'CC-BY-SA-3.0',
    retrieved: '2026-07-29',
    loreOriginal: true,
    alternateUrls: ['https://backrooms.fandom.com/wiki/Level_0'],
  },

  lore: {
    summary:
      'The first place almost everyone lands. Identical rooms of yellowed wallpaper repeat without end over damp, sour carpet, lit by fluorescent tubes that hum at a pitch you stop noticing and then cannot stop hearing. Nothing here wants to hurt you, which is its own kind of problem: there is no danger to organise yourself against, only the slow arithmetic of thirst and the growing suspicion that you have walked this corridor before. The way out is a wall that flickers, and you will not find it by looking.',
    sensory: [
      'Mono-yellow wallpaper, damp underfoot, mildew in everything',
      'Fluorescent hum with no source you can point to',
      'Distant footsteps that are almost certainly your own',
      'Air the temperature of a room nobody has entered in years',
    ],
    flavour: [
      'Same yellow hallway. I think it is a different one.',
      'The carpet is wet again. Or still.',
      'Counted doors to a hundred and lost the thread.',
      'The lights hum. Nothing else moves.',
    ],
  },

  sim: {
    // The tutorial level: safe, but you do have to find the flickering wall.
    // Low difficulty means most arrivals get out within a few sim hours.
    exitDifficulty: 0.18,
    traversalSpeed: 950,
    attrition: 1,
    // Featureless repetition is the whole hazard here.
    dread: 1.15,

    entities: [
      // Canon rates Level 0 "Unconfirmed Entities" — so: rare, and unnerving
      // rather than lethal. Windows is the one that belongs here.
      { defId: 'windows', weight: 1, maxConcurrent: 1 },
    ],

    phenomena: ['the-hum', 'false-footsteps', 'looping-corridor'],
    outposts: [],
    items: [{ defId: 'almond-water', findRate: 0.55 }],

    exits: [
      {
        to: '1',
        kind: 'noclip',
        rarity: 1,
        label: 'a stretch of wall where the light will not settle',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
    ],
  },

  theme: {
    palette: {
      void: '#1A1710',
      floor: '#8A7A3D',
      wall: '#C9B458',
      accent: '#D8C878',
      light: '#F5E7A0',
      fog: '#D8C878',
      shadow: '#2E2A1A',
      hazard: '#8A5A2A',
      stain: '#5A4A2A',
      prop: '#6E5F2E',
      water: '#6B6034',
    },
    terrain: {
      painter: 'roomsAndCorridors',
      params: {
        roomScale: 150,
        wallThickness: 34,
        pattern: 'wallpaperStripe',
        stainDensity: 0.42,
        doorFrequency: 0.62,
        lightSpacing: 160,
        openness: 0.34,
      },
    },
    lighting: {
      // Lit, but unevenly — pools of sick yellow with dim stretches between.
      ambient: 0.52,
      fogOpacity: 0.34,
      revealMode: 'soft',
      exploredPunch: 0.4,
      wandererLight: null,
      fixtures: 'baked',
      modulators: [
        { kind: 'vignette', strength: 0.55, softness: 0.6 },
        // The buzzing tube: shallow, slow, always there.
        { kind: 'flicker', hz: 0.7, depth: 0.1 },
      ],
    },
    passes: [
      { kind: 'grain', strength: 0.16 },
      { kind: 'particles', style: 'dust', density: 0.2, driftX: 4, driftY: 2 },
    ],
    minimap: 'full',
  },
};

export default level;
