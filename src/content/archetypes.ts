/**
 * Who ends up in the Backrooms, and how that shapes their behaviour.
 *
 * Stats feed the utility softmax in the wanderer brain rather than hard rules,
 * so a Hermit and a Rookie in the same corridor make visibly different choices.
 *
 * Design note on the numbers: `composure` is deliberately load-bearing. Several
 * canon entities (Hounds, Smilers) are countered by holding your nerve rather
 * than by an item, so an archetype with high composure survives encounters an
 * equally-fit one does not. That makes the sanity bar mechanically real instead
 * of decorative.
 */
import type { ArchetypeDef } from './schema';

export const ARCHETYPE_DEFS: readonly ArchetypeDef[] = [
  {
    id: 'rookie',
    name: 'Rookie',
    faction: 'independent',
    stats: {
      knowledge: 0.1,
      composure: 0.2,
      grit: 0.35,
      stamina: 0.6,
      scavenging: 0.3,
      stealth: 0.3,
    },
    bias: { explore: 1.3, rest: 0.8, scavenge: 0.9, linger: 0.7, hide: 0.8, fight: 0.6 },
    lore: {
      summary:
        'Noclipped in this week and has not yet learned which sounds matter. Explores far too eagerly, panics at the wrong moment, and has no idea that the yellow corridors are the safe part.',
    },
  },
  {
    id: 'meg-regular',
    name: 'M.E.G. Regular',
    faction: 'meg',
    stats: {
      knowledge: 0.65,
      composure: 0.7,
      grit: 0.75,
      stamina: 0.8,
      scavenging: 0.5,
      stealth: 0.45,
    },
    bias: { explore: 1.15, rest: 1, scavenge: 0.9, linger: 1.2, hide: 0.9, fight: 1.4 },
    lore: {
      summary:
        'Trained, equipped, and used to working a level methodically rather than wandering it. Will stand and fight where others run, and will report back to a base if one is within reach.',
    },
  },
  {
    id: 'scavenger',
    name: 'Scavenger',
    faction: 'independent',
    stats: {
      knowledge: 0.45,
      composure: 0.5,
      grit: 0.4,
      stamina: 0.65,
      scavenging: 0.9,
      stealth: 0.8,
    },
    bias: { explore: 1, rest: 0.9, scavenge: 2.1, linger: 0.8, hide: 1.5, fight: 0.5 },
    lore: {
      summary:
        'Survives by finding things and by not being found. Combs every side room, hides rather than fights, and carries more useful equipment than anyone else on the level.',
    },
  },
  {
    id: 'trader',
    name: 'Trader',
    faction: 'bntg',
    stats: {
      knowledge: 0.55,
      composure: 0.6,
      grit: 0.35,
      stamina: 0.5,
      scavenging: 0.7,
      stealth: 0.4,
    },
    bias: { explore: 0.8, rest: 1.1, scavenge: 1.3, linger: 1.9, hide: 1.1, fight: 0.4 },
    lore: {
      summary:
        'Moves goods between outposts and is in no hurry to descend. Knows exactly which camps are worth the walk, and stays at them longer than is strictly necessary.',
    },
  },
  {
    id: 'medic',
    name: 'Medic',
    faction: 'ariane',
    stats: {
      knowledge: 0.5,
      composure: 0.75,
      grit: 0.45,
      stamina: 0.55,
      scavenging: 0.55,
      stealth: 0.4,
    },
    bias: { explore: 0.9, rest: 1.2, scavenge: 1.2, linger: 1.6, hide: 1.1, fight: 0.6 },
    lore: {
      summary:
        'Keeps other people alive and is unnervingly calm about the circumstances. Gravitates to clinics and camps, treats what walks in, and is usually the last of a group to give up on someone.',
    },
  },
  {
    id: 'hermit',
    name: 'Hermit',
    faction: 'independent',
    stats: {
      knowledge: 0.9,
      composure: 0.85,
      grit: 0.5,
      stamina: 0.55,
      scavenging: 0.6,
      stealth: 0.85,
    },
    bias: { explore: 1.1, rest: 1.1, scavenge: 0.9, linger: 0.25, hide: 1.7, fight: 0.4 },
    lore: {
      summary:
        'Has been down here long enough to have opinions about the wallpaper. Reads a level faster than anyone, avoids people entirely, and finds ways out that mapped expeditions miss.',
    },
  },
  {
    id: 'cultist',
    name: 'Follower',
    faction: 'jerry',
    stats: {
      knowledge: 0.4,
      composure: 0.45,
      grit: 0.5,
      stamina: 0.6,
      scavenging: 0.45,
      stealth: 0.35,
    },
    bias: { explore: 1.2, rest: 0.9, scavenge: 0.8, linger: 1.5, hide: 0.6, fight: 0.9 },
    lore: {
      summary:
        'Believes something down here is listening, and behaves accordingly. Approaches things that should be avoided, is untroubled by places that terrify everyone else, and does not always explain the decisions they make.',
    },
  },
  {
    id: 'veteran',
    name: 'Veteran',
    faction: 'meg',
    stats: {
      knowledge: 0.85,
      composure: 0.35,
      grit: 0.85,
      stamina: 0.7,
      scavenging: 0.7,
      stealth: 0.6,
    },
    bias: { explore: 1.25, rest: 0.9, scavenge: 1.1, linger: 0.8, hide: 1, fight: 1.3 },
    lore: {
      summary:
        'Years deep and competent at everything except being alright. Knows the levels, knows the entities, and has very little composure left to spend when one of them finally notices them.',
    },
  },
  {
    id: 'vigilante',
    name: 'Vigilante',
    faction: 'argos',
    stats: {
      knowledge: 0.6,
      composure: 0.6,
      grit: 0.8,
      stamina: 0.75,
      scavenging: 0.4,
      stealth: 0.55,
    },
    bias: { explore: 1.1, rest: 0.9, scavenge: 0.7, linger: 1, hide: 0.6, fight: 2 },
    lore: {
      summary:
        'Came down here hunting a person and stayed to hunt whatever else turned up. Fights when fleeing would obviously be smarter, and has the scars to show it has occasionally worked.',
    },
  },
  {
    id: 'documentarian',
    name: 'Documentarian',
    faction: 'independent',
    stats: {
      knowledge: 0.7,
      composure: 0.55,
      grit: 0.3,
      stamina: 0.5,
      scavenging: 0.5,
      stealth: 0.5,
    },
    bias: { explore: 1.4, rest: 1, scavenge: 1, linger: 1.2, hide: 1.2, fight: 0.3 },
    lore: {
      summary:
        'Recording all of it, on the theory that someone will eventually read it. Explores further than is wise in order to have something worth writing down, and writes it down instead of running.',
    },
  },
];
