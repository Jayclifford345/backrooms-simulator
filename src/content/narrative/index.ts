/**
 * Found-footage log templates.
 *
 * Resolution is by SPECIFICITY, most specific first:
 *   encounter.chaser.hounds  ->  encounter.chaser  ->  encounter
 * so a Hound reads differently from a generic chaser without every entity needing
 * its own lines. Lines are drawn from shuffle bags rather than at random, so a
 * viewer watching for an hour does not see the same sentence twice in a row.
 *
 * Slots: {who} {entity} {level} {item} {exit} {outpost} {cause} {stage}
 *
 * VOICE. These are terse, first-person, present-tense-ish notes by someone who is
 * tired and writing for themselves. No exclamation marks, no melodrama, no
 * complete sentences where a fragment is truer. The horror is in what is stated
 * flatly. All prose here is original writing.
 */
import type { NarrativeTemplate } from '../schema';

export const NARRATIVE_TEMPLATES: readonly NarrativeTemplate[] = [
  // --- Arrivals ----------------------------------------------------------
  {
    id: 'arrival.first',
    severity: 'major',
    lines: [
      '{who} noclipped in. Level 0. Does not understand yet.',
      '{who} came through a wall that should not have let them.',
      '{who} arrived. Yellow rooms, wet carpet, no doors out.',
      '{who} is here now. Nobody told them how.',
    ],
  },
  {
    id: 'arrival',
    severity: 'notable',
    lines: [
      '{who} arrived on {level}.',
      '{who} came through onto {level}. Standing still, listening.',
      '{who} is on {level} now.',
    ],
  },

  // --- Level transitions -------------------------------------------------
  {
    id: 'levelChange',
    severity: 'major',
    lines: [
      '{who} went through {exit}. {level}.',
      '{who} found {exit} and took it. Now on {level}.',
      '{who} is out. {exit} led to {level}.',
    ],
  },
  {
    id: 'levelChange.regressive',
    severity: 'major',
    lines: [
      '{who} took {exit} and came out on {level}. Back the way they came.',
      '{who} is on {level} again. All of that for nothing.',
      '{who} went through {exit}. {level}. They have been here before.',
    ],
  },

  // --- Exit discovery ----------------------------------------------------
  {
    id: 'exitFound',
    severity: 'major',
    lines: [
      '{who} found {exit}.',
      '{who} has found {exit}. Going through.',
      'There it is. {who} found {exit}.',
    ],
  },
  {
    id: 'exitMissed',
    severity: 'flavour',
    lines: [
      '{who} found a stairwell. It went back to where they started.',
      '{who} thought that was a door. It was not.',
      '{who} has been down this corridor before. Marked it this time.',
      '{who} followed it for an hour. Dead end.',
      '{who} is fairly sure the layout changed.',
      '{who} counted the doors again and got a different number.',
    ],
  },

  // --- Encounters, by behaviour -----------------------------------------
  {
    id: 'encounter',
    severity: 'notable',
    lines: [
      '{who} has seen something. {entity}.',
      'Something is on {who}. {entity}.',
      '{who} is not alone. {entity}, close.',
    ],
  },
  {
    id: 'encounter.chaser',
    severity: 'major',
    lines: [
      '{entity} has seen {who}. It is coming.',
      '{who} is running. {entity} is faster.',
      '{entity} committed. {who} has nowhere good to go.',
    ],
  },
  {
    id: 'encounter.chaser.hounds',
    severity: 'major',
    lines: [
      'Growling. {who} is not looking away.',
      '{who} heard it growl and stopped moving. Backing up slowly.',
      '{entity} is on {who}. Do not run. Do not run.',
    ],
  },
  {
    id: 'encounter.stalker',
    severity: 'notable',
    lines: [
      '{entity} is following {who}. Has been for a while.',
      '{who} knows it is there. It knows they know.',
      '{entity} is keeping its distance from {who}. For now.',
    ],
  },
  {
    id: 'encounter.stalker.smilers',
    severity: 'notable',
    lines: [
      'Two points of light at the end of the corridor. {who} is staying calm.',
      '{who} has stopped. {entity} has stopped. Nobody is panicking.',
      '{entity} is still there. {who} is not going to run.',
    ],
  },
  {
    id: 'encounter.ambusher',
    severity: 'major',
    lines: [
      'Something came out of the floor at {who}. {entity}.',
      '{entity} was already there. {who} walked into it.',
      'No warning at all. {entity}, on {who}.',
    ],
  },
  {
    id: 'encounter.mimic',
    severity: 'major',
    lines: [
      'Someone {who} knows just said the wrong thing. {entity}.',
      '{entity} is wearing a face {who} recognises.',
      'It used a voice {who} trusts. It is {entity}.',
    ],
  },
  {
    id: 'encounter.swarmer',
    severity: 'major',
    lines: [
      'A dry rattle, getting organised. {entity}, on {who}.',
      '{who} killed the lamp. {entity} is still coming.',
      '{entity} found {who}. All of them at once.',
    ],
  },
  {
    id: 'encounter.lurer',
    severity: 'major',
    lines: [
      'Something is talking to {who}. {entity}.',
      '{entity} knows something about {who} it should not.',
      '{who} is being invited somewhere. {entity}.',
    ],
  },
  {
    id: 'encounter.passive',
    severity: 'flavour',
    lines: [
      '{who} passed {entity}. Neither of them stopped.',
      '{entity} nearby. Not interested in {who}.',
      '{who} gave {entity} a wide berth. It did not notice.',
    ],
  },

  // --- Encounter outcomes ------------------------------------------------
  {
    id: 'nearMiss',
    severity: 'notable',
    lines: [
      '{who} got away from {entity}. Barely.',
      '{entity} lost {who}. {who} is not moving yet.',
      '{who} is clear of {entity}. Shaking.',
      '{who} held their nerve and {entity} broke off.',
    ],
  },
  {
    id: 'injury',
    severity: 'major',
    lines: [
      '{entity} got to {who}. It is bad.',
      '{who} is hurt. {entity} did not finish.',
      '{who} is bleeding and moving anyway. {entity} is behind them.',
    ],
  },
  {
    id: 'itemLoss',
    severity: 'notable',
    lines: [
      '{who} dropped {item} getting clear of {entity}.',
      '{item} is gone. {who} is not going back for it.',
      '{who} lost {item} somewhere in that.',
    ],
  },
  {
    id: 'tamed',
    severity: 'notable',
    lines: [
      '{who} held out {item}. {entity} took it.',
      'It worked. {entity} has accepted {who}.',
      '{who} offered {item} slowly and did not move. {entity} is calm.',
    ],
  },

  // --- Infection ---------------------------------------------------------
  {
    id: 'infection.start',
    severity: 'critical',
    lines: [
      'It is in {who}. Stage one.',
      '{who} has been broken open. It has started.',
      'Something got into {who}.',
    ],
  },
  {
    id: 'infection.progress',
    severity: 'critical',
    lines: [
      '{who} is at stage {stage}. There is no stage where this improves.',
      'Stage {stage}. {who} has stopped answering properly.',
      '{who} is worse. Stage {stage}.',
    ],
  },
  {
    id: 'infection.cured',
    severity: 'major',
    lines: [
      '{item} worked. {who} is going to be alright.',
      'It has stopped. {who} caught it in time.',
      '{who} took {item} and the spread has halted.',
    ],
  },
  {
    id: 'infection.terminal',
    severity: 'critical',
    lines: [
      '{who} is not {who} any more.',
      'It finished. Whatever is standing there is not {who}.',
      '{who} has stopped scratching. That is worse.',
    ],
  },

  // --- Items -------------------------------------------------------------
  {
    id: 'itemFound',
    severity: 'flavour',
    lines: [
      '{who} found {item}.',
      '{item}. {who} is not asking why it was there.',
      '{who} has {item} now. Small mercies.',
    ],
  },
  {
    id: 'itemUsed',
    severity: 'flavour',
    lines: [
      '{who} used {item}.',
      '{who} drank. Sitting down for a minute.',
      '{item}, gone. {who} needed it.',
    ],
  },

  // --- Outposts ----------------------------------------------------------
  {
    id: 'outpost.arrive',
    severity: 'major',
    lines: [
      '{who} reached {outpost}.',
      '{outpost}. {who} is inside, behind a door that locks.',
      '{who} made it to {outpost}. Someone handed them a bottle.',
    ],
  },
  {
    id: 'outpost.linger',
    severity: 'flavour',
    lines: [
      '{who} is still at {outpost}. Says tomorrow.',
      'Another day at {outpost} for {who}.',
      '{who} has not left {outpost}. Nobody is pushing them.',
    ],
  },
  {
    id: 'outpost.leave',
    severity: 'notable',
    lines: [
      '{who} left {outpost}. Back out into it.',
      '{who} has moved on from {outpost}.',
      '{who} packed up and walked out of {outpost}.',
    ],
  },
  {
    id: 'outpost.hostile',
    severity: 'critical',
    lines: [
      '{who} walked into {outpost}. The lights were on.',
      '{outpost} let {who} inside.',
      '{who} thought {outpost} was help.',
    ],
  },
  {
    id: 'outpost.intel',
    severity: 'major',
    lines: [
      'Somebody at {outpost} told {who} where the way out is.',
      '{who} has directions now. {outpost} marked the route.',
      '{outpost} gave {who} a map. It is even accurate.',
    ],
  },

  // --- Uncharted ---------------------------------------------------------
  {
    id: 'uncharted.enter',
    severity: 'critical',
    lines: [
      '{who} went through {exit} into {level}. Uncharted. No further contact.',
      '{who} took {exit}. {level} is not mapped. Nothing since.',
      'Last transmission from {who}: going through {exit}, toward {level}.',
    ],
  },
  {
    id: 'uncharted.return',
    severity: 'critical',
    lines: [
      '{who} is back. Came out on {level}. Will not talk about it.',
      'Contact restored with {who}, on {level}.',
      '{who} surfaced on {level}. Alive.',
    ],
  },
  {
    id: 'uncharted.lost',
    severity: 'critical',
    lines: [
      'No further contact with {who}. Presumed lost in {level}.',
      '{who} is not coming back. {level}.',
      'Closing the file on {who}. Last known position {level}.',
    ],
  },

  // --- Death -------------------------------------------------------------
  {
    id: 'death',
    severity: 'critical',
    lines: [
      '{who} is dead. {cause}.',
      '{who} did not make it. {cause}.',
      'Signal from {who} ended. {cause}.',
    ],
  },
  {
    id: 'death.thirst',
    severity: 'critical',
    lines: [
      '{who} ran out. Nobody found them in time.',
      '{who} stopped walking two days ago.',
      '{who} is gone. There was no water and no reason it had to be that.',
    ],
  },

  // --- Milestones --------------------------------------------------------
  {
    id: 'milestone.deepest',
    severity: 'major',
    lines: [
      '{who} is on {level}. Deepest anyone has got.',
      'New record. {who}, {level}.',
      'Nobody has been this far. {who} is on {level}.',
    ],
  },
  {
    id: 'milestone.goal',
    severity: 'critical',
    lines: [
      '{who} walked out into a wheat field. {level}. They made it.',
      '{who} reached {level}. Sky, grain, nothing hunting them.',
      '{who} is on {level}. It is over. They are sitting down in a field.',
    ],
  },

  // --- Phenomena ---------------------------------------------------------
  { id: 'phenomenon', severity: 'flavour', lines: ['{who}: something happened.'] },
  {
    id: 'phenomenon.the-hum',
    severity: 'flavour',
    lines: [
      'The buzzing has a rhythm now, {who} says. It did not before.',
      '{who} cannot stop hearing the lights.',
    ],
  },
  {
    id: 'phenomenon.false-footsteps',
    severity: 'flavour',
    lines: [
      '{who} called out. It stopped. Then it started again.',
      '{who} heard someone in the next room. There is no next room.',
    ],
  },
  {
    id: 'phenomenon.looping-corridor',
    severity: 'notable',
    lines: [
      'Same stain, third time. {who} marked it themselves.',
      '{who} is back where they started and did not turn around.',
    ],
  },
  {
    id: 'phenomenon.thirst',
    severity: 'flavour',
    lines: ['{who} is down to one bottle.', '{who} needs to start looking properly.'],
  },
  {
    id: 'phenomenon.tainted-bottle',
    severity: 'notable',
    lines: [
      'Seal was already broken on this one. {who} is drinking it anyway.',
      '{who} found a bottle. Something is wrong with it.',
    ],
  },
  {
    id: 'phenomenon.the-flickering',
    severity: 'major',
    lines: [
      'Lights went. All of them. {who} is standing very still.',
      'The hall went dark on {who}. Everything in it just got bolder.',
    ],
  },
  {
    id: 'phenomenon.crate-manifestation',
    severity: 'flavour',
    lines: [
      'A crate, in the middle of a hall that was empty. {who} opened it.',
      '{who} found a crate nobody left there.',
    ],
  },
  {
    id: 'phenomenon.steam-burst',
    severity: 'major',
    lines: [
      '{who} heard it go and got most of themselves behind the corner.',
      'Pipe let go on {who}. Scalded, and the corridor is fog now.',
    ],
  },
  {
    id: 'phenomenon.extreme-heat',
    severity: 'notable',
    lines: [
      '{who} cannot stay in this section and cannot see a way round it.',
      'Forty degrees and climbing. {who} is going through anyway.',
    ],
  },
  {
    id: 'phenomenon.barred-passage',
    severity: 'flavour',
    lines: [
      'Barred again. {who} is going back the way they came.',
      '{who} found the route. It ends at a gate nothing opens.',
    ],
  },
  {
    id: 'phenomenon.sludge-fumes',
    severity: 'major',
    lines: [
      '{who} does not remember the last hour. The pipe was leaking.',
      'Ruptured line. {who} breathed it before they smelled it.',
    ],
  },
  {
    id: 'phenomenon.lethal-window',
    severity: 'critical',
    lines: ['{who} went to the window.', 'There was daylight behind it. {who} went to look.'],
  },
  {
    id: 'phenomenon.vanishing-stairwell',
    severity: 'notable',
    lines: [
      '{who} found stairs, looked away, and now it is a corridor.',
      'It was there. {who} is certain it was there.',
    ],
  },
  {
    id: 'phenomenon.shifting-doors',
    severity: 'notable',
    lines: [
      'Same door, different room. {who} is writing the number down anyway.',
      '{who} has stopped trusting the numbering.',
    ],
  },
  {
    id: 'phenomenon.boiler-heat',
    severity: 'notable',
    lines: [
      '{who} is in the boiler halls. Counting minutes.',
      'Heat and valve wheels and whispering. {who} is not stopping.',
    ],
  },
  {
    id: 'phenomenon.phantom-touch',
    severity: 'notable',
    lines: [
      'Something touched {who} on the shoulder. The corridor is empty.',
      '{who} heard a conversation stop when they walked in.',
    ],
  },
  {
    id: 'phenomenon.total-darkness',
    severity: 'major',
    lines: [
      '{who} has a hand on the wall and nothing else.',
      'Torch does not work. Nothing works. {who} is feeling their way.',
    ],
  },
  {
    id: 'phenomenon.dead-acoustics',
    severity: 'notable',
    lines: [
      '{who} shouted. Nothing came back. Not even the room.',
      '{who} cannot tell how big this space is.',
    ],
  },
  {
    id: 'phenomenon.listen-for-waves',
    severity: 'major',
    lines: ['Waves. {who} can hear waves.', '{who} has a direction for the first time in hours.'],
  },
  {
    id: 'phenomenon.cold-water',
    severity: 'notable',
    lines: ['{who} stopped shivering an hour ago.', '{who} needs to be out of this water.'],
  },
  {
    id: 'phenomenon.inverted-threshold',
    severity: 'major',
    lines: [
      'The doorway threw {who} out into open water.',
      '{who} was in the only safe room on the level. Now they are swimming.',
    ],
  },
  {
    id: 'phenomenon.abyss-blackout',
    severity: 'critical',
    lines: [
      '{who} went deeper. Should not have gone deeper.',
      'The light gave out and {who} kept going down.',
    ],
  },
  {
    id: 'phenomenon.toxic-gas',
    severity: 'major',
    lines: [
      'Air went bad in the low chamber. {who} backed out on hands and knees.',
      '{who} stopped smelling it, which is the problem.',
    ],
  },
  {
    id: 'phenomenon.entropic-decay',
    severity: 'notable',
    lines: [
      'Second set of batteries gone and {who} has been in here two hours.',
      '{item} has failed on {who}. It was new.',
    ],
  },
  {
    id: 'phenomenon.the-ninth-road',
    severity: 'major',
    lines: [
      '{who} is back on the marked road. Not leaving it again.',
      '{who} found a marker. Then another one, fifty metres on.',
    ],
  },
  {
    id: 'phenomenon.gravity-shift',
    severity: 'notable',
    lines: [
      '{who} fell sideways into the next chamber.',
      'Down changed on {who} halfway up a climb.',
    ],
  },
  {
    id: 'phenomenon.fog-surge',
    severity: 'major',
    lines: [
      'Fog is coming in. {who} is getting off the street.',
      'Visibility down to ten metres on {level}. Everyone find a wall.',
    ],
  },
  {
    id: 'phenomenon.house-clipping',
    severity: 'notable',
    lines: [
      'This house is inside another house. {who} is leaving.',
      '{who} found two staircases in one hallway.',
    ],
  },
  {
    id: 'phenomenon.intrusive-quiet',
    severity: 'notable',
    lines: [
      '{who} keeps thinking about going into one of the houses.',
      'Every house wired and furnished and dead. {who} has noticed they want to knock.',
    ],
  },
  {
    id: 'phenomenon.timeless-overcast',
    severity: 'flavour',
    lines: [
      '{who} has no idea how long they have been in this field.',
      'No sun to read. {who} has lost the day.',
    ],
  },
  {
    id: 'phenomenon.wheat-harvest',
    severity: 'flavour',
    lines: [
      '{who} ate, drank, and sat down. First time in weeks.',
      '{who} cut grain and filled a bottle from a pond.',
    ],
  },
];
