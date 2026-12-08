// An ADR's `instructions:` name trait keys in backticks; ontrack copies them
// verbatim and checks nothing, so a key renamed in `traits:` would go stale.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const adrDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'adr');

// The frontmatter's `instructions:` items and its dotted trait keys (`a.b.c`).
// ponytail: line-based, the shapes this package's ADRs use.
function read(text: string): { instructions: string[]; keys: Set<string> } {
  const front = (text.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '').split('\n');
  const instructions: string[] = [];
  const keys = new Set<string>();
  let block = '';
  const path: string[] = [];
  for (const line of front) {
    const top = line.match(/^(\w[\w-]*):/);
    if (top) {
      block = top[1];
      continue;
    }
    if (block === 'instructions') {
      const item = line.match(/^\s*-\s+(.*)$/);
      if (item) instructions.push(item[1].replace(/^(["'])(.*)\1$/, '$2'));
    }
    const key = block === 'traits' && line.match(/^( +)([\w-]+):/);
    if (key) {
      const depth = key[1].length / 2 - 1;
      path.length = depth;
      path[depth] = key[2];
      keys.add(path.join('.'));
    }
  }
  return { instructions, keys };
}

// Backticked keys under one of the ADR's trait groups that its traits lack.
export function staleKeys(text: string): string[] {
  const { instructions, keys } = read(text);
  const groups = new Set([...keys].map((k) => k.split('.')[0]));
  return instructions.flatMap((i) => [...i.matchAll(/`([\w-]+(?:\.[\w-]+)+)`/g)].map((m) => m[1]))
    .filter((k) => groups.has(k.split('.')[0]) && !keys.has(k));
}

test('instructions: a key the traits lack is reported', () => {
  const adr = '---\nadr: X\ntraits:\n  writing:\n    glossary:\n    loanwords:\ninstructions:\n  - Follow `writing.vocabulary` and `writing.glossary`.\n---\n';
  assert.deepEqual(staleKeys(adr), ['writing.vocabulary']);
  const nested = '---\ntraits:\n  localization:\n    language:\n      default:\ninstructions:\n  - Use `localization.language.default`.\n---\n';
  assert.deepEqual(staleKeys(nested), []);
});

// AGENTS.md carries every instruction into every session: three per ADR at most.
export function tooMany(text: string): number | null {
  const n = read(text).instructions.length;
  return n > 3 ? n : null;
}

test('instructions: a fourth instruction is reported', () => {
  const adr = '---\ninstructions:\n  - a\n  - b\n  - c\n  - d\n---\n';
  assert.equal(tooMany(adr), 4);
  assert.equal(tooMany('---\ninstructions:\n  - a\n---\n'), null);
});

test('instructions: no ADR holds more than three', () => {
  for (const f of readdirSync(adrDir).filter((n) => /^ADR-\d{4}-.*\.md$/.test(n))) {
    assert.equal(tooMany(readFileSync(join(adrDir, f), 'utf8')), null, f);
  }
});

test('instructions: every trait key an ADR names exists', () => {
  for (const f of readdirSync(adrDir).filter((n) => /^ADR-\d{4}-.*\.md$/.test(n))) {
    assert.deepEqual(staleKeys(readFileSync(join(adrDir, f), 'utf8')), [], f);
  }
});

// An unquoted item holding `: ` parses as a mapping, or fails to parse (#252):
// every item is a double-quoted string, with no `"` or `\` to escape.
export function unquoted(text: string): string[] {
  const front = text.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '';
  const block = front.match(/^instructions:\n((?: {2}- .*\n?)*)/m)?.[1] ?? '';
  return block.split('\n').filter((l) => l && !/^ {2}- "[^"\\]*"$/.test(l));
}

test('instructions: an unquoted item is reported', () => {
  assert.deepEqual(unquoted('---\ninstructions:\n  - Do it: now.\n  - "Ok: fine."\n---\n'), ['  - Do it: now.']);
});

test('instructions: every item is quoted', () => {
  for (const f of readdirSync(adrDir).filter((n) => /^ADR-\d{4}-.*\.md$/.test(n))) {
    assert.deepEqual(unquoted(readFileSync(join(adrDir, f), 'utf8')), [], f);
  }
});
