/**
 * Bases, colonies, camps and clinics.
 *
 * Two things make these mechanically real rather than decorative:
 *
 *   - `lingerAffinity` is the "people linger at camps" requirement. A high value
 *     holds a wanderer for sim days, which is why the roster does not simply
 *     march everyone downward at a uniform rate.
 *   - `intel` doubles exit-search rate on the level, so reaching a base is a
 *     visible, consequential win rather than a flavour note.
 *
 * HOSTILE OUTPOSTS look identical to safe ones on the map, and that is on
 * purpose — it is what the canon describes. Scylla Colony is documented as
 * kidnapping and torturing wanderers; the Cerberus facility uses lethal force at
 * the slightest provocation; Amor Incrementum on Level 4 is openly hostile; Fort
 * Surrender's population is rumoured to be. Flagging them visually would remove
 * the thing that makes them interesting.
 *
 * Attribution for each is the level page it is described on.
 */
import type { OutpostDef, Source } from '../schema';

const src = (slug: string, title: string, authors: string[]): Source => ({
  wiki: 'backrooms-wiki-wikidot',
  url: `http://backrooms-wiki.wikidot.com/${slug}`,
  title,
  authors,
  license: 'CC-BY-SA-3.0',
  retrieved: '2026-07-29',
  loreOriginal: true,
  alternateUrls: [],
});

const L1 = src('level-1', 'Level 1 - "Habitable Zone"', ['Praetor3005', 'DivineAtlas']);
const L2 = src('level-2', 'Level 2 - "Abandoned Utility Halls"', [
  'u/M654z',
  '1000dumplings',
  'Boring Talking X_X',
  'Greggita Mahayfaio',
]);
const L3 = src('level-3', 'Level 3 - "Electrical Station"', ['u/M654z', 'Natedagreat563']);
const L4 = src('level-4', 'Level 4 - "Abandoned Office"', ['u/M654z']);
const L5 = src('level-5', 'Level 5 - "Terror Hotel"', ['Discord13', 'Stretchsterz', 'ratscrapz']);
const L6 = src('level-6', 'Level 6 - "Lights Out"', [
  'Bart0nius',
  '1000dumplings',
  'Abe Venrick',
  'u/ThePizzaEater1000',
  'u/Mileisbored',
]);
const L7 = src('level-7', 'Level 7 - "Thalassophobia"', ['Bart0nius', 'u/M654z']);
const L8 = src('level-8', 'Level 8 - "Cave Systems"', [
  'C-Graph',
  'kai4C',
  'Bart0nius',
  'u/avolded',
  'Stretchsterz',
]);

export const OUTPOST_DEFS: readonly OutpostDef[] = [
  // --- Level 1 -----------------------------------------------------------
  {
    id: 'base-alpha',
    name: 'Base Alpha',
    levelId: '1',
    faction: 'meg',
    population: 400,
    hostile: false,
    services: ['heal', 'resupply', 'rest', 'intel', 'recruit'],
    lingerAffinity: 0.62,
    source: L1,
    lore: {
      summary:
        'The M.E.G. front door. New arrivals are found, fed, told which sounds to run from, and offered a place on a volunteer squad. For most people it is the first moment down here that anything has been organised on their behalf, and a lot of them do not leave in a hurry.',
      sensory: ['Strip lights, a duty roster, someone shouting a name'],
      flavour: ['They gave me a bottle and a map and asked my name.'],
    },
  },
  {
    id: 'traders-keep',
    name: "Trader's Keep",
    levelId: '1',
    faction: 'bntg',
    population: 300,
    hostile: false,
    services: ['trade', 'resupply', 'rest'],
    lingerAffinity: 0.55,
    source: L1,
    lore: {
      summary:
        'A warehouse district turned market, run on the principle that commerce outlasts everything else down here. Anything that can be bartered for is on a shelf somewhere, and the price is whatever you brought. Neutrality is enforced, politely and then otherwise.',
      sensory: ['Stacked crates, chalked prices, a queue that moves'],
      flavour: ['Traded the spare torch for three bottles. Fair, probably.'],
    },
  },
  {
    id: 'hippocrates-1',
    name: 'Hippocrates-1',
    levelId: '1',
    faction: 'ariane',
    population: 60,
    hostile: false,
    services: ['heal', 'rest'],
    lingerAffinity: 0.48,
    source: L1,
    lore: {
      summary:
        'A free clinic in the arched section, run by people who treat what walks in and argue about doctrine afterward. They will not ask what you did to get like this, and they will not charge you.',
      sensory: ['Clean light, a smell of alcohol, quiet voices'],
      flavour: ['Someone stitched it and did not ask questions.'],
    },
  },
  {
    id: 'cornucopia',
    name: 'Cornucopia',
    levelId: '1',
    faction: 'argos',
    population: 45,
    hostile: false,
    services: ['rest', 'intel'],
    lingerAffinity: 0.35,
    source: L1,
    lore: {
      summary:
        'An Eyes of Argos posting, watching who comes through and writing down names. Helpful if you are not one of the names, and the atmosphere makes it clear which category they have provisionally put you in.',
      sensory: ['Someone at a desk, not writing while you can see'],
      flavour: ['They asked where I had been. Twice, differently.'],
    },
  },
  {
    id: 'toms-diner',
    name: "Tom's Diner",
    levelId: '1',
    faction: 'independent',
    population: 12,
    hostile: false,
    services: ['rest', 'trade'],
    lingerAffinity: 0.7,
    source: L1,
    lore: {
      summary:
        'Somebody built a diner and it works. Hot food, a counter, other people talking about nothing in particular. It is the least useful outpost on the level by any practical measure and the hardest one to make yourself walk out of.',
      sensory: ['Fryer noise, mismatched stools, a radio playing something'],
      flavour: ['Stayed at the diner longer than I meant to. Again.'],
    },
  },

  // --- Level 2 -----------------------------------------------------------
  {
    id: 'the-survivors',
    name: 'The Survivors',
    levelId: '2',
    faction: 'independent',
    population: 29,
    hostile: false,
    services: ['rest', 'trade', 'intel'],
    lingerAffinity: 0.5,
    source: L2,
    lore: {
      summary:
        'What replaced the humanitarian group that the Hounds ended in 2013. They help people through the tunnels and they are markedly careful about it now. They also assist arrivals coming in from the Frontrooms, which is more than most groups attempt.',
      sensory: ['Lamps strung along a pipe run, a watch rota on the wall'],
      flavour: ['They walked me through the hot section. Would not take payment.'],
    },
  },
  {
    id: 'office-space-el3a',
    name: 'Office Space EL3A',
    levelId: '2',
    faction: 'bntg',
    population: 30,
    hostile: false,
    services: ['trade', 'resupply'],
    lingerAffinity: 0.4,
    source: L2,
    lore: {
      summary:
        'The B.N.T.G. presence in the utility halls, and the main occupant of the level since 2016. Business is done, trespassing is not tolerated, and the arrangement suits everyone who understands it.',
      sensory: ['Fluorescent office light in a place with no offices'],
      flavour: ['Bought water at a desk. Under a pipe. Fine.'],
    },
  },
  // --- Level 3 -----------------------------------------------------------
  {
    id: 'blue-salvation',
    name: 'Blue Salvation',
    levelId: '3',
    faction: 'jerry',
    population: 15,
    // Not documented as violent, but the page is explicit that interacting with
    // it should be avoided — which for a wanderer amounts to the same warning.
    hostile: true,
    services: [],
    lingerAffinity: 0.15,
    source: L3,
    lore: {
      summary:
        "A small enclave of Jerry's followers among the transformers. They are not open to trade or to visitors, and the recorded advice is not to attempt either. Whatever goes on inside is their business and the wiki is content to leave it that way.",
      sensory: ['Blue paint on a bulkhead door that does not open'],
      flavour: ['Knocked. Should not have knocked.'],
    },
  },
  {
    id: 'base-gamma',
    name: 'Base Gamma',
    levelId: '3',
    faction: 'meg',
    population: 2000,
    hostile: false,
    services: ['heal', 'resupply', 'rest', 'intel', 'recruit', 'trade'],
    // The single best place to be in the shallow levels, and it shows in the
    // affinity: people who reach Gamma frequently stop descending.
    lingerAffinity: 0.8,
    source: L3,
    lore: {
      summary:
        "The M.E.G.'s third-most-important base, fortified into the largest open chamber on a Class 4 level, and the origin of most of the supplies keeping the shallow levels alive. Security screening on the way in is thorough and nobody sensible complains about it. Inside, it is the closest thing to a city anyone has managed down here.",
      sensory: ['Generators, a real perimeter, thousands of people'],
      flavour: ['Slept eight hours behind a locked door. Wept a bit.'],
    },
  },
  {
    id: 'storage-unit',
    name: 'Storage Unit',
    levelId: '3',
    faction: 'bntg',
    population: 80,
    hostile: false,
    services: ['trade', 'resupply'],
    lingerAffinity: 0.42,
    source: L3,
    lore: {
      summary:
        'A B.N.T.G. warehouse operating in close partnership with Base Gamma, which is unusual for a group that makes a point of partnering with nobody. Practicality wins on a level like this.',
      sensory: ['Racking to the ceiling, a manifest, a bored guard'],
      flavour: ['Restocked. Paid too much. Did not argue.'],
    },
  },
  {
    id: 'scylla-colony',
    name: 'Scylla Colony',
    levelId: '3',
    faction: 'hostile',
    population: 70,
    // The page is unambiguous: kidnaps, interrogates and tortures wanderers.
    hostile: true,
    services: [],
    lingerAffinity: 0.1,
    source: L3,
    lore: {
      summary:
        'An Unbound Explorers Coalition settlement, and the reason people on Level 3 travel with an escort. It is documented as extremely hostile to visitors, up to and including kidnapping wanderers to interrogate them. It does not look like any of that from the outside.',
      sensory: ['Lit windows, an open gate, nobody visible'],
      flavour: ['There were lights on. I have not seen Reza since.'],
    },
  },

  // --- Level 4 -----------------------------------------------------------
  {
    id: 'base-omega',
    name: 'Base Omega',
    levelId: '4',
    faction: 'meg',
    population: 500,
    hostile: false,
    services: ['heal', 'resupply', 'rest', 'intel', 'recruit'],
    lingerAffinity: 0.68,
    source: L4,
    lore: {
      summary:
        'Heavily guarded, sitting on the safest level in the shallow Backrooms, next to the stairways down into the two worst. It is where expeditions stage, resupply, and quietly reconsider. A lot of people arrive here intending to continue and are still here months later.',
      sensory: ['Beige carpet, a checkpoint, kit laid out in rows'],
      flavour: ['Omega has water fountains. Actual fountains.'],
    },
  },
  {
    id: 'amor-incrementum-l4',
    name: 'Amor Incrementum',
    levelId: '4',
    faction: 'hostile',
    population: 10,
    // Level 4's page: "incredibly hostile and not normally up for trade."
    hostile: true,
    services: [],
    lingerAffinity: 0.1,
    source: L4,
    lore: {
      summary:
        'Ten people cultivating mould in an abandoned office and worshipping what grows. They are documented as incredibly hostile and not usually interested in trade, unless what you are offering is religious, in which case they become interested in a way that is not obviously better.',
      sensory: ['A conference room given over to something growing'],
      flavour: ['They were very pleased to see me. I left.'],
    },
  },
  {
    id: 'tbd',
    name: 'T.B.D.',
    levelId: '4',
    faction: 'independent',
    population: 6,
    hostile: false,
    services: ['trade'],
    lingerAffinity: 0.2,
    source: L4,
    lore: {
      summary:
        'Six people who have accumulated a great deal of office equipment for reasons they have not shared. They will ignore you completely unless you try to interact with them, at which point they would still prefer to ignore you.',
      sensory: ['Stacked monitors, none of them plugged into anything'],
      flavour: ['Said hello. They looked at the floor until I left.'],
    },
  },

  // --- Level 5 -----------------------------------------------------------
  {
    id: 'housekeeping',
    name: 'Housekeeping',
    levelId: '5',
    faction: 'meg',
    population: 40,
    hostile: false,
    services: ['heal', 'rest', 'intel'],
    lingerAffinity: 0.5,
    source: L5,
    lore: {
      summary:
        'A M.E.G. outpost in the hotel, studying what lives in it and escorting people through the boiler room, which is the part nobody should attempt alone. They keep a list of which numbered doors currently lead where, and the list changes.',
      sensory: ['A service corridor with a proper lock on it'],
      flavour: ['Housekeeping walked me through the boiler halls. Twelve minutes. Felt longer.'],
    },
  },
  {
    id: 'homely-hotel',
    name: 'Homely Hotel',
    levelId: '5',
    faction: 'independent',
    population: 55,
    hostile: false,
    services: ['rest', 'heal', 'trade'],
    // The hotel that runs itself as a hotel. Enormously hard to leave.
    lingerAffinity: 0.85,
    source: L5,
    lore: {
      summary:
        'Wanderers who decided that if they were going to be trapped in an infinite hotel they might as well run it properly. There is food, there is room service, there are clean sheets, and there is a persistent difficulty in remembering why you were going deeper.',
      sensory: ['A made bed, a menu, someone playing piano badly'],
      flavour: ['Third night at the Homely. Will move on tomorrow. Probably.'],
    },
  },
  {
    id: 'the-originals',
    name: 'The Originals',
    levelId: '5',
    faction: 'independent',
    population: 31,
    hostile: false,
    services: ['rest'],
    lingerAffinity: 0.25,
    source: L5,
    lore: {
      summary:
        'Thirty-one people who arrived between the fourteenth century and the 1940s and admit nobody who did not. They keep to themselves in a wing furnished to their liking, and they are not unkind so much as uninterested.',
      sensory: ['A drawing room, and conversation that stops when you enter'],
      flavour: ['They asked what year I came from and lost interest.'],
    },
  },

  // --- Level 6 -----------------------------------------------------------
  {
    id: 'quietest-room',
    name: "The World's Quietest Room",
    levelId: '6',
    faction: 'independent',
    population: 1,
    // Not violent. Still to be avoided, per the page.
    hostile: true,
    services: [],
    lingerAffinity: 0.05,
    source: L6,
    lore: {
      summary:
        'Rumoured rather than confirmed: one room, one occupant, and a light switch that has never been flipped. The occupant will ask you to flip it. The recorded advice is not to, and nobody has written down what happens if you do.',
      sensory: ['A voice, close, asking for one small favour'],
      flavour: ['He asked me to turn on the light. I kept walking.'],
    },
  },
  {
    id: 'the-mimicry',
    name: 'The Mimicry',
    levelId: '6',
    faction: 'hostile',
    population: 4,
    hostile: true,
    services: [],
    lingerAffinity: 0.05,
    source: L6,
    lore: {
      summary:
        'Four people, still people, who have adapted to a level where sight is worthless by learning to reproduce any sound they hear exactly. They are aware of what that makes them, and the guidance is to avoid them as far as possible. In total darkness a familiar voice is not evidence of anything.',
      sensory: ['Your own name, in a voice you trust, from the wrong direction'],
      flavour: ['Something down here has learned to sound like Mara.'],
    },
  },

  // --- Level 7 -----------------------------------------------------------
  {
    id: 'fort-surrender',
    name: 'Fort Surrender',
    levelId: '7',
    faction: 'hostile',
    population: 6,
    // Rumoured hostile, per the page. Also the only dry land for miles.
    hostile: true,
    services: [],
    lingerAffinity: 0.2,
    source: L7,
    lore: {
      summary:
        'Broken furniture lashed together with tar on the nearest island, housing a handful of people who are rumoured to worship the thing in the water and rumoured to be hostile to anyone who lands. It is also the only solid ground in sight, which is the entire problem.',
      sensory: ['Huts of tarred furniture, and lights left on'],
      flavour: ['Swam for the island. Reconsidered at fifty metres.'],
    },
  },

  // --- Level 8 -----------------------------------------------------------
  {
    id: 'hollow-nest',
    name: 'Hollow Nest',
    levelId: '8',
    faction: 'meg',
    population: 44,
    hostile: false,
    services: ['heal', 'resupply', 'rest', 'intel'],
    lingerAffinity: 0.55,
    source: L8,
    lore: {
      summary:
        'Established in 2016 by a group that used to call itself the Cave Raiders, and the reason the trunk route through the caves is signposted at all. They will resupply you, treat you, and tell you plainly which side passages have killed people.',
      sensory: ['Bolted lamps, a signpost, actual maps on a wall'],
      flavour: ['Hollow Nest marked my route in wax pencil. Following it exactly.'],
    },
  },
  {
    id: 'harmouth-society',
    name: 'Harmouth Speleological Society',
    levelId: '8',
    faction: 'independent',
    population: 100,
    hostile: false,
    services: ['rest', 'intel', 'trade'],
    lingerAffinity: 0.45,
    source: L8,
    lore: {
      summary:
        'A hundred cavers who were already good at this before they arrived, and who helped map the level properly. Their camps are the safest thing in the caves that is not a M.E.G. outpost.',
      sensory: ['Fixed ropes, numbered camps, competent people'],
      flavour: ['Camp 3. Rope up. They know what they are doing.'],
    },
  },
  {
    id: 'amor-incrementum-temple',
    name: 'Amor Incrementum Temple',
    levelId: '8',
    faction: 'independent',
    population: 25,
    // Notably NOT hostile here, unlike the same order on Level 4 — the page is
    // explicit that they offer aid provided their customs are respected.
    hostile: false,
    services: ['heal', 'rest'],
    lingerAffinity: 0.35,
    source: L8,
    lore: {
      summary:
        'A holy site in the fungal jungle, and a genuinely welcoming one: they offer shelter and aid, and are congenial as long as their customs are respected. It is the same order that will not let you near their operation on Level 4, which is worth thinking about.',
      sensory: ['Cut steps, tended growth, a bell somewhere'],
      flavour: ['They fed me and asked only that I not touch the moss.'],
    },
  },
  {
    id: 'extraction-facility-3',
    name: 'Resource Extraction Facility 3',
    levelId: '8',
    faction: 'hostile',
    population: 18,
    hostile: true,
    services: [],
    lingerAffinity: 0.12,
    source: L8,
    lore: {
      summary:
        'A B.N.T.G. facility that was abandoned and is now held by squatters described as antagonistic. The signage is still up and still says B.N.T.G., which has cost people who trusted it.',
      sensory: ['Trade-group livery, and nobody answering on the radio'],
      flavour: ['Sign said B.N.T.G. The people inside did not.'],
    },
  },
  {
    id: 'cerberus-facility',
    name: 'Cerberus Research Facility',
    levelId: '8',
    faction: 'hostile',
    population: 40,
    // The page: uses lethal force at the slightest provocation.
    hostile: true,
    services: [],
    lingerAffinity: 0.08,
    source: L8,
    lore: {
      summary:
        'Unfriendly, closed to visitors, and documented as using lethal force at the slightest provocation. What it researches is not recorded. Approaching it counts as provocation.',
      sensory: ['A lit doorway, a painted line, and no warning sign'],
      flavour: ['There is a line painted on the rock. Do not cross the line.'],
    },
  },
];
