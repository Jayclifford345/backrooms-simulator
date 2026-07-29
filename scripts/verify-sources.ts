/**
 * `npm run verify:sources`
 *
 * HEAD-checks every cited wiki URL. Link rot is not a reason to block a commit, so this
 * is a deliberate manual/periodic check rather than part of `npm test` — but writing
 * lore against a page that has moved is worth catching, and so is a slug I guessed.
 */
import {
  ALL_LEVELS,
  ENTITIES,
  INFECTIONS,
  ITEMS,
  OUTPOSTS,
  PHENOMENA,
} from '../src/content/registry';

interface Citation {
  what: string;
  url: string;
  title: string;
  authors: string[];
}

const seen = new Map<string, Citation>();
const add = (c: Citation): void => {
  if (!seen.has(c.url)) seen.set(c.url, c);
};

for (const l of ALL_LEVELS) {
  add({
    what: `level ${l.id}`,
    url: l.source.url,
    title: l.source.title,
    authors: l.source.authors,
  });
}
for (const group of [ENTITIES, PHENOMENA, ITEMS, OUTPOSTS, INFECTIONS]) {
  for (const d of group.values()) {
    add({ what: d.id, url: d.source.url, title: d.source.title, authors: d.source.authors });
  }
}

console.log(`\n  verifying ${seen.size} cited pages\n`);

let bad = 0;
for (const c of seen.values()) {
  let status = '?';
  try {
    // Wikidot answers HEAD, and following redirects tells us when a page has moved
    // rather than merely reporting a 301.
    const res = await fetch(c.url, { method: 'HEAD', redirect: 'follow' });
    status = String(res.status);
    if (!res.ok) bad++;
    // A redirect to a different path means the slug in the content is stale.
    else if (new URL(res.url).pathname !== new URL(c.url).pathname) {
      status = `${res.status} -> ${new URL(res.url).pathname}`;
      bad++;
    }
  } catch (err) {
    status = `ERR ${(err as Error).message}`;
    bad++;
  }
  const flag = status === '200' ? '  ok  ' : ' FAIL ';
  console.log(`${flag} ${status.padEnd(28)} ${c.url}`);
  if (status !== '200') {
    console.log(`        cited as "${c.title}" by ${c.authors.join(', ')} (${c.what})`);
  }
}

console.log(`\n  ${seen.size - bad} ok, ${bad} problem(s)\n`);
process.exit(bad > 0 ? 1 : 0);
