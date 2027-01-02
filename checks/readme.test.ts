// README.md's counts and ADR links, held to the files under adr/ (readme spec).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const readme = readFileSync(join(root, 'README.md'), 'utf8');
const adrs = readdirSync(join(root, 'adr')).filter((f) => /^ADR-\d{4}-.*\.md$/.test(f));

// A `check:` line counts only in the frontmatter: ADR-0001's body holds an example one.
function hasCheck(text: string): boolean {
  const [, front] = text.match(/^---\n([\s\S]*?)\n---/) ?? [];
  return front !== undefined && /^check:/m.test(front);
}

// A top-level scalar of the frontmatter, as ontrack reads `domain:`; undefined when absent or empty.
const scalar = (text: string, key: string) =>
  text.match(/^---\n([\s\S]*?)\n---/)?.[1].match(new RegExp(`^${key}:[ \\t]+(.+?)[ \\t]*$`, 'm'))?.[1];

// The domain table's rows, `| **Domain** (0001, 0002) | …`: ADR number -> the domains that list it.
function tableDomains(text: string): Map<string, string[]> {
  const placed = new Map<string, string[]>();
  for (const [, domain, numbers] of text.matchAll(/^\| \*\*(.+?)\*\* \(([\d, ]+)\) \|/gm)) {
    for (const n of numbers.split(',').map((x) => x.trim())) placed.set(n, [...(placed.get(n) ?? []), domain]);
  }
  return placed;
}

// What the ADRs' `domain:` and the table disagree on, one line per ADR.
function domainGaps(files: Map<string, string>, readmeText: string): string[] {
  const placed = tableDomains(readmeText);
  const gaps = [...files].flatMap(([f, text]) => {
    const domain = scalar(text, 'domain');
    const rows = placed.get(f.slice(4, 8)) ?? [];
    if (!domain) return [`adr/${f} has no domain`];
    return String(rows) === domain ? [] : [`adr/${f} has domain ${domain}, README.md's table places it under ${rows.join(', ') || 'none'}`];
  });
  const numbers = new Set([...files.keys()].map((f) => f.slice(4, 8)));
  return [...gaps, ...[...placed.keys()].filter((n) => !numbers.has(n)).map((n) => `README.md's table lists ${n}, which adr/ does not hold`)];
}

const stated = (re: RegExp) => Number(readme.match(re)?.[1]);

test('readme: frontmatter check lines only', () => {
  assert.equal(hasCheck('---\nadr: X\ncheck: npx a\n---\n'), true);
  assert.equal(hasCheck('---\nadr: X\n---\n\n```yaml\ncheck: npx a\n```\n'), false);
  assert.equal(hasCheck('no frontmatter\ncheck: npx a\n'), false);
});

test('readme: decision count matches adr/', () => {
  assert.equal(stated(/(\d+) decisions/), adrs.length, `README states ${stated(/(\d+) decisions/)} decisions, adr/ holds ${adrs.length}`);
});

test('readme: check count matches frontmatter check lines', () => {
  const checked = adrs.filter((f) => hasCheck(readFileSync(join(root, 'adr', f), 'utf8'))).length;
  const n = stated(/(\d+) of them come with a check/);
  assert.equal(n, checked, `README states ${n} checks, adr/ has ${checked}`);
});

test('readme: every ADR linked, every ADR link resolves', () => {
  const links = [...readme.matchAll(/\]\((adr\/ADR-[^)#]+\.md)/g)].map((m) => m[1]);
  for (const f of adrs) assert.ok(links.includes(`adr/${f}`), `adr/${f} has no link from README.md`);
  for (const l of links) assert.ok(existsSync(join(root, l)), `README.md links ${l}, which does not exist`);
});

test('readme: domain gaps are named', () => {
  const table = '| **Code** (0001, 0002) | x | y |\n| **Decisions & docs** (0003, 0004, 0009) | x | y |\n| **Workflow** (0004) | x | y |\n';
  const files = new Map([
    ['ADR-0001-a.md', '---\nadr: ADR-0001\ndomain: Code\n---\n'],
    ['ADR-0002-b.md', '---\nadr: ADR-0002\n---\n\ndomain: Code\n'],
    ['ADR-0003-c.md', '---\ndomain: Code\n---\n'],
    ['ADR-0004-d.md', '---\ndomain: Workflow\n---\n'],
    ['ADR-0005-e.md', '---\ndomain: Code\n---\n'],
  ]);
  assert.deepEqual(domainGaps(files, table), [
    'adr/ADR-0002-b.md has no domain',
    "adr/ADR-0003-c.md has domain Code, README.md's table places it under Decisions & docs",
    "adr/ADR-0004-d.md has domain Workflow, README.md's table places it under Decisions & docs, Workflow",
    "adr/ADR-0005-e.md has domain Code, README.md's table places it under none",
    "README.md's table lists 0009, which adr/ does not hold",
  ]);
});

test("readme: every ADR's domain is its row in the table", () => {
  const files = new Map(adrs.map((f) => [f, readFileSync(join(root, 'adr', f), 'utf8')]));
  assert.deepEqual(domainGaps(files, readme), []);
});
