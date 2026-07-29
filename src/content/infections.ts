/**
 * Staged transformations.
 *
 * These exist because in canon the worst outcomes are not deaths — they are
 * processes. A wanderer who takes a bad encounter but survives it can spend the
 * next sim hour visibly deteriorating in the roster while their friends try to
 * find them Almond Water, and that is a far better beat than an instant death.
 *
 * `reversibleUntilStage` is the load-bearing number: it creates a window in
 * which intervention is possible and a point past which watching is all anyone
 * can do.
 */
import type { InfectionDef } from './schema';

export const INFECTION_DEFS: readonly InfectionDef[] = [
  {
    id: 'crawler-fungus',
    name: 'Crawler Fungus',
    // Canon: five stages over roughly twelve minutes. Brutally fast, no cure.
    stageMinutes: 2.4,
    stages: 5,
    reversibleUntilStage: 0,
    cureItems: [],
    terminal: 'becomeEntity',
    becomesEntityId: 'crawlers',
    perStageEffects: [
      { op: 'drain', vital: 'health', amount: 0.14 },
      { op: 'drain', vital: 'sanity', amount: 0.2 },
    ],
    source: {
      wiki: 'backrooms-wiki-wikidot',
      url: 'http://backrooms-wiki.wikidot.com/entity-17',
      title: 'Entity 17 - "Crawlers"',
      authors: ['Unknown original author', 'Uberspective'],
      license: 'CC-BY-SA-3.0',
      retrieved: '2026-07-29',
      loreOriginal: true,
      alternateUrls: [],
    },
    lore: {
      summary:
        'Five stages, about twelve minutes end to end, and no documented cure at any point. It begins as white growth at the extremities and ends with the host severing themselves at the waist and moving on their hands. Nothing anyone carries will stop it.',
      sensory: ['White filaments under the skin of the wrist'],
      flavour: ['It is in my arm. Twelve minutes, they say.'],
    },
  },

  {
    id: 'wretched-cycle',
    name: 'The Wretched Cycle',
    // Slow enough that intervention is a real story: hours, not minutes.
    stageMinutes: 95,
    stages: 4,
    // Canon: food, water, sleep, Almond Water and Royal Rations stall it early;
    // Wall Masks reportedly reverse it. Past stage 3 it completes.
    reversibleUntilStage: 2,
    cureItems: ['almond-water', 'royal-rations', 'wall-mask'],
    terminal: 'becomeEntity',
    becomesEntityId: 'wretches',
    perStageEffects: [
      { op: 'drain', vital: 'health', amount: 0.12 },
      { op: 'drain', vital: 'sanity', amount: 0.18 },
    ],
    source: {
      wiki: 'backrooms-wiki-wikidot',
      url: 'http://backrooms-wiki.wikidot.com/entity-15',
      title: 'Entity 15 - "Wretches"',
      authors: ['Stretchsterz', 'etoisle'],
      license: 'CC-BY-SA-3.0',
      retrieved: '2026-07-29',
      loreOriginal: true,
      alternateUrls: [],
    },
    lore: {
      summary:
        'Deprivation starts it and neglect finishes it: itching first, then a personality that is not quite theirs, then the tissue begins to give and the pustules open. Food, water, rest and Almond Water will stall the early stages, and a Wall Mask is said to turn it back. After the third stage nothing does.',
      sensory: ['Skin gone dry and reddish, and a persistent scratching'],
      flavour: ['He has stopped scratching. That is worse.'],
    },
  },

  {
    id: 'partygoer-contact',
    name: 'Partygoer Contact',
    stageMinutes: 22,
    stages: 3,
    // Canon: severing the arms stops it, and fire is the answer to the thing
    // holding them. Otherwise irreversible, and death is the better outcome.
    reversibleUntilStage: 1,
    cureItems: ['firesalt'],
    terminal: 'becomeEntity',
    becomesEntityId: 'partygoers',
    perStageEffects: [
      { op: 'drain', vital: 'health', amount: 0.2 },
      { op: 'drain', vital: 'sanity', amount: 0.3 },
    ],
    source: {
      wiki: 'backrooms-wiki-wikidot',
      url: 'http://backrooms-wiki.wikidot.com/entity-67',
      title: 'Entity 67 - "Partygoers =)"',
      authors: ['Robert Goerman', 'MC_Crafter_24_7'],
      license: 'CC-BY-SA-3.0',
      retrieved: '2026-07-29',
      loreOriginal: true,
      alternateUrls: [],
    },
    lore: {
      summary:
        'What the mouthed limbs start. It is irreversible once it has taken hold, it does not end in death, and the consciousness that comes out the other side is merged with the others. Cutting the arms off early is the only intervention on record, and it has to happen immediately.',
      sensory: ['A ring of small punctures, and warmth spreading from it'],
      flavour: ['Do not let it finish. Please.'],
    },
  },
];
