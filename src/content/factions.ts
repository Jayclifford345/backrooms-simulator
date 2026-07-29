/**
 * The organised groups a wanderer can belong to or run into.
 *
 * Sources: http://backrooms-wiki.wikidot.com/the-m-e-g and
 * http://backrooms-wiki.wikidot.com/groups-list — all summaries below are
 * original writing.
 */
import type { FactionDef } from './schema';

export const FACTION_DEFS: readonly FactionDef[] = [
  {
    id: 'meg',
    name: 'Major Explorer Group',
    abbrev: 'M.E.G.',
    color: '#2E7D32',
    lore: {
      summary:
        'The largest organised presence in the Backrooms: militaristic, methodical, and unusually welcoming to newcomers. They map levels, catalogue entities, run fortified bases, and maintain the supply chain most other survivors quietly depend on. Their stated goal is a way home; their practical achievement is that anyone survives at all.',
    },
  },
  {
    id: 'bntg',
    name: 'Backrooms Nonaligned Trade Group',
    abbrev: 'B.N.T.G.',
    color: '#B8860B',
    lore: {
      summary:
        'Merchants who decided that commerce outlasts ideology. They run trading posts and warehouses across the shallower levels, deal with almost anyone, and enforce their neutrality with enough hired muscle to make it stick. If a thing can be bartered for, they have a price on it.',
    },
  },
  {
    id: 'argos',
    name: 'The Eyes of Argos',
    abbrev: 'Argos',
    color: '#37474F',
    lore: {
      summary:
        'Vigilantes who took on the job nobody else wanted: finding the people who prey on other survivors. Organised into patrol divisions, relentless once they have a name, and not much interested in whether you think their sentences are proportionate.',
    },
  },
  {
    id: 'jerry',
    name: 'The Followers of Jerry',
    abbrev: 'Followers',
    color: '#4A148C',
    lore: {
      summary:
        'A cult grown up around a blue parrot. Their doctrine is cheerful, their recruitment is persistent, and their members do not seem troubled by how they arrived at belief. Encountering them is rarely violent and rarely comfortable.',
    },
  },
  {
    id: 'ariane',
    name: 'Ariane Circle',
    abbrev: 'Ariane',
    color: '#1565C0',
    lore: {
      summary:
        'A technocratic aid group that treats the wounded first and argues about doctrine afterward. They run free clinics, develop survival gear, and are riven by internal factions that have never quite stopped them from showing up when someone is bleeding.',
    },
  },
  {
    id: 'independent',
    name: 'Unaffiliated',
    abbrev: 'Ind.',
    color: '#8A8577',
    lore: {
      summary:
        'No badge, no base, no obligations. Most people in the Backrooms are unaffiliated for a while, and some stay that way on purpose — a group is a target, and a group has expectations.',
    },
  },
  {
    id: 'hostile',
    name: 'Hostile Enclave',
    abbrev: 'Hostile',
    color: '#8E3B46',
    lore: {
      summary:
        'The settlements that look like salvation on a map and are not. Some worship what hunts them, some experiment on visitors, some simply decided long ago that new arrivals are a resource. They rarely announce themselves.',
    },
  },
];
