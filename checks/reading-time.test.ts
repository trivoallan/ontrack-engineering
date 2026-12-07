// The catalog's examples, ADR-0011 and ADR-0022, hold at most 600 words once
// ruled. ADR-0028's `adr` budget covers an adopter's own ADRs, not these.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const adrDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'adr');

// Words of the body once ruled: no frontmatter, no fenced code, no how-to-rule
// block (marker sentence to `## Consequences`), no Revisions list. Tables count.
export function ruledWords(text: string): number {
  const body = text.replace(/^---\n[\s\S]*?\n---\n/, '')
    .replace(/^```[\s\S]*?^```$/gm, '')
    .replace(/Everything below disappears when you rule[\s\S]*?(?=^## Consequences)/m, '')
    .replace(/^\*\*Revisions\.\*\*[\s\S]*$/m, '');
  return body.split(/\s+/).filter((w) => /\w/.test(w)).length;
}

test('reading time: the count leaves out code, the ruling block and revisions', () => {
  const adr = '---\nadr: X\n---\n# T\n\none two\n\n```\nskip me\n```\n\nEverything below disappears when you rule, skip.\n\n## Consequences\n\nthree\n\n**Revisions.** skip\n- skip\n';
  assert.equal(ruledWords(adr), 5); // T, one, two, Consequences, three
});

for (const f of ['ADR-0011-forge-and-ci.md', 'ADR-0022-review-and-merge.md']) {
  test(`reading time: ${f} fits 600 words once ruled`, () => {
    const n = ruledWords(readFileSync(join(adrDir, f), 'utf8'));
    assert.ok(n <= 600, `${f}: ${n} words once ruled, over 600`);
  });
}
