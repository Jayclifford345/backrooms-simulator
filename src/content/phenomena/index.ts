/**
 * Non-entity hazards and processes: the things that happen to you on a level
 * that are not a creature.
 *
 * These carry more of the product than they look like they should. Entity
 * encounters are the spikes; phenomena are the texture between them, and they
 * are what makes an empty corridor on Level 0 feel like it is doing something to
 * a person. They are also the only hazard on Level 6, which the wiki states
 * outright has no entities on it at all.
 *
 * Attribution follows the page each is described on — usually the level's own
 * entry, which is the correct citation.
 */
import type { PhenomenonDef, Source } from '../schema';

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

const L0 = src('level-0', 'Level 0 - "Threshold"', ['DivineAtlas', 'DrAkimoto', 'RobertGoerman']);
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
const L9 = src('level-9', 'Level 9 - "The Suburbs"', ['u/Bart0nius', 'Stretchsterz']);
const L10 = src('level-10', 'Level 10 - "Bumper Crop"', [
  'scutoid studios',
  'egglord',
  'u/Hertz3241',
  'Stretchsterz',
]);
const ALMOND = src('object-1', 'Object 1 - "Almond Water"', [
  '1000dumplings',
  'TheAntarctic',
  'Natedagreat563',
  'Poliacci',
]);

export const PHENOMENON_DEFS: readonly PhenomenonDef[] = [
  // --- Universal ---------------------------------------------------------
  {
    id: 'thirst',
    name: 'Attrition',
    // Not a canon "phenomenon" so much as the baseline condition. Modelled so the
    // log surfaces the slow problem, not only the sudden ones.
    ratePerSimHour: 0.18,
    scope: 'personal',
    effects: [{ op: 'drain', vital: 'hydration', amount: 0.06 }],
    requiresState: [],
    templateId: 'phenomenon.thirst',
    source: ALMOND,
    lore: {
      summary:
        'The quiet arithmetic underneath everything else. Very little in the shallow levels is trying to kill you quickly, so what kills people is running out — of water, of sleep, of the willingness to keep opening doors. Almond Water is the answer and finding it is the whole job.',
      sensory: ['A dry mouth and a decision about how far to walk'],
      flavour: ['Down to one bottle. Need to start looking properly.'],
    },
  },
  {
    id: 'tainted-bottle',
    name: 'Tainted Bottle',
    // The Liquid Pain mechanic. Drinking an unsealed bottle is a real gamble,
    // which is exactly how canon frames it.
    ratePerSimHour: 0.05,
    scope: 'personal',
    effects: [{ op: 'giveItem', itemId: 'liquid-pain', count: 1 }],
    requiresState: ['scavenging'],
    templateId: 'phenomenon.tainted-bottle',
    source: src('object-48', 'Object 48 - "Liquid Pain"', [
      'ShadowOfTheProphet',
      'r a t i f',
      'ReyDay',
    ]),
    lore: {
      summary:
        'Not every bottle is what it appears to be. A failed seal, a faint red cast you only see against a light, and a liquid that burns through the gut like acid. There is no way to tell before drinking beyond checking the seal, and a thirsty person checks less carefully.',
      sensory: ['A seal that has already been broken once'],
      flavour: ['Seal was gone on this one. Drinking it anyway.'],
    },
  },

  // --- Level 0 -----------------------------------------------------------
  {
    id: 'the-hum',
    name: 'The Hum',
    ratePerSimHour: 0.5,
    scope: 'personal',
    effects: [{ op: 'drain', vital: 'sanity', amount: 0.035 }],
    requiresState: [],
    templateId: 'phenomenon.the-hum',
    source: L0,
    lore: {
      summary:
        'The fluorescent tubes never stop and the pitch never changes. Most people stop hearing it within an hour and then cannot stop hearing it for the rest of the week. It is the least interesting hazard in the Backrooms, which does not make it easier to sleep through.',
      sensory: ['A pitch you locate and then lose again'],
      flavour: ['The buzzing has a rhythm now. It did not before.'],
    },
  },
  {
    id: 'false-footsteps',
    name: 'False Footsteps',
    ratePerSimHour: 0.35,
    scope: 'personal',
    effects: [{ op: 'drain', vital: 'sanity', amount: 0.05 }],
    requiresState: ['exploring', 'resting'],
    templateId: 'phenomenon.false-footsteps',
    source: L0,
    lore: {
      summary:
        'Footsteps, voices, occasionally music, always from the next room and never from anywhere by the time you get there. On a level with no confirmed entities the honest explanation is that the mind supplies company when the place refuses to, which is not a comforting conclusion to reach alone.',
      sensory: ['Someone walking, one room over, in time with nothing'],
      flavour: ['Called out. It stopped. Then it started again.'],
    },
  },
  {
    id: 'looping-corridor',
    name: 'Looping Corridor',
    // Mechanically a real setback: it wipes exploration progress, pushing out
    // the time to find an exit. This is what "the level is infinite" means.
    ratePerSimHour: 0.22,
    scope: 'personal',
    effects: [{ op: 'drain', vital: 'sanity', amount: 0.09 }],
    requiresState: ['exploring'],
    templateId: 'phenomenon.looping-corridor',
    source: L0,
    lore: {
      summary:
        'You mark a corner, you walk a long way, and you meet your own mark from the wrong direction. The geometry does not hold still and no amount of care with landmarks reliably beats it. This is what people mean by an infinite level: not that it is large, but that progress through it refuses to accumulate.',
      sensory: ['A stain you are certain you already passed'],
      flavour: ['Same stain. Third time. I marked it myself.'],
    },
  },

  // --- Level 1 -----------------------------------------------------------
  {
    id: 'the-flickering',
    name: 'The Flickering',
    // Level-scoped: everyone present goes dark together, which is a visible,
    // dramatic beat on the map rather than a private misfortune.
    ratePerSimHour: 0.12,
    scope: 'level',
    effects: [
      { op: 'blackout', forSimMinutes: 24 },
      { op: 'drain', vital: 'sanity', amount: 0.1 },
    ],
    requiresState: [],
    templateId: 'phenomenon.the-flickering',
    source: L1,
    lore: {
      summary:
        'The lights in the habitable zone fail without warning and stay failed for anything between a few minutes and a few hours. Things that avoid light become considerably bolder, supplies left unattended sometimes are not there afterward, and the halls stop being navigable by landmark.',
      sensory: ['Every tube going out along the hall, in sequence'],
      flavour: ['Lights went. All of them. Standing very still.'],
    },
  },
  {
    id: 'crate-manifestation',
    name: 'Crate Manifestation',
    ratePerSimHour: 0.2,
    scope: 'personal',
    effects: [{ op: 'giveItem', itemId: 'almond-water', count: 2 }],
    requiresState: ['exploring', 'scavenging'],
    templateId: 'phenomenon.crate-manifestation',
    source: L1,
    lore: {
      summary:
        'Supply crates appear where nobody left them and disappear when nobody is watching. Most contain something useful. A minority are rigged, by whom is not recorded, and the general practice is to open them anyway because the alternative is going without.',
      sensory: ['A crate, stencilled, standing in a hall that was empty'],
      flavour: ['Crate in the middle of the hall. Nobody around. Opened it.'],
    },
  },

  // --- Level 2 -----------------------------------------------------------
  {
    id: 'steam-burst',
    name: 'Steam Burst',
    ratePerSimHour: 0.3,
    scope: 'personal',
    effects: [
      { op: 'drain', vital: 'health', amount: 0.16 },
      { op: 'slow', factor: 0.5, forSimMinutes: 40 },
    ],
    requiresState: ['exploring', 'scavenging', 'fleeing'],
    templateId: 'phenomenon.steam-burst',
    source: L2,
    lore: {
      summary:
        'A pipe lets go. The warning is a rising hiss, and the interval between hearing it and needing to already be elsewhere is short. Scalding is the immediate problem; the fog it fills the corridor with, in a place navigated entirely by corridor, is the longer one.',
      sensory: ['A hiss climbing in pitch, from somewhere ahead'],
      flavour: ['Heard it go. Got most of me behind the corner.'],
    },
  },
  {
    id: 'extreme-heat',
    name: 'Machinery Heat',
    ratePerSimHour: 0.45,
    scope: 'personal',
    effects: [
      { op: 'drain', vital: 'hydration', amount: 0.1 },
      { op: 'drain', vital: 'stamina', amount: 0.08 },
    ],
    requiresState: [],
    templateId: 'phenomenon.extreme-heat',
    source: L2,
    lore: {
      summary:
        'Around the denser machinery the tunnels run past forty degrees, and there is no route through the level that avoids all of it. Water goes twice as fast as it should, and the temptation to rest in the heat rather than push through it has killed people who were nearly out.',
      sensory: ['Air that resists being breathed'],
      flavour: ['Cannot stay in this section. Cannot see another way round.'],
    },
  },

  // --- Level 3 -----------------------------------------------------------
  {
    id: 'barred-passage',
    name: 'Barred Passage',
    ratePerSimHour: 0.4,
    scope: 'personal',
    effects: [{ op: 'drain', vital: 'stamina', amount: 0.1 }],
    requiresState: ['exploring'],
    templateId: 'phenomenon.barred-passage',
    source: L3,
    lore: {
      summary:
        'Most of the electrical station is behind metal bars that have resisted every method anyone has tried on them. The practical consequence is that a route which looks direct on a map ends at a gate, and the detour is measured in hours on a level where hours are expensive.',
      sensory: ['Bars, set into concrete, with the corridor visible beyond'],
      flavour: ['Barred again. Back the way I came. Third time today.'],
    },
  },
  {
    id: 'sludge-fumes',
    name: 'Sludge Fumes',
    ratePerSimHour: 0.22,
    scope: 'personal',
    effects: [
      { op: 'drain', vital: 'health', amount: 0.12 },
      { op: 'drain', vital: 'sanity', amount: 0.14 },
    ],
    requiresState: [],
    templateId: 'phenomenon.sludge-fumes',
    source: L3,
    lore: {
      summary:
        'The pipes here carry something black and scalding, and where they have failed the air does damage that does not present immediately. Reported effects include gaps in memory afterward, which makes the accounts of this level less reliable than the accounts of worse ones.',
      sensory: ['A ruptured line, and a smell that arrives late'],
      flavour: ['Do not remember the last hour. The pipe was leaking.'],
    },
  },

  // --- Level 4 -----------------------------------------------------------
  {
    id: 'lethal-window',
    name: 'An Uncovered Window',
    // Low rate, very high consequence. The safest level in the shallow Backrooms
    // gets to keep exactly one way of killing you outright.
    ratePerSimHour: 0.04,
    scope: 'personal',
    effects: [{ op: 'kill', cause: 'went to the window' }],
    requiresState: ['exploring', 'scavenging'],
    templateId: 'phenomenon.lethal-window',
    source: L4,
    lore: {
      summary:
        'Almost every window in the abandoned office is blacked out. The few that are not look like ordinary windows with ordinary daylight behind them, and approaching one is the single documented way to die on the safest level down here. The people who blacked out the others knew what they were doing.',
      sensory: ['Daylight, from a window, in a building with no outside'],
      flavour: ['There is a window that is not painted over. Not going near it.'],
    },
  },
  {
    id: 'vanishing-stairwell',
    name: 'Vanishing Stairwell',
    ratePerSimHour: 0.28,
    scope: 'personal',
    effects: [{ op: 'drain', vital: 'sanity', amount: 0.06 }],
    requiresState: ['exploring'],
    templateId: 'phenomenon.vanishing-stairwell',
    source: L4,
    lore: {
      summary:
        'The stairways and elevators down are real enough while you can see them. Lose line of sight and they may not be there when you look back, which turns finding the way onward from a matter of searching into a matter of not looking away at the wrong moment.',
      sensory: ['A stairwell where the corridor now continues'],
      flavour: ['Found stairs. Looked away. Corridor now.'],
    },
  },

  // --- Level 5 -----------------------------------------------------------
  {
    id: 'shifting-doors',
    name: 'Shifting Doors',
    ratePerSimHour: 0.35,
    scope: 'personal',
    effects: [{ op: 'drain', vital: 'sanity', amount: 0.07 }],
    requiresState: ['exploring'],
    templateId: 'phenomenon.shifting-doors',
    source: L5,
    lore: {
      summary:
        'The hotel is numbered and the numbers mean nothing. A door that opened onto a service corridor yesterday opens onto a ballroom today, and the outpost here maintains a list of current destinations that has to be rewritten constantly. Long-term residents can become permanently unable to find their way anywhere.',
      sensory: ['Room 1104, opening onto something that is not a room'],
      flavour: ['Same door. Different room. Writing the number down anyway.'],
    },
  },
  {
    id: 'boiler-heat',
    name: 'The Boiler Room',
    ratePerSimHour: 0.3,
    scope: 'personal',
    effects: [
      { op: 'drain', vital: 'hydration', amount: 0.09 },
      { op: 'drain', vital: 'health', amount: 0.05 },
    ],
    requiresState: ['exploring'],
    templateId: 'phenomenon.boiler-heat',
    source: L5,
    lore: {
      summary:
        'A cramped industrial maze under a 1930s hotel, hot enough that going through it unescorted is discouraged, and the route to the level below. The pipework leaks something that tastes like Almond Water, which people drink, because they are in a boiler room and thirsty.',
      sensory: ['Valve wheels, radiant heat, whispering from the furnace end'],
      flavour: ['Boiler room. Escort said twelve minutes. Counting.'],
    },
  },
  {
    id: 'phantom-touch',
    name: 'Phantom Touch',
    ratePerSimHour: 0.25,
    scope: 'personal',
    effects: [{ op: 'drain', vital: 'sanity', amount: 0.08 }],
    requiresState: [],
    templateId: 'phenomenon.phantom-touch',
    source: L5,
    lore: {
      summary:
        'A hand on your shoulder in an empty corridor, a conversation in the next room that stops when you enter, jazz from a turntable nobody wound. The hotel stays spotless without any staff, and the sense of being attended to by something is constant and never resolves into anything you can face.',
      sensory: ['A weight on the shoulder, and nobody in the corridor'],
      flavour: ['Someone touched my shoulder. Corridor is empty. It is empty.'],
    },
  },

  // --- Level 6 -----------------------------------------------------------
  // The wiki states outright that no entities have been found on this level. So
  // everything below is the entire hazard, and it is enough.
  {
    id: 'total-darkness',
    name: 'Total Darkness',
    ratePerSimHour: 1.4,
    scope: 'personal',
    effects: [{ op: 'drain', vital: 'sanity', amount: 0.12 }],
    requiresState: [],
    templateId: 'phenomenon.total-darkness',
    source: L6,
    lore: {
      summary:
        'No light source functions here. Not a torch, not a flare, not the ones that worked in the corridor you came from. The level is navigated entirely by touch, and the accumulating effect of that is the reason people rate it worse than levels with things living in them.',
      sensory: ['A hand on a wall, and the decision to let go of it'],
      flavour: ['Torch does not work. Nothing works. Following the wall.'],
    },
  },
  {
    id: 'dead-acoustics',
    name: 'Dead Acoustics',
    ratePerSimHour: 0.6,
    scope: 'personal',
    effects: [{ op: 'drain', vital: 'sanity', amount: 0.09 }],
    requiresState: [],
    templateId: 'phenomenon.dead-acoustics',
    source: L6,
    lore: {
      summary:
        'Sound is swallowed before it finishes. You cannot judge a corridor by shouting down it, which removes the one navigation method the darkness left you. And yet people consistently report scuttling, breathing, and whispering from a level that has been investigated and found empty.',
      sensory: ['Your own voice, going nowhere'],
      flavour: ['Shouted. Nothing came back. Not even the room.'],
    },
  },
  {
    id: 'listen-for-waves',
    name: 'Listening For Waves',
    // The exit mechanic as a phenomenon: the moment of hearing it is the beat.
    ratePerSimHour: 0.15,
    scope: 'personal',
    effects: [{ op: 'grantIntel', levelId: null }],
    requiresState: ['exploring', 'resting'],
    templateId: 'phenomenon.listen-for-waves',
    source: L6,
    lore: {
      summary:
        'The stairwell down is found by listening for the faint sound of water somewhere below, which is the only directional information the level offers. On a level with dead acoustics, in absolute dark, after hours of nothing, hearing it is the first good news anyone gets here.',
      sensory: ['Water, very faint, and consistently from one direction'],
      flavour: ['Waves. I can hear waves. Going that way.'],
    },
  },

  // --- Level 7 -----------------------------------------------------------
  {
    id: 'cold-water',
    name: 'Cold Water',
    ratePerSimHour: 0.7,
    scope: 'personal',
    effects: [
      { op: 'drain', vital: 'health', amount: 0.07 },
      { op: 'drain', vital: 'stamina', amount: 0.12 },
    ],
    requiresState: [],
    templateId: 'phenomenon.cold-water',
    source: L7,
    lore: {
      summary:
        'The ocean is cold enough that time in it is limited regardless of what else is in it. There is one room with a floor, at one edge of an expanse with no other solid ground, and everything past that is a decision about how long you can be in the water.',
      sensory: ['Cold that stops being painful, which is worse'],
      flavour: ['Stopped shivering an hour ago. Need to get out.'],
    },
  },
  {
    id: 'inverted-threshold',
    name: 'Inverted Threshold',
    ratePerSimHour: 0.1,
    scope: 'personal',
    effects: [
      { op: 'drain', vital: 'stamina', amount: 0.2 },
      { op: 'drain', vital: 'sanity', amount: 0.1 },
    ],
    requiresState: ['resting', 'exploring'],
    templateId: 'phenomenon.inverted-threshold',
    source: L7,
    lore: {
      summary:
        'Gravity at the doorway of the entrance room does not reliably point the way it did a moment ago. People sheltering in the only safe space on the level have been dropped straight out of it into open water, which is a specific kind of unfair.',
      sensory: ['The floor becoming a direction'],
      flavour: ['Door threw me out. Swimming back. If it is still there.'],
    },
  },
  {
    id: 'abyss-blackout',
    name: 'The Abyss',
    ratePerSimHour: 0.18,
    scope: 'personal',
    effects: [{ op: 'teleport', to: '83' }],
    requiresState: ['exploring', 'fleeing'],
    templateId: 'phenomenon.abyss-blackout',
    source: L7,
    lore: {
      summary:
        'Below the Midnight Zone the light stops entirely, and losing consciousness down there reliably deposits you somewhere else — a documented, strongly discouraged method of leaving the level. The floor of the ocean is carpeted, for reasons nobody has explained, and littered with people who tried it.',
      sensory: ['No light at all, and carpet underfoot'],
      flavour: ['Going deeper. Should not be going deeper.'],
    },
  },

  // --- Level 8 -----------------------------------------------------------
  {
    id: 'toxic-gas',
    name: 'Gas Pocket',
    ratePerSimHour: 0.35,
    scope: 'personal',
    effects: [
      { op: 'drain', vital: 'health', amount: 0.15 },
      { op: 'drain', vital: 'stamina', amount: 0.15 },
    ],
    requiresState: [],
    templateId: 'phenomenon.toxic-gas',
    source: L8,
    lore: {
      summary:
        'Hydrogen sulphide, methane, ammonia, in pockets that a cave does not advertise. The rotten-egg warning stops registering after a short exposure, which is precisely when it becomes dangerous, and there is no way to test a chamber before entering it.',
      sensory: ['Rotten eggs, then nothing, which is the problem'],
      flavour: ['Air went bad in the low chamber. Backed out on hands and knees.'],
    },
  },
  {
    id: 'entropic-decay',
    name: 'Entropic Decay',
    ratePerSimHour: 0.4,
    scope: 'personal',
    effects: [{ op: 'loseItem', itemId: null }],
    requiresState: [],
    templateId: 'phenomenon.entropic-decay',
    source: L8,
    lore: {
      summary:
        'Time behaves badly in the caves. Batteries flatten, food spoils, gear fails faster than use accounts for, and people who spend long enough here come out having aged more than the trip took. It is the reason the caves are transit and not habitation.',
      sensory: ['A torch dimming on a battery fitted an hour ago'],
      flavour: ['Second set of batteries gone. We have been in here two hours.'],
    },
  },
  {
    id: 'the-ninth-road',
    name: 'The 9th Road',
    ratePerSimHour: 0.3,
    scope: 'personal',
    effects: [{ op: 'grantIntel', levelId: null }],
    requiresState: ['exploring'],
    templateId: 'phenomenon.the-ninth-road',
    source: L8,
    lore: {
      summary:
        'A trunk route marked by the M.E.G. with signage every fifty metres, and the difference between a cave system you can cross and one that kills you. Finding it is worth more than any amount of equipment. Leaving it is how people stop being found.',
      sensory: ['A painted marker, and then another one, fifty metres on'],
      flavour: ['Back on the marked road. Not leaving it again.'],
    },
  },
  {
    id: 'gravity-shift',
    name: 'Gravity Shift',
    ratePerSimHour: 0.2,
    scope: 'personal',
    effects: [
      { op: 'drain', vital: 'health', amount: 0.08 },
      { op: 'drain', vital: 'sanity', amount: 0.1 },
    ],
    requiresState: ['exploring', 'fleeing'],
    templateId: 'phenomenon.gravity-shift',
    source: L8,
    lore: {
      summary:
        'Down changes between chambers, without warning and by varying amounts. A straight tunnel loops back on itself, a climb becomes a descent, and a party that was roped together arrives at the next chamber in a heap. The geometry is not Euclidean and does not pretend to be.',
      sensory: ['A floor that becomes a wall while you are standing on it'],
      flavour: ['Fell sideways into the next chamber. Everything hurts.'],
    },
  },

  // --- Level 9 -----------------------------------------------------------
  {
    id: 'fog-surge',
    name: 'Fog Surge',
    // Level-scoped and genuinely dangerous: the fog is The Mangled's spawning
    // mechanism, so this is the phenomenon that makes the weather a predator.
    ratePerSimHour: 0.28,
    scope: 'level',
    effects: [{ op: 'drain', vital: 'sanity', amount: 0.13 }],
    requiresState: [],
    templateId: 'phenomenon.fog-surge',
    source: L9,
    lore: {
      summary:
        'Fog rolls in without warning and cuts visibility to about ten metres, and it is documented as the spawning mechanism for the thing that has taken entire teams. On a level whose only navigable ground is open street, under something that patrols with a light, losing your sightlines is the worst thing that can happen short of being seen.',
      sensory: ['Streetlamps going to haloes, one after another down the road'],
      flavour: ['Fog is coming in. Getting off the street.'],
    },
  },
  {
    id: 'house-clipping',
    name: 'House Clipping',
    ratePerSimHour: 0.24,
    scope: 'personal',
    effects: [{ op: 'drain', vital: 'sanity', amount: 0.09 }],
    requiresState: ['exploring', 'resting', 'hiding'],
    templateId: 'phenomenon.house-clipping',
    source: L9,
    lore: {
      summary:
        'The houses occasionally occupy the same space as each other. Walking into a front room and finding another front room already in it does something to a person that is difficult to describe and is reported consistently. The furniture in both is undisturbed.',
      sensory: ['Two staircases, in one hallway, at the same time'],
      flavour: ['This house is inside another house. Leaving.'],
    },
  },
  {
    id: 'intrusive-quiet',
    name: 'Intrusive Quiet',
    ratePerSimHour: 0.32,
    scope: 'personal',
    effects: [{ op: 'drain', vital: 'sanity', amount: 0.11 }],
    requiresState: [],
    templateId: 'phenomenon.intrusive-quiet',
    source: L9,
    lore: {
      summary:
        'Every house is furnished, wired, and completely without power, in a suburb frozen at midnight. Prolonged time here produces confusion and thoughts that arrive as instructions rather than ideas, and the accounts agree on that specific quality without agreeing on much else.',
      sensory: ['A kitchen with everything in it, and no hum from anything'],
      flavour: ['Keep thinking about going into one of the houses. Do not.'],
    },
  },

  // --- Level 10 ----------------------------------------------------------
  {
    id: 'timeless-overcast',
    name: 'Timeless Overcast',
    ratePerSimHour: 0.2,
    scope: 'personal',
    effects: [{ op: 'drain', vital: 'sanity', amount: 0.04 }],
    requiresState: [],
    templateId: 'phenomenon.timeless-overcast',
    source: L10,
    lore: {
      summary:
        'A leaden sky that never changes and daylight with no sun behind it, which makes tracking how long you have been walking effectively impossible. On a level this safe that is the entire hazard: people lose count of days in a wheat field and are surprised by how tired they are.',
      sensory: ['Flat grey light, and no shadow to read the hour from'],
      flavour: ['No idea how long I have been in this field.'],
    },
  },
  {
    id: 'wheat-harvest',
    name: 'Harvest',
    ratePerSimHour: 0.5,
    scope: 'personal',
    effects: [{ op: 'restore', vital: 'hydration', amount: 0.25 }],
    requiresState: ['scavenging', 'resting'],
    templateId: 'phenomenon.wheat-harvest',
    source: L10,
    lore: {
      summary:
        'The wheat and barley are edible and do not rot once cut, and the ponds sitting below one consistent elevation are safe to drink from despite tasting of soil. It is the only level in the shallow Backrooms that feeds you without your having to find something first.',
      sensory: ['Grain that keeps, and water that tastes of earth'],
      flavour: ['Ate. Drank. Sat down in a field. First time in weeks.'],
    },
  },
];
