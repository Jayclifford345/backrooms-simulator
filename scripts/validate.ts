/**
 * `npm run validate:content`
 *
 * Thin CLI over the pure validator in src/content/validate.ts, so the CLI and the
 * vitest suite can never disagree about what "valid" means.
 */
import { formatResult, validateContent } from '../src/content/validate';

const result = validateContent();

console.log('');
console.log('  content validation');
console.log('  ------------------');
console.log(formatResult(result));
console.log('');
console.log(`  ${result.errors.length} error(s), ${result.warnings.length} warning(s)`);
console.log('');

process.exit(result.errors.length > 0 ? 1 : 0);
