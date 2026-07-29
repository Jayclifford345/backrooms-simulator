/**
 * `npm run new:stubs`
 *
 * Reports every exit target that has no level record, so `validate:content` can be made
 * green again after authoring a level whose exits point somewhere new.
 *
 * It prints the spec lines to paste into `src/content/levels/stubs.ts` rather than
 * editing that file: a stub needs a human decision about where a wanderer resurfaces
 * and how likely they are to be lost, and silently inventing those would be worse than
 * asking.
 */
import { ALL_LEVELS, LEVELS } from '../src/content/registry';

const missing = new Map<string, string[]>();

for (const lvl of ALL_LEVELS) {
  for (const ex of lvl.sim.exits) {
    if (LEVELS.has(ex.to)) continue;
    const from = missing.get(ex.to) ?? [];
    from.push(`Level ${lvl.displayNumber} (${ex.kind}: ${ex.label})`);
    missing.set(ex.to, from);
  }
  for (const r of lvl.uncharted?.resurfaceTo ?? []) {
    if (LEVELS.has(r.to)) continue;
    const from = missing.get(r.to) ?? [];
    from.push(`Level ${lvl.displayNumber} (resurfaces here)`);
    missing.set(r.to, from);
  }
}

console.log('');
if (missing.size === 0) {
  console.log('  every exit target resolves. nothing to add.');
  console.log('');
  process.exit(0);
}

console.log(`  ${missing.size} exit target(s) have no level record.`);
console.log('  Add these to SPECS in src/content/levels/stubs.ts, then adjust the');
console.log('  resurfacing weights and lost chance to match how the canon describes them:');
console.log('');

for (const [id, from] of [...missing.entries()].sort()) {
  const sortKey = Number(id);
  console.log(`  // reached from: ${from.join('; ')}`);
  console.log(
    `  { id: '${id}', sortKey: ${Number.isFinite(sortKey) ? sortKey : 'null'}, ` +
      `note: 'TODO: how a wanderer ends up here.', back: SHALLOW, lost: 0.25 },`,
  );
}
console.log('');
process.exit(1);
