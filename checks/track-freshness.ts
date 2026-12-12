#!/usr/bin/env node
// track-freshness: docs/adr/local/ADR-0001's check. This repository imports its
// own package from npm under an alias; the import may lag the latest release by
// one minor at most, and no newer release may wait more than three days.
// Not shipped: package.json "files" leaves it out. Exit 0 pass, 1 fail.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const MAX_MINORS = 1;
const MAX_DAYS = 3;
const DAY = 24 * 60 * 60 * 1000;

type Version = [number, number, number];
const parse = (v: string): Version | null => {
  const m = v.match(/^(\d+)\.(\d+)\.(\d+)$/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
};
const cmp = (a: Version, b: Version) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
// Minors between two versions; a new major counts as more than any threshold.
const minorsBehind = (from: Version, to: Version) => (to[0] === from[0] ? to[1] - from[1] : Infinity);

export function freshness(root: string, now = Date.now()): { ok: boolean; lines: string[] } {
  const own = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).name as string;
  const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8')) as { packages?: Record<string, { name?: string; version?: string }> };
  const imports = Object.entries(lock.packages ?? {})
    .filter(([path, e]) => /^node_modules\/[^/]+$/.test(path) && e.name === own && e.version);
  if (imports.length !== 1) return { ok: false, lines: [`package-lock.json installs ${own} under ${imports.length} aliases at the root; expected one`] };
  const [[path, { version: imported }]] = imports as [string, { version: string }][];
  const alias = path.slice('node_modules/'.length);
  // --min-release-age=0: npm 12 hides from `view` what .npmrc's cooldown would not install,
  // and the lag counts every release. It prints the times as a one-element array.
  const r = spawnSync('npm', ['view', own, 'time', '--json', '--min-release-age=0'], { cwd: root, encoding: 'utf8' });
  if (r.error || r.status !== 0) return { ok: false, lines: [`npm view ${own} time failed, so the latest release cannot be read: ${(r.stderr || String(r.error)).trim()}`] };
  const out = JSON.parse(r.stdout) as Record<string, string> | Record<string, string>[];
  const times: Record<string, string> = Array.isArray(out) ? Object.assign({}, ...out) : out;
  const at = parse(imported)!;
  const newer = Object.entries(times)
    .flatMap(([v, t]) => { const p = parse(v); return p && cmp(p, at) > 0 ? [{ v, p, t: Date.parse(t) }] : []; })
    .sort((a, b) => cmp(a.p, b.p));
  if (!newer.length) return { ok: true, lines: [`${alias} imports ${own}@${imported}, the latest release`] };
  const latest = newer.at(-1)!;
  const oldest = newer.reduce((a, b) => (b.t < a.t ? b : a));
  const lines: string[] = [];
  let ok = true;
  const behind = minorsBehind(at, latest.p);
  if (behind > MAX_MINORS) {
    ok = false;
    lines.push(`${alias} imports ${own}@${imported}, more than ${MAX_MINORS} minor behind ${latest.v}`);
  }
  const days = (now - oldest.t) / DAY;
  if (days > MAX_DAYS) {
    ok = false;
    lines.push(`${own}@${oldest.v} has waited ${days.toFixed(1)} days to be imported, more than ${MAX_DAYS}`);
  }
  if (ok) lines.push(`${alias} imports ${own}@${imported}; ${latest.v} is out, within ${MAX_MINORS} minor and ${MAX_DAYS} days`);
  else lines.push(`import it: npm install -D ${alias}@npm:${own}@${latest.v}, then npx ontrack plan`);
  return { ok, lines };
}

if (import.meta.main) {
  const { ok, lines } = freshness(process.cwd());
  for (const l of lines) (ok ? console.log : console.error)(`local/ADR-0001: ${l}`);
  process.exitCode = ok ? 0 : 1;
}
