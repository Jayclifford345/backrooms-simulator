/**
 * Objects a wanderer can find and use.
 *
 * All attribution verified against the Wikidot object pages. Summaries are
 * original writing.
 *
 * Two of these are deliberately double-edged, because canon makes them so and
 * because a purely beneficial loot table would drain the tension out of
 * scavenging:
 *
 *   - Wall Masks intimidate Clumps, and also compel the wearer toward violence.
 *   - Liquid Pain is visually indistinguishable from Almond Water and kills you.
 *     A wanderer picking up "a bottle" is taking a real risk, which is exactly
 *     the canon reading.
 */
import type { ItemDef } from '../schema';

export const ITEM_DEFS: readonly ItemDef[] = [
  {
    id: 'almond-water',
    name: 'Almond Water',
    kind: 'consumable',
    // The universal currency and the universal meal. One bottle is roughly a
    // full day's respite, and it steadies the nerves enough to matter in a
    // composure check.
    effects: [
      { op: 'restore', vital: 'hydration', amount: 0.6 },
      { op: 'restore', vital: 'sanity', amount: 0.22 },
      { op: 'restore', vital: 'stamina', amount: 0.15 },
    ],
    maxStack: 4,
    durabilitySimHours: null,
    source: {
      wiki: 'backrooms-wiki-wikidot',
      url: 'http://backrooms-wiki.wikidot.com/object-1',
      title: 'Object 1 - "Almond Water"',
      authors: ['1000dumplings', 'TheAntarctic', 'Natedagreat563', 'Poliacci'],
      license: 'CC-BY-SA-3.0',
      retrieved: '2026-07-29',
      loreOriginal: true,
      alternateUrls: [],
    },
    lore: {
      summary:
        'Metal thermoses of clear, faintly nutty liquid, found abandoned in corners and supply closets across every shallow level. A single bottle is food and water both, and it is the closest thing the Backrooms has to a currency. Half-finished bottles spoil in ways that are worth being careful about, and on some levels the contents are outright poisonous unless boiled first.',
      sensory: ['Cold metal, faint almond, no brand markings'],
      flavour: ['Found a bottle. Sealed. Small mercies.'],
    },
  },

  {
    id: 'firesalt',
    name: 'Firesalt',
    kind: 'weapon',
    // Canon: crystalline, explosive on impact, and dissolving it in water yields
    // pyroil. That makes it the one reliable answer to Partygoers and Wranglers,
    // both of which burn.
    effects: [],
    maxStack: 3,
    durabilitySimHours: null,
    source: {
      wiki: 'backrooms-wiki-wikidot',
      url: 'http://backrooms-wiki.wikidot.com/object-15',
      title: 'Object 15 - "Firesalt"',
      authors: ['Will Anomaler'],
      license: 'CC-BY-SA-3.0',
      retrieved: '2026-07-29',
      loreOriginal: true,
      alternateUrls: [],
    },
    lore: {
      summary:
        'Volatile crystal that grows in the shallow levels and detonates when struck. Pressed into ingots it is roughly as serious as dynamite; dissolved in water it yields a flammable oil useful for heating, sterilising, and setting things on fire that need to be on fire. Carrying it is a considered decision.',
      sensory: ['Dry crystalline rattle, a smell like struck flint'],
      flavour: ['Two ingots left. Saving them for something with a face.'],
    },
  },

  {
    id: 'smiler-repellent',
    name: 'Smiler Repellent',
    kind: 'repellent',
    effects: [],
    maxStack: 2,
    durabilitySimHours: null,
    source: {
      wiki: 'backrooms-wiki-wikidot',
      url: 'http://backrooms-wiki.wikidot.com/object-3',
      title: 'Object 3 - "Smiler Repellent"',
      // This page carries its credit in the citation footer rather than in the
      // usual "the original author of this entry is..." sentence.
      authors: ['yoyoflux'],
      license: 'CC-BY-SA-3.0',
      retrieved: '2026-07-29',
      loreOriginal: true,
      alternateUrls: [],
    },
    lore: {
      summary:
        'A liquid that drives Smilers off and, on direct contact, appears to remove them permanently. A small quantity clears a wide radius. Every known sample has since gone missing and nobody has managed to make more, so a bottle in a pack is either a relic or a very good story.',
      sensory: ['Unlabelled bottle, contents that do not quite settle'],
      flavour: ['Still have the bottle. Have not needed it. Good.'],
    },
  },

  {
    id: 'deathmoth-repellent',
    name: 'Deathmoth Repellent',
    kind: 'repellent',
    effects: [],
    maxStack: 2,
    durabilitySimHours: null,
    source: {
      wiki: 'backrooms-wiki-wikidot',
      url: 'http://backrooms-wiki.wikidot.com/entity-4',
      title: 'Entity 4 - "Deathmoths"',
      authors: ['DrAkimoto', 'Kekcroc'],
      license: 'CC-BY-SA-3.0',
      retrieved: '2026-07-29',
      loreOriginal: true,
      alternateUrls: [],
    },
    lore: {
      summary:
        'Named in passing on the Deathmoth entry and never properly documented, which is about as much as anyone can tell you. It is carried by people who expect to be near a hive and would rather not test the alternative, and it is cited here from the entity page because no dedicated entry exists.',
      sensory: ['Acrid, oily, best kept sealed'],
      flavour: ['Doused the pack. Smells worse than the moths.'],
    },
  },

  {
    id: 'clumpshot',
    name: 'Clumpshot',
    kind: 'weapon',
    effects: [],
    maxStack: 2,
    durabilitySimHours: null,
    source: {
      wiki: 'backrooms-wiki-wikidot',
      url: 'http://backrooms-wiki.wikidot.com/object-23',
      title: 'Object 23 - "Clumpshot"',
      // As with Object 3, the credit here appears only in the citation footer.
      authors: ['Solomon Sam'],
      license: 'CC-BY-SA-3.0',
      retrieved: '2026-07-29',
      loreOriginal: true,
      alternateUrls: [],
    },
    lore: {
      summary:
        'Shotgun ammunition built for one job: get inside a Clump and then go off. Sold in packs at the larger commercial outposts, which tells you how routine the problem has become. Useless without something to fire it from.',
      sensory: ['Heavier shells than they look, waxed paper wadding'],
      flavour: ['One shell left in the tube.'],
    },
  },

  {
    id: 'royal-rations',
    name: 'Royal Rations',
    kind: 'consumable',
    // Canon is explicit that this is euphoric AND addictive, driving theft and
    // violence. So: excellent restoration, at a real cost to composure.
    effects: [
      { op: 'restore', vital: 'hydration', amount: 0.85 },
      { op: 'restore', vital: 'stamina', amount: 0.7 },
      { op: 'restore', vital: 'health', amount: 0.3 },
      { op: 'drain', vital: 'sanity', amount: 0.12 },
    ],
    maxStack: 2,
    durabilitySimHours: null,
    source: {
      wiki: 'backrooms-wiki-wikidot',
      url: 'http://backrooms-wiki.wikidot.com/object-16',
      title: 'Object 16 - "Royal Rations"',
      authors: ['Sariastuff'],
      license: 'CC-BY-SA-3.0',
      retrieved: '2026-07-29',
      loreOriginal: true,
      alternateUrls: [],
    },
    lore: {
      summary:
        'A gelatinous luxury that ends hunger completely and feels extraordinary doing it. It is also fiercely habit-forming: people who have had it stop being satisfied by ordinary food, become fixated on getting more, and have been known to hurt each other over a portion. Mostly it circulates as a trade good rather than a meal.',
      sensory: ['Translucent, sweet, unnervingly warm'],
      flavour: ['Ate a corner of it. Thinking about the rest.'],
    },
  },

  {
    id: 'liquid-pain',
    name: 'Liquid Pain',
    kind: 'consumable',
    // The trap item. Identical to Almond Water on sight; the effects fire when
    // a thirsty wanderer drinks what they believe is a safe bottle.
    effects: [
      { op: 'drain', vital: 'health', amount: 0.75 },
      { op: 'drain', vital: 'sanity', amount: 0.35 },
    ],
    maxStack: 1,
    durabilitySimHours: null,
    source: {
      wiki: 'backrooms-wiki-wikidot',
      url: 'http://backrooms-wiki.wikidot.com/object-48',
      title: 'Object 48 - "Liquid Pain"',
      authors: ['ShadowOfTheProphet', 'r a t i f', 'ReyDay'],
      license: 'CC-BY-SA-3.0',
      retrieved: '2026-07-29',
      loreOriginal: true,
      alternateUrls: [],
    },
    lore: {
      summary:
        'Indistinguishable from Almond Water until you have swallowed some. It burns through the digestive tract like acid, carries a cyanide-like toxicity, and kills over a few hours. It turns up in bottles whose seals have failed, which is the only warning anyone gets and not much of one.',
      sensory: ['A faint red cast, visible only against a light'],
      flavour: ['Something is wrong with this bottle.'],
    },
  },

  {
    id: 'wall-mask',
    name: 'Wall Mask',
    kind: 'equipment',
    // Double-edged by canon: it cows Clumps and reportedly reverses an early
    // Wretch transformation, and it also pushes the wearer toward violence.
    effects: [{ op: 'drain', vital: 'sanity', amount: 0.18 }],
    maxStack: 1,
    durabilitySimHours: null,
    source: {
      wiki: 'backrooms-wiki-wikidot',
      url: 'http://backrooms-wiki.wikidot.com/object-24',
      title: 'Object 24 - "Wall Masks"',
      authors: ['1000dumplings', 'TrailmixNCocoa'],
      license: 'CC-BY-SA-3.0',
      retrieved: '2026-07-29',
      loreOriginal: true,
      alternateUrls: [],
    },
    lore: {
      summary:
        'Theatrical masks bolted to walls in the shallow levels, and loose ones that should be left alone. Wearing one reliably makes Clumps back away and is said to arrest an early transformation, which is why anyone risks it — the risk being that the mask works on you too, narrowing what you want down toward violence and then not letting go easily.',
      sensory: ['Lacquered wood, bolted at the temples, warm to touch'],
      flavour: ['Took the mask off. Took a while.'],
    },
  },

  {
    id: 'flashlight',
    name: 'Flashlight',
    kind: 'equipment',
    effects: [],
    maxStack: 1,
    // A dying battery in the dark is a drama beat the sim gets for free.
    durabilitySimHours: 34,
    // NOT a catalogued Object — a torch is ordinary equipment, and there is no
    // `object-N` page for one. `npm run verify:sources` caught an invented slug here.
    // Level 6's entry is the honest citation: it is where the load-bearing fact lives,
    // that no light source functions there at all.
    source: {
      wiki: 'backrooms-wiki-wikidot',
      url: 'http://backrooms-wiki.wikidot.com/level-6',
      title: 'Level 6 - "Lights Out"',
      authors: [
        'Bart0nius',
        '1000dumplings',
        'Abe Venrick',
        'u/ThePizzaEater1000',
        'u/Mileisbored',
      ],
      license: 'CC-BY-SA-3.0',
      retrieved: '2026-07-29',
      loreOriginal: true,
      alternateUrls: [],
    },
    lore: {
      summary:
        'Standard survival kit, and worth more than its weight anywhere the fixtures have failed. Batteries do not last, spares are rarer than the torches themselves, and on at least one level no light source works at all — a fact people generally learn after they have staked their route on one.',
      sensory: ['A cone of ordinary light, and the edge of it'],
      flavour: ['Beam is going brown. Rationing it.'],
    },
  },

  {
    id: 'sunflower-seeds',
    name: 'Sunflower Seeds',
    kind: 'consumable',
    effects: [],
    maxStack: 4,
    durabilitySimHours: null,
    source: {
      wiki: 'backrooms-wiki-wikidot',
      url: 'http://backrooms-wiki.wikidot.com/entity-7',
      title: 'Entity 7 - "Jerry"',
      authors: ['Gamersunite81', '1000dumplings'],
      license: 'CC-BY-SA-3.0',
      retrieved: '2026-07-29',
      loreOriginal: true,
      alternateUrls: [],
    },
    lore: {
      summary:
        'An ordinary handful of seeds that happens to be the documented answer to one very specific problem. Offered slowly, they will tame the parrot rather than letting the encounter go where it otherwise goes. People who know about this carry some.',
      sensory: ['A paper twist of seeds, kept dry'],
      flavour: ['Held out the seeds. It considered them.'],
    },
  },
];
