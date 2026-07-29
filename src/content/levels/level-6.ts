/**
 * Level 6 — "Lights Out".
 * Source: http://backrooms-wiki.wikidot.com/level-6
 *
 * ATTRIBUTION NOTE: the footer names only Bart0nius; the in-page credit box names
 * four further contributors across successive rewrites. All listed.
 *
 * TWO THINGS ABOUT THIS LEVEL ARE LOAD-BEARING AND EASY TO GET WRONG:
 *
 * 1. Its survival class is literally the word "pending" on the page, not a
 *    number. The schema supports that rather than forcing a guess.
 *
 * 2. The page states outright that NO ENTITIES have been found here. So the
 *    entity list below is empty, on purpose. The most feared early level in the
 *    Backrooms contains nothing at all, and everything that makes it terrible is
 *    a phenomenon: no light source functions, sound dies before it carries, and
 *    people nonetheless report breathing and whispering. The two "outposts" are
 *    the only other things here, and both are people — the four of the Mimicry,
 *    who reproduce any voice they hear, and the one occupant asking you to flip a
 *    switch. Neither is a creature.
 *
 * This is also the biggest renderer test in the project: near-total black, a tiny
 * unstable reveal radius, and a minimap that refuses to be a map.
 *
 * All `lore` prose is original writing.
 */
import type { Level } from '../schema';

const level: Level = {
  id: '6',
  displayNumber: '6',
  name: 'Lights Out',
  aliases: [],
  status: 'authored',
  sortKey: 6,
  parentId: null,
  // Not a number. The page says "pending".
  survivalClass: 'pending',

  source: {
    wiki: 'backrooms-wiki-wikidot',
    url: 'http://backrooms-wiki.wikidot.com/level-6',
    title: 'Level 6 - "Lights Out"',
    authors: ['Bart0nius', '1000dumplings', 'Abe Venrick', 'u/ThePizzaEater1000', 'u/Mileisbored'],
    license: 'CC-BY-SA-3.0',
    retrieved: '2026-07-29',
    loreOriginal: true,
    alternateUrls: ['https://backrooms.fandom.com/wiki/Level_6'],
  },

  lore: {
    summary:
      'Tight corridors of something smooth and cold, in absolute darkness. No light source works here — not a torch that worked in the stairwell, not a flare, not anything anyone has tried. Sound is swallowed before it finishes carrying, so you cannot judge a corridor by shouting down it either. Investigations have found no entities at all, which has never reassured anybody, because people keep reporting breathing and whispering. The way down is found by listening for water. Some people stop looking.',
    sensory: [
      'A hand on a wall, and the decision to let go of it',
      'Your own voice going nowhere',
      'Cold, smooth material that gives no clue which way you are facing',
      'Breathing that the surveys say is not there',
    ],
    flavour: [
      'Torch does not work. Nothing works.',
      'Shouted. Nothing came back. Not even the room.',
      'Only the sightless would feel at home here.',
      'Something has learned to sound like Mara.',
      'Waves. I can hear waves.',
    ],
  },

  sim: {
    // One of the two walls of the descent. Finding the stairwell in total dark,
    // with no acoustics to navigate by, is meant to take a long time.
    exitDifficulty: 0.88,
    // Slow going when you are feeling your way along a wall.
    traversalSpeed: 420,
    attrition: 1.1,
    // The highest dread in the run. This is the whole hazard.
    dread: 3.2,

    // Deliberately empty. See the header note.
    entities: [],

    phenomena: ['total-darkness', 'dead-acoustics', 'listen-for-waves', 'thirst'],
    // Both of these are groups of people, not creatures, and both are flagged
    // hostile because the page says to avoid them.
    outposts: ['quietest-room', 'the-mimicry'],
    // Nothing to scavenge: you cannot search a room you cannot see.
    items: [],

    exits: [
      {
        to: '7',
        kind: 'stairwell',
        rarity: 6,
        label: 'a stairwell, found by following the sound of water',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '129',
        kind: 'door',
        rarity: 0.7,
        label: 'a large metal door that is extremely cold',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '6.1',
        kind: 'collapse',
        // Canon: you get here by tripping over a wire you cannot see. Not found,
        // suffered.
        rarity: 1.2,
        label: 'a wire nobody could have seen',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
      {
        to: '5',
        kind: 'door',
        rarity: 1.5,
        label: 'the way back up into the boiler heat',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: true,
      },
      {
        to: '4',
        kind: 'stairwell',
        rarity: 1.5,
        label: 'a stairway back toward Base Omega',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: true,
      },
    ],
  },

  theme: {
    palette: {
      void: '#000000',
      floor: '#050506',
      wall: '#0A0A0C',
      accent: '#3A4A52',
      light: '#3A4A52',
      fog: '#000000',
      shadow: '#000000',
      hazard: '#5C2A2A',
      stain: '#070709',
      prop: '#0D0D10',
      water: '#0A1014',
    },
    terrain: {
      // The same painter as Level 0. That it reads as a completely different
      // place with nothing changed but the lighting is the proof the theme
      // abstraction is doing real work.
      painter: 'roomsAndCorridors',
      params: {
        roomScale: 115,
        wallThickness: 30,
        pattern: null,
        stainDensity: 0,
        doorFrequency: 0.5,
        lightSpacing: 0,
        openness: 0.12,
      },
    },
    lighting: {
      ambient: 0.02,
      // Effectively opaque. Everything outside the reveal radius is black.
      fogOpacity: 0.995,
      revealMode: 'hard',
      // Almost no memory: you do not build a mental map of a place you cannot see.
      exploredPunch: 0.05,
      // A wanderer's own faint, failing awareness of their surroundings — not a
      // torch, since torches do not work. Small and very unstable.
      wandererLight: { radius: 58, color: '#3A4A52', instability: 0.55 },
      fixtures: 'none',
      modulators: [{ kind: 'vignette', strength: 0.98, softness: 0.25 }],
    },
    passes: [
      { kind: 'grain', strength: 0.34 },
      { kind: 'scanlines', strength: 0.02 },
    ],
    // You do not get a map of the dark.
    minimap: 'signalLost',
  },
};

export default level;
