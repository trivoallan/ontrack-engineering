// Every shipped ADR above revision 1 closes with a Revisions list, one entry per revision (adr-format spec).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const adrs = readdirSync(join(root, 'adr')).filter((f) => /^ADR-\d{4}-.*\.md$/.test(f));

// Revision numbers the list should hold (2..N) and the ones it holds, in order.
function revisions(text: string): { expected: number[]; listed: number[] } {
  // Only the frontmatter's revision: ADR bodies hold filled examples with their own.
  const [, front = ''] = text.match(/^---\n([\s\S]*?)\n---/) ?? [];
  const n = Number(front.match(/^revision:\s*(\d+)/m)?.[1] ?? 0);
  const [, list = ''] = text.split(/^\*\*Revisions\.\*\*/m);
  const listed = [...list.matchAll(/^- Revision (\d+):/gm)].map((m) => Number(m[1]));
  return { expected: Array.from({ length: Math.max(n - 1, 0) }, (_, i) => i + 2), listed };
}

test('adr-revisions: parser', () => {
  const adr = (rev: number, list: string) => `---\nadr: X\nrevision: ${rev}\n---\n\n\`\`\`yaml\nrevision: 9\n\`\`\`\n${list}`;
  assert.deepEqual(revisions(adr(1, '')), { expected: [], listed: [] });
  assert.deepEqual(revisions(adr(3, '**Revisions.**\n\n- Revision 2: a.\n- Revision 3: b.\n')), { expected: [2, 3], listed: [2, 3] });
  assert.deepEqual(revisions(adr(2, '- Revision 2: outside the list.\n')), { expected: [2], listed: [] });
});

test('adr-revisions: one entry per revision above 1', () => {
  const wrong = adrs.flatMap((f) => {
    const { expected, listed } = revisions(readFileSync(join(root, 'adr', f), 'utf8'));
    return String(listed) === String(expected) ? [] : [`adr/${f}: Revisions list holds [${listed}], revision needs [${expected}]`];
  });
  assert.deepEqual(wrong, []);
});

// The shipped ADRs name no track they were adapted from (adr-catalog spec, "No other track is named").
test('adr: no source track named', () => {
  for (const f of [...adrs, '.mdschema.yml']) {
    assert.doesNotMatch(readFileSync(join(root, 'adr', f), 'utf8'), /surdesrails|\bSDR\b|SDR-\d/i, `adr/${f} names surdesrails or an SDR`);
  }
});

// What is wrong with each `requires:`: no list, an entry that is no other ADR of the track, or ADR-0001 left out (adr-format spec, "Requirements of an ADR").
function requirementFaults(files: Map<string, string>): string[] {
  const numbers = new Set([...files.keys()].map((f) => f.slice(0, 8)));
  return [...files].flatMap(([f, text]) => {
    const value = text.match(/^---\n([\s\S]*?)\n---/)?.[1].match(/^requires:(.*)$/m)?.[1].trim();
    if (f.startsWith('ADR-0001')) return value === undefined ? [] : [`adr/${f}: requires others, where it requires none`];
    if (value === undefined) return [`adr/${f}: does not require ADR-0001, which says how it is ruled`];
    const list = value.match(/^\[(.+)\]$/)?.[1];
    if (!list) return [`adr/${f}: requires is "${value}", where it holds a list such as [ADR-0011]`];
    return list.split(',').map((e) => e.trim()).filter((e) => !numbers.has(e) || e === f.slice(0, 8))
      .map((e) => `adr/${f}: requires ${e}, which is no other ADR of the track`)
      .concat(/\bADR-0001\b/.test(list) ? [] : [`adr/${f}: does not require ADR-0001, which says how it is ruled`]);
  });
}

test('adr: faulty requirements are named', () => {
  assert.deepEqual(requirementFaults(new Map([
    ['ADR-0001-a.md', '---\nrequires: [ADR-0002]\n---\n'],
    ['ADR-0002-b.md', '---\nrequires: [ADR-0001, ADR-0002]\n---\n'],
    ['ADR-0003-c.md', '---\nrequires:\n---\n'],
    ['ADR-0004-d.md', '---\nadr: ADR-0004\n---\n\nrequires: [ADR-0001]\n'],
    ['ADR-0005-e.md', '---\nrequires: [ADR-0009]\n---\n'],
    ['ADR-0006-f.md', '---\nrequires: [ADR-0001, ADR-0002]\n---\n'],
  ])), [
    'adr/ADR-0001-a.md: requires others, where it requires none',
    'adr/ADR-0002-b.md: requires ADR-0002, which is no other ADR of the track',
    'adr/ADR-0003-c.md: requires is "", where it holds a list such as [ADR-0011]',
    'adr/ADR-0004-d.md: does not require ADR-0001, which says how it is ruled',
    'adr/ADR-0005-e.md: requires ADR-0009, which is no other ADR of the track',
    'adr/ADR-0005-e.md: does not require ADR-0001, which says how it is ruled',
  ]);
});

test('adr: every requirement is another ADR of the track', () => {
  assert.deepEqual(requirementFaults(new Map(adrs.map((f) => [f, readFileSync(join(root, 'adr', f), 'utf8')]))), []);
});
