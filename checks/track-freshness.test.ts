import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { barePath } from './test-helpers.ts';
import { freshness } from './track-freshness.ts';

const NOW = Date.parse('2026-12-12T12:00:00Z');
const daysAgo = (d: number) => new Date(NOW - d * 24 * 60 * 60 * 1000).toISOString();

// A repository importing its own package `@o/t` as `self` at `imported`, and an
// `npm` on PATH that prints `times` for `npm view @o/t time --json`, or fails.
function repo(imported: string, times: Record<string, string> | Record<string, string>[] | null, extra: Record<string, object> = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'freshness-'));
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: '@o/t' }));
  writeFileSync(join(dir, 'package-lock.json'), JSON.stringify({ packages: {
    '': { name: '@o/t' },
    'node_modules/self': { name: '@o/t', version: imported },
    'node_modules/zod': { version: '4.0.0' },
    ...extra,
  } }));
  const bin = join(dir, '.bin');
  mkdirSync(bin);
  writeFileSync(join(bin, 'times.json'), JSON.stringify(times ?? {}));
  writeFileSync(join(bin, 'npm'), `#!/bin/sh\necho "$@" > "${join(bin, 'argv')}"\n${times ? `cat "${join(bin, 'times.json')}"` : 'echo "E404 not found" >&2; exit 1'}\n`, { mode: 0o755 });
  return { dir, bin };
}

function run(imported: string, times: Record<string, string> | Record<string, string>[] | null, extra?: Record<string, object>) {
  const { dir, bin } = repo(imported, times, extra);
  const path = process.env.PATH;
  process.env.PATH = [bin, barePath].join(':');
  try {
    return freshness(dir, NOW);
  } finally {
    process.env.PATH = path;
  }
}

const base = { created: daysAgo(30), modified: daysAgo(0), '0.12.0': daysAgo(10) };

test('freshness: the latest release imported', () => {
  const r = run('0.12.0', base);
  assert.equal(r.ok, true);
  assert.match(r.lines[0], /self imports @o\/t@0\.12\.0, the latest release/);
});

test('freshness: one minor behind, released today', () => {
  const r = run('0.12.0', { ...base, '0.13.0': daysAgo(1), '0.13.0-rc.1': daysAgo(2) });
  assert.equal(r.ok, true);
  assert.match(r.lines[0], /0\.13\.0 is out, within 1 minor and 3 days/);
});

test('freshness: two minors behind', () => {
  const r = run('0.12.0', { ...base, '0.13.0': daysAgo(1), '0.14.0': daysAgo(0.5) });
  assert.equal(r.ok, false);
  assert.match(r.lines[0], /more than 1 minor behind 0\.14\.0/);
  assert.match(r.lines.at(-1)!, /npm install -D self@npm:@o\/t@0\.14\.0, then npx ontrack plan/);
});

test('freshness: a new major', () => {
  const r = run('0.12.0', { ...base, '1.0.0': daysAgo(0.1) });
  assert.equal(r.ok, false);
  assert.match(r.lines[0], /behind 1\.0\.0/);
});

test('freshness: a patch waiting more than three days', () => {
  const r = run('0.12.0', { ...base, '0.12.1': daysAgo(4) });
  assert.equal(r.ok, false);
  assert.match(r.lines[0], /@o\/t@0\.12\.1 has waited 4\.0 days to be imported, more than 3/);
});

test('freshness: npm view fails', () => {
  const r = run('0.12.0', null);
  assert.equal(r.ok, false);
  assert.match(r.lines[0], /npm view @o\/t time failed.*E404/);
});

test('freshness: the package imported twice', () => {
  const r = run('0.12.0', base, { 'node_modules/again': { name: '@o/t', version: '0.11.0' } });
  assert.equal(r.ok, false);
  assert.match(r.lines[0], /installs @o\/t under 2 aliases at the root; expected one/);
});

test('freshness: npm 12 prints the times as an array, and sees past the cooldown', () => {
  const { dir, bin } = repo('0.12.0', [{ ...base, '0.14.0': daysAgo(0.5) }]);
  const path = process.env.PATH;
  process.env.PATH = [bin, barePath].join(':');
  let r;
  try {
    r = freshness(dir, NOW);
  } finally {
    process.env.PATH = path;
  }
  assert.equal(r.ok, false);
  assert.match(r.lines[0], /behind 0\.14\.0/);
  assert.match(readFileSync(join(bin, 'argv'), 'utf8'), /^view @o\/t time --json --min-release-age=0$/m);
});
