/**
 * Uncharted levels — the levels canon exits point at that we have not authored.
 *
 * An exit must never point at nothing. Dropping these edges would flatten the
 * canon graph into a ladder and lose what makes the descent feel real: Level 1's
 * marked doors really do lead to Level 998, Level 5's elevator really does dump
 * you back at Level 3, and Level 8's ceiling vents really do drop you back to
 * Level 2 after all that work.
 *
 * So each target gets a stub whose behaviour is DATA. A wanderer who takes one
 * of these exits goes off-map, and the roster shows them under UNCHARTED with a
 * live "no contact for 3h 12m" counter and a working link to the real wiki entry.
 * A viewer can read about a level the sim cannot render yet, which is exactly the
 * "people can learn from it" intent — the limitation becomes a feature.
 *
 * EDITORIAL NOTE ON COVERAGE. Canon documents far more exits than are listed in
 * the authored levels here: Level 2 alone has some twenty-three. Every one of
 * those would mean a stub, and a roster that vanishes into unmapped space faster
 * than it descends. So the authored levels carry every exit the wiki describes as
 * common or primary, plus a handful of the rare ones for texture. The graph keeps
 * its true shape; it is not exhaustive, and this comment is the honest record of
 * that choice.
 *
 * AUTHORING ONE LATER: replace the stub with a full level file, delete its
 * `uncharted` block, set `status: 'authored'`. The engine's single `status`
 * branch stops firing for that id. No engine change, no migration.
 */
import type { Level, UnchartedPolicy } from '../schema';
import { STUB_THEME } from './stub-theme';

interface StubSpec {
  id: string;
  /** Wiki slug, when it differs from `level-<id>`. */
  slug?: string;
  /**
   * Some levels are referenced by canon without having a page of their own — Level
   * 9.1 is named as a destination on Level 9's entry, and Level 880 appears on Level
   * 7's as an unproven rumour. Linking a viewer to a 404 would be worse than useless,
   * so those cite the page that mentions them instead, with `citedVia` naming it.
   * `npm run verify:sources` is what caught these.
   */
  citesSlug?: string;
  citedVia?: { title: string; authors: string[] };
  sortKey: number | null;
  parentId?: string;
  /** Original one-line note on how a wanderer ends up here. */
  note: string;
  policy?: UnchartedPolicy['policy'];
  /** Where they turn up if they make it back. Level 1 is the great connector. */
  back?: Array<{ to: string; weight: number }>;
  /** Probability they are never heard from again. */
  lost?: number;
  /** Sim-minute dwell window. Deeper, stranger levels hold people longer. */
  dwell?: [number, number];
}

const SHALLOW = [
  { to: '1', weight: 3 },
  { to: '2', weight: 1 },
];

const SPECS: readonly StubSpec[] = [
  // --- Sub-levels, reached by specific accidents --------------------------
  {
    id: '2.1',
    slug: 'level-2-1',
    sortKey: 2.1,
    parentId: '2',
    note: 'Reached by noclipping in the hottest machinery zones of Level 2.',
    // Canon documents one entrance and no exits. A real dead end, which the
    // validator must permit rather than flag as an authoring mistake.
    policy: 'deadend',
    lost: 1,
    dwell: [60, 600],
  },
  {
    id: '6.1',
    slug: 'level-6-1',
    sortKey: 6.1,
    parentId: '6',
    note: 'Entered by tripping over an unseen wire in the dark of Level 6.',
    back: [
      { to: '6', weight: 2 },
      { to: '1', weight: 1 },
    ],
    lost: 0.35,
    dwell: [90, 900],
  },
  {
    id: '9.1',
    // No dedicated page on the wiki. Named as a destination on Level 9's entry.
    citesSlug: 'level-9',
    citedVia: { title: 'Level 9 - "The Suburbs"', authors: ['u/Bart0nius', 'Stretchsterz'] },
    sortKey: 9.1,
    parentId: '9',
    note: 'Past the walkways at the edge of the grass fields on Level 9.',
    back: [
      { to: '9', weight: 3 },
      { to: '10', weight: 1 },
    ],
    lost: 0.2,
    dwell: [60, 600],
  },

  // --- Behind Level 1's marked doors and wall noclips ---------------------
  {
    id: '19',
    sortKey: 19,
    note: 'Through one of the marked doors on Level 1.',
    back: SHALLOW,
    lost: 0.2,
  },
  {
    id: '22',
    sortKey: 22,
    note: 'Through one of the marked doors on Level 1.',
    back: SHALLOW,
    lost: 0.2,
  },
  {
    id: '128',
    sortKey: 128,
    note: 'Reached by an unpredictable wall noclip on Level 1.',
    back: SHALLOW,
    lost: 0.28,
  },
  {
    id: '154',
    sortKey: 154,
    note: 'Through one of the marked doors on Level 1.',
    back: SHALLOW,
    lost: 0.24,
  },
  {
    id: '218',
    sortKey: 218,
    note: 'Through one of the marked doors on Level 1.',
    back: SHALLOW,
    lost: 0.24,
  },
  {
    id: '305',
    sortKey: 305,
    note: 'Reached by a wall noclip on Level 1.',
    back: SHALLOW,
    lost: 0.3,
  },
  {
    id: '389',
    sortKey: 389,
    note: 'Reached from Level 1 by door or by noclip.',
    back: SHALLOW,
    lost: 0.26,
  },
  {
    id: '817',
    sortKey: 817,
    note: 'Reached by a wall noclip on Level 1.',
    back: SHALLOW,
    lost: 0.32,
    dwell: [150, 1440],
  },
  {
    id: '998',
    sortKey: 998,
    note: "Through Level 1's marked doors, and Level 2's elevator-like doors.",
    back: SHALLOW,
    lost: 0.34,
    dwell: [180, 1440],
  },

  // --- Off Level 2's very many doors -------------------------------------
  {
    id: '31',
    sortKey: 31,
    note: 'Behind the plywood doors on Level 2.',
    back: [
      { to: '2', weight: 3 },
      { to: '1', weight: 1 },
    ],
    lost: 0.24,
  },
  {
    id: '70',
    sortKey: 70,
    note: 'Through the oversized door on Level 2 with "70" engraved on it.',
    back: [
      { to: '2', weight: 3 },
      { to: '1', weight: 1 },
    ],
    lost: 0.26,
  },
  {
    id: '127',
    sortKey: 127,
    note: 'Behind the plywood doors on Level 2.',
    back: [
      { to: '2', weight: 3 },
      { to: '1', weight: 1 },
    ],
    lost: 0.26,
  },
  {
    id: '141',
    sortKey: 141,
    note: 'Behind a metal door on Level 2.',
    back: [
      { to: '2', weight: 3 },
      { to: '1', weight: 1 },
    ],
    lost: 0.26,
  },
  {
    id: '283',
    sortKey: 283,
    note: "Through Level 2's rainbow-painted door, and via the tube structures on Level 9.",
    back: [
      { to: '2', weight: 2 },
      { to: '9', weight: 1 },
    ],
    lost: 0.22,
  },

  // --- Off the deeper spine ----------------------------------------------
  // Level 11 is where a completed descent goes: reaching Level 10 is the goal,
  // and 11 is the door out of the simulation. High lost-chance by design.
  {
    id: '11',
    sortKey: 11,
    note: "Down every road out of Level 10, along Level 9's arrow signs, and through a door in Base Gamma.",
    back: [{ to: '1', weight: 1 }],
    lost: 0.5,
    dwell: [240, 2880],
  },
  {
    id: '69',
    sortKey: 69,
    note: 'Through the room with a car on Level 3, and through a floor collapse on Level 8.',
    back: [
      { to: '8', weight: 2 },
      { to: '1', weight: 1 },
    ],
    lost: 0.36,
  },
  {
    id: '71',
    sortKey: 71,
    note: 'Down the rare basement stairs on Level 4.',
    back: [
      { to: '4', weight: 3 },
      { to: '5', weight: 1 },
    ],
    lost: 0.2,
    dwell: [90, 900],
  },

  // --- Behind Level 5's doors --------------------------------------------
  {
    id: '40',
    sortKey: 40,
    note: "Through the arcade cabinet in Level 5's boiler room.",
    back: [
      { to: '5', weight: 3 },
      { to: '1', weight: 1 },
    ],
    lost: 0.24,
  },
  {
    id: '63',
    sortKey: 63,
    note: 'Through the open door on Level 5 with forest beyond it.',
    back: [
      { to: '5', weight: 3 },
      { to: '1', weight: 1 },
    ],
    lost: 0.22,
  },
  {
    id: '78',
    sortKey: 78,
    note: "Through the airlock-like door off Level 5's boiler room.",
    back: [
      { to: '5', weight: 3 },
      { to: '1', weight: 1 },
    ],
    lost: 0.28,
  },
  {
    id: '84',
    sortKey: 84,
    note: 'Through the large wooden gate rarely found in the Beverly Room on Level 5.',
    back: [
      { to: '5', weight: 3 },
      { to: '1', weight: 1 },
    ],
    lost: 0.3,
  },
  {
    id: '98',
    sortKey: 98,
    note: "Through the metal door in Level 5's main hall.",
    back: [
      { to: '5', weight: 3 },
      { to: '1', weight: 1 },
    ],
    lost: 0.24,
  },
  {
    id: '171',
    sortKey: 171,
    note: 'Through the hotel wing on Level 5 secured by the M.E.G.',
    back: [
      { to: '5', weight: 3 },
      { to: '1', weight: 1 },
    ],
    lost: 0.18,
  },
  {
    id: '427',
    sortKey: 427,
    note: 'Through the door on Level 5 that appears when the flickering lights fall into sync.',
    back: [
      { to: '5', weight: 2 },
      { to: '1', weight: 1 },
    ],
    lost: 0.3,
  },

  // --- Off Level 6 and Level 7 ------------------------------------------
  {
    id: '129',
    sortKey: 129,
    note: 'Behind the rare, extremely cold metal door on Level 6.',
    back: [
      { to: '6', weight: 1 },
      { to: '1', weight: 2 },
    ],
    lost: 0.3,
  },
  {
    id: '83',
    sortKey: 83,
    note: "Where Level 7's Abyss deposits those who lose consciousness in it.",
    back: [
      { to: '1', weight: 2 },
      { to: '7', weight: 1 },
    ],
    lost: 0.4,
    dwell: [60, 720],
  },
  // No entry of its own; recorded on Level 7's page as an unproven rumour.
  {
    id: '880',
    citesSlug: 'level-7',
    citedVia: { title: 'Level 7 - "Thalassophobia"', authors: ['Bart0nius', 'u/M654z'] },
    sortKey: 880,
    note: 'Rumoured to lie far west of the entrance room on Level 7. Unproven.',
    back: [
      { to: '7', weight: 1 },
      { to: '1', weight: 1 },
    ],
    lost: 0.45,
    dwell: [180, 1800],
  },

  // --- Off Level 8's caves ----------------------------------------------
  {
    id: '41',
    sortKey: 41,
    note: 'Surfaced through one of the tar pits on Level 8.',
    back: [
      { to: '8', weight: 2 },
      { to: '1', weight: 1 },
    ],
    lost: 0.34,
  },
  {
    id: '75',
    sortKey: 75,
    note: 'Along the rare silvery-coated passageways on Level 8.',
    back: [
      { to: '8', weight: 2 },
      { to: '1', weight: 1 },
    ],
    lost: 0.32,
  },
  {
    id: '91',
    sortKey: 91,
    note: 'Surfaced through one of the tar pits on Level 8.',
    back: [
      { to: '8', weight: 2 },
      { to: '1', weight: 1 },
    ],
    lost: 0.34,
  },
  {
    id: '93',
    sortKey: 93,
    note: 'Reached by noclipping through the cave walls of Level 8.',
    back: [
      { to: '8', weight: 2 },
      { to: '1', weight: 1 },
    ],
    lost: 0.34,
  },
  {
    id: '203',
    sortKey: 203,
    note: 'Behind the door near Harmouth Camp 4 on Level 8. Documented as having no exit of its own.',
    policy: 'deadend',
    lost: 1,
    dwell: [120, 1200],
  },
  {
    id: '205',
    sortKey: 205,
    note: "Reached by deliberately noclipping through Level 8's ceiling.",
    back: [
      { to: '8', weight: 2 },
      { to: '1', weight: 1 },
    ],
    lost: 0.32,
  },

  // --- Off Level 9's streets --------------------------------------------
  {
    id: '36',
    sortKey: 36,
    note: 'Through the airport on Level 9.',
    back: [
      { to: '9', weight: 2 },
      { to: '1', weight: 1 },
    ],
    lost: 0.26,
  },
  {
    id: '53',
    sortKey: 53,
    note: 'By entering one of the houses on Level 9 and being taken by it.',
    back: [
      { to: '9', weight: 2 },
      { to: '1', weight: 1 },
    ],
    lost: 0.3,
  },
  {
    id: '60',
    sortKey: 60,
    note: 'By noclipping through the street surface on Level 9.',
    back: [
      { to: '9', weight: 3 },
      { to: '1', weight: 1 },
    ],
    lost: 0.26,
  },
  {
    id: '113',
    sortKey: 113,
    note: 'By following the powerlines on Level 9 far enough.',
    back: [
      { to: '9', weight: 2 },
      { to: '1', weight: 1 },
    ],
    lost: 0.28,
  },

  // --- Off Level 10's fields -------------------------------------------
  {
    id: '184',
    sortKey: 184,
    note: 'By walking into a patch of canola among the wheat on Level 10.',
    back: [
      { to: '10', weight: 3 },
      { to: '11', weight: 1 },
    ],
    lost: 0.2,
    dwell: [90, 900],
  },
];

function stubLevel(spec: StubSpec): Level {
  const slug = spec.citesSlug ?? spec.slug ?? `level-${spec.id}`;
  const policy = spec.policy ?? 'transit';
  const back = policy === 'deadend' ? [] : (spec.back ?? SHALLOW);
  const [minDwell, maxDwell] = spec.dwell ?? [120, 1440];

  return {
    id: spec.id,
    displayNumber: spec.id,
    name: 'Uncharted',
    aliases: [],
    status: 'stub',
    sortKey: spec.sortKey,
    parentId: spec.parentId ?? null,
    survivalClass: 'unknown',
    source: {
      wiki: 'backrooms-wiki-wikidot',
      url: `http://backrooms-wiki.wikidot.com/${slug}`,
      title: spec.citedVia?.title ?? `Level ${spec.id}`,
      // Honest placeholder. This level has not been authored here, so we have
      // not read its page and cannot name its authors. The validator rejects the
      // literal string "TODO" so that an unauthored stub can never be dressed up
      // as researched; "see source page" says what is actually true.
      authors: spec.citedVia?.authors ?? ['see source page'],
      license: 'CC-BY-SA-3.0',
      retrieved: '2026-07-29',
      loreOriginal: true,
      alternateUrls: [],
    },
    lore: {
      summary:
        `Not charted by this archive. ${spec.note} Wanderers who go this way pass out of ` +
        'contact. Some find their way back to a mapped level; some do not. ' +
        (spec.citedVia === undefined
          ? 'The wiki entry for this level is linked above and is worth reading.'
          : 'This level has no entry of its own; the link above goes to the page that records it.'),
      sensory: [],
      flavour: [],
    },
    sim: {
      exitDifficulty: 1,
      traversalSpeed: 900,
      attrition: 1,
      dread: 1,
      entities: [],
      phenomena: [],
      outposts: [],
      items: [],
      // Never traversed — the uncharted policy governs what happens here — but
      // the schema requires an exit, and pointing back at the shallow levels is
      // an accurate description of where these people turn up when they do.
      exits: [
        {
          to: back[0]?.to ?? '1',
          kind: 'noclip',
          rarity: 1,
          label: 'a way back to somewhere mapped',
          lethalChance: 0,
          lethalCause: 'lost in transit',
          regressive: true,
        },
      ],
    },
    theme: STUB_THEME,
    uncharted: {
      policy,
      minDwellMinutes: minDwell,
      maxDwellMinutes: maxDwell,
      resurfaceTo: back,
      lostChance: spec.lost ?? 0.25,
    },
  };
}

export const STUB_LEVELS: readonly Level[] = SPECS.map(stubLevel);
