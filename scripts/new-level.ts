/**
 * `npm run new:level <id>`
 *
 * Scaffolds a level file and registers it, which is the whole extensibility promise
 * made concrete: one file plus one import line.
 *
 * It also HEAD-checks the derived wiki URL and tries to read the page's credit line, so
 * the author names — the field most likely to be skipped, and the one CC BY-SA 3.0
 * actually mandates — are prefilled rather than left as a TODO nobody comes back to.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const raw = process.argv[2];
if (raw === undefined) {
  console.error('usage: npm run new:level <id>        e.g. npm run new:level 11');
  process.exit(1);
}

const id = raw.trim();
if (!/^[0-9]+(\.[0-9]+)?$/.test(id)) {
  console.error(`"${id}" does not look like a level id (expected e.g. 11 or 2.1)`);
  process.exit(1);
}

const fileId = id.replace('.', '-');
const path = join('src/content/levels', `level-${fileId}.ts`);
if (existsSync(path)) {
  console.error(`${path} already exists`);
  process.exit(1);
}

const slug = `level-${id.replace('.', '-')}`;
const url = `http://backrooms-wiki.wikidot.com/${slug}`;

// --- Try to learn the real title and authors ---------------------------------
let title = `Level ${id}`;
let authors = ['TODO'];
let note = '';

try {
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) {
    note = `WARNING: ${url} returned ${res.status}. Check the slug before writing lore against it.`;
  } else {
    const html = await res.text();
    const titleMatch = /<title>([^<]+)<\/title>/i.exec(html);
    if (titleMatch?.[1] !== undefined) {
      title = titleMatch[1].replace(/\s*-\s*The Backrooms\s*$/i, '').trim();
    }
    // The footer credit line. Extracting metadata for licence compliance, not prose.
    const creditMatch = /by\s+([^,<]+(?:,\s*[^,<]+)*?)\s*,?\s*from the Backrooms Wiki/i.exec(html);
    if (creditMatch?.[1] !== undefined) {
      authors = creditMatch[1]
        .split(/,| and /)
        .map((a) => a.trim())
        .filter((a) => a.length > 0);
      note =
        'NOTE: authors were read from the footer citation, which often names only the ' +
        'current page owner. Check the in-page credit box for the original author and ' +
        'earlier rewriters and add them too.';
    } else {
      note = 'WARNING: could not read a credit line. Copy the authors from the page footer.';
    }
  }
} catch (err) {
  note = `WARNING: could not fetch ${url} (${(err as Error).message}). Fill source by hand.`;
}

const today = new Date().toISOString().slice(0, 10);

const template = `/**
 * Level ${id} — "${title.replace(/^Level [^-]+-\s*"?|"$/g, '')}".
 * Source: ${url}
 *
 * TODO: note anything surprising here — a name that differs from the popular one, an
 * attribution chain the footer omits, a canon detail that contradicts other pages.
 *
 * All \`lore\` prose must be original writing. Do not copy from the source.
 */
import type { Level } from '../schema';

const level: Level = {
  id: '${id}',
  displayNumber: '${id}',
  // The name used by the CITED page, so the UI never contradicts its own link.
  name: 'TODO',
  // Other names the community uses, if any.
  aliases: [],
  status: 'authored',
  sortKey: ${Number(id)},
  parentId: ${id.includes('.') ? `'${id.split('.')[0]}'` : 'null'},
  // '0'-'5', or 'pending' / 'unknown' / 'habitable' / 'deadzone'.
  survivalClass: 'unknown',

  source: {
    wiki: 'backrooms-wiki-wikidot',
    url: '${url}',
    title: ${JSON.stringify(title)},
    // CC BY-SA 3.0 requires these. The validator rejects the string "TODO".
    authors: ${JSON.stringify(authors)},
    license: 'CC-BY-SA-3.0',
    retrieved: '${today}',
    loreOriginal: true,
    alternateUrls: [],
  },

  lore: {
    // Your own words. Max 600 characters — the cap exists so pasting wiki prose is
    // structurally impossible.
    summary: 'TODO: what this place is, and what it does to a person.',
    sensory: ['TODO'],
    flavour: ['TODO'],
  },

  sim: {
    // 0 = walk straight out, 1 = effectively never. The primary pacing dial.
    exitDifficulty: 0.4,
    traversalSpeed: 900,
    // Multiplies hydration and stamina drain.
    attrition: 1,
    // Multiplies sanity drain.
    dread: 1,

    entities: [],
    phenomena: [],
    outposts: [],
    items: [],

    // At least one. Run \`npm run new:stubs\` afterwards to back-fill targets.
    exits: [
      {
        to: 'TODO',
        kind: 'door',
        rarity: 5,
        label: 'TODO: what it looks like',
        lethalChance: 0,
        lethalCause: 'lost in transit',
        regressive: false,
      },
    ],
  },

  theme: {
    // Every ColorKey is required; the validator checks completeness.
    palette: {
      void: '#0E100F',
      floor: '#3A3A38',
      wall: '#4A4A48',
      accent: '#8FA89B',
      light: '#D9C98A',
      fog: '#B8B8AC',
      shadow: '#141412',
      hazard: '#5C4632',
      stain: '#2A2A28',
      prop: '#63635A',
      water: '#2F3B3A',
    },
    terrain: {
      // roomsAndCorridors | tunnelNetwork | openWater | streetGrid | fieldRows
      painter: 'roomsAndCorridors',
      params: {
        roomScale: 180,
        wallThickness: 32,
        pattern: null,
        stainDensity: 0.2,
        doorFrequency: 0.6,
        lightSpacing: 200,
        openness: 0.4,
      },
    },
    lighting: {
      ambient: 0.5,
      fogOpacity: 0.35,
      // 'none' | 'soft' | 'hard'
      revealMode: 'soft',
      exploredPunch: 0.35,
      wandererLight: null,
      fixtures: 'baked',
      modulators: [{ kind: 'vignette', strength: 0.6, softness: 0.6 }],
    },
    passes: [{ kind: 'grain', strength: 0.14 }],
    minimap: 'full',
  },
};

export default level;
`;

writeFileSync(path, template, 'utf8');

// --- Register it -------------------------------------------------------------
const indexPath = join('src/content/levels', 'index.ts');
let index = readFileSync(indexPath, 'utf8');
const varName = `level${fileId.replace('-', '_')}`;

if (!index.includes(`./level-${fileId}'`)) {
  index = index.replace(
    /(import level\d[^\n]*\n)(?![\s\S]*import level)/,
    `$1import ${varName} from './level-${fileId}';\n`,
  );
  index = index
    .replace(/(\n];\n)$/, `,\n  ${varName}$1`)
    .replace(',\n  ' + varName + '\n];', `,\n  ${varName},\n];`);
  // Simpler, more robust: insert before the closing bracket of the array.
  if (!index.includes(`  ${varName},`)) {
    index = index.replace(/\n\];\s*$/, `,\n  ${varName},\n];\n`);
  }
  writeFileSync(indexPath, index, 'utf8');
}

console.log('');
console.log(`  created  ${path}`);
console.log(`  source   ${url}`);
console.log(`  title    ${title}`);
console.log(`  authors  ${authors.join(', ')}`);
if (note !== '') console.log(`\n  ${note}`);
console.log('');
console.log('  next:');
console.log('    1. fill in the TODOs, especially source.authors and the lore');
console.log('    2. npm run new:stubs        back-fill anything the exits point at');
console.log('    3. npm run validate:content');
console.log('');
