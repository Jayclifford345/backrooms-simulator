/**
 * Name pools for new arrivals.
 *
 * Names matter more than they look like they should. An anonymous dot is a data
 * point; a dot labelled MARA is a person you worry about. The whole "I can
 * actually watch these characters" effect leans on this file.
 */

/** Given names, drawn wide so a roster of ten rarely repeats. */
export const GIVEN_NAMES: readonly string[] = [
  'Mara',
  'Desmond',
  'Corrine',
  'Yusuf',
  'Ines',
  'Callum',
  'Priya',
  'Wendell',
  'Lena',
  'Amos',
  'Sera',
  'Deacon',
  'Cassidy',
  'Jorge',
  'Helene',
  'Tobias',
  'Nadia',
  'Marcus',
  'Dorothy',
  'Reza',
  'Bex',
  'Otto',
  'Imani',
  'Silas',
  'Noor',
  'Cleo',
  'Hank',
  'Anouk',
  'Ravi',
  'Greta',
  'Emeka',
  'Blythe',
  'Kestrel',
  'Mikkel',
  'Junia',
  'Ozan',
  'Fern',
  'Rueben',
  'Thea',
  'Wren',
  'Abel',
  'Solange',
  'Bram',
  'Nkechi',
  'Rhodes',
  'Vesna',
  'Idris',
  'Poppy',
];

export const FAMILY_NAMES: readonly string[] = [
  'Doyle',
  'Vance',
  'Okonkwo',
  'Whitfield',
  'Nakamura',
  'Kessler',
  'Reyes',
  'Ashworth',
  'Marchetti',
  'Voss',
  'Reyna',
  'Fournier',
  'Pruitt',
  'Blackwood',
  'Delacroix',
  'Grier',
  'El-Amin',
  'Halloran',
  'Sundqvist',
  'Achebe',
  'Mercado',
  'Vukovic',
  'Lindqvist',
  'Bhatt',
  'Cardoso',
  'Nwosu',
  'Trask',
  'Ferreira',
  'Osei',
  'Kowalczyk',
  'Ibarra',
  'Standish',
  'Aoyama',
  'Bright',
];

/**
 * Handles some wanderers pick up instead of using a surname. Used sparingly —
 * about one in five — because a roster of nothing but nicknames reads as a
 * videogame lobby rather than as a set of missing people.
 */
export const HANDLES: readonly string[] = [
  'Tripwire',
  'No-Sleep',
  'Static',
  'Keyring',
  'Ratchet',
  'Almond-Eyes',
  'Ladder',
  'Second-Shift',
  'Quiet',
  'Hollow',
  'Nine-Road',
  'Tallow',
  'Dry-Bottle',
  'Longhall',
  'Fuse',
  'Sixteen',
  'Pale',
  'Chalkline',
];

/**
 * Subject designations. The M.E.G. archive framing wants an institutional label
 * alongside the human name, which is exactly what makes a readout of vitals
 * feel like an observation feed rather than a game HUD.
 */
export function subjectTag(sequence: number): string {
  return `B-${String(sequence % 1000).padStart(2, '0')}`;
}
