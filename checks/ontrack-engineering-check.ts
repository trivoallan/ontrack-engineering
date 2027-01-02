#!/usr/bin/env node
// ontrack-engineering-check <ADR number> [--from <ref>] [--branch <name>] [--draft]
// Runs the check this package ships for one ADR, from the consuming repository's
// root, as called by that ADR's `check:` line through `ontrack check`.
import { readFileSync, readdirSync, mkdtempSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { join, dirname, basename, delimiter, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { isDeepStrictEqual, parseArgs } from 'node:util';
import { parse } from 'yaml';
import { z } from 'zod';
import { HistoryError, baseOf, branchTouches, changedLines, ciTarget, commitsAfter, currentBranch, defaultBranch, rangeTouches, targetOf, versionRange } from './branch-history.ts';
import { PipelineError, readGitlabPipeline, readWorkflow, type Job, type Step, type Trigger, type Workflow } from './pipelines.ts';
import { codeSpanRule, referenceRule } from './reading-load.ts';
import { CheckError, Verdict } from './verdict.ts';
import { frontSummary, parseGlossary, readingRule, renderFiles, sentenceRule, styleName, words } from './glossary.ts';

// A trait value as groupOf returns it, before a schema has looked at it.
type Trait = string | string[];
type Traits = Record<string, Trait>;
type Check = (verdict: Verdict, root: string, file: string, opts: Options) => void;

// The directory under docs/adr/ that holds the repository's copies of this
// package's ADRs: the alias the package is installed under, read from this
// script's own path, node_modules/<alias>/dist/. Empty when the script runs
// from elsewhere (a linked package, this package's own tests).
const pkg = dirname(dirname(fileURLToPath(import.meta.url)));
const NAMESPACE = basename(dirname(pkg)) === 'node_modules' ? basename(pkg) : '';

// The single repository copy of an ADR. With a known namespace, only that
// directory is read. Without one, every directory but `local`, which ontrack
// reserves for the repository's own ADRs and their own numbering.
function findAdr(root: string, number: string): string {
  const base = join(root, 'docs', 'adr');
  const pattern = `docs/adr/${NAMESPACE || '*'}/${number}-*.md`;
  const dirs = existsSync(base)
    ? readdirSync(base, { withFileTypes: true })
        .filter((d) => d.isDirectory() && (NAMESPACE ? d.name === NAMESPACE : d.name !== 'local'))
    : [];
  const hits = dirs.flatMap((d) =>
    readdirSync(join(base, d.name))
      .filter((f) => f.startsWith(`${number}-`) && f.endsWith('.md'))
      .map((f) => join(base, d.name, f)),
  );
  if (hits.length === 0) throw new CheckError(`${number}: no file matches ${pattern}`);
  if (hits.length > 1) throw new CheckError(`${number}: several files match ${pattern}: ${hits.join(', ')}`);
  return hits[0];
}

// How a message names another ADR of this package: <namespace>/<number> once installed.
const ref = (number: string) => (NAMESPACE ? `${NAMESPACE}/${number}` : number);

// A scalar as ontrack reads it: trailing ` # comment` cut, one pair of quotes removed.
function scalar(raw: string): string {
  let v = raw.replace(/\s+#.*$/, '').trim();
  if (v.length >= 2 && (v[0] === '"' || v[0] === "'") && v.at(-1) === v[0]) v = v.slice(1, -1);
  return v;
}

// --- The decided traits (ontrack ADR-0037): `ontrack check` hands every command
// ONTRACK_TRAITS, one JSON object merging the traits of every ADR in force, so a
// check never parses a traits block nor follows `supersedes:` itself.

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
const isMap = (v: unknown): v is Record<string, Json> => typeof v === 'object' && v !== null && !Array.isArray(v);

// Set by main before a check runs.
let DECIDED: Record<string, Json> = {};

// One value as the schemas read it: YAML gave numbers, booleans and null, a schema wants text.
const text = (v: Json): string => (v === null ? '' : typeof v === 'string' ? v : typeof v === 'object' ? JSON.stringify(v) : String(v));

// The keys of `traits.<group>`: a value is text or a list of texts, '' when empty;
// a nested map reads as dotted keys (ADR-0002's `language: { default: … }` as
// `language.default`). null when no ADR in force decides the group.
function groupOf(group: string): Traits | null {
  const g = DECIDED[group];
  if (!isMap(g)) return null;
  const traits: Traits = {};
  const add = (prefix: string, value: Json) => {
    if (isMap(value)) for (const [k, v] of Object.entries(value)) add(`${prefix}.${k}`, v);
    else traits[prefix] = Array.isArray(value) ? value.map(text) : text(value);
  };
  for (const [k, v] of Object.entries(g)) add(k, v);
  return traits;
}

// `traits.<group>`, or its `key`, as a list of maps (ADR-0033 `reviews`, ADR-0014 `tracking.signals`):
// null when no ADR in force decides it, or when it is empty.
function entriesOf(group: string, key?: string): Record<string, Trait>[] | null {
  const at = DECIDED[group];
  const g = key === undefined ? at : isMap(at) ? at[key] : undefined;
  if (g === undefined || g === null) return null;
  return (Array.isArray(g) ? g : [g]).map((e) => (isMap(e)
    ? Object.fromEntries(Object.entries(e).map(([k, v]) => [k, Array.isArray(v) ? v.map(text) : text(v)]))
    : {}));
}

// ONTRACK_TRAITS, or, for a run by hand (a mise task, a test), the same object
// built by the ontrack the repository installs, else the one beside this script.
async function decided(root: string): Promise<Record<string, Json>> {
  const raw = process.env.ONTRACK_TRAITS;
  if (raw !== undefined) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = undefined;
    }
    if (!isMap(parsed)) throw new CheckError('ONTRACK_TRAITS is not a JSON object; run this check through `npx ontrack check`');
    return parsed;
  }
  for (const from of [join(root, 'package.json'), fileURLToPath(import.meta.url)]) {
    let dir: string;
    try {
      dir = dirname(createRequire(from).resolve('@trivoallan/ontrack/package.json'));
    } catch {
      continue;
    }
    // ponytail: ontrack exports no API (ADR-0037 defers one); these two modules are what `check` itself calls.
    const { adrsInForce } = await import(pathToFileURL(join(dir, 'dist', 'src', 'instructions.js')).href);
    const { decidedTraits } = await import(pathToFileURL(join(dir, 'dist', 'src', 'check.js')).href);
    // Before 0.12.0, ontrack neither passes ONTRACK_TRAITS nor builds it.
    if (typeof adrsInForce !== 'function' || typeof decidedTraits !== 'function') {
      throw new CheckError(`ONTRACK_TRAITS is not set, and the @trivoallan/ontrack in ${dir} is older than 0.12.0: update it, then run this check through \`npx ontrack check\``);
    }
    try {
      return decidedTraits(adrsInForce(root));
    } catch (e) {
      throw new CheckError((e as Error).message);
    }
  }
  throw new CheckError('ONTRACK_TRAITS is not set, and no @trivoallan/ontrack is installed to read the rulings: run this check through `npx ontrack check`');
}

// A top-level key of the frontmatter (`status`, `adr`, `supersedes`): a scalar,
// a flow list, or a block list of `- item` lines; undefined when absent.
function frontKey(text: string, key: string): Trait | undefined {
  const lines = text.split(/\r?\n/);
  const end = lines[0] === '---' ? lines.indexOf('---', 1) : -1;
  if (end === -1) return undefined;
  const front = lines.slice(1, end);
  const i = front.findIndex((l) => l.startsWith(`${key}:`));
  if (i === -1) return undefined;
  const v = scalar(front[i].slice(key.length + 1));
  if (v.startsWith('[') && v.endsWith(']')) return v.slice(1, -1).split(',').map((s) => scalar(s)).filter(Boolean);
  if (v) return v;
  const items: string[] = [];
  for (const l of front.slice(i + 1)) {
    const m = l.match(/^\s*-\s*(.*)$/);
    if (!m) break;
    items.push(scalar(m[1]));
  }
  return items.length ? items : '';
}

// --- Trait schemas (ADR-0005): each check declares the shape of the keys it reads.

// One value: a non-empty string, never a list. A list: strings, possibly none.
const one = () => z.string().min(1);
const list = () => z.array(z.string());

// The keys of `traits.<group>` validated against `schema`, or a CheckError whose
// message the adr-checks spec fixes for that kind of issue, naming <group>.<key>.
function traitsOf<S extends z.ZodObject>(schema: S, number: string, group: string, file: string): z.infer<S> {
  const raw: Traits = groupOf(group) ?? {};
  const parsed = schema.safeParse(raw);
  if (parsed.success) return parsed.data;
  const issue = parsed.error.issues[0];
  const key = String(issue.path[0]);
  const name = `${number}: ${group}.${key}`;
  const at = raw[key];
  const value = Array.isArray(at) && typeof issue.path[1] === 'number' ? at[issue.path[1]] : at;
  if (value === undefined || value === '' || issue.code === 'too_small') {
    throw new CheckError(`${name} is not set in ${file}; the ADR is not ruled`);
  }
  if (issue.code === 'invalid_value') throw new CheckError(`${name} has an unknown value: ${value}`);
  if (issue.code === 'invalid_type' && issue.expected === 'array') throw new CheckError(`${name} is not a list in ${file}`);
  const expected = issue.code === 'invalid_type' && issue.expected === 'string' ? 'one value' : issue.message;
  throw new CheckError(`${name} is not ${expected} in ${file}`);
}

// How a message names the entry at index `n` of `list`, with the value that tells it from the others.
const entryName = (list: string, n: number, id?: Trait) => `${list} entry ${n + 1}${typeof id === 'string' && id ? ` (${id})` : ''}`;

// One entry of a list of maps validated against `schema`, or a CheckError that `name` opens and that names the key.
function entryOf<S extends z.ZodObject>(schema: S, entry: Record<string, Trait>, name: string): z.infer<S> {
  const parsed = schema.safeParse(entry);
  if (parsed.success) return parsed.data;
  const issue = parsed.error.issues[0];
  const key = String(issue.path[0]);
  const value = entry[key];
  if (value === undefined || value === '') throw new CheckError(`${name}: ${key} is not set`);
  if (issue.code === 'invalid_value') throw new CheckError(`${name}: ${key} has an unknown value: ${String(value)}`);
  if (issue.code === 'too_small') throw new CheckError(`${name}: ${key} is empty`);
  throw new CheckError(`${name}: ${key} is not ${issue.code === 'invalid_type' ? (issue.expected === 'array' ? 'a list' : 'one value') : issue.message}`);
}

function resolveFrom(root: string, id: string): string {
  try {
    return createRequire(join(root, 'package.json')).resolve(id);
  } catch {
    throw new CheckError(`ADR-0006: commits.tool is commitlint, but ${id.replace(/\/package\.json$/, '')} is not installed in this repository`);
  }
}

// `scopes` is read only when commitlint runs.
const CommitsTool = z.object({ tool: z.enum(['commitlint', 'hook', 'none']) });
const CommitsScopes = z.object({ scopes: list() });

// The base of the commits a check reads (baseOf), said in the words of its ruling, `name`.
function rulingBase(verdict: Verdict, root: string, name: string, from: string): string | null {
  try {
    const found = baseOf(root, from);
    if (found === null) verdict.fact(`${name.split(':')[0]}: no origin remote yet, so every commit is read`);
    return found;
  } catch (e) {
    throw e instanceof HistoryError ? new CheckError(`${name}, but ${e.message}`) : e;
  }
}

// A repository sets the type and the scope of Dependabot's messages (`commit-message`), not their
// wording: a capital after the prefix, a long title, long lines in the body.
const DEPENDABOT_RULES = { 'subject-case': [0], 'header-max-length': [0], 'body-max-line-length': [0], 'footer-max-line-length': [0] };

function commits(verdict: Verdict, root: string, file: string, { from }: Options): void {
  const { tool } = traitsOf(CommitsTool, 'ADR-0006', 'commits', file);
  if (tool === 'hook' || tool === 'none') {
    verdict.fact(`ADR-0006: commits.tool is ${tool}, nothing to check`);
    return;
  }
  const { scopes } = traitsOf(CommitsScopes, 'ADR-0006', 'commits', file);
  const since = rulingBase(verdict, root, `ADR-0006: commits.tool is ${tool}`, from);

  const conventional = resolveFrom(root, '@commitlint/config-conventional');
  const cli = join(dirname(resolveFrom(root, '@commitlint/cli/package.json')), 'cli.js');
  const { name } = currentBranch(root);
  const byDependabot = name.startsWith('dependabot/') && toolBranch(root, name).ruled?.tool === 'dependabot';
  if (byDependabot) verdict.fact(`ADR-0006: ${name} is a Dependabot branch (${ref('ADR-0018')} dependencies.updater: dependabot), so the case and length rules are off`);
  const rules = {
    ...(scopes.length ? { 'scope-enum': [2, 'always', scopes] } : { 'scope-empty': [2, 'always'] }),
    ...(byDependabot ? DEPENDABOT_RULES : {}),
  };
  // Outside the repository, removed afterwards: the check writes nothing in it.
  const tmp = mkdtempSync(join(tmpdir(), 'ontrack-engineering-check-'));
  try {
    const config = join(tmp, 'commitlint.config.mjs');
    writeFileSync(config, `export default ${JSON.stringify({ extends: [conventional], rules })};\n`);
    // Without --from, commitlint reads every commit up to --to.
    const range = since === null ? [] : ['--from', since];
    const run = spawnSync(process.execPath, [cli, '--config', config, ...range, '--to', 'HEAD'], {
      cwd: root,
      stdio: 'inherit',
    });
    verdict.tool(run.status ?? 1);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

// --- Wiring: a ruled trait implies files the repository tracks. Presence only.

// Tracked files only: wiring that was never committed is not wiring.
function tracked(root: string): string[] {
  const r = spawnSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' });
  if (r.status !== 0) throw new CheckError(`git ls-files failed in ${root}: ${r.stderr.trim()}`);
  return r.stdout.split('\0').filter(Boolean);
}

const esc = (s: string) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&');

// `*` matches within one path segment, `**/` any folders or none.
// ponytail: only the two forms the table uses, not full glob syntax.
function pattern(p: string): RegExp {
  const segment = (part: string) => part.split('*').map(esc).join('[^/]*');
  return new RegExp(`^${p.split('**/').map(segment).join('(?:.*/)?')}$`);
}

const matching = (files: string[], alts: string[]) => {
  const res = alts.map(pattern);
  return files.filter((f) => res.some((r) => r.test(f)));
};

// A relative path as a prefix of tracked paths: `./docs` -> `docs/`, `.` -> ``.
const prefix = (p: string) => {
  const d = p.replace(/^\.\/?/, '').replace(/\/+$/, '');
  return d ? `${d}/` : '';
};

// The files the entry `path` of a value per path covers: for each file the longest path wins,
// and `default` takes those no path holds.
const filesOf = (files: string[], paths: string[], path: string) => files.filter((f) => {
  const [longest = 'default'] = paths.filter((p) => p !== 'default' && f.startsWith(p)).sort((a, b) => b.length - a.length);
  return longest === path;
});

function holds(root: string, file: string, strings: string[]): boolean {
  try {
    const text = readFileSync(join(root, file), 'utf8');
    return strings.some((s) => text.includes(s));
  } catch {
    return false; // tracked but deleted from the working tree
  }
}

// What a row looks for: files matching each list of alternatives, a file
// holding one of some strings, a file holding one string from each list, or
// any file under a path.
type Row = { note?: string } & (
  | { exists: string[][] }
  | { contains: { in: string[]; any: string[] } }
  | { containsAll: { in: string[]; all: string[][] } }
  | { path: string }
  | { fail: string }
);
// ctx.traits holds the entries of the ADR validated so far: { <group>: { <key>: value } }.
// `byPath`: the key also takes one value per path (ADR-0001 rule 10), and the row applies to each.
type Entry = { group: string; key: string; byPath?: true; row: (value: string, ctx: { root: string; traits: Record<string, Record<string, string>> }) => Row | null };

// { found } or { fail }, for one row against the tracked files.
function evaluate(row: Row, files: string[], root: string): { found?: string; fail?: string } {
  if ('fail' in row) return row; // the value itself is at fault, whatever is tracked
  if ('exists' in row) {
    const found = [];
    const missing = [];
    for (const alts of row.exists) {
      const hit = matching(files, alts)[0];
      if (hit) found.push(hit);
      else missing.push(alts.join(' or '));
    }
    return missing.length ? { fail: `no tracked file matches ${missing.join('; ')}` } : { found: found.join(', ') };
  }
  if ('contains' in row) {
    const { in: where, any } = row.contains;
    const hit = matching(files, where).find((f) => holds(root, f, any));
    return hit ? { found: hit } : { fail: `no tracked file matching ${where.join(' or ')} holds ${any.join(' or ')}` };
  }
  if ('containsAll' in row) {
    const { in: where, all } = row.containsAll;
    const hit = matching(files, where).find((f) => all.every((any) => holds(root, f, any)));
    return hit ? { found: hit } : { fail: `no tracked file matching ${where.join(' or ')} holds ${all.map((any) => any.join(' or ')).join(', and ')}` };
  }
  const dir = prefix(row.path);
  const hit = files.find((f) => f.startsWith(dir));
  return hit ? { found: hit } : { fail: `no tracked file under ${dir || './'}` };
}

const WORKFLOWS = ['.github/workflows/*.yml', '.github/workflows/*.yaml'];
const inWorkflow = (...any: string[]): Row => ({ contains: { in: WORKFLOWS, any } });
// Every path where Renovate reads its configuration, `package.json` aside. ADR-0018 and ADR-0032 share it.
const RENOVATE = [
  'renovate.json', 'renovate.jsonc', 'renovate.json5',
  '.github/renovate.json', '.github/renovate.jsonc', '.github/renovate.json5',
  '.gitlab/renovate.json', '.gitlab/renovate.jsonc', '.gitlab/renovate.json5',
  '.renovaterc', '.renovaterc.json', '.renovaterc.jsonc', '.renovaterc.json5',
];
const byValue = (rows: Record<string, Row>) => (value: string) => rows[value] ?? null;

// ADR-0008's rows; its check (docs, below) adds the channels.
const DOCS_ROWS: Entry[] = [
  { group: 'docs', key: 'tool', row: byValue({
    starlight: { contains: { in: ['**/package.json'], any: ['@astrojs/starlight'] } },
    docusaurus: { exists: [['**/docusaurus.config.js', '**/docusaurus.config.mjs', '**/docusaurus.config.ts']] },
    mkdocs: { exists: [['**/mkdocs.yml']] },
  }) },
  { group: 'docs', key: 'root', row: (v) => ({ path: v }) },
];

// ADR-0011 forge.vendor, as an accepted copy rules it; anything else reads as GitHub.
const onGitLab = (root: string) => toolRuling(root, 'ADR-0011', 'forge', 'vendor').value === 'gitlab';

// A row whose every path is under .github/ says nothing of a GitLab repository.
function githubOnly(row: Row): boolean {
  const paths = 'exists' in row ? row.exists.flat() : 'contains' in row ? row.contains.in : 'containsAll' in row ? row.containsAll.in : [];
  return paths.length > 0 && paths.every((p) => p.startsWith('.github/'));
}

const gate: Row = { exists: [WORKFLOWS] };

// ADR number -> traits it wires. `row(value, ctx)` returns a row, or null for
// "nothing to check". ctx: { root, traits: { <group>: { <key>: validated value } } }.
const WIRING: Record<string, Entry[]> = {
  'ADR-0010': [
    // Fixed path: ADR-0010 revision 2, the architecture document does not move with docs.root.
    { group: 'architecture', key: 'document', row: (v) => v === 'arc42'
      ? { exists: Array.from({ length: 12 }, (_, i) => {
        const section = `docs/architecture/arc42/${String(i + 1).padStart(2, '0')}-*`;
        return [`${section}.md`, `${section}.mdx`];
      }) }
      : null },
    { group: 'architecture', key: 'model', row: byValue({ likec4: { exists: [['**/*.c4', '**/*.likec4']] } }) },
  ],
  'ADR-0012': [
    { group: 'delivery', key: 'release_tool', row: byValue({ 'release-please': inWorkflow('googleapis/release-please-action') }) },
    { group: 'delivery', key: 'target', byPath: true, row: byValue({ container: { exists: [['**/Dockerfile', '**/Containerfile']] } }) },
    { group: 'deployment', key: 'manifests', row: (v) => (v === 'none' || v.includes('://') ? null : { path: v }) },
  ],
  'ADR-0018': [
    { group: 'dependencies', key: 'updater', row: byValue({
      dependabot: { exists: [['.github/dependabot.yml', '.github/dependabot.yaml']] },
      renovate: { exists: [RENOVATE] },
    }) },
    // ponytail: no row with renovate, whose automerge lives in its own config.
    { group: 'dependencies', key: 'automerge', row: (v, { traits }) =>
      (v === 'patch' || v === 'minor') && traits.dependencies?.updater === 'dependabot'
        ? inWorkflow('dependabot/fetch-metadata')
        : null },
  ],
  'ADR-0021': [
    { group: 'supply_chain', key: 'build_level', row: (v) => (['1', '2', '3'].includes(v)
      ? inWorkflow('actions/attest-build-provenance', '--provenance', 'pypa/gh-action-pypi-publish')
      : null) },
  ],
  'ADR-0024': [
    // CodeQL's analyze step uploads its own SARIF. Any other tool: its name and its SARIF's
    // destination in one workflow, so Grype's upload-sarif alone does not count.
    { group: 'code_scanning', key: 'tool', row: (v) => {
      if (v === 'none') return null;
      if (v === 'codeql') return inWorkflow('github/codeql-action/analyze');
      return { containsAll: { in: WORKFLOWS, all: [[v], ['github/codeql-action/upload-sarif', 'actions/upload-artifact']] } };
    } },
    // The threshold lives in the ruleset (read by codeScanning) and the workflow's flags: not wired.
    { group: 'code_scanning', key: 'fail_on', row: () => null },
  ],
};

function wiring(number: string, entries: Entry[]): Check {
  return (verdict, root, file) => {
    const gitlab = onGitLab(root);
    const traits: Record<string, Record<string, string>> = {};
    let files: string[] | undefined;
    for (const { group, key, byPath, row } of entries) {
      const name = `${number}: ${group}.${key}`;
      const ruled = DECIDED[group];
      const perPath = byPath && isMap(ruled) ? ruled[key] : null;
      if (isMap(perPath)) {
        // ADR-0001's check says what is wrong with a path or a value; here, only what a value implies.
        files ??= tracked(root);
        for (const [path, value] of Object.entries(perPath)) {
          const at = `${name}, ${path},`;
          if (value === null || value === '' || typeof value === 'object') {
            verdict.fault(`${at} is not ${value && typeof value === 'object' ? 'one value' : 'set'} in ${file}`);
            continue;
          }
          const r = row(text(value), { root, traits });
          if (!r) {
            verdict.fact(`${at} is ${text(value)}, nothing to check`);
            continue;
          }
          const result = evaluate(r, filesOf(files, Object.keys(perPath), path), root);
          if (result.fail) verdict.fault(`${at} is ${text(value)}, but ${result.fail} there`);
          else verdict.fact(`${at} is ${text(value)}, found ${result.found}`);
        }
        continue;
      }
      // Every entry is validated, so one run reports every key at fault.
      const value = verdict.attempt(() => traitsOf(z.object({ [key]: one() }), number, group, file)[key]);
      if (value === null) continue;
      (traits[group] ??= {})[key] = value;
      const r = row(value, { root, traits });
      if (!r) {
        verdict.fact(`${name} is ${value}, nothing to check`);
        continue;
      }
      if (gitlab && githubOnly(r)) {
        verdict.gap(`${name} is ${value}, not measured on GitLab, not checked`);
        continue;
      }
      files ??= tracked(root);
      const result = evaluate(r, files, root);
      if (result.fail) verdict.fault(`${name} is ${value}, but ${result.fail}`);
      else verdict.fact(`${name} is ${value}, found ${result.found}${r.note ? `; ${r.note}` : ''}`);
    }
  };
}

// ADR-0018: the wiring rows, then, in GitHub Actions, "Allow auto-merge", which `gh pr merge --auto` needs.
// ponytail: dependabot only; Renovate can merge without GitHub's auto-merge (platformAutomerge: false).
function dependencies(verdict: Verdict, root: string, file: string, opts: Options): void {
  wiring('ADR-0018', WIRING['ADR-0018'])(verdict, root, file, opts);
  const traits = groupOf('dependencies');
  if (traits?.updater !== 'dependabot' || !['patch', 'minor'].includes(String(traits?.automerge)) || onGitLab(root)) return;
  autoMergeSetting(verdict, root, String(traits.automerge));
}

// A GH_TOKEN that cannot see the repository: GraphQL answers "Could not resolve to a
// Repository", REST a 404 on repos/<owner>/<name>. Name the token to pass, not the symptom.
function blindToken(number: string, repo: string, stderr: string, rest = false): CheckError | null {
  if (!(rest ? /HTTP 404/ : /Could not resolve to a Repository/).test(stderr)) return null;
  return new CheckError(`${number}: GH_TOKEN cannot read ${repo}. Give this step GH_TOKEN: \${{ github.token }}; a GitHub App token needs this repository in its installation.`);
}

function autoMergeSetting(verdict: Verdict, root: string, automerge: string): void {
  const name = `ADR-0018: dependencies.automerge is ${automerge}`;
  if (process.env.GITHUB_ACTIONS !== 'true') {
    verdict.gap('ADR-0018: "Allow auto-merge" not read outside GitHub Actions');
    return;
  }
  const [owner, repo] = (process.env.GITHUB_REPOSITORY ?? '').split('/');
  if (!owner || !repo) throw new CheckError(`${name}, but GITHUB_REPOSITORY is not set, so "Allow auto-merge" cannot be read`);
  const query = 'query($owner:String!,$name:String!){repository(owner:$owner,name:$name){autoMergeAllowed}}';
  const r = spawnSync('gh', ['api', 'graphql', '-f', `query=${query}`, '-F', `owner=${owner}`, '-F', `name=${repo}`, '--jq', '.data.repository.autoMergeAllowed'], { cwd: root, encoding: 'utf8' });
  if (isEnoent(r.error)) throw new CheckError(`${name}, but gh is not installed, so "Allow auto-merge" cannot be read`);
  if (r.error) throw r.error;
  if (r.status !== 0) throw blindToken('ADR-0018', `${owner}/${repo}`, r.stderr) ?? new CheckError(`${name}, but gh api graphql failed, so "Allow auto-merge" cannot be read: ${r.stderr.trim()}`);
  const allowed = r.stdout.trim();
  if (allowed === 'true') {
    verdict.fact(`${name}, "Allow auto-merge" is on`);
    return;
  }
  if (allowed !== 'false') throw new CheckError(`${name}, but gh api graphql did not return autoMergeAllowed`);
  verdict.fault(`${name}, but "Allow auto-merge" is off in the repository settings, so gh pr merge --auto fails`);
}

// --- Checks that run a tool on the branch, as ADR-0006 runs commitlint.

// Traits that name a tool outside the package manager (ADR-0025). The value is the
// binary, `none` names nothing; `known` are the values this package's checks run.
// Not a trait: the list follows from those ADRs' rulings, as TOOLS below.
const PINNED: [adr: string, group: string, key: string, known: string[]][] = [
  ['ADR-0015', 'secrets', 'guard', ['gitleaks', 'betterleaks']],
  ['ADR-0011', 'forge', 'audit', ['zizmor']],
];

const isEnoent = (e: Error | undefined) => (e as NodeJS.ErrnoException | undefined)?.code === 'ENOENT';

// `mise which <name>` from the repository's root: the binary mise.toml and mise.lock pin.
// Fails closed: an untrusted mise.toml, an undeclared or uninstalled tool, all give `error`.
function miseWhich(root: string, name: string): { path?: string; error?: string; noMise?: true } {
  const r = spawnSync('mise', ['-C', root, 'which', name], { cwd: root, encoding: 'utf8' });
  if (isEnoent(r.error)) return { noMise: true };
  if (r.error) throw r.error;
  return r.status === 0 && r.stdout.trim() ? { path: r.stdout.trim() } : { error: r.stderr.trim() || `mise does not find ${name}` };
}

const HINT = 'run `mise trust && mise install --locked` in this repository';

// A pinned tool (one PINNED names) never comes from node_modules/.bin, where any npm
// package's bin may sit: from mise when ADR-0025 rules it, else from PATH. Any other
// tool: the repository's own copy first, then PATH. Its report goes straight to our output.
function runTool(root: string, name: string, args: string[], trait: string): number {
  const pinned = PINNED.some(([, , , known]) => known.includes(name));
  let bin = name;
  let where = 'on PATH';
  if (pinned && toolRuling(root, 'ADR-0025', 'tools', 'manager').value === 'mise') {
    const m = miseWhich(root, name);
    if (m.noMise) throw new CheckError(`${trait}, but mise is not installed (${ref('ADR-0025')} tools.manager: mise); install mise, then ${HINT}`);
    if (!m.path) throw new CheckError(`${trait}, but mise does not provide ${name} (${ref('ADR-0025')} tools.manager: mise): ${m.error}\nPin ${name} in mise.toml and mise.lock, then ${HINT}`);
    bin = m.path;
    where = `at ${m.path}`;
  }
  const PATH = pinned ? process.env.PATH : [join(root, 'node_modules', '.bin'), process.env.PATH].join(delimiter);
  if (!pinned) where = 'in node_modules/.bin and on PATH';
  const r = spawnSync(bin, args, { cwd: root, stdio: 'inherit', env: { ...process.env, PATH } });
  if (isEnoent(r.error)) throw new CheckError(`${trait}, but ${name} is not installed (looked ${where})`);
  if (r.error) throw r.error;
  return r.status ?? 1;
}

const Branching = z.object({ prefixes: list().min(1) });

// Branches opened by the release and update tools (ADR-0012, ADR-0018): their names are
// the tool's, not the repository's. Not a trait: the list follows from those ADRs'
// rulings, and an unruled ADR (missing, empty key, other tool) exempts nothing.
const TOOLS: [adr: string, group: string, key: string, prefixes: Record<string, string>][] = [
  ['ADR-0012', 'delivery', 'release_tool', { 'release-please': 'release-please--', 'releaser-pleaser': 'releaser-pleaser--' }],
  ['ADR-0018', 'dependencies', 'updater', { dependabot: 'dependabot/', renovate: 'renovate/' }],
];

// What the repository rules for `group.key`, as ONTRACK_TRAITS holds it, whichever
// ADR in force decides it. Unruled, `why` says whether ADR `adr` is missing (`found`
// false), not accepted, or ruled away (superseded, or the key left out). Several
// files matching `adr` still throw.
function toolRuling(root: string, adr: string, group: string, key: string): { found: boolean; value?: unknown; why?: string } {
  const value = groupOf(group)?.[key];
  if (value !== undefined) return { found: true, value };
  let file: string;
  try {
    file = findAdr(root, adr);
  } catch (e) {
    if (e instanceof CheckError && /no file matches/.test(e.message)) return { found: false };
    throw e;
  }
  const status = frontKey(readFileSync(file, 'utf8'), 'status');
  if (status !== 'accepted') return { found: true, why: `${ref(adr)} is ${status || 'without a status'}, not accepted` };
  return { found: true, why: `no ADR in force rules ${group}.${key}` };
}

// The tool that opened the branch `name`, when an ADR in force rules it; else `hint` says why
// the name is not exempt, empty when no known tool opens such a name.
function toolBranch(root: string, name: string): { ruled?: { tool: string; ruling: string }; hint: string } {
  // Only a name opened by a known tool reads ADR-0012 and ADR-0018.
  const row = TOOLS.find(([, , , prefixes]) => Object.values(prefixes).some((p) => name.startsWith(p)));
  if (!row) return { hint: '' };
  const [adr, group, key, toolPrefixes] = row;
  const [tool, prefix] = Object.entries(toolPrefixes).find(([, p]) => name.startsWith(p)) ?? [];
  const { found, value, why } = toolRuling(root, adr, group, key);
  if (typeof value === 'string' && Object.hasOwn(toolPrefixes, value) && toolPrefixes[value] === prefix) {
    return { ruled: { tool: value, ruling: `${ref(adr)} ${group}.${key}: ${value}` }, hint: '' };
  }
  if (why) return { hint: ` (not exempt: ${why})` };
  return { hint: found ? ` (not exempt: ${ref(adr)} ${group}.${key} is not ${tool})` : ` (not exempt: no ${ref(adr)} in docs/adr/*/ rules ${group}.${key})` };
}

function branching(verdict: Verdict, root: string, file: string, { branch }: Options): void {
  // Both parts run, so one run shows every problem.
  verdict.attempt(() => branchName(verdict, root, traitsOf(Branching, 'ADR-0009', 'branching', file).prefixes, branch));
  verdict.attempt(() => mergeSettings(verdict, root, file));
}

// The merge methods each value of branching.merge leaves on; the other two are off.
const MERGE_FIELDS = { squash: 'squashMergeAllowed', 'merge-commit': 'mergeCommitAllowed', rebase: 'rebaseMergeAllowed' } as const;
const Merging = z.object({ model: z.enum(['github-flow', 'trunk-based', 'gitflow']), merge: z.enum(['squash', 'merge-commit', 'rebase']) });

// Revision 2: the forge's merge settings match branching.merge (and, with github-flow, a merged
// branch is deleted). Read in GitHub Actions only, as ADR-0022's ruleset: locally, whether gh is
// signed in would decide the result. GraphQL, as the token of a read-only job sees these fields there.
function mergeSettings(verdict: Verdict, root: string, file: string): void {
  if (onGitLab(root)) return gitlabMergeSettings(verdict, root, file);
  if (process.env.GITHUB_ACTIONS !== 'true') {
    verdict.gap('ADR-0009: merge settings not read outside GitHub Actions');
    return;
  }
  const { model, merge } = traitsOf(Merging, 'ADR-0009', 'branching', file);
  const [owner, name] = (process.env.GITHUB_REPOSITORY ?? '').split('/');
  if (!owner || !name) throw new CheckError('ADR-0009: GITHUB_REPOSITORY is not set, so the merge settings cannot be read');
  const query = 'query($owner:String!,$name:String!){repository(owner:$owner,name:$name){mergeCommitAllowed squashMergeAllowed rebaseMergeAllowed deleteBranchOnMerge}}';
  const r = spawnSync('gh', ['api', 'graphql', '-f', `query=${query}`, '-F', `owner=${owner}`, '-F', `name=${name}`, '--jq', '.data.repository'], { cwd: root, encoding: 'utf8' });
  if ((r.error as NodeJS.ErrnoException | undefined)?.code === 'ENOENT') throw new CheckError('ADR-0009: gh is not installed, so the merge settings cannot be read');
  if (r.error) throw r.error;
  if (r.status !== 0) throw blindToken('ADR-0009', `${owner}/${name}`, r.stderr) ?? new CheckError(`ADR-0009: gh api graphql failed, so the merge settings cannot be read: ${r.stderr.trim()}`);
  let repo: Record<string, unknown>;
  try {
    repo = JSON.parse(r.stdout);
  } catch {
    throw new CheckError('ADR-0009: gh api returned merge settings that are not JSON');
  }
  const wrong = Object.entries(MERGE_FIELDS)
    .filter(([method, field]) => (repo?.[field] === true) !== (method === merge))
    .map(([method, field]) => `${method} is ${repo?.[field] === true ? 'allowed' : 'not allowed'}`);
  if (model === 'github-flow' && repo?.deleteBranchOnMerge !== true) wrong.push('merged branches are not deleted');
  if (!wrong.length) {
    verdict.fact(`ADR-0009: the repository allows only ${merge} merges${model === 'github-flow' ? ' and deletes merged branches' : ''}, as branching rules`);
    return;
  }
  verdict.fault(`ADR-0009: branching.merge is ${merge} and branching.model ${model}, but in the repository settings ${wrong.join(', ')}`);
}

// On GitLab, read in GitLab CI only, with a GITLAB_TOKEN the project provides (a project access
// token with read_api): the job token cannot read the project's settings. Without it, not read.
// ponytail: squash checks squash_option only; merge_method is free, so a merge commit may follow the squash.
const GITLAB_MERGE: Record<string, { squash: string; method?: string[] }> = {
  squash: { squash: 'always' },
  'merge-commit': { squash: 'never', method: ['merge'] },
  rebase: { squash: 'never', method: ['ff'] },
};

// One GET on the GitLab API, with GITLAB_TOKEN; `what` names, in the plural, what `path` holds.
function gitlabGet(root: string, number: string, what: string, path: string): unknown {
  const { GITLAB_TOKEN, CI_API_V4_URL } = process.env;
  // The token reaches curl on stdin, not on its command line.
  const r = spawnSync('curl', ['-sS', '--fail-with-body', '-H', '@-', `${CI_API_V4_URL}/${path}`], { cwd: root, encoding: 'utf8', input: `Authorization: Bearer ${GITLAB_TOKEN}\n` });
  if (isEnoent(r.error)) throw new CheckError(`${number}: curl is not installed, so the ${what} cannot be read`);
  if (r.error) throw r.error;
  if (r.status !== 0) throw new CheckError(`${number}: the GitLab API failed, so the ${what} cannot be read: ${(r.stderr || r.stdout).trim()}`);
  try {
    return JSON.parse(r.stdout);
  } catch {
    throw new CheckError(`${number}: the GitLab API returned ${what} that are not JSON`);
  }
}

// Every page of a list on the GitLab API, read in GitLab CI only. `path` ends with `?` or `&`.
function gitlabList(root: string, number: string, what: string, path: string): unknown[] {
  const { GITLAB_CI, GITLAB_TOKEN, CI_API_V4_URL } = process.env;
  if (GITLAB_CI !== 'true') throw new CheckError(`${number}: the ${what} are not read outside GitLab CI`);
  if (!GITLAB_TOKEN) throw new CheckError(`${number}: the ${what} are not read, GITLAB_TOKEN is not set`);
  if (!CI_API_V4_URL) throw new CheckError(`${number}: CI_API_V4_URL is not set, so the ${what} cannot be read`);
  const all: unknown[] = [];
  for (let page = 1; ; page += 1) {
    const items = gitlabGet(root, number, what, `${path}per_page=100&page=${page}`);
    if (!Array.isArray(items)) throw new CheckError(`${number}: the GitLab API did not return the ${what} as expected`);
    all.push(...items);
    if (items.length < 100) return all;
  }
}

// Every page of a list on the GitHub API, each item through the jq filter `item`. Read in GitHub Actions
// only: locally, whether gh is signed in would decide the result. `needs` is the job's permission.
function githubList(root: string, number: string, what: string, repo: string, path: string, item: string, needs: string): unknown[] {
  if (process.env.GITHUB_ACTIONS !== 'true') throw new CheckError(`${number}: the ${what} are not read outside GitHub Actions`);
  const r = spawnSync('gh', ['api', '--paginate', path, '--jq', `.[] | ${item}`], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (isEnoent(r.error)) throw new CheckError(`${number}: gh is not installed, so the ${what} cannot be read`);
  if (r.error) throw r.error;
  if (r.status !== 0) {
    throw blindToken(number, repo, r.stderr, true)
      ?? new CheckError(`${number}: gh api failed, so the ${what} cannot be read: ${r.stderr.trim()} (in a private repository, the job needs ${needs})`);
  }
  try {
    return r.stdout.split('\n').filter(Boolean).map((l) => JSON.parse(l));
  } catch {
    throw new CheckError(`${number}: gh api did not return the ${what} as expected`);
  }
}

// The project's settings, through the GitLab API: null (and why, on stdout) outside GitLab CI or without GITLAB_TOKEN.
function gitlabProject(verdict: Verdict, root: string, number: string, what: string, keys: string[]): Record<string, unknown> | null {
  const { GITLAB_CI, GITLAB_TOKEN, CI_API_V4_URL, CI_PROJECT_ID } = process.env;
  if (GITLAB_CI !== 'true') {
    verdict.gap(`${number}: ${what} not read outside GitLab CI`);
    return null;
  }
  if (!GITLAB_TOKEN) {
    verdict.gap(`${number}: ${what} not read, GITLAB_TOKEN is not set`);
    return null;
  }
  if (!CI_API_V4_URL || !CI_PROJECT_ID) throw new CheckError(`${number}: CI_API_V4_URL or CI_PROJECT_ID is not set, so the ${what} cannot be read`);
  const project = gitlabGet(root, number, what, `projects/${CI_PROJECT_ID}`) as Record<string, unknown>;
  const missing = keys.filter((k) => project?.[k] === undefined);
  if (missing.length) throw new CheckError(`${number}: the GitLab API did not return ${missing.join(', ')}; GITLAB_TOKEN needs a role that reads the project's settings`);
  return project;
}

function gitlabMergeSettings(verdict: Verdict, root: string, file: string): void {
  const project = gitlabProject(verdict, root, 'ADR-0009', 'merge settings', ['merge_method', 'squash_option', 'remove_source_branch_after_merge']);
  if (project === null) return;
  const { model, merge } = traitsOf(Merging, 'ADR-0009', 'branching', file);
  const want = GITLAB_MERGE[merge];
  const wrong: string[] = [];
  if (project.squash_option !== want.squash) wrong.push(`squash_option is ${project.squash_option}, not ${want.squash}`);
  if (want.method && !want.method.includes(String(project.merge_method))) wrong.push(`merge_method is ${project.merge_method}, not ${want.method.join(' or ')}`);
  if (model === 'github-flow' && project.remove_source_branch_after_merge !== true) wrong.push('merged branches are not deleted');
  if (!wrong.length) {
    verdict.fact(`ADR-0009: the project's merge settings follow branching.merge: ${merge}${model === 'github-flow' ? ' and delete merged branches' : ''}`);
    return;
  }
  verdict.fault(`ADR-0009: branching.merge is ${merge} and branching.model ${model}, but in the project settings ${wrong.join(', ')}`);
}

function branchName(verdict: Verdict, root: string, prefixes: string[], branch?: string): void {
  const { name, isDefault, guessed } = currentBranch(root, branch);
  if (!name) {
    verdict.fact('ADR-0009: no branch name (detached checkout), nothing to check');
    return;
  }
  if (isDefault) {
    verdict.fact(`ADR-0009: ${name} is the default branch, nothing to check`);
    return;
  }
  const { ruled, hint: notExempt } = toolBranch(root, name);
  if (ruled) {
    verdict.fact(`ADR-0009: ${name} is a tool branch (${ruled.ruling}), nothing to check`);
    return;
  }
  let hint = notExempt;
  const form = new RegExp(`^(?:${prefixes.map(esc).join('|')})/[a-z0-9]+(?:-[a-z0-9]+)*$`);
  if (form.test(name)) {
    verdict.fact(`ADR-0009: branch ${name} matches branching.prefixes`);
    return;
  }
  // Without origin/HEAD, a default branch under another name than main lands here.
  if (guessed && !name.includes('/')) hint += `; origin/HEAD is not set, so main is taken for the default branch: if it is ${name}, run git remote set-head origin --auto`;
  verdict.fault(`ADR-0009: branch ${name} is not <prefix>/<kebab-case-description> with a prefix in branching.prefixes: ${prefixes.join(', ')}${hint}`);
}

// An open value: an unforeseen guard has nothing to check.
const Secrets = z.object({ guard: one() });

function secrets(verdict: Verdict, root: string, file: string, { from }: Options): void {
  const { guard } = traitsOf(Secrets, 'ADR-0015', 'secrets', file);
  // betterleaks, gitleaks' successor by its author, takes the same arguments.
  if (guard !== 'gitleaks' && guard !== 'betterleaks') {
    verdict.fact(`ADR-0015: secrets.guard is ${guard}, nothing to check`);
    return;
  }
  const name = `ADR-0015: secrets.guard is ${guard}`;
  // gitleaks exits 0 on a range git cannot read, having scanned nothing: the base is checked first.
  const since = rulingBase(verdict, root, name, from);
  verdict.tool(runTool(root, guard, ['git', `--log-opts=${since === null ? 'HEAD' : `${since}..HEAD`}`, '--redact', '--verbose', '--no-banner'], name));
}

// Open values; `schema` is read only when the framework is openspec.
const ChangesFramework = z.object({ framework: one() });
const ChangesSchema = z.object({ schema: one() });

function changes(verdict: Verdict, root: string, file: string): void {
  const { framework } = traitsOf(ChangesFramework, 'ADR-0016', 'changes', file);
  if (framework !== 'openspec') {
    verdict.fact(`ADR-0016: changes.framework is ${framework}, nothing to check`);
    return;
  }
  // Every part runs, whatever the others say, so one run shows every problem.
  const schema = verdict.attempt(() => {
    const ruled = traitsOf(ChangesSchema, 'ADR-0016', 'changes', file).schema;
    if (ruled === 'none') throw new CheckError('ADR-0016: changes.schema is none, which goes with changes.framework: none, not openspec');
    return ruled;
  });
  if (schema) configSchema(verdict, root, schema);
  const trait = 'ADR-0016: changes.framework is openspec';
  verdict.attempt(() => {
    if (schema && !verdict.tool(runTool(root, 'openspec', ['schema', 'validate', schema], trait))) {
      // openspec ships spec-driven only: any other schema is a copy the repository commits.
      if (!existsSync(join(root, 'openspec', 'schemas', schema))) {
        verdict.fault(`ADR-0016: changes.schema is ${schema}, which openspec does not ship: copy it into openspec/schemas/${schema}/ as ADR-0016 says, or rule spec-driven`);
      }
    }
    verdict.tool(runTool(root, 'openspec', ['validate', '--all', '--no-interactive'], trait));
  });
  unarchived(verdict, root);
}

// The schema openspec/config.yaml names is the ruled one.
function configSchema(verdict: Verdict, root: string, schema: string): void {
  const config = ['openspec/config.yaml', 'openspec/config.yml'].find((p) => existsSync(join(root, p)));
  const line = config && readFileSync(join(root, config), 'utf8').split(/\r?\n/).map((l) => l.match(/^schema:(.*)$/)).find(Boolean);
  const used = line ? scalar(line[1]) : '';
  if (used === schema) {
    verdict.fact(`ADR-0016: ${config} uses schema ${schema}`);
  } else {
    verdict.fault(config
      ? `ADR-0016: changes.schema is ${schema}, but ${config} has schema: ${used || '(none)'}`
      : `ADR-0016: changes.schema is ${schema}, but there is no openspec/config.yaml`);
  }
}

// ponytail: openspec's checkbox rule copied (`- [..]`, done when the box holds only x);
// if openspec ever counts other forms (`*`, numbered), read `openspec list --json` instead.
const TASK = /^\s*- \[([^\]]*)\]/gm;

// ADR-0016 revision 3: a change is archived in the pull request that checks its last task.
function unarchived(verdict: Verdict, root: string): void {
  const dir = join(root, 'openspec', 'changes');
  const names = existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== 'archive').map((d) => d.name).sort()
    : [];
  const before = verdict.faults;
  for (const name of names) {
    const file = join(dir, name, 'tasks.md');
    const boxes = existsSync(file) ? [...readFileSync(file, 'utf8').matchAll(TASK)].map((m) => m[1].trim().toLowerCase()) : [];
    if (boxes.length === 0) {
      verdict.gap(`ADR-0016: change ${name} has no task, archive not checked`);
    } else if (boxes.every((b) => b === 'x')) {
      verdict.fault(`ADR-0016: change ${name} has every task checked; archive it in this pull request (openspec archive ${name})`);
    }
  }
  if (verdict.faults === before) verdict.fact('ADR-0016: no complete change left in openspec/changes/');
}


// ADR-0017: the agent hosts a repository works with. Each host names the settings
// files it commits and how ADR-0022 finds a command denied in them.
type Outcome = { ok: boolean; detail: string };
const SETTINGS = '.claude/settings.json';
const OPENCODE = ['opencode.json', '.opencode/opencode.json'];

// opencode's own Wildcard.match (packages/core/src/util/wildcard.ts), Windows case aside.
function wildcard(input: string, pattern: string): boolean {
  let re = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.');
  if (re.endsWith(' .*')) re = `${re.slice(0, -3)}( .*)?`;
  return new RegExp(`^${re}$`, 's').test(input);
}

function claudeDeny(root: string, files: string[], commands: string[]): Outcome[] {
  // Tracked only, as wiring rows: a deny never committed protects one machine.
  if (!files.includes(SETTINGS)) return [{ ok: false, detail: `${SETTINGS} is not tracked` }];
  let deny: unknown;
  try {
    deny = JSON.parse(readFileSync(join(root, SETTINGS), 'utf8'))?.permissions?.deny;
  } catch {
    return [{ ok: false, detail: `${SETTINGS} is not valid JSON` }];
  }
  return commands.map((command) => {
    const p = `Bash(${command}`;
    // ponytail: prefix match, so an exact-command rule passes though it denies less; parse rules if that matters.
    const entry = Array.isArray(deny) ? deny.find((d) => typeof d === 'string' && d.startsWith(p)) : undefined;
    return entry
      ? { ok: true, detail: `${SETTINGS} denies ${entry}` }
      : { ok: false, detail: `${SETTINGS} permissions.deny has no ${p} entry` };
  });
}

// Absent, empty or `*` covers every tool; anything else is tried as a pattern against `Bash`.
function coversBash(matcher: unknown): boolean {
  if (matcher === undefined || matcher === '' || matcher === '*') return true;
  if (typeof matcher !== 'string') return false;
  try {
    return new RegExp(`^(?:${matcher})$`).test('Bash');
  } catch {
    return false;
  }
}

// Copilot CLI reads .claude/settings.json but ignores `permissions`: a PreToolUse hook is its guard.
function copilotHook(root: string, files: string[], commands: string[]): Outcome[] {
  if (!files.includes(SETTINGS)) return [{ ok: false, detail: `${SETTINGS} is not tracked` }];
  let pre: unknown;
  try {
    pre = JSON.parse(readFileSync(join(root, SETTINGS), 'utf8'))?.hooks?.PreToolUse;
  } catch {
    return [{ ok: false, detail: `${SETTINGS} is not valid JSON` }];
  }
  const entries = (Array.isArray(pre) ? pre : []).filter((e) => coversBash(e?.matcher) && Array.isArray(e?.hooks));
  return commands.map((command) => {
    // ponytail: substring match, so a hook that names the command without blocking it passes; run the hook if that matters.
    const entry = entries.find((e) => e.hooks.some((h: { type?: unknown; command?: unknown }) =>
      h?.type === 'command' && typeof h.command === 'string' && h.command.includes(command)));
    return entry
      ? { ok: true, detail: `${SETTINGS} blocks ${command} in a PreToolUse hook on ${entry.matcher || '*'}` }
      : { ok: false, detail: `${SETTINGS} hooks.PreToolUse has no ${command} hook on Bash (Copilot CLI ignores permissions.deny)` };
  });
}

// opencode joins the `permissions` of the root file, then of .opencode/, and the
// last rule matching the action and the command decides. Replayed on the command
// alone and with an argument.
// ponytail: two fixed probes; a deny the probes do not exercise can slip through.
function opencodeDeny(root: string, files: string[], commands: string[]): Outcome[] {
  const fail = (detail: string) => [{ ok: false, detail }];
  const jsonc = OPENCODE.map((f) => `${f}c`).find((f) => files.includes(f));
  if (jsonc) return fail(`${jsonc} is tracked, but the check reads only ${jsonc.slice(0, -1)}; move its rules there`);
  const present = OPENCODE.filter((f) => files.includes(f));
  if (!present.length) return fail(`no tracked ${OPENCODE.join(' or ')}`);
  const rules: { file: string; rule: Record<string, unknown> }[] = [];
  for (const file of present) {
    let config: unknown;
    try {
      config = JSON.parse(readFileSync(join(root, file), 'utf8'));
    } catch {
      return fail(`${file} is not valid JSON`);
    }
    if (typeof config !== 'object' || config === null) return fail(`${file} is not a JSON object`);
    if ('permission' in config) return fail(`${file} holds the V1 key permission; convert it to the V2 permissions array`);
    const list = (config as { permissions?: unknown }).permissions ?? [];
    if (!Array.isArray(list)) return fail(`${file} permissions is not an array`);
    for (const rule of list) if (typeof rule === 'object' && rule !== null) rules.push({ file, rule });
  }
  return commands.map((command) => {
    let detail = '';
    for (const probe of [command, `${command} 1`]) {
      const last = rules.findLast(({ rule }) => typeof rule.action === 'string' && typeof rule.resource === 'string'
        && wildcard('shell', rule.action) && wildcard(probe, rule.resource));
      if (!last) return { ok: false, detail: `no rule in ${present.join(', ')} denies ${probe}` };
      if (last.rule.effect !== 'deny') return { ok: false, detail: `${last.file} rule ${JSON.stringify(last.rule)} decides ${probe}` };
      detail = `${last.file} denies ${command} with ${JSON.stringify(last.rule)}`;
    }
    return { ok: true, detail };
  });
}

const HOSTS = {
  'claude-code': { files: [SETTINGS], deny: claudeDeny },
  opencode: { files: OPENCODE, deny: opencodeDeny },
  copilot: { files: [SETTINGS], deny: copilotHook },
};
type Host = keyof typeof HOSTS;
const Agent = z.object({ hosts: z.array(z.enum(Object.keys(HOSTS) as [Host, ...Host[]])) });

// Revision 1 asked `agent.host`, one value: say what to write instead.
function renamed(value: unknown): string {
  const v = typeof value === 'string' ? value : '';
  return `agent.host became agent.hosts (a list) in ADR-0017 revision 2; write agent.hosts: [${v === 'none' ? '' : v}]`;
}

function agentTooling(verdict: Verdict, root: string, file: string): void {
  const old = groupOf('agent')?.host;
  if (old !== undefined) throw new CheckError(`ADR-0017: ${renamed(old)}`);
  const { hosts } = traitsOf(Agent, 'ADR-0017', 'agent', file);
  if (!hosts.length) {
    verdict.fact('ADR-0017: agent.hosts is empty, nothing to check');
    return;
  }
  const files = tracked(root);
  for (const host of hosts) {
    const hit = HOSTS[host].files.find((f) => files.includes(f));
    if (hit) verdict.fact(`ADR-0017: agent.hosts holds ${host}, found ${hit}`);
    else {
      verdict.fault(`ADR-0017: agent.hosts holds ${host}, but no tracked file matching ${HOSTS[host].files.join(' or ')}`);
    }
  }
}

// ADR-0022 reads ADR-0017: the denies it looks for belong to each agent host.
// `approvals` arrives as text from groupOf; the regex keeps "2.5" and "-1" out.
const Review = z.object({
  by: z.enum(['maintainer', 'peer', 'agent']),
  approvals: one().regex(/^\d+$/, 'a whole number').transform(Number),
});

function review(verdict: Verdict, root: string, file: string): void {
  if (groupOf('review')?.merge_by !== undefined) {
    throw new CheckError(`ADR-0022: review.merge_by was replaced by review.by and review.approvals in revision 2; rule on them and remove review.merge_by from ${file}`);
  }
  const { by, approvals } = traitsOf(Review, 'ADR-0022', 'review', file);
  const name = `ADR-0022: review.by is ${by}`;
  if (by === 'peer' && approvals < 1) throw new CheckError(`${name}, so review.approvals must be 1 or more, not ${approvals}`);
  if (by !== 'peer' && approvals !== 0) throw new CheckError(`${name}, so review.approvals must be 0, not ${approvals}`);
  if (by === 'agent') {
    verdict.fact(`${name}, nothing to check`);
    return;
  }
  const gitlab = onGitLab(root);
  // `glab mr accept` is an alias of `glab mr merge`.
  const [approve, ...merge] = gitlab ? ['glab mr approve', 'glab mr merge', 'glab mr accept'] : ['gh pr review', 'gh pr merge'];
  // Both parts run, so one run shows every problem.
  denies(verdict, root, name, by === 'maintainer' ? [approve, ...merge] : [approve]);
  if (gitlab) verdict.gap('ADR-0022: protected branches are not read on GitLab');
  else ruleset(verdict, root, name, by, approvals);
}

function denies(verdict: Verdict, root: string, name: string, commands: string[]): void {
  const old = toolRuling(root, 'ADR-0017', 'agent', 'host');
  if (old.value !== undefined) {
    verdict.fault(`${name}, but ${renamed(old.value)}`);
    return;
  }
  const ruling = toolRuling(root, 'ADR-0017', 'agent', 'hosts');
  const v = ruling.value;
  // ponytail: a scalar counts as one host, so a malformed list checks more, never less; ADR-0017's check refuses it.
  const hosts = (Array.isArray(v) ? v : v ? [v] : []).map(String);
  if (!hosts.length) {
    const adr17 = ref('ADR-0017');
    const why = ruling.why ?? (ruling.found ? `${adr17} agent.hosts is empty` : `${adr17} is not in this repository`);
    verdict.fact(`${name}, but ${why}, no deny to check`);
    return;
  }
  const files = tracked(root);
  for (const host of hosts) {
    if (!(host in HOSTS)) {
      verdict.fact(`${name}, ${host} is not a host ontrack-engineering knows, no deny to check`);
      continue;
    }
    for (const outcome of HOSTS[host as Host].deny(root, files, commands)) {
      if (outcome.ok) verdict.fact(`${name}, ${outcome.detail}`);
      else verdict.fault(`${name}, but ${outcome.detail}`);
    }
  }
}

// The pull_request rule GitHub applies to the default branch, read in GitHub Actions only:
// locally, whether gh is signed in would decide the result.
type PullRequestRule = { required_approving_review_count?: number; dismiss_stale_reviews_on_push?: boolean; require_last_push_approval?: boolean };

// The rules GitHub applies to the default branch, read in GitHub Actions only (null outside it):
// locally, whether gh is signed in would decide the result.
type Rule = { type?: string; parameters?: Record<string, unknown> };

function branchRules(verdict: Verdict, root: string, number: string, name: string): { branch: string; rules: Rule[] } | null {
  if (process.env.GITHUB_ACTIONS !== 'true') {
    verdict.gap(`${number}: ruleset not read outside GitHub Actions`);
    return null;
  }
  const repo = process.env.GITHUB_REPOSITORY;
  if (!repo) throw new CheckError(`${name}, but GITHUB_REPOSITORY is not set, so the ruleset cannot be read`);
  const gh = (...args: string[]) => {
    const r = spawnSync('gh', ['api', ...args], { cwd: root, encoding: 'utf8' });
    if ((r.error as NodeJS.ErrnoException | undefined)?.code === 'ENOENT') throw new CheckError(`${name}, but gh is not installed, so the ruleset cannot be read`);
    if (r.error) throw r.error;
    if (r.status !== 0) throw (args[0] === `repos/${repo}` && blindToken(number, repo, r.stderr, true)) || new CheckError(`${name}, but gh api ${args[0]} failed: ${r.stderr.trim()}`);
    return r.stdout.trim();
  };
  const branch = gh(`repos/${repo}`, '--jq', '.default_branch');
  // ponytail: first page only (30 rules); add --paginate --slurp if a branch ever carries more.
  let rules: unknown;
  try {
    rules = JSON.parse(gh(`repos/${repo}/rules/branches/${branch}`));
  } catch (e) {
    if (e instanceof CheckError) throw e;
    throw new CheckError(`${name}, but gh api returned rules that are not JSON`);
  }
  return { branch, rules: Array.isArray(rules) ? rules : [] };
}

// ADR-0024: the wiring rows, then, with CodeQL, the ruleset's "Require code scanning results" threshold.
// Any other tool blocks through its exit code, in the workflow: not read.
const SECURITY_THRESHOLD: Record<string, string> = { critical: 'critical', high: 'high_or_higher', medium: 'medium_or_higher', low: 'all' };
type ScanningTool = { tool?: string; security_alerts_threshold?: string };

function codeScanning(verdict: Verdict, root: string, file: string, opts: Options): void {
  wiring('ADR-0024', WIRING['ADR-0024'])(verdict, root, file, opts);
  const traits = groupOf('code_scanning');
  const want = SECURITY_THRESHOLD[String(traits?.fail_on)];
  if (traits?.tool !== 'codeql' || !want || onGitLab(root)) return;
  const name = `ADR-0024: code_scanning.fail_on is ${traits.fail_on}`;
  const read = branchRules(verdict, root, 'ADR-0024', name);
  if (read === null) return;
  const codeql = read.rules.filter((r) => r?.type === 'code_scanning')
    .flatMap((r) => (r.parameters?.code_scanning_tools ?? []) as ScanningTool[])
    .filter((t) => t.tool === 'CodeQL');
  if (!codeql.length) {
    verdict.fault(`${name}, but no ruleset requires code scanning results from CodeQL on ${read.branch}, so an alert does not block a merge`);
    return;
  }
  // Several rulesets may each add the rule: a merge must pass all, so the strictest applies.
  const order = ['none', 'critical', 'high_or_higher', 'medium_or_higher', 'all'];
  const applied = codeql.map((t) => t.security_alerts_threshold ?? 'none').sort((a, b) => order.indexOf(b) - order.indexOf(a))[0];
  if (applied !== want) {
    verdict.fault(`${name}, but the ruleset on ${read.branch} blocks CodeQL security alerts at ${applied}, where ${traits.fail_on} needs ${want}`);
    return;
  }
  verdict.fact(`${name}, the ruleset on ${read.branch} blocks CodeQL security alerts at ${want}`);
}

function ruleset(verdict: Verdict, root: string, name: string, by: string, approvals: number): void {
  const before = verdict.faults;
  const fail = (msg: string) => verdict.fault(`${name}, but ${msg}`);
  const read = branchRules(verdict, root, 'ADR-0022', name);
  if (read === null) return;
  const { branch, rules } = read;
  verdict.gap('ADR-0022: the ruleset\'s bypass list is not verified (reading it needs admin rights)');
  // Several rulesets may each add a pull_request rule: GitHub applies the strictest of each setting.
  const prs = rules
    .filter((r) => r?.type === 'pull_request')
    .map((r) => (r.parameters ?? {}) as PullRequestRule);
  if (!prs.length) return fail(`no ruleset requires a pull request on ${branch}`);
  const count = Math.max(...prs.map((p) => p.required_approving_review_count ?? 0));
  if (count !== approvals) {
    fail(by === 'maintainer'
      ? `the ruleset on ${branch} requires ${count} approval(s), and a maintainer cannot approve their own pull request`
      : `the ruleset on ${branch} requires ${count} approval(s) where review.approvals rules ${approvals}`);
  }
  if (by === 'peer') {
    if (!prs.some((p) => p.dismiss_stale_reviews_on_push)) fail(`the ruleset on ${branch} does not dismiss stale approvals on push`);
    if (!prs.some((p) => p.require_last_push_approval)) fail(`the ruleset on ${branch} does not require approval of the most recent push`);
  }
  if (verdict.faults === before) verdict.fact(`${name}, the ruleset on ${branch} requires a pull request with ${count} approval(s)`);
}

// ADR-0023: the root manifests declare the ruled licence, and a licence file sits at the root.
const License = z.object({ spdx: one() });
const LICENSE_FILES = ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'COPYING'];

// `license` under [project]: a string, or { text = "..." }.
// ponytail: line match, no TOML parser (one runtime dependency); a multiline inline table reads as absent.
function pyprojectLicense(text: string): string | undefined {
  let inProject = false;
  for (const line of text.split(/\r?\n/)) {
    const table = line.match(/^\s*\[([^\]]*)\]\s*$/);
    if (table) {
      inProject = table[1].trim() === 'project';
      continue;
    }
    const m = inProject && line.match(/^\s*license\s*=\s*(?:\{\s*text\s*=\s*)?(["'])(.*?)\1/);
    if (m) return m[2];
  }
  return undefined;
}

function license(verdict: Verdict, root: string, file: string): void {
  const { spdx } = traitsOf(License, 'ADR-0023', 'license', file);
  const files = tracked(root);
  const fail = (msg: string) => verdict.fault(`ADR-0023: ${msg}`);
  const manifests = ['package.json', 'pyproject.toml'].filter((m) => files.includes(m));
  if (!manifests.length) verdict.fact('ADR-0023: no root manifest (package.json, pyproject.toml) is tracked');
  for (const m of manifests) {
    const text = readFileSync(join(root, m), 'utf8');
    let declared: unknown;
    if (m === 'package.json') {
      try {
        declared = JSON.parse(text)?.license;
      } catch {
        fail(`${m} is not valid JSON`);
        continue;
      }
    } else {
      declared = pyprojectLicense(text);
    }
    if (typeof declared !== 'string' || !declared) fail(`${m} has no license field; license.spdx rules ${spdx}`);
    else if (declared !== spdx) fail(`${m} has license ${declared} where license.spdx rules ${spdx}`);
    else verdict.fact(`ADR-0023: ${m} declares ${spdx}`);
  }
  if (spdx !== 'UNLICENSED') {
    const found = LICENSE_FILES.find((f) => files.includes(f));
    if (found) verdict.fact(`ADR-0023: license.spdx is ${spdx}, ${found} found`);
    else fail(`license.spdx is ${spdx}, but no tracked ${LICENSE_FILES.slice(0, -1).join(', ')} or ${LICENSE_FILES.at(-1)} at the root`);
  }
}

// The committed workflows, and why the others cannot be read.
// A tracked file the working tree no longer holds is left out.
function workflowsOf(root: string): { workflows: Workflow[]; unreadable: string[] } {
  const unreadable: string[] = [];
  const workflows = matching(tracked(root), WORKFLOWS).filter((f) => existsSync(join(root, f))).flatMap((f) => {
    try {
      return [readWorkflow(f, readFileSync(join(root, f), 'utf8'))];
    } catch (e) {
      if (!(e instanceof PipelineError)) throw e;
      unreadable.push(e.message);
      return [];
    }
  });
  return { workflows, unreadable };
}

// Every committed workflow, for a check that looks for one: without them all, it can say nothing.
function allWorkflows(root: string): Workflow[] {
  const { workflows, unreadable } = workflowsOf(root);
  if (unreadable.length) throw new PipelineError(unreadable.join('\n'));
  return workflows;
}

// ADR-0011: forge.gate is wiring; forge.audit runs zizmor on what the workflows say.
// ponytail: an open value, as secrets.guard; only zizmor has something to run.
const forgeGate = (row: Row) => wiring('ADR-0011', [{ group: 'forge', key: 'gate', row: byValue({ blocking: row, informative: row }) }]);
const gitlabGate: Row = { exists: [['.gitlab-ci.yml']] };
const VENDORS = ['github', 'gitlab'];
const ForgeAudit = z.object({ audit: one() });
const ForgeIntegration = z.object({ integration: z.enum(['queue', 'up-to-date', 'none']) });

function forge(verdict: Verdict, root: string, file: string, opts: Options): void {
  const vendor = groupOf('forge')?.vendor; // absent: GitHub
  const gitlab = vendor === 'gitlab';
  forgeGate(gitlab ? gitlabGate : gate)(verdict, root, file, opts);
  if (vendor !== undefined && !VENDORS.includes(String(vendor)) || Array.isArray(vendor)) {
    verdict.fault(`ADR-0011: forge.vendor is ${vendor.length ? vendor : 'empty'}, where it holds one of ${VENDORS.join(', ')}`);
  }
  // Revision 4 moved the key to ADR-0022; a leftover still reads as a ruling to an agent.
  if (groupOf('forge')?.review !== undefined) verdict.fault('ADR-0011: forge.review moved to ADR-0022 review.by; rule on it there and remove it here');
  // The default branch's rules, read once for the gate and the integration.
  let cached: ReturnType<typeof branchRules> | undefined;
  const rules: Rules = (name) => (cached === undefined ? (cached = branchRules(verdict, root, 'ADR-0011', name)) : cached);
  // Each key reports, whatever the others did.
  if (groupOf('forge')?.gate === 'blocking') verdict.attempt(() => (gitlab ? gitlabGateSetting(verdict, root) : gateRules(verdict, rules)));
  verdict.attempt(() => forgeAudit(verdict, root, traitsOf(ForgeAudit, 'ADR-0011', 'forge', file).audit, gitlab));
  verdict.attempt(() => forgeIntegration(verdict, root, traitsOf(ForgeIntegration, 'ADR-0011', 'forge', file).integration, gitlab, rules));
}

type Rules = (name: string) => ReturnType<typeof branchRules>;

// Revision 7: with blocking, the default branch's rules require at least one status check.
function gateRules(verdict: Verdict, rules: Rules): void {
  const name = 'ADR-0011: forge.gate is blocking';
  const read = rules(name);
  if (read === null) return;
  const contexts = read.rules.filter((r) => r?.type === 'required_status_checks')
    .flatMap((r) => ((r.parameters?.required_status_checks ?? []) as { context?: string }[]).map((c) => c.context ?? ''));
  if (!contexts.length) {
    verdict.fault(`${name}, but no ruleset requires a status check on ${read.branch}, so a red pipeline does not prevent a merge`);
    return;
  }
  verdict.fact(`${name}, the ruleset on ${read.branch} requires ${contexts.join(', ')}`);
}

// On GitLab, "Pipelines must succeed", read as ADR-0009 reads the merge settings.
function gitlabGateSetting(verdict: Verdict, root: string): void {
  const name = 'ADR-0011: forge.gate is blocking';
  const project = gitlabProject(verdict, root, 'ADR-0011', 'merge checks', ['only_allow_merge_if_pipeline_succeeds']);
  if (project === null) return;
  if (project.only_allow_merge_if_pipeline_succeeds !== true) {
    verdict.fault(`${name}, but "Pipelines must succeed" is off in the project's merge checks`);
    return;
  }
  verdict.fact(`${name}, "Pipelines must succeed" is on`);
}

function forgeAudit(verdict: Verdict, root: string, audit: string, gitlab: boolean): void {
  const name = `ADR-0011: forge.audit is ${audit}`;
  if (audit !== 'zizmor') {
    verdict.fact(`${name}, nothing to check`);
    return;
  }
  if (gitlab) {
    verdict.fault(`${name}, but zizmor reads GitHub Actions workflows only, and forge.vendor is gitlab`);
    return;
  }
  const workflows = matching(tracked(root), WORKFLOWS);
  if (!workflows.length) {
    verdict.fact(`${name}, but no workflow is committed, nothing to audit`);
    return;
  }
  runTool(root, 'zizmor', ['--version'], name);
  // --no-config: a repository's zizmor.yml cannot loosen the result; inline ignores still apply.
  if (runTool(root, 'zizmor', ['--offline', '--no-config', '--no-progress', ...workflows], name) !== 0) {
    verdict.fault(`${name}, and zizmor reported findings no inline ignore covers`);
    return;
  }
}

// ADR-0011 forge.integration: the triggers in the repository, then, in GitHub Actions, the default branch's rules.
const MERGE_METHOD: Record<string, string> = { squash: 'SQUASH', 'merge-commit': 'MERGE', rebase: 'REBASE' };

function forgeIntegration(verdict: Verdict, root: string, integration: string, gitlab: boolean, branchRulesOf: Rules): void {
  const name = `ADR-0011: forge.integration is ${integration}`;
  const before = verdict.faults;
  const fail = (msg: string) => verdict.fault(`${name}, but ${msg}`);
  const gateValue = groupOf('forge')?.gate;
  if (integration !== 'none' && gateValue !== 'blocking') return fail(`${integration} requires forge.gate: blocking, and forge.gate is ${gateValue || 'not set'}`);
  if (gitlab) {
    if (integration === 'queue') return fail('merge trains are not in Community Edition, which forge.vendor: gitlab covers');
    verdict.gap(`${name}, merge settings and triggers are not read on GitLab`);
    return;
  }
  const { workflows, unreadable } = workflowsOf(root);
  for (const why of unreadable) fail(why);
  if (integration === 'none') {
    if (gateValue === 'none') {
      if (!unreadable.length) verdict.fact(`${name}, and forge.gate is none: no pipeline, nothing to check`);
      return;
    }
    const branch = defaultBranch(root);
    const hit = workflows.find(({ on }) => covers(on.get('push'), 'push', branch));
    // What an unreadable workflow runs on is unknown: only its own fault is said.
    if (!hit && unreadable.length) return;
    if (!hit) return fail(`no committed workflow runs on a push to ${branch}, so a broken ${branch} would go unseen`);
    verdict.fact(`${name}, ${hit.file} runs on a push to ${branch}`);
    return;
  }
  if (integration === 'queue') {
    const queued = workflows.filter(({ on }) => on.has('merge_group'));
    if (!queued.length && !unreadable.length) fail('no committed workflow runs on merge_group, so the queue would wait for checks that never run');
    for (const { file, on, jobs } of workflows) {
      const uploads = jobs.some((j) => j.steps.some((s) => s.uses === 'github/codeql-action/analyze' || s.uses === 'github/codeql-action/upload-sarif'));
      if (uploads && !on.has('merge_group')) fail(`${file} uploads code scanning results and does not run on merge_group`);
    }
    if (verdict.faults === before) verdict.fact(`${name}, ${queued.map(({ file }) => file).join(', ')} run(s) on merge_group`);
  }
  const rules = branchRulesOf(name);
  if (rules === null) return;
  if (integration === 'up-to-date') {
    const checks = rules.rules.filter((r) => r?.type === 'required_status_checks');
    if (!checks.length) return fail(`no ruleset requires status checks on ${rules.branch}`);
    if (!checks.some((r) => r.parameters?.strict_required_status_checks_policy === true)) {
      return fail(`the required status checks on ${rules.branch} are not strict, so a branch need not be up to date to merge`);
    }
    verdict.fact(`${name}, the required status checks on ${rules.branch} are strict`);
    return;
  }
  const queue = rules.rules.find((r) => r?.type === 'merge_queue')?.parameters as { merge_method?: string; grouping_strategy?: string } | undefined;
  if (!queue) return fail(`no ruleset requires a merge queue on ${rules.branch}`);
  const merge = toolRuling(root, 'ADR-0009', 'branching', 'merge');
  const want = typeof merge.value === 'string' ? MERGE_METHOD[merge.value] : undefined;
  if (!want) verdict.gap(`ADR-0011: ${merge.why ?? (merge.found ? 'ADR-0009 branching.merge is not ruled' : 'no ADR-0009 in this repository')}, so the queue's merge method is not compared`);
  else if (queue.merge_method !== want) fail(`the merge queue on ${rules.branch} merges with ${queue.merge_method}, where branching.merge ${merge.value} needs ${want}`);
  if (queue.grouping_strategy !== 'ALLGREEN') fail(`the merge queue on ${rules.branch} groups with ${queue.grouping_strategy}, so a pull request whose own checks fail could land; use ALLGREEN`);
  // A required check named after a committed job must run in the queue; one from another app is skipped.
  const required = rules.rules.filter((r) => r?.type === 'required_status_checks')
    .flatMap((r) => ((r.parameters?.required_status_checks ?? []) as { context?: string }[]).map((c) => c.context ?? ''));
  for (const context of required) {
    const from = workflows.find(({ jobs }) => jobs.some((j) => j.checks.includes(context)));
    if (!from) verdict.gap(`ADR-0011: required check ${context} comes from no committed job, not checked`);
    else if (!from.on.has('merge_group')) fail(`the required check ${context} comes from ${from.file}, which does not run on merge_group`);
  }
  if (verdict.faults === before) verdict.fact(`${name}, the merge queue on ${rules.branch} uses ${queue.merge_method} and ALLGREEN`);
}

// ADR-0025: the tools the repository's rulings name, and whether its manager pins them.
const Tools = z.object({ manager: z.enum(['mise', 'aqua', 'script', 'none']) });

function tools(verdict: Verdict, root: string, file: string): void {
  const { manager } = traitsOf(Tools, 'ADR-0025', 'tools', file);
  const name = `ADR-0025: tools.manager is ${manager}`;
  verdict.fact(name);
  const named: string[] = [];
  for (const [adr, group, key, known] of PINNED) {
    const at = `${ref(adr)} ${group}.${key}`;
    const a = toolRuling(root, adr, group, key);
    if (!a.found || a.why) {
      verdict.fact(`  ${at}: ${a.why ?? `no ${ref(adr)} in this repository`}, names no tool here`);
      continue;
    }
    if (typeof a.value !== 'string' || !a.value || a.value === 'none') {
      verdict.fact(`  ${at} is ${typeof a.value === 'string' && a.value ? a.value : 'not set'}, names no tool`);
      continue;
    }
    const tool = a.value;
    named.push(tool);
    if (manager !== 'mise') {
      verdict.fact(`  ${tool} (${at})`);
      continue;
    }
    const m = miseWhich(root, tool);
    if (m.noMise) throw new CheckError(`${name}, but mise is not installed`);
    if (m.path) verdict.fact(`  ${tool} (${at}): ${m.path}`);
    else if (known.includes(tool)) {
      verdict.fault(`${name}, but mise does not find ${tool} (${at}): ${m.error}\nPin ${tool} in mise.toml and mise.lock, then ${HINT}`);
    } else {
      verdict.fact(`  ${tool} (${at}): note: mise does not find it; its binary may have another name, its pin is left to review`);
    }
  }
  if ((manager === 'script' || manager === 'aqua') && named.length) verdict.gap(`ADR-0025: with ${manager}, the pins of the tools above are not verified`);
  if (manager === 'none' && named.length) {
    verdict.fault(`${name}, but ${named.join(', ')} ${named.length > 1 ? 'are' : 'is'} named: none is a valid value only when no accepted ADR names such a tool`);
  }
}

// ADR-0001: the schema this package ships, run by the mdschema it depends on, on
// the repository's ruled copies of this package's ADRs (those beside its ADR-0001).
const Format = z.object({ format: one() });

// The platform package of mdschema's binary, one of package.json's
// optionalDependencies, so that no install script runs (#197). The wrapper,
// @jackchuka/mdschema, picks the same one, then runs a postinstall.
function mdschemaBinary(platform: string = process.platform, arch: string = process.arch): string {
  const os = platform === 'win32' ? 'windows' : platform;
  return `@jackchuka/mdschema-${os}-${arch}/bin/mdschema${platform === 'win32' ? '.exe' : ''}`;
}

// The keys that take one value, or one per path (rule 10). mdschema applies an enum or a type to
// the whole value and cannot say "or a map", so their values are validated here, single ones included.
const BY_PATH: [number: string, keys: string[], value: z.ZodType][] = [
  ['ADR-0003', ['architecture', 'pattern'], z.enum(['event-driven', 'hexagonal', 'layered', 'microservices', 'monolithic', 'soa'])],
  ['ADR-0004', ['languages', 'main', 'name'], z.string()],
  ['ADR-0005', ['validation', 'boundary'], z.string()],
  ['ADR-0007', ['tests', 'coverage_target'], z.union([z.number(), z.string()])],
  ['ADR-0012', ['delivery', 'target'], z.enum(['container', 'platform', 'package', 'none'])],
];
const at = (from: unknown, keys: string[]) => keys.reduce<unknown>((v, k) => (isMap(v) ? v[k] : undefined), from);

// `backend/`: a directory from the repository's root, with no `.`, `..` or empty segment, and no glob.
const isDirectory = (path: string) => path.endsWith('/') && !/[*?[\]\\]/.test(path)
  && path.slice(0, -1).split('/').every((segment) => !['', '.', '..'].includes(segment));

// The file itself is read, not ONTRACK_TRAITS: the schema judges this package's copy, and a local
// ADR that supersedes it may rule other values.
function valuesByPath(verdict: Verdict, root: string, path: string): void {
  const found = BY_PATH.find(([number]) => basename(path).startsWith(`${number}-`));
  if (!found) return;
  const [number, keys, schema] = found;
  const front = readFileSync(path, 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
  const file = relative(root, path);
  const name = `${number}: ${keys.join('.')}`;
  let traits: unknown;
  try {
    traits = at(parse(front, { logLevel: 'error' }), ['traits']);
  } catch (e) {
    verdict.fault(`${number}: the frontmatter of ${file} is not valid YAML: ${(e as Error).message.split('\n')[0]}`);
    return;
  }
  const ruled = at(traits, keys);
  if (ruled === undefined) return; // an absent key passes, as in the schema
  const validate = (where: string, value: unknown) => {
    if (value === null || value === '') verdict.fault(`${where} is not set in ${file}; the ADR is not ruled`);
    else if (typeof value === 'object') verdict.fault(`${where} is not one value in ${file}`);
    else if (!schema.safeParse(value).success) verdict.fault(`${where} has an unknown value: ${value}`);
  };
  if (!isMap(ruled)) return validate(name, ruled);
  const paths = Object.keys(ruled).filter((p) => p !== 'default');
  if (!paths.length) verdict.fault(`${name} names no path in ${file}; write one value instead`);
  // A superseded copy is frozen: its directories may be gone since.
  const inForce = isDeepStrictEqual(at(DECIDED, keys), ruled);
  const files = inForce ? tracked(root) : [];
  for (const [p, value] of Object.entries(ruled)) {
    validate(`${name}, ${p},`, value);
    if (p === 'default') continue;
    if (!isDirectory(p)) verdict.fault(`${name}, ${p}, is not a directory written from the repository's root, such as backend/`);
    else if (inForce && !files.some((f) => f.startsWith(p))) verdict.fault(`${name}, ${p}, holds no tracked file`);
  }
}

function adrs(verdict: Verdict, root: string, file: string): void {
  // Rule 2: the repository's own ADRs live in docs/adr/local/, whatever the format.
  const base = join(root, 'docs', 'adr');
  const flat = readdirSync(base, { withFileTypes: true })
    .filter((d) => d.isFile() && /^ADR-\d{4}-.*\.md$/.test(d.name)).map((d) => d.name);
  if (flat.length) {
    verdict.fault(`ADR-0001: ${flat.length} ADR(s) directly in docs/adr/; the repository's own ADRs go in docs/adr/local/:`);
    verdict.fact('  mkdir -p docs/adr/local'); // git mv does not create it
    for (const f of flat) verdict.fact(`  git mv docs/adr/${f} docs/adr/local/`);
    return;
  }
  const { format } = traitsOf(Format, 'ADR-0001', 'record-architecture-decisions', file);
  const name = `ADR-0001: record-architecture-decisions.format is ${format}`;
  if (format !== 'nygard') {
    verdict.fact(`${name}, nothing to check`);
    return;
  }
  const dir = dirname(file);
  const ruled = readdirSync(dir).filter((f) => f.endsWith('.md'))
    .map((f) => join(dir, f))
    .filter((f) => frontKey(readFileSync(f, 'utf8'), 'status') !== 'proposed');
  if (!ruled.length) {
    verdict.fact(`${name}, but no ADR is ruled yet, nothing to check`);
    return;
  }
  for (const f of ruled) valuesByPath(verdict, root, f);
  // From this package, never the repository's node_modules/.bin nor PATH.
  let bin: string;
  try {
    bin = createRequire(import.meta.url).resolve(mdschemaBinary());
  } catch {
    verdict.fault(`${name}, but no mdschema binary is installed for ${process.platform}-${process.arch}: reinstall without --omit=optional, on darwin, linux or win32, arm64 or x64`);
    return;
  }
  const files = ruled.map((f) => relative(root, f));
  verdict.fact(`${name}, checking ${files.length} ruled ADR(s) against ${relative(root, join(pkg, 'adr', '.mdschema.yml'))}`);
  const r = spawnSync(bin, ['check', '--schema', join(pkg, 'adr', '.mdschema.yml'), ...files], { cwd: root, stdio: 'inherit' });
  if (r.error) throw r.error;
  verdict.tool(r.status ?? 1);
}

// --- ADR-0008 revision 3: the channels the site publishes, and the triggers
// of the workflow that deploys GitHub Pages.

const CHANNELS = ['release', 'main'];
const DocsTool = z.object({ tool: one() });
const Channels = z.object({ channels: list().min(1) });
const DEPLOY = 'actions/deploy-pages';

// Whether a push trigger runs on `channel`: unfiltered, or filtered by a name that matches.
// ponytail: globs are not matched against the default branch; one reads as a missing trigger.
const covers = (t: Trigger | undefined, channel: string, branch: string) => {
  if (!t) return false;
  if (!t.branches && !t.tags) return true;
  return channel === 'release' ? !!t.tags?.length : !!t.branches?.includes(branch);
};

// ADR-0027: its rows, then rule 1, which holds whatever the keys say: no tracked state file.
// ponytail: Terraform and OpenTofu state names only; add another tool's when a repository uses one.
const INFRA_ROWS: Entry[] = [
  { group: 'infrastructure', key: 'tool', row: (v) => (v === 'terraform' || v === 'opentofu' ? { exists: [['**/.terraform.lock.hcl']] } : null) },
  { group: 'infrastructure', key: 'source', row: (v) => (v.includes('://')
    ? { fail: 'it is not a relative path: infrastructure declared in another repository is ruled there' }
    : { path: v }) },
  // The backend and whoever applies are outside the tracked files: validated, not wired.
  { group: 'infrastructure', key: 'state', row: () => null },
  { group: 'infrastructure', key: 'apply', row: () => null },
];

function infrastructure(verdict: Verdict, root: string, file: string, opts: Options): void {
  wiring('ADR-0027', INFRA_ROWS)(verdict, root, file, opts);
  const states = matching(tracked(root), ['**/*.tfstate', '**/*.tfstate.backup']);
  for (const f of states) verdict.fault(`ADR-0027: ${f} is tracked, but the state does not enter the repository (rule 1); remove it from the index, and revoke the secrets it holds (${ref('ADR-0015')})`);
  if (!states.length) verdict.fact('ADR-0027: no state file is tracked');
}

// ADR-0028: the glossary row, then what a row cannot say: the generated Vale
// styles match the glossary, .vale.ini uses the documentation language's, and CI
// runs Vale so that it fails.
const WRITING_ROWS: Entry[] = [
  { group: 'writing', key: 'glossary', row: (v) => (v === 'none' ? null : { exists: [[v]] }) },
  // What an agent does with an unlisted term: no tracked file shows it.
  { group: 'writing', key: 'loanwords', row: () => null },
];
// A `vale` command line, in a GitHub step (`run: vale …`) or a GitLab script (`- vale …`).
const VALE_RUN = /^\s*(?:-\s+)?(?:run:\s*)?vale(?:\s|$)/m;
const valeFails = (text: string) => VALE_RUN.test(text) || (text.includes('vale-action') && /fail_on_error:\s*["']?true/.test(text));
// ADR-0031: a step that runs a task (`mise run <task>`, `npm run <task>`) whose command is
// `vale …`, read from the tracked mise.toml or package.json. ponytail: one level, no `depends`.
const TASK_RUN = /^\s*(?:-\s+)?(?:run:\s*)?(mise|npm|pnpm|yarn)\s+run\s+["']?([\w:.-]+)["']?/gm;
function taskRunsVale(root: string, files: string[], runner: string, task: string): boolean {
  if (runner === 'mise') {
    if (!files.includes('mise.toml')) return false;
    const text = readFileSync(join(root, 'mise.toml'), 'utf8');
    const name = task.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const header = new RegExp(`^\\[tasks\\.(?:"${name}"|${name})\\]\\s*$`, 'm').exec(text);
    if (!header) return false;
    const rest = text.slice(header.index + header[0].length);
    const next = rest.search(/^\[/m);
    const body = next === -1 ? rest : rest.slice(0, next);
    // The `run` value, a string or an array of strings, up to the next key.
    const run = body.match(/^run\s*=\s*([\s\S]*?)(?=^[\w-]+\s*=|(?![\s\S]))/m)?.[1] ?? '';
    return /["']vale(?:\s|["'])/.test(run);
  }
  if (!files.includes('package.json')) return false;
  const script = (JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { scripts?: Record<string, string> }).scripts?.[task];
  return typeof script === 'string' && /^vale(?:\s|$)/.test(script.trim());
}
const valeThroughTask = (root: string, files: string[], text: string) =>
  [...text.matchAll(TASK_RUN)].some((m) => taskRunsVale(root, files, m[1], m[2]));
const GENERATED = /^\.vale\/styles\/Glossary[^/]*\//;

function writing(verdict: Verdict, root: string, file: string, opts: Options): void {
  wiring('ADR-0028', WRITING_ROWS)(verdict, root, file, opts);
  readingTime(verdict, root, file);
  sentenceLength(verdict, root, file);
  summaries(verdict, root, file);
  const glossary = groupOf('writing')?.glossary;
  if (typeof glossary !== 'string' || !glossary || glossary === 'none') return;
  const files = tracked(root);
  const fault = (f: string) => verdict.fault(`ADR-0028: ${f}`);
  const generate = `run \`npx --no-install ontrack-engineering-glossary ${glossary}\``;
  let languages: string[] | undefined;
  let styles: string[] | undefined; // the Glossary<Language> styles the generator writes a file for
  if (files.includes(glossary)) {
    const g = parseGlossary(readFileSync(join(root, glossary), 'utf8'));
    for (const f of g.errors.map((e) => `${glossary}: ${e}`)) fault(f);
    if (!g.errors.length) {
      languages = g.languages;
      const expected = renderFiles(g, glossary);
      styles = [...new Set([...expected.keys()].map((p) => p.split('/')[2]))];
      const before = verdict.faults;
      for (const [path, content] of expected) {
        if (!files.includes(path)) fault(`${path} is not tracked: ${generate}, then commit it`);
        else if (readFileSync(join(root, path), 'utf8') !== content) fault(`${path} differs from ${glossary}: ${generate}`);
      }
      for (const f of files) if (GENERATED.test(f) && !expected.has(f)) fault(`${f} is not generated from ${glossary}: delete it`);
      if (verdict.faults === before) verdict.fact(`ADR-0028: the styles under .vale/styles/ match ${glossary}`);
    }
  }
  if (!files.includes('.vale.ini')) fault('.vale.ini is not tracked');
  else for (const f of valeIni(verdict, root, languages, styles)) fault(f);
  const gitlab = onGitLab(root);
  const ci = matching(files, gitlab ? ['.gitlab-ci.yml'] : WORKFLOWS).find((f) => {
    const text = readFileSync(join(root, f), 'utf8');
    return valeFails(text) || valeThroughTask(root, files, text);
  });
  if (ci) verdict.fact(`ADR-0028: ${ci} runs Vale`);
  else fault(gitlab
    ? 'no .gitlab-ci.yml runs Vale so that it fails: add a job that runs `vale`'
    : 'no workflow runs Vale so that it fails: use vale-cli/vale-action with `fail_on_error: true`, or run `vale`');
  verdict.gap('ADR-0028: commit messages and pull request bodies are not checked');
}

// ADR-0028 `writing.reading_time`: per budget ruled as a number, a Vale script rule
// at 200 words a minute, a .vale.ini section that enables it, and warnings shown.
const BUDGETS = [
  { key: 'adr', rule: 'Adr', section: 'docs/adr/local/*.md' },
  // Vale's `*` crosses folders: the archive and the spec deltas would match `*/*.md`.
  { key: 'change', rule: 'Change', section: 'openspec/changes/*/{proposal,design,tasks}.md', off: 'openspec/changes/archive/**/*.md', out: 'the archive' },
] as const;

// A track's ADRs: only the part read to rule counts. The rest is read once, as an archive.
const TRACK_SECTIONS = ['Context', 'Decision'];

// The folder of a track's ADRs, from package.json `ontrack.adr`; '' when the repository publishes none.
function trackDir(root: string): string {
  try {
    const dir = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))?.ontrack?.adr;
    return typeof dir === 'string' ? dir.replace(/^\.\//, '').replace(/\/+$/, '') : '';
  } catch {
    return ''; // no package.json, or not JSON: no track to measure
  }
}

// The lines of each `[section]` of a .vale.ini, by its header.
function iniSections(text: string): Map<string, string[]> {
  const sections = new Map<string, string[]>([['', []]]);
  let current = '';
  for (const line of text.split(/\r?\n/)) {
    const h = line.match(/^\s*\[(.+)\]\s*$/);
    if (h) sections.set((current = h[1]), []);
    else sections.get(current)!.push(line.trim());
  }
  return sections;
}

// The reading budgets: ADR-0029 `reading.budget`, or ADR-0028 `writing.reading_time`
// in a ruling made before ADR-0028's revision 7 moved them.
type Budgets = { adr: string; group: string; prefix: string; keys: string[] };
const LEGACY: Budgets = { adr: 'ADR-0028', group: 'writing', prefix: 'reading_time', keys: ['adr', 'change', 'docs', 'pull_request', 'track'] };
const LOAD: Budgets = { adr: 'ADR-0029', group: 'reading', prefix: 'budget', keys: ['adr', 'change', 'docs', 'pull_request', 'track', 'issue', 'comment'] };

// How .vale.ini enables a reading-load rule: at its own level, a warning, or at error, which blocks.
const ENABLED = '(?:YES|error)';

function readingTime(verdict: Verdict, root: string, file: string, at: Budgets = LEGACY): void {
  const traits = groupOf(at.group) ?? {};
  const fault = (f: string) => verdict.fault(`${at.adr}: ${f}`);
  const say = (m: string) => verdict.fact(`${at.adr}: ${m}`);
  if (at === LEGACY && !Object.keys(traits).some((k) => k.startsWith('reading_time.'))) {
    // Revision 7 moved the budgets to ADR-0029: a ruling without them is current.
    say(`writing.reading_time is not in ${file}: the reading budgets are ADR-0029's since revision 7`);
    return;
  }
  const numbers: { key: string; rule: string; section: string; also?: string; minutes: number; sections?: string[]; off?: string; out?: string }[] = [];
  for (const key of at.keys) {
    // `track` may be left out or empty: it then takes the value of `adr`, as
    // ADR-0002's language overrides take `default`.
    const own = traits[`${at.prefix}.${key}`];
    const v = key === 'track' && (own === undefined || own === '') ? traits[`${at.prefix}.adr`] : own;
    const name = `${at.group}.${at.prefix}.${key}`;
    if (v === undefined || v === '') {
      if (key !== 'track') fault(`${name} is not set in ${file}; the ADR is not ruled`);
      continue;
    }
    if (v === 'none') { say(`${name} is none, nothing to check`); continue; }
    if (typeof v !== 'string' || !/^[1-9]\d*$/.test(v)) { fault(`${name} is not a positive whole number or none: ${v}`); continue; }
    if (key === 'pull_request' || key === 'issue' || key === 'comment') { say(`${name} is ${v}; ${key.replace('_', ' ')} texts are not files, so they are not checked`); continue; }
    if (key === 'docs') {
      // The documentation root ADR-0008 rules; the ADRs under docs/adr/ stay out of it.
      const r = toolRuling(root, 'ADR-0008', 'docs', 'root');
      const dir = typeof r.value === 'string' ? r.value.replace(/\/+$/, '') : '';
      if (!dir || dir === 'none') { say(`${name} is ${v}, but ${ref('ADR-0008')} rules no docs.root, so docs has no files to check`); continue; }
      // Vale reads MDX natively; the .md-only section is enough while the root tracks no .mdx page.
      const mdx = tracked(root).some((f) => f.startsWith(`${dir}/`) && f.endsWith('.mdx'));
      numbers.push({ key, rule: 'Docs', section: `${dir}/**/*.{md,mdx}`, also: mdx ? undefined : `${dir}/**/*.md`, minutes: Number(v), off: 'docs/adr/'.startsWith(`${dir}/`) ? 'docs/adr/*/*.md' : undefined, out: 'the ADRs' });
      continue;
    }
    if (key === 'track') {
      // A repository that publishes a track names its ADR folder in package.json (`ontrack.adr`).
      const dir = trackDir(root);
      const from = own === undefined || own === '' ? ` (from ${at.group}.${at.prefix}.adr)` : '';
      if (!dir) { say(`${name} is ${v}${from}, but package.json names no ontrack.adr folder, so track has no files to check`); continue; }
      numbers.push({ key, rule: 'Track', section: `${dir}/*.md`, minutes: Number(v), sections: TRACK_SECTIONS });
      continue;
    }
    const budget = BUDGETS.find((b) => b.key === key)!;
    if (key === 'change') {
      const fw = toolRuling(root, 'ADR-0016', 'changes', 'framework');
      if (fw.value !== 'openspec') { say(`${name} is ${v}, but ${ref('ADR-0016')} does not rule changes.framework: openspec, so change has no files to check`); continue; }
    }
    numbers.push({ ...budget, minutes: Number(v) });
  }
  if (numbers.length) {
    const files = tracked(root);
    const ini = files.includes('.vale.ini') ? readFileSync(join(root, '.vale.ini'), 'utf8') : null;
    const sections = ini === null ? null : iniSections(ini);
    if (ini !== null && /^\s*MinAlertLevel\s*=\s*error\s*$/m.test(ini)) fault('.vale.ini sets MinAlertLevel = error, which hides the reading-time warnings: set MinAlertLevel = warning');
    for (const b of numbers) {
      const path = `.vale/styles/ReadingTime/${b.rule}.yml`;
      const want = readingRule(b.minutes, b.sections);
      if (!files.includes(path) || readFileSync(join(root, path), 'utf8') !== want) {
        fault(`${path} ${files.includes(path) ? 'does not match' : 'is not tracked for'} ${at.group}.${at.prefix}.${b.key}: ${b.minutes}; write it as:\n${want}`);
      } else say(`${path} matches ${at.group}.${at.prefix}.${b.key}: ${b.minutes}`);
      const enables = [b.section, b.also].some((n) => n && sections?.get(n)?.some((l) => new RegExp(`^ReadingTime\\.${b.rule}\\s*=\\s*${ENABLED}$`).test(l)));
      if (!enables) fault(`.vale.ini has no [${b.section}] section enabling the rule; add:\n[${b.section}]\nReadingTime.${b.rule} = YES`);
      const off = b.off && sections?.get(b.off)?.some((l) => new RegExp(`^ReadingTime\\.${b.rule}\\s*=\\s*NO$`).test(l));
      if (b.off && !off) fault(`.vale.ini has no [${b.off}] section keeping ${b.out} out of ${at.group}.${at.prefix}.${b.key}; add it after [${b.section}]:\n[${b.off}]\nReadingTime.${b.rule} = NO`);
    }
  }
}

// ADR-0028 `writing.sentence_length.<language>`: per language ruled as a number, a
// Vale occurrence rule at warning and a .vale.ini section that enables it. Which
// files it covers is the repository's choice: the check asks for one section.
function sentenceLength(verdict: Verdict, root: string, file: string): void {
  const traits = groupOf('writing') ?? {};
  const fault = (f: string) => verdict.fault(`ADR-0028: ${f}`);
  const keys = Object.keys(traits).filter((k) => k.startsWith('sentence_length.'));
  // Absent: an ADR imported before revision 5, as a newer check meets an older ruling. Not a fault.
  if (!keys.length) verdict.fact(`ADR-0028: writing.sentence_length is not in ${file} (revision 5): nothing to check until you rule it`);
  const numbers: { language: string; max: number }[] = [];
  for (const k of keys) {
    const language = k.slice('sentence_length.'.length);
    const v = traits[k];
    const name = `writing.${k}`;
    if (v === undefined || v === '') fault(`${name} is not set in ${file}; the ADR is not ruled`);
    else if (v === 'none') verdict.fact(`ADR-0028: ${name} is none, nothing to check`);
    else if (typeof v !== 'string' || !/^[1-9]\d*$/.test(v)) fault(`${name} is not a positive whole number or none: ${v}`);
    else numbers.push({ language, max: Number(v) });
  }
  if (numbers.length) {
    const files = tracked(root);
    const ini = files.includes('.vale.ini') ? readFileSync(join(root, '.vale.ini'), 'utf8') : null;
    const sections = ini === null ? null : iniSections(ini);
    if (ini !== null && /^\s*MinAlertLevel\s*=\s*error\s*$/m.test(ini)) fault('.vale.ini sets MinAlertLevel = error, which hides the sentence-length warnings: set MinAlertLevel = warning');
    for (const { language, max } of numbers) {
      const rule = `${language[0].toUpperCase()}${language.slice(1)}`;
      const path = `.vale/styles/SentenceLength/${rule}.yml`;
      const want = sentenceRule(max);
      if (!files.includes(path) || readFileSync(join(root, path), 'utf8') !== want) {
        fault(`${path} ${files.includes(path) ? 'does not match' : 'is not tracked for'} writing.sentence_length.${language}: ${max}; write it as:\n${want}`);
      } else verdict.fact(`ADR-0028: ${path} matches writing.sentence_length.${language}: ${max}`);
      const line = new RegExp(`^SentenceLength\\.${rule}\\s*=\\s*YES$`);
      const enabled = [...(sections?.entries() ?? [])].filter(([n, ls]) => n && ls.some((l) => line.test(l))).map(([n]) => n);
      if (enabled.length) verdict.fact(`ADR-0028: .vale.ini enables SentenceLength.${rule} in [${enabled.join('], [')}]`);
      else fault(`.vale.ini enables SentenceLength.${rule} in no section; add it to each section of the files written in ${language}, for instance:\n[docs/adr/local/*.md]\nSentenceLength.${rule} = YES`);
    }
  }
}

// ADR-0028 `writing.summary`: a `summary:` in the frontmatter, within a word budget.
function summaries(verdict: Verdict, root: string, file: string): void {
  const traits = groupOf('writing') ?? {};
  const fault = (f: string) => verdict.fault(`ADR-0028: ${f}`);
  const keys = ['adr', 'change', 'track'];
  if (!keys.some((k) => `summary.${k}` in traits)) {
    // An ADR imported before revision 6, as a newer check meets an older ruling. Not a fault.
    verdict.fact(`ADR-0028: writing.summary is not in ${file} (revision 6): nothing to check until you rule it`);
    return;
  }
  const files = tracked(root);
  const example = 'summary: >-\n  <the decision, in one sentence>. <its main reason, optional>.';
  for (const key of keys) {
    const own = traits[`summary.${key}`];
    const v = key === 'track' && (own === undefined || own === '') ? traits['summary.adr'] : own;
    const name = `writing.summary.${key}`;
    if (v === undefined || v === '') {
      if (key !== 'track') fault(`${name} is not set in ${file}; the ADR is not ruled`);
      continue;
    }
    if (v === 'none') { verdict.fact(`ADR-0028: ${name} is none, nothing to check`); continue; }
    if (typeof v !== 'string' || !/^[1-9]\d*$/.test(v)) { fault(`${name} is not a positive whole number or none: ${v}`); continue; }
    const max = Number(v);
    let scope: string[];
    // A ruled ADR is frozen (ADR-0001 rule 4): it may lack a summary, but one it holds is measured.
    let required = (_text: string) => true;
    if (key === 'adr') {
      scope = files.filter((f) => /^docs\/adr\/local\/[^/]+\.md$/.test(f));
      required = (text) => frontKey(text, 'status') === 'proposed';
    } else if (key === 'change') {
      const fw = toolRuling(root, 'ADR-0016', 'changes', 'framework');
      if (fw.value !== 'openspec') { verdict.fact(`ADR-0028: ${name} is ${v}, but ${ref('ADR-0016')} does not rule changes.framework: openspec, so change has no files to check`); continue; }
      scope = files.filter((f) => /^openspec\/changes\/(?!archive\/)[^/]+\/proposal\.md$/.test(f));
    } else {
      const dir = trackDir(root);
      if (!dir) { verdict.fact(`ADR-0028: ${name} is ${v}, but package.json names no ontrack.adr folder, so track has no files to check`); continue; }
      scope = files.filter((f) => f.startsWith(`${dir}/`) && /\/ADR-[^/]+\.md$/.test(f));
    }
    let bad = 0;
    for (const f of scope) {
      const text = readFileSync(join(root, f), 'utf8');
      const summary = frontSummary(text);
      if (!summary) {
        if (required(text)) { bad++; fault(`${f} has no summary: in its frontmatter (${name}); add one, within ${max} words:\n${example}`); }
      } else if (words(summary) > max) {
        bad++;
        fault(`${f}: its summary runs ${words(summary)} words, over ${name}: ${max}; keep the decision, move the rest to the body`);
      }
    }
    if (!bad) verdict.fact(`ADR-0028: ${scope.length} file(s) within ${name}: ${max}`);
  }
}

// ADR-0029 reading load: the budgets (shared with ADR-0028 before its revision 7),
// and the density rules, each a Vale rule at warning that some .vale.ini section enables.
function readingLoad(verdict: Verdict, root: string, file: string): void {
  readingTime(verdict, root, file, LOAD);
  const traits = groupOf('reading') ?? {};
  const fault = (f: string) => verdict.fault(`ADR-0029: ${f}`);
  const rules: { rule: string; want: string; why: string }[] = [{ rule: 'References', want: referenceRule(), why: 'a reference names its subject' }];
  const v = traits.code_spans;
  if (v === undefined || v === '') fault(`reading.code_spans is not set in ${file}; the ADR is not ruled`);
  else if (v === 'none') verdict.fact('ADR-0029: reading.code_spans is none, nothing to check');
  else if (typeof v !== 'string' || !/^[1-9]\d*$/.test(v)) fault(`reading.code_spans is not a positive whole number or none: ${v}`);
  else rules.push({ rule: 'CodeSpans', want: codeSpanRule(Number(v)), why: `reading.code_spans: ${v}` });
  const files = tracked(root);
  const ini = files.includes('.vale.ini') ? readFileSync(join(root, '.vale.ini'), 'utf8') : null;
  const sections = ini === null ? null : iniSections(ini);
  if (ini !== null && /^\s*MinAlertLevel\s*=\s*error\s*$/m.test(ini)) fault('.vale.ini sets MinAlertLevel = error, which hides the density warnings: set MinAlertLevel = warning');
  for (const { rule, want, why } of rules) {
    const path = `.vale/styles/ReadingLoad/${rule}.yml`;
    if (!files.includes(path) || readFileSync(join(root, path), 'utf8') !== want) {
      fault(`${path} ${files.includes(path) ? 'does not match' : 'is not tracked for'} ${why}; write it as:\n${want}`);
    } else verdict.fact(`ADR-0029: ${path} matches ${why}`);
    const line = new RegExp(`^ReadingLoad\\.${rule}\\s*=\\s*${ENABLED}$`);
    const enabled = [...(sections?.entries() ?? [])].filter(([n, ls]) => n && ls.some((l) => line.test(l))).map(([n]) => n);
    if (enabled.length) verdict.fact(`ADR-0029: .vale.ini enables ReadingLoad.${rule} in [${enabled.join('], [')}]`);
    else fault(`.vale.ini enables ReadingLoad.${rule} in no section; add it to the sections of the files the reading budgets cover, for instance:\n[docs/adr/local/*.md]\nReadingLoad.${rule} = YES`);
  }
  verdict.gap('ADR-0029: issues, pull requests and comments are not files: their budgets and the <details> folding are not checked');
}

// .vale.ini names the style of ADR-0002's documentation language (`documentation`,
// else `default`); without that ruling, some style the generator writes.
// `languages` and `styles` are undefined when the glossary could not be read.
// A style the generator writes no file for has nothing to check: not required.
function valeIni(verdict: Verdict, root: string, languages: string[] | undefined, styles: string[] | undefined): string[] {
  const named = [...readFileSync(join(root, '.vale.ini'), 'utf8').matchAll(/^BasedOnStyles\s*=(.*)$/gm)]
    .flatMap((m) => m[1].split(',').map((s) => s.trim()));
  const doc = toolRuling(root, 'ADR-0002', 'localization', 'language.documentation');
  const def = toolRuling(root, 'ADR-0002', 'localization', 'language.default');
  const language = (typeof doc.value === 'string' && doc.value) || (typeof def.value === 'string' && def.value) || '';
  if (language) {
    const style = styleName(language.toLowerCase());
    if (languages && !languages.includes(language.toLowerCase())) return [`the glossary has no \`${language}\` column, the documentation language ${ref('ADR-0002')} rules`];
    if (styles && !styles.includes(style)) {
      verdict.fact(`ADR-0028: the glossary lists no form to avoid in ${language}, so ${style} has nothing to check and .vale.ini need not name it`);
      return [];
    }
    return named.includes(style) ? [] : [`.vale.ini does not name ${style}, the style of the documentation language ${ref('ADR-0002')} rules, in BasedOnStyles`];
  }
  verdict.fact(`ADR-0028: ${doc.why ?? (doc.found ? `${ref('ADR-0002')} rules no documentation language` : `no ${ref('ADR-0002')} in this repository`)}, so .vale.ini only has to name a Glossary style`);
  if (styles && !styles.length) {
    verdict.fact('ADR-0028: the glossary lists no form to avoid in any language, so .vale.ini need not name a Glossary style');
    return [];
  }
  const ok = named.some((s) => (styles ? styles.includes(s) : /^Glossary\w+$/.test(s)));
  return ok ? [] : ['.vale.ini names no Glossary style the generator writes in BasedOnStyles'];
}

function docs(verdict: Verdict, root: string, file: string, opts: Options): void {
  wiring('ADR-0008', DOCS_ROWS)(verdict, root, file, opts);
  channels(verdict, root, file);
}

function channels(verdict: Verdict, root: string, file: string): void {
  const fail = (msg: string) => verdict.fault(`ADR-0008: docs.channels ${msg}`);
  let tool: string;
  try {
    tool = traitsOf(DocsTool, 'ADR-0008', 'docs', file).tool;
  } catch (e) {
    if (e instanceof CheckError) return; // the docs.tool row already said so
    throw e;
  }
  if (tool === 'none') {
    if (groupOf('docs')?.channels === undefined) {
      verdict.fact('ADR-0008: docs.tool is none, no channels to check');
      return;
    }
    return fail(`is set, but docs.tool is none; remove docs.channels from ${file}`);
  }
  const listed = verdict.attempt(() => traitsOf(Channels, 'ADR-0008', 'docs', file).channels);
  if (!listed) return;
  const unknown = listed.find((c) => !CHANNELS.includes(c));
  if (unknown) return fail(`has an unknown value: ${unknown}`);
  const twice = listed.find((c, i) => listed.indexOf(c) !== i);
  if (twice) return fail(`holds ${twice} twice`);
  const name = `ADR-0008: docs.channels is ${listed.join(', ')}`;
  const deploys = allWorkflows(root).filter(({ jobs }) => jobs.some((j) => j.steps.some((s) => s.uses === DEPLOY)));
  if (!deploys.length) {
    verdict.gap(`${name}, but no workflow holds ${DEPLOY}, so the triggers are not checked`);
    return;
  }
  const branch = defaultBranch(root);
  const need = (c: string) => (c === 'release' ? 'a push of tags' : `a push to ${branch}`);
  const hit = deploys.find(({ on }) => listed.every((c) => covers(on.get('push'), c, branch)));
  if (hit) {
    verdict.fact(`${name}, ${hit.file} runs on ${listed.map(need).join(' and ')}`);
    return;
  }
  const missing = listed.filter((c) => !covers(deploys[0].on.get('push'), c, branch)).map(need).join(' or ');
  return fail(`is ${listed.join(', ')}, but ${deploys.map(({ file: f }) => f).join(', ')} is not triggered by ${missing}`);
}

// --- ADR-0019 rule 2: with Grype, a workflow scans on pull requests and on a
// schedule, and what it scans holds the development dependencies, which Syft
// leaves out of a lockfile by default.
// In an `env:` map, or before a command (`KEY=true syft …`).
const DEV_ENV = 'SYFT_JAVASCRIPT_INCLUDE_DEV_DEPENDENCIES';
const scansDev = (s: Step) => s.env[DEV_ENV] === 'true' || new RegExp(`\\b${DEV_ENV}=["']?true\\b`).test(s.run);
const SYFT_CONFIGS = ['.syft.yaml', '.syft.yml', '.syft/config.yaml', '.syft/config.yml'];
// `include-dev-dependencies: true` nested under `javascript:`, in a Syft configuration.
const devInConfig = (text: string) => /^javascript:\s*$[\s\S]*?^\s+include-dev-dependencies:\s*true\s*$/m.test(text);

function vulnerabilities(verdict: Verdict, root: string, file: string): void {
  const scanner = groupOf('vulnerabilities')?.scanner;
  if (typeof scanner !== 'string' || !scanner) throw new CheckError('ADR-0019: vulnerabilities.scanner is not set');
  const name = `ADR-0019: vulnerabilities.scanner is ${scanner}`;
  if (scanner !== 'grype') {
    verdict.fact(`${name}, nothing to check`);
    return;
  }
  if (onGitLab(root)) {
    verdict.gap(`${name}, but the pipeline is not read on GitLab`);
    return;
  }
  const files = tracked(root);
  const scans = allWorkflows(root).filter(({ jobs }) => jobs.some((j) => j.scans.includes('grype')));
  if (!scans.length) {
    verdict.fault(`${name}, but no workflow runs Grype: use anchore/scan-action, or run \`grype\``);
    return;
  }
  const fault = (f: string) => verdict.fault(`${name}, but ${f}`);
  for (const event of ['pull_request', 'schedule']) {
    const hit = scans.find(({ on }) => on.has(event));
    if (hit) verdict.fact(`${name}, ${hit.file} runs Grype on ${event}`);
    else fault(`no workflow that runs Grype is triggered by ${event} (rule 2): ${scans.map(({ file: f }) => f).join(', ')}`);
  }
  const config = matching(files, SYFT_CONFIGS).find((f) => devInConfig(readFileSync(join(root, f), 'utf8')));
  if (config) verdict.fact(`${name}, ${config} includes the development dependencies`);
  else {
    const blind = scans.filter(({ jobs }) => !jobs.some((j) => j.steps.some(scansDev))).map(({ file: f }) => f);
    if (blind.length) fault(`${blind.join(', ')} scans no development dependencies: Syft leaves them out of a lockfile by default; set SYFT_JAVASCRIPT_INCLUDE_DEV_DEPENDENCIES: 'true' on the step that writes the SBOM (rule 2)`);
    else verdict.fact(`${name}, every workflow that runs Grype sets SYFT_JAVASCRIPT_INCLUDE_DEV_DEPENDENCIES`);
  }
}

// ADR-0030 pipeline optimization: the four rules, read from the committed
// workflows, or from .gitlab-ci.yml.
const Pipeline = z.object({
  timeout: z.string().regex(/^(?:[1-9]\d*|none)$/, 'a positive whole number or none'),
  cache: z.enum(['untrusted-only', 'none']),
});
// A job that may write what a later run, or a release, trusts.
const TRUSTING = ['id-token', 'contents', 'packages', 'attestations', 'deployments', 'write-all'];
// Actions that cache unless told not to, and the input that turns it off.
const CACHE_BY_DEFAULT: Record<string, string> = {
  'actions/setup-node': 'package-manager-cache',
  'actions/setup-go': 'cache',
  'jdx/mise-action': 'cache',
  'astral-sh/setup-uv': 'enable-cache',
};
// The steps of a job that cache: actions/cache, a `cache:` input, or an action that caches by default.
function caches(job: Job): string[] {
  const off = (v: string | undefined) => v !== undefined && /^(?:false)?$/.test(v);
  return job.steps.flatMap(({ uses, with: input }) => {
    if (uses === 'actions/cache' || uses.startsWith('actions/cache/')) return [uses];
    const def = CACHE_BY_DEFAULT[uses];
    if (def && !off(input[def])) return [`${uses} (${def} is on unless set to false)`];
    return input.cache !== undefined && !off(input.cache) && input.cache !== 'none' ? [`${uses} with cache: ${input.cache}`] : [];
  });
}

// Why a job is trusted: a write permission, a secret, or a deployment environment; null when none.
function trusted({ writes, secrets, environment }: Job): string | null {
  if (writes === null) return 'it declares no permissions, so it holds the repository\'s default, which may write';
  if (writes.some((scope) => TRUSTING.includes(scope))) return 'it holds a write permission';
  if (secrets.length) return `it reads secrets.${secrets[0]}`;
  if (environment) return 'it deploys to an environment';
  return null;
}

// --- ADR-0030 on GitLab CI: the same four rules, read from .gitlab-ci.yml.

// A GitLab duration ("1h 30m", "45 minutes", "3600") in minutes; null when it does not parse.
function minutes(v: string): number | null {
  const t = v.trim().toLowerCase();
  if (/^\d+$/.test(t)) return Number(t) / 60;
  const units: Record<string, number> = { d: 1440, h: 60, m: 1, s: 1 / 60 };
  let total = 0;
  let rest = t;
  for (const m of t.matchAll(/(\d+)\s*(d(?:ays?)?|h(?:ours?|rs?)?|m(?:in(?:utes?|s)?)?|s(?:ec(?:onds?|s)?)?)\b/g)) {
    total += Number(m[1]) * units[m[2][0]];
    rest = rest.replace(m[0], '');
  }
  return total && !rest.replace(/\band\b|[\s,]/g, '') ? total : null;
}

function gitlabPipeline(verdict: Verdict, root: string, timeout: string, cache: string): string[] {
  const faults: string[] = [];
  if (!tracked(root).includes('.gitlab-ci.yml')) {
    verdict.fact('ADR-0030: no .gitlab-ci.yml is committed, nothing to check');
    return faults;
  }
  const { changes, keepsDefaultBranch, jobs } = readGitlabPipeline('.gitlab-ci.yml', readFileSync(join(root, '.gitlab-ci.yml'), 'utf8'));
  // Rule 1: `changes:` never decides whether the pipeline runs.
  if (changes) {
    faults.push('.gitlab-ci.yml has changes: under workflow: rules, so a merge request outside the paths gets no pipeline, and "Pipelines must succeed" blocks it; narrow the jobs instead (rule 1)');
  }
  // Rule 4: superseded merge request pipelines are cancelled, never the default branch's.
  if (!keepsDefaultBranch) {
    faults.push('.gitlab-ci.yml does not keep the default branch from being cancelled: add a workflow: rules entry for $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH with auto_cancel: on_new_commit: none (rule 4)');
  }
  if (!jobs.some((j) => j.interruptible)) {
    faults.push('no job in .gitlab-ci.yml is interruptible, so a new push leaves the superseded pipeline running: set interruptible: true under default: (rule 4)');
  }
  for (const job of jobs) {
    const at = `.gitlab-ci.yml job ${job.id}`;
    // Rule 1: a scan is never narrowed.
    if (job.scans.length && job.changes) {
      faults.push(`${at} runs a scan and has changes: in its rules; scans are never narrowed (rule 1)`);
    }
    // Rule 3: a timeout on every job, within pipeline.timeout.
    const t = job.timeout;
    if (!t) faults.push(`${at} has no timeout, and none under default:, so it runs until the project's timeout (rule 3)`);
    else {
      const m = minutes(t);
      if (m === null) verdict.gap(`ADR-0030: ${at} sets timeout: ${t}, not read`);
      else if (timeout !== 'none' && m > Number(timeout)) faults.push(`${at} has timeout: ${t}, over pipeline.timeout ${timeout} minutes (rule 3)`);
    }
    // Rule 4: a job that deploys or releases is never interrupted.
    const deploys = job.environment || job.release;
    if (deploys && job.interruptible) {
      faults.push(`${at} deploys or releases and is interruptible; set interruptible: false on it (rule 4)`);
    }
    // Rule 2: a cache only where nothing is trusted.
    if (!job.cached) continue;
    if (cache === 'none') {
      faults.push(`${at} uses a cache, and pipeline.cache is none (rule 2)`);
      continue;
    }
    const why = deploys ? 'it deploys or releases'
      : job.idTokens ? 'it holds an ID token'
        : job.secrets ? 'it reads secrets'
          : null;
    if (why) faults.push(`${at} uses a cache, but ${why}; set cache: [] on it (rule 2)`);
  }
  return faults;
}

function pipeline(verdict: Verdict, root: string, file: string): void {
  const { timeout, cache } = traitsOf(Pipeline, 'ADR-0030', 'pipeline', file);
  const name = `ADR-0030: pipeline.timeout is ${timeout}, pipeline.cache is ${cache}`;
  verdict.fact(name);
  if (onGitLab(root)) {
    for (const f of gitlabPipeline(verdict, root, timeout, cache)) verdict.fault(`ADR-0030: ${f}`);
    if (!verdict.faults) verdict.fact('ADR-0030: .gitlab-ci.yml follows the rules');
    return;
  }
  const { workflows, unreadable } = workflowsOf(root);
  if (!workflows.length && !unreadable.length) {
    verdict.fact('ADR-0030: no workflow is committed, nothing to check');
    return;
  }
  const fault = (f: string) => verdict.fault(`ADR-0030: ${f}`);
  for (const why of unreadable) fault(why);
  const narrowed: Workflow[] = [];
  for (const workflow of workflows) {
    const { file: f, on, concurrency: c, jobs } = workflow;
    // Rule 1: a paths filter on the workflow, never on merge_group or a scan.
    if ([...on.values()].some((t) => t.paths)) {
      if (on.has('merge_group')) fault(`${f} runs on merge_group and has a paths filter, so the queue can wait for a check that never starts; narrow its jobs with if: instead (rule 1)`);
      else if (jobs.some((j) => j.scans.length)) fault(`${f} runs a scan ADR-0019, ADR-0024 or ADR-0011 rules and has a paths filter; scans are never narrowed (rule 1)`);
      else narrowed.push(workflow);
    }
    // Rule 4: a pull request cancels its superseded runs, and only its own.
    if (on.has('pull_request')) {
      if (!c) fault(`${f} runs on pull_request with no concurrency group; add one keyed on the pull request, with cancel-in-progress (rule 4)`);
      else if (!/github\.(?:ref|head_ref)\b|pull_request\.number/.test(c.group)) fault(`${f}'s concurrency group is not keyed on the pull request: use github.event.pull_request.number or github.ref (rule 4)`);
      else if (c.cancel === 'true' && (on.has('push') || on.has('release'))) fault(`${f} cancels in progress on push or release too; use cancel-in-progress: \${{ github.event_name == 'pull_request' }} (rule 4)`);
      else if (c.cancel !== 'true' && !/^\$\{\{.*pull_request.*\}\}$/.test(c.cancel)) fault(`${f}'s concurrency does not cancel a superseded pull request run: set cancel-in-progress (rule 4)`);
    }
    for (const job of jobs) {
      const at = `${f} job ${job.id}`;
      // A job that calls a reusable workflow takes no timeout-minutes: the called jobs carry it.
      if (job.reusable) continue;
      // Rule 3: every job has timeout-minutes, within pipeline.timeout.
      const t = job.timeout;
      if (t === null) fault(`${at} has no timeout-minutes, so a hung run holds a runner for six hours (rule 3)`);
      else if (!/^\d+$/.test(t)) verdict.gap(`ADR-0030: ${at} sets timeout-minutes from an expression, not read`);
      else if (timeout !== 'none' && Number(t) > Number(timeout)) fault(`${at} has timeout-minutes: ${t}, over pipeline.timeout ${timeout} (rule 3)`);
      // Rule 2: a cache only where nothing is trusted.
      const cached = caches(job);
      if (!cached.length) continue;
      if (cache === 'none') fault(`${at} caches (${cached.join(', ')}), and pipeline.cache is none (rule 2)`);
      else {
        const why = trusted(job);
        if (why) fault(`${at} caches (${cached.join(', ')}), but ${why}; remove the cache from this job (rule 2)`);
      }
    }
  }
  // Rule 1 in GitHub Actions: no required check comes from a workflow with a paths filter.
  let read: ReturnType<typeof branchRules> = null;
  if (narrowed.length) {
    read = branchRules(verdict, root, 'ADR-0030', `ADR-0030: ${narrowed.map(({ file }) => file).join(', ')} filter(s) on paths`);
    if (read === null) {
      verdict.unread(`ADR-0030: ${narrowed.map(({ file }) => file).join(', ')} filter(s) on paths, and whether one produces a required check needs the ruleset`);
    } else {
      const required = read.rules.filter((r) => r?.type === 'required_status_checks')
        .flatMap((r) => ((r.parameters?.required_status_checks ?? []) as { context?: string }[]).map((c) => c.context ?? ''));
      for (const { file: f, jobs } of narrowed) {
        const hit = required.filter((c) => jobs.some((j) => j.checks.includes(c)));
        if (hit.length) fault(`${f} has a paths filter and produces ${hit.join(', ')}, which the ruleset on ${read.branch} requires: a pull request outside the paths can never merge (rule 1)`);
        else verdict.fact(`ADR-0030: ${f} filters on paths and produces no required check`);
      }
    }
  }
  if (!verdict.faults) verdict.fact(`ADR-0030: ${workflows.length} workflow(s) follow the rules${narrowed.length && !read ? ', except rule 1, not read' : ''}`);
}

// ADR-0031 task runner: the five task names, listed from the runner the repository rules.
const Tasks = z.object({ runner: z.enum(['mise', 'just', 'make', 'scripts', 'none']) });
const TASK_NAMES = ['setup', 'test', 'lint', 'build', 'check'];

// The repository's tasks with their descriptions, or null (and why, in the verdict) when they cannot be listed.
function listTasks(verdict: Verdict, root: string, runner: string): Map<string, string> | null {
  if (runner === 'mise') {
    const r = spawnSync('mise', ['-C', root, 'tasks', 'ls', '--json'], { cwd: root, encoding: 'utf8' });
    if (isEnoent(r.error)) throw new CheckError(`ADR-0031: tasks.runner is mise, but mise is not installed; install mise, then ${HINT}`);
    if (r.error) throw r.error;
    if (r.status !== 0) throw new CheckError(`ADR-0031: tasks.runner is mise, but mise tasks failed: ${r.stderr.trim()}\nRun \`mise trust\` in this repository, then check again`);
    const tasks = z.array(z.object({ name: z.string(), description: z.string().nullish(), global: z.boolean().optional() })).parse(JSON.parse(r.stdout));
    return new Map(tasks.filter((t) => !t.global).map((t) => [t.name, t.description ?? '']));
  }
  if (runner === 'just') {
    const r = spawnSync('just', ['--summary'], { cwd: root, encoding: 'utf8' });
    if (isEnoent(r.error)) {
      verdict.unread('ADR-0031: tasks.runner is just, but just is not installed, so the recipes are not listed');
      return null;
    }
    if (r.error) throw r.error;
    if (r.status !== 0) throw new CheckError(`ADR-0031: tasks.runner is just, but just --summary failed: ${r.stderr.trim()}`);
    return new Map(r.stdout.split(/\s+/).filter(Boolean).map((n) => [n, '']));
  }
  if (runner === 'make') {
    const file = ['GNUmakefile', 'makefile', 'Makefile'].find((f) => tracked(root).includes(f));
    if (!file) throw new CheckError('ADR-0031: tasks.runner is make, but no Makefile is committed');
    const text = readFileSync(join(root, file), 'utf8');
    const targets = [...text.matchAll(/^([A-Za-z0-9_.\-/ ]+?)\s*::?(?![=])/gm)].flatMap((m) => m[1].trim().split(/\s+/));
    return new Map(targets.map((n) => [n, '']));
  }
  // scripts: the package manager's scripts, read from package.json.
  if (!tracked(root).includes('package.json')) {
    verdict.unread('ADR-0031: tasks.runner is scripts, but no package.json is committed, so the scripts are not listed');
    return null;
  }
  const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { scripts?: Record<string, string> };
  return new Map(Object.keys(manifest.scripts ?? {}).map((n) => [n, '']));
}

function taskRunner(verdict: Verdict, root: string, file: string): void {
  const { runner } = traitsOf(Tasks, 'ADR-0031', 'tasks', file);
  const name = `ADR-0031: tasks.runner is ${runner}`;
  if (runner === 'none') {
    verdict.fact(`${name}, nothing to check`);
    return;
  }
  verdict.fact(name);
  const tasks = listTasks(verdict, root, runner);
  if (!tasks) return;
  const missing = TASK_NAMES.filter((t) => !tasks.has(t));
  const bare = runner === 'mise' ? TASK_NAMES.filter((t) => tasks.has(t) && !tasks.get(t)?.trim()) : [];
  if (missing.length) verdict.fault(`${name}, but ${missing.join(', ')} ${missing.length > 1 ? 'are' : 'is'} missing; a task with nothing to do stays, as a no-op whose description says why (rule 2)`);
  if (bare.length) verdict.fault(`${name}, but ${bare.join(', ')} ${bare.length > 1 ? 'have' : 'has'} no description; mise tasks shows it to whoever looks for a command`);
  if (!missing.length && !bare.length) verdict.fact(`ADR-0031: ${TASK_NAMES.join(', ')} are all there`);
}

// ADR-0032 CI cost control: when the CI is billed, the bots' configuration and the
// heavy pull request jobs, read from the committed files.
const Budget = z.object({
  'budget.amount': z.string().regex(/^(?:\d+(?:\.\d+)?|none)$/, 'a number, 0 or more, or none'),
  'budget.on_exhaustion': z.enum(['block', 'cap', 'self-hosted', 'none']),
});
const LESS_OFTEN = /^(?:weekly|monthly|quarterly|semiannually|yearly)$/;

// Rule 2 in .github/dependabot.yml: each `updates:` entry is grouped, weekly or rarer, and never rebased.
function dependabotFaults(f: string, text: string): string[] {
  const lines = text.split(/\r?\n/);
  const starts = lines.flatMap((l, i) => (/^\s*-\s+package-ecosystem:/.test(l) ? [i] : []));
  return starts.flatMap((start, n) => {
    const block = lines.slice(start, starts[n + 1] ?? lines.length).map((l) => l.trim().replace(/^-\s+/, ''));
    const value = (key: string) => {
      const l = block.find((b) => b.startsWith(`${key}:`));
      return l === undefined ? undefined : scalar(l.slice(key.length + 1));
    };
    const at = `${f}: the ${value('package-ecosystem')} entry ${value('directory') ? `in ${value('directory')} ` : ''}`;
    const out: string[] = [];
    if (!LESS_OFTEN.test(value('interval') ?? '')) out.push(`${at}runs ${value('interval') || 'with no interval'}; set schedule.interval: weekly (rule 2)`);
    if (value('rebase-strategy') !== 'disabled') out.push(`${at}rebases its pull requests on every merge; set rebase-strategy: disabled (rule 2)`);
    if (value('groups') === undefined) out.push(`${at}opens one pull request per dependency; add groups: (rule 2)`);
    return out;
  });
}

// Rule 2 in a Renovate configuration: a schedule, grouping, and rebases on conflict only.
function renovateFaults(f: string, text: string): string[] {
  let config: Record<string, unknown>;
  try {
    config = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return [`${f} is not valid JSON`];
  }
  const out: string[] = [];
  const schedule = config.schedule;
  if (!(typeof schedule === 'string' ? schedule : Array.isArray(schedule) && schedule.length)) out.push(`${f} has no schedule, so Renovate proposes at any time; set a weekly schedule (rule 2)`);
  if (config.rebaseWhen !== 'conflicted') out.push(`${f} rebases its pull requests on every merge; set "rebaseWhen": "conflicted" (rule 2)`);
  const presets = Array.isArray(config.extends) ? config.extends.map(String) : [];
  const rules = Array.isArray(config.packageRules) ? (config.packageRules as Record<string, unknown>[]) : [];
  if (!config.groupName && !presets.some((p) => p.startsWith('group:')) && !rules.some((r) => r?.groupName)) {
    out.push(`${f} groups no update; add a groupName per ecosystem in packageRules (rule 2)`);
  }
  return out;
}

const OFF_PULL_REQUEST = /github\.event_name\s*(?:!=\s*["']pull_request["']|==\s*["'](?:merge_group|push)["'])/;

function ciCostControl(verdict: Verdict, root: string, file: string): void {
  const keys = traitsOf(Budget, 'ADR-0032', 'pipeline', file);
  const amount = keys['budget.amount'];
  const exhaustion = keys['budget.on_exhaustion'];
  const name = `ADR-0032: pipeline.budget.amount is ${amount}, pipeline.budget.on_exhaustion is ${exhaustion}`;
  if ((amount === 'none') !== (exhaustion === 'none')) {
    throw new CheckError(`${name}; on_exhaustion is none when, and only when, the amount is none`);
  }
  if (amount === 'none') {
    verdict.fact(`${name}: the CI is not billed, nothing to check`);
    return;
  }
  verdict.fact(name);
  const fault = (f: string) => verdict.fault(`ADR-0032: ${f}`);
  const unread = (u: string) => verdict.unread(`ADR-0032: ${u}`);
  if (Number(amount) === 0 && exhaustion === 'cap') fault('a cap at 0 is block: rule on_exhaustion block, or raise the amount');
  // Rule 2: every committed bot configuration.
  const files = tracked(root);
  const dialect = (f: string) => (f.endsWith('.json5') ? 'JSON5' : f.endsWith('.jsonc') ? 'JSONC' : null);
  const configs = matching(files, ['.github/dependabot.yml', '.github/dependabot.yaml', ...RENOVATE]);
  const bots = configs.filter((f) => !dialect(f));
  for (const f of bots) {
    const text = readFileSync(join(root, f), 'utf8');
    for (const why of f.includes('dependabot') ? dependabotFaults(f, text) : renovateFaults(f, text)) fault(why);
  }
  for (const f of configs.filter(dialect)) unread(`${f} is ${dialect(f)}, not read`);
  if (!bots.length) verdict.fact('ADR-0032: no dependency bot configuration is committed');
  // Rules 1, 4 and 5: the heavy pull request jobs, in GitHub Actions.
  if (onGitLab(root)) unread('.gitlab-ci.yml is not read');
  else {
    const tool = toolRuling(root, 'ADR-0012', 'delivery', 'release_tool').value;
    const prefix = typeof tool === 'string' ? TOOLS[0][3][tool] : undefined;
    const queue = toolRuling(root, 'ADR-0011', 'forge', 'integration').value === 'queue';
    if (!prefix && !queue) unread('no accepted ADR-0012 names a release tool, so rule 1 is not read');
    const { workflows, unreadable } = workflowsOf(root);
    for (const f of unreadable) fault(f);
    for (const { file: f, on, jobs } of workflows) {
      const pr = on.get('pull_request');
      if (!pr) continue;
      const ready = pr.types?.includes('ready_for_review') ?? false;
      for (const job of jobs) {
        if (job.reusable || /ubuntu-slim|self-hosted/.test(job.runsOn.join(' '))) continue;
        const at = `${f} job ${job.id}`;
        const cond = job.if;
        if (job.scans.length) {
          if (/pull_request\.draft|head_ref/.test(cond)) fault(`${at} is a scan and skips on drafts or the release branch; scans never skip`);
          continue;
        }
        const offPullRequest = OFF_PULL_REQUEST.test(cond);
        if (queue) {
          if (!offPullRequest) fault(`${at} runs on pull requests on a standard runner; with a merge queue, run it only off pull requests: if: github.event_name != 'pull_request' (rule 5)`);
          continue;
        }
        if (offPullRequest) continue;
        if (prefix && !cond.includes(prefix)) fault(`${at} runs on the release pull request; skip it when github.head_ref starts with ${prefix} (rule 1)`);
        if (!/pull_request\.draft/.test(cond)) fault(`${at} runs on drafts; skip it with if: !github.event.pull_request.draft (rule 4)`);
        else if (!ready) fault(`${at} skips on drafts, but ${f} does not run on ready_for_review, so a draft marked ready keeps its skipped checks; add it to pull_request types (rule 4)`);
      }
    }
  }
  verdict.gap('ADR-0032: the forge\'s budget, the light job (rule 3) and pushes (rule 6) are not checked');
  if (!verdict.faults) verdict.fact('ADR-0032: the committed files follow the rules');
}

// --- ADR-0033 reviews: a committed report per kind, fresh against the paths it covers.

const Entry = z.object({
  kind: one().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'kebab-case'),
  at: z.enum(['pr', 'release']),
  paths: list().min(1),
  skill: one(),
  plugin: one().regex(/^(?:none|[\w.-]+@[\w.-]+)$/, '<plugin>@<marketplace> or none'),
});
type Review = z.infer<typeof Entry>;

// The ruled entries, or a CheckError naming the entry and its key.
function reviewEntries(file: string): Review[] {
  const raw = entriesOf('reviews');
  if (raw === null) throw new CheckError(`ADR-0033: reviews is not set in ${file}; the ADR is not ruled`);
  const kinds = new Set<string>();
  return raw.map((e, n) => {
    const name = entryName('ADR-0033: reviews', n, e.kind);
    const entry = entryOf(Entry, e, name);
    if (kinds.has(entry.kind)) throw new CheckError(`${name}: kind ${entry.kind} appears twice`);
    kinds.add(entry.kind);
    return entry;
  });
}

// The `covers:` commit of a report and whether it ends with a `## Findings` section.
// `reports` holds the reports due together: committing one makes none of them stale,
// even when the paths hold them, as `.` does.
function reportFaults(root: string, report: string, paths: string[], end: string, reports: string[]): string[] {
  if (!existsSync(join(root, report))) return [`${report} is missing`];
  const text = readFileSync(join(root, report), 'utf8');
  const faults: string[] = [];
  if (!/^## Findings\s*$/m.test(text)) faults.push(`${report} has no ## Findings section`);
  const covers = frontKey(text, 'covers');
  if (typeof covers !== 'string' || !covers) return [...faults, `${report} names no covers: commit`];
  const later = commitsAfter(root, covers, end, [...paths, ...reports.map((r) => `:(exclude,literal)${r}`)]);
  if ('refused' in later) return [...faults, `${report} covers ${covers}, ${later.refused}`];
  if (later.commits.length) faults.push(`${report} covers ${covers.slice(0, 12)}, but ${later.commits.length} later commit(s) touch its paths: review again`);
  return faults;
}

// The version the repository's manifest carries, package.json first.
function manifestVersion(root: string): string | null {
  const pkgFile = join(root, 'package.json');
  if (existsSync(pkgFile)) {
    try {
      const v = (JSON.parse(readFileSync(pkgFile, 'utf8')) as { version?: unknown }).version;
      if (typeof v === 'string' && v) return v;
    } catch { /* not JSON: try pyproject.toml */ }
  }
  const py = join(root, 'pyproject.toml');
  return existsSync(py) ? readFileSync(py, 'utf8').match(/^version\s*=\s*["']([^"']+)["']/m)?.[1] ?? null : null;
}

const CADENCES = z.enum(['continuous', 'train', 'on-demand', 'none']);

// ADR-0012 `delivery.cadence` and `delivery.train`: each against the other, and against the release tool.
function releaseCadence(verdict: Verdict, file: string): void {
  const traits = groupOf('delivery') ?? {};
  if (!('cadence' in traits) && !('train' in traits)) {
    // An ADR imported before revision 6, as a newer check meets an older ruling. Not a fault.
    verdict.fact(`ADR-0012: delivery.cadence and delivery.train are not in ${file} (revision 6): nothing to check until you rule them`);
    return;
  }
  // Both keys are read, so one run reports both.
  const cadence = verdict.attempt(() => traitsOf(z.object({ cadence: CADENCES }), 'ADR-0012', 'delivery', file).cadence);
  const train = verdict.attempt(() => traitsOf(z.object({ train: one() }), 'ADR-0012', 'delivery', file).train);
  if (cadence === null || train === null) return;
  const tool = traits.release_tool; // the wiring rows report one that is not set
  const before = verdict.faults;
  const disagree = (key: string, value: string, other: string, its: string, fix: string) =>
    verdict.fault(`ADR-0012: delivery.${key} is ${value}, but delivery.${other} is ${its}: ${fix}`);
  if (cadence === 'train' && train === 'none') disagree('cadence', cadence, 'train', train, 'write its rhythm, such as `every other Tuesday`');
  if (cadence !== 'train' && train !== 'none') disagree('train', train, 'cadence', cadence, 'only a train has a rhythm, so rule one or the other');
  if (typeof tool === 'string' && tool && (cadence === 'none') !== (tool === 'none')) {
    disagree('cadence', cadence, 'release_tool', tool, 'without versions, both are none');
  }
  if (verdict.faults > before) return;
  if (cadence === 'none') verdict.fact('ADR-0012: delivery.cadence is none, nothing to check');
  else verdict.gap(`ADR-0012: delivery.cadence is ${cadence}${cadence === 'train' ? ` (${train})` : ''}; the check does not verify that releases follow it`);
}

// ADR-0012: the wiring rows, the cadence, then, with `delivery.release_notes: highlights`, the version's
// highlights.md: committed, with a `covers:` commit no later changelog commit outdates.
// A changelog commit is one release-please lists: feat, fix, perf, revert, or a breaking change.
const CHANGELOG = /^(?:feat|fix|perf|revert)(?:\([^)]*\))?:/;

function delivery(verdict: Verdict, root: string, file: string, opts: Options): void {
  wiring('ADR-0012', WIRING['ADR-0012'])(verdict, root, file, opts);
  releaseCadence(verdict, file);
  if (groupOf('delivery')?.release_notes !== 'highlights') return;
  const version = manifestVersion(root);
  if (!version) {
    verdict.unread('ADR-0012: delivery.release_notes is highlights, but no version in package.json or pyproject.toml, so the highlights are not read');
    return;
  }
  const { end } = versionRange(root, version);
  const report = `docs/releases/v${version}/highlights.md`;
  const fail = (msg: string) => verdict.fault(`ADR-0012: ${msg}`);
  if (!tracked(root).includes(report) || !existsSync(join(root, report))) return fail(`delivery.release_notes is highlights, but ${report} is not committed`);
  const covers = frontKey(readFileSync(join(root, report), 'utf8'), 'covers');
  if (typeof covers !== 'string' || !covers) return fail(`${report} names no covers: commit, the last one its author read`);
  const after = commitsAfter(root, covers, end);
  if ('refused' in after) return fail(`${report} covers ${covers}, ${after.refused}`);
  const later = after.commits.filter((c) => c.breaking || CHANGELOG.test(c.subject));
  if (later.length) {
    return fail(`${report} covers ${covers.slice(0, 12)}, but ${later.length} later changelog commit(s) are not in it; read them, then move covers:\n${later.map((c) => `  ${c.id} ${c.subject}`).join('\n')}`);
  }
  verdict.fact(`ADR-0012: ${report} covers every changelog commit up to ${end}`);
}

// The pull request of the GitHub event that started the run; undefined outside one.
function eventPullRequest(): { number?: unknown; draft?: unknown } | undefined {
  const event = process.env.GITHUB_EVENT_PATH;
  if (!event || !existsSync(event)) return undefined;
  try {
    return JSON.parse(readFileSync(event, 'utf8')).pull_request;
  } catch {
    return undefined;
  }
}

// A draft pull request: --draft, GitLab's CI_MERGE_REQUEST_DRAFT, or the GitHub event's pull_request.draft.
const isDraft = (opts: Options): boolean =>
  opts.draft || process.env.CI_MERGE_REQUEST_DRAFT === 'true' || eventPullRequest()?.draft === true;

function reviews(verdict: Verdict, root: string, file: string, opts: Options): void {
  const due = reviewEntries(file);
  const fault = (f: string) => verdict.fault(`ADR-0033: ${f}`);
  if (!due.length) {
    verdict.fact('ADR-0033: reviews is [], nothing to check');
    return;
  }
  // The plugins, when the repository declares Claude Code.
  const hosts = toolRuling(root, 'ADR-0017', 'agent', 'hosts');
  if (Array.isArray(hosts.value) && hosts.value.includes('claude-code')) {
    let enabled: Record<string, unknown> = {};
    try {
      enabled = (JSON.parse(readFileSync(join(root, SETTINGS), 'utf8')) as { enabledPlugins?: Record<string, unknown> }).enabledPlugins ?? {};
    } catch { /* missing or unreadable: no plugin is enabled */ }
    for (const e of due) {
      const name = e.plugin.split('@')[0];
      if (e.plugin !== 'none' && !Object.entries(enabled).some(([id, on]) => id.startsWith(`${name}@`) && on === true)) {
        fault(`the ${e.kind} review needs the ${name} plugin, which ${SETTINGS} does not enable`);
      }
    }
  } else verdict.gap(`ADR-0033: no accepted ${ref('ADR-0017')} holds claude-code in agent.hosts, so plugins are not read`);
  // The reports due, gathered before any is read: each leaves the others out of its freshness.
  const reports: { report: string; paths: string[]; end: string; of: string }[] = [];
  // `pr` kinds: the branch's diff against its base.
  const pr = due.filter((e) => e.at === 'pr');
  if (pr.length) {
    const { name, isDefault } = currentBranch(root, opts.branch);
    const toolBranch = TOOLS.some(([, , , prefixes]) => Object.values(prefixes).some((p) => name.startsWith(p)));
    if (!name || isDefault) verdict.fact(`ADR-0033: ${name || 'a detached checkout'} is no pull request branch, no pr report is due`);
    else if (isDraft(opts)) verdict.fact(`ADR-0033: ${name} is a draft, no pr report is due until it is ready (rule 7)`);
    else if (toolBranch) verdict.fact(`ADR-0033: ${name} is a release or dependency tool branch, no pr report is due (rule 6)`);
    else {
      const since = rulingBase(verdict, root, `ADR-0033: reviews on ${name}`, opts.from);
      for (const { kind: k, paths } of pr) {
        if (!branchTouches(root, since, paths)) {
          verdict.fact(`ADR-0033: ${name} touches no paths of the ${k} review, no ${k} report is due`);
          continue;
        }
        reports.push({ report: `docs/reviews/${name.replaceAll('/', '-')}/${k}.md`, paths, end: 'HEAD', of: `the ${k} review of ${name}` });
      }
    }
  }
  // `release` kinds: the commits since the previous tag, for the manifest's version.
  const release = due.filter((e) => e.at === 'release');
  if (release.length) {
    const version = manifestVersion(root);
    if (!version) verdict.unread('ADR-0033: no version in package.json or pyproject.toml, so release reviews are not read');
    else {
      const { previous, end } = versionRange(root, version);
      for (const { kind: k, paths } of release) {
        if (!rangeTouches(root, previous, end, paths)) {
          verdict.fact(`ADR-0033: nothing under the paths of the ${k} review changed since ${previous || 'the first commit'}, no ${k} report is due for v${version}`);
          continue;
        }
        reports.push({ report: `docs/releases/v${version}/${k}.md`, paths, end, of: `the ${k} review of v${version}` });
      }
    }
  }
  for (const { report, paths, end, of } of reports) {
    const found = reportFaults(root, report, paths, end, reports.map((r) => r.report));
    for (const f of found) fault(f);
    if (!found.length) verdict.fact(`ADR-0033: ${report} covers ${of}`);
  }
  verdict.gap('ADR-0033: the fresh subagent and who filled in the findings are not checked');
}

// --- ADR-0020: the cooldown's first-party exclusions, against the provenance the registry serves.

const Admission = z.object({ approver: z.enum(['person', 'agent']), install_scripts: z.enum(['ignored', 'allowed']) });
const SOURCE = /^https:\/\/github\.com\/[\w.-]+\/(?:[\w.-]+|\*)$/;
const AUDIT: Row = { contains: { in: [...WORKFLOWS, '.gitlab-ci.yml'], any: ['npm audit signatures'] } };

// The names `.npmrc` lifts the cooldown for: `min-release-age-exclude[]=<name>` lines,
// or one `min-release-age-exclude=<name>`. Comments (`#`, `;`) and spaces around `=` ignored.
function cooldownExcludes(root: string): string[] {
  if (!tracked(root).includes('.npmrc')) return [];
  return readFileSync(join(root, '.npmrc'), 'utf8').split(/\r?\n/).flatMap((line) => {
    const m = line.replace(/^\s*[#;].*$/, '').match(/^\s*min-release-age-exclude(?:\[\])?\s*=\s*(.+?)\s*$/);
    return m ? [scalar(m[1])] : [];
  });
}

// Every registry package package-lock.json installs: its real name (an alias's `name`), its version.
function lockInstalls(root: string): { name: string; version: string }[] {
  const at = join(root, 'package-lock.json');
  if (!existsSync(at)) throw new CheckError('ADR-0020: .npmrc excludes packages from the cooldown, but package-lock.json is missing');
  let lock: { packages?: Record<string, { name?: string; version?: string; link?: boolean; resolved?: string }> };
  try {
    lock = JSON.parse(readFileSync(at, 'utf8'));
  } catch {
    throw new CheckError('ADR-0020: package-lock.json is not valid JSON');
  }
  return Object.entries(lock.packages ?? {}).flatMap(([path, entry]) => {
    if (!path || entry.link || !entry.version) return [];
    return [{ name: entry.name ?? path.slice(path.lastIndexOf('node_modules/') + 'node_modules/'.length), version: entry.version }];
  });
}

// The repository a version's SLSA provenance names, read from the registry's attestations
// endpoint with curl (npm_config_registry, else npmjs.org). null: the version has no provenance.
// The signatures are `npm audit signatures`' to verify; this reads what they sign.
function attestedSource(name: string, version: string): string | null {
  const registry = (process.env.npm_config_registry || 'https://registry.npmjs.org').replace(/\/+$/, '');
  const url = `${registry}/-/npm/v1/attestations/${name.replaceAll('/', '%2f')}@${version}`;
  const r = spawnSync('curl', ['-sS', '--fail-with-body', url], { encoding: 'utf8' });
  if (r.error) throw new CheckError('ADR-0020: curl is not installed, so the provenance of the excluded packages cannot be read');
  if (r.status !== 0 && /\b404\b/.test(r.stderr)) return null;
  if (r.status !== 0) throw new CheckError(`ADR-0020: ${url} could not be read: ${(r.stderr || r.stdout).trim()}`);
  try {
    const { attestations = [] } = JSON.parse(r.stdout) as { attestations?: { predicateType?: string; bundle?: { dsseEnvelope?: { payload?: string } } }[] };
    for (const a of attestations) {
      if (!a.predicateType?.startsWith('https://slsa.dev/provenance/')) continue;
      const statement = JSON.parse(Buffer.from(a.bundle?.dsseEnvelope?.payload ?? '', 'base64').toString('utf8'));
      const source = statement?.predicate?.buildDefinition?.externalParameters?.workflow?.repository;
      if (typeof source === 'string') return source;
    }
  } catch {
    throw new CheckError(`ADR-0020: ${url} did not return attestations that parse`);
  }
  return null;
}

function admission(verdict: Verdict, root: string, file: string): void {
  traitsOf(Admission, 'ADR-0020', 'admission', file);
  const raw = groupOf('admission')?.first_party ?? '';
  const excludes = cooldownExcludes(root);
  if (!excludes.length) {
    verdict.fact(`ADR-0020: .npmrc excludes no package from the cooldown${raw === '' || (Array.isArray(raw) && !raw.length) ? '; admission.first_party is not ruled yet' : ''}`);
    return;
  }
  if (raw === '' || (Array.isArray(raw) && !raw.length)) {
    throw new CheckError(`ADR-0020: .npmrc excludes ${excludes.join(', ')} from the cooldown, but admission.first_party is not set in ${file}`);
  }
  const sources = raw === 'none' ? [] : Array.isArray(raw) ? raw : [raw];
  const odd = sources.find((s) => !SOURCE.test(s));
  if (odd) throw new CheckError(`ADR-0020: admission.first_party has an unknown value: ${odd}; give https://github.com/<owner>/<repo> or https://github.com/<owner>/*`);
  const fail = (msg: string) => verdict.fault(`ADR-0020: ${msg}`);
  const audit = evaluate(AUDIT, tracked(root), root);
  if (audit.fail) fail(`.npmrc excludes packages from the cooldown, but no workflow runs npm audit signatures to verify their attestations`);
  const installs = lockInstalls(root);
  for (const pattern of excludes) {
    const hits = installs.filter((i) => wildcard(i.name, pattern));
    if (!hits.length) verdict.fact(`ADR-0020: ${pattern} is excluded from the cooldown, and package-lock.json installs no such package`);
    for (const { name, version } of new Map(hits.map((h) => [`${h.name}@${h.version}`, h])).values()) {
      const source = attestedSource(name, version);
      if (source === null) fail(`${name}@${version} is excluded from the cooldown but has no provenance attestation`);
      else if (!sources.some((s) => wildcard(source.replace(/\/+$/, ''), s))) fail(`${name}@${version} is excluded from the cooldown, but its provenance names ${source}, which admission.first_party does not list`);
      else verdict.fact(`ADR-0020: ${name}@${version} was built by ${source}`);
    }
  }
}

// --- ADR-0014: the declared labels, against those of the tracker. Read, never written.

// GitHub refuses a longer description.
const MEANS_MAX = 100;
const LabelEntry = z.object({ name: one(), means: one().refine((m) => [...m].length <= MEANS_MAX, `at most ${MEANS_MAX} characters`) });
const Tracker = z.object({ tool: z.enum(['github-issues', 'gitlab-issues', 'linear', 'jira', 'none']) });
// `id` and `is_project_label` are GitLab's.
const ForgeLabels = z.array(z.object({ name: z.string(), description: z.string().nullable(), id: z.number().optional(), is_project_label: z.boolean().optional() }));
type ForgeLabel = z.infer<typeof ForgeLabels>[number];

// The labels of `project`, or a CheckError that says why they cannot be read. Read in CI only, as
// ADR-0009's merge settings: locally, whether gh is signed in would decide the result.
function githubLabels(root: string, project: string): ForgeLabel[] {
  const what = `labels of ${project}`;
  const labels = ForgeLabels.safeParse(githubList(root, 'ADR-0014', what, project, `repos/${project}/labels?per_page=100`, '{name, description}', 'issues: read'));
  if (!labels.success) throw new CheckError(`ADR-0014: gh api did not return the ${what} as expected`);
  return labels.data;
}

// As githubLabels, in GitLab CI: the labels of the project and of its parent groups.
function gitlabLabels(root: string, project: string): ForgeLabel[] {
  const what = `labels of ${project}`;
  const labels = ForgeLabels.safeParse(gitlabList(root, 'ADR-0014', what, `projects/${encodeURIComponent(project)}/labels?`));
  if (!labels.success) throw new CheckError(`ADR-0014: the GitLab API did not return the ${what} as expected`);
  return labels.data;
}

// One argument of a printed command, as a POSIX shell reads it back.
const quoted = (v: string) => `'${v.replaceAll("'", "'\\''")}'`;

// The lists of labels ADR-0014 rules: those something acts on, those that sort issues.
const LABEL_LISTS = ['signals', 'labels'];
type Declared = z.infer<typeof LabelEntry> & { key: string };

// The labels `tracking.<key>` declares, every entry at fault reported. `seen` holds, in lower
// case as GitHub compares them, the names already declared, and the entry that declared each.
function declaredLabels(verdict: Verdict, file: string, key: string, seen: Map<string, Declared>): Declared[] {
  const name = `ADR-0014: tracking.${key}`;
  const raw = isMap(DECIDED.tracking) ? DECIDED.tracking[key] : undefined;
  // Absent: an ADR imported before revision 3, as a newer check meets an older ruling. Not a fault.
  if (raw === undefined) {
    verdict.fact(`${name} is not in ${file} (revision 3): nothing to check until you rule it`);
    return [];
  }
  if (raw === null || raw === '') throw new CheckError(`${name} is not set in ${file}; the ADR is not ruled`);
  if (!Array.isArray(raw)) throw new CheckError(`${name} is not a list in ${file}`);
  if (!raw.length) verdict.fact(`${name} is [], nothing to check`);
  return (entriesOf('tracking', key) ?? []).flatMap((e, n) => verdict.attempt(() => {
    const at = entryName(name, n, e.name);
    const label = { ...entryOf(LabelEntry, e, at), key };
    const twin = seen.get(label.name.toLowerCase());
    if (twin) throw new CheckError(`${at}: ${twin.key === key ? `name ${label.name} appears twice` : `tracking.${twin.key} already holds ${twin.name}`}`);
    seen.set(label.name.toLowerCase(), label);
    return label;
  }) ?? []);
}

function tracking(verdict: Verdict, root: string, file: string): void {
  const seen = new Map<string, Declared>();
  // Both lists are read, so one run reports every entry at fault.
  const declared = LABEL_LISTS.flatMap((key) => verdict.attempt(() => declaredLabels(verdict, file, key, seen)) ?? []);
  if (verdict.faults || !declared.length) return;
  const { tool } = traitsOf(Tracker, 'ADR-0014', 'tracking', file);
  if (tool !== 'github-issues' && tool !== 'gitlab-issues') {
    verdict.unread(`ADR-0014: tracking.tool is ${tool}, whose labels are not read`);
    return;
  }
  const { project } = traitsOf(z.object({ project: one() }), 'ADR-0014', 'tracking', file);
  const gitlab = tool === 'gitlab-issues';
  if (!(gitlab ? /^[\w.-]+(?:\/[\w.-]+)+$/ : /^[\w.-]+\/[\w.-]+$/).test(project)) {
    throw new CheckError(`ADR-0014: tracking.project is not ${gitlab ? 'group/project' : 'owner/repo'}: ${project}`);
  }
  let labels: ForgeLabel[];
  try {
    labels = (gitlab ? gitlabLabels : githubLabels)(root, project);
  } catch (e) {
    if (!(e instanceof CheckError)) throw e;
    verdict.unread(e.message);
    return;
  }
  // GitHub holds one label whatever the case of its name; GitLab tells two apart.
  const same = (a: string, b: string) => (gitlab ? a === b : a.toLowerCase() === b.toLowerCase());
  for (const { key, name, means } of declared) {
    // A GitLab project can hold a label of the same name as a parent group's.
    const named = labels.filter((l) => same(l.name, name));
    const label = named.find((l) => l.description === means) ?? named[0];
    const described = `--description ${quoted(means)} --repo ${project}`;
    if (!label) {
      verdict.fault(`ADR-0014: the label ${name} is not on ${project}; run: ${gitlab ? 'glab label create --name' : 'gh label create'} ${quoted(name)} ${described}`);
    } else if (label.description !== means) {
      const now = label.description ? `is described as "${label.description}"` : 'has no description';
      const fix = !gitlab ? `run: gh label edit ${quoted(name)} ${described}`
        : label.is_project_label === false ? 'it is a label of a parent group: change it there'
          : `run: glab label edit --label-id ${label.id} --new-name ${quoted(name)} ${described}`;
      verdict.fault(`ADR-0014: the label ${name} on ${project} ${now}, not as tracking.${key} says; ${fix}`);
    } else verdict.fact(`ADR-0014: the label ${name} is on ${project}, as tracking.${key} declares it`);
  }
}

// --- ADR-0034 work in progress: the pull requests that wait on a person, and the size of this one.

const Limit = one().regex(/^(?:none|[1-9]\d*)$/, 'a positive whole number or none');
// An open pull request or merge request, whichever the forge calls it. `bot` is the type of its author's account.
const ForgeRequest = z.object({ number: z.number(), draft: z.boolean(), bot: z.boolean(), ref: z.string(), body: z.string().nullable() });
type OpenRequest = z.infer<typeof ForgeRequest>;
const MergeRequest = z.object({ iid: z.number(), draft: z.boolean(), source_branch: z.string(), description: z.string().nullable(), author: z.object({ id: z.number() }) });

// The open requests in their order and, among them, the one this run is on, read live: a job run
// again sees a description edited since. A CheckError says why they are not read.
function openRequests(root: string): { current: OpenRequest; open: OpenRequest[]; sign: string } {
  const gitlab = onGitLab(root);
  const sign = gitlab ? '!' : '#';
  const noun = gitlab ? 'merge request' : 'pull request';
  const what = `open ${noun}s`;
  const number = Number(gitlab ? process.env.CI_MERGE_REQUEST_IID : eventPullRequest()?.number);
  const inCi = gitlab ? process.env.GITLAB_CI === 'true' : process.env.GITHUB_ACTIONS === 'true';
  if (inCi && !number) throw new CheckError(`ADR-0034: this run is on no ${noun}, so the ${what} are not read`);
  const repo = process.env.GITHUB_REPOSITORY ?? '';
  const items = gitlab ? gitlabRequests(root, what)
    : githubList(root, 'ADR-0034', what, repo, `repos/${repo}/pulls?state=open&per_page=100`,
      '{number, draft, body, ref: .head.ref, bot: (.user.type == "Bot")}', 'pull-requests: read');
  const parsed = z.array(ForgeRequest).safeParse(items);
  if (!parsed.success) throw new CheckError(`ADR-0034: the forge did not return the ${what} as expected`);
  const open = parsed.data.sort((a, b) => a.number - b.number);
  const current = open.find((r) => r.number === number);
  if (!current) throw new CheckError(`ADR-0034: ${sign}${number} is not among the ${what}, so nothing is read of it`);
  return { current, open, sign };
}

// As the GitHub list. GitLab says that an account is a bot's on the account alone.
function gitlabRequests(root: string, what: string): OpenRequest[] {
  const list = z.array(MergeRequest).safeParse(gitlabList(root, 'ADR-0034', what, `projects/${process.env.CI_MERGE_REQUEST_PROJECT_ID}/merge_requests?state=opened&`));
  if (!list.success) throw new CheckError(`ADR-0034: the GitLab API did not return the ${what} as expected`);
  const bots = new Map([...new Set(list.data.map((m) => m.author.id))].map((id) => {
    const user = z.object({ bot: z.boolean() }).safeParse(gitlabGet(root, 'ADR-0034', `authors of the ${what}`, `users/${id}`));
    if (!user.success) throw new CheckError(`ADR-0034: the GitLab API did not say whether an author of the ${what} is a bot`);
    return [id, user.data.bot];
  }));
  return list.data.map((m) => ({ number: m.iid, draft: m.draft, bot: bots.get(m.author.id) === true, ref: m.source_branch, body: m.description }));
}

// What a reader of the description sees: HTML comments out, one left open up to the end, as the forge renders it.
const visible = (body: string) => body.split('<!--').map((part, n) => (n === 0 ? part : part.split('-->').slice(1).join('-->'))).join('');

// The reason on the description's `Oversized:` line; '' without one, or with the placeholder.
const oversizedReason = (body: string | null) => visible(body ?? '').match(/^Oversized:[ \t]*(?!<reason>)(\S.*)$/m)?.[1].trim() ?? '';

// The lines this branch changes, when they are over `limit`; else null, and what was found said.
function overSize(verdict: Verdict, root: string, limit: string, opts: Options): number | null {
  const { name, isDefault } = currentBranch(root, opts.branch);
  // A fork's pull request can come from a branch named as the default one.
  if (isDefault && !ciTarget()) {
    verdict.unread(`ADR-0034: ${name} is the default branch, no pull request whose size to read`);
    return null;
  }
  const from = targetOf(opts.from);
  let base: string | null;
  try {
    base = baseOf(root, from);
  } catch (e) {
    throw e instanceof HistoryError && ciTarget() ? new CheckError(`ADR-0034: ${from} is not a commit here, so the size cannot be read: fetch the whole history (fetch-depth: 0 on GitHub, GIT_DEPTH: 0 on GitLab)`) : e;
  }
  if (base === null) {
    verdict.unread('ADR-0034: no origin remote yet, so no pull request whose size to read');
    return null;
  }
  const lines = changedLines(root, base);
  if (lines > Number(limit)) return lines;
  verdict.fact(`ADR-0034: ${lines} changed lines, within wip.pr_size: ${limit}`);
  return null;
}

function workInProgress(verdict: Verdict, root: string, file: string, opts: Options): void {
  // Both keys are read, so one run reports both. null: none, or at fault.
  const limitOf = (key: string) => verdict.attempt(() => {
    const limit = traitsOf(z.object({ [key]: Limit }), 'ADR-0034', 'wip', file)[key];
    if (limit !== 'none') return limit;
    verdict.fact(`ADR-0034: wip.${key} is none, nothing to check`);
    return null;
  });
  const places = limitOf('open_prs');
  const size = limitOf('pr_size');
  const lines = size && verdict.attempt(() => overSize(verdict, root, size, opts));
  if (!places && !lines) return;
  const tooBig = `ADR-0034: ${lines} changed lines, over wip.pr_size: ${size}. Split the change, or write a line \`Oversized: <reason>\` in the description`;
  let requests: ReturnType<typeof openRequests>;
  try {
    requests = openRequests(root);
  } catch (e) {
    if (!(e instanceof CheckError)) throw e;
    verdict.unread(e.message);
    if (lines) verdict.unread(`${tooBig}, which is not read here`);
    return;
  }
  const { current, open, sign } = requests;
  if (lines) {
    const reason = oversizedReason(current.body);
    if (reason) verdict.fact(`ADR-0034: ${lines} changed lines, over wip.pr_size: ${size}, with Oversized: ${reason}`);
    else verdict.fault(`${tooBig}, then run this job again`);
  }
  if (!places) return;
  // release-please may open its pull request under a person's account: its branch tells it, not its author.
  const release = TOOLS[0][3][String(toolRuling(root, 'ADR-0012', 'delivery', 'release_tool').value)];
  const waits = (r: OpenRequest) => !r.draft && !r.bot && !(release && r.ref.startsWith(release));
  const at = `ADR-0034: ${sign}${current.number}`;
  if (!waits(current)) return verdict.fact(`${at} is a draft, a bot's or the release one: it takes no place`);
  const holders = open.filter(waits).slice(0, Number(places));
  if (holders.includes(current)) return verdict.fact(`${at} holds one of the ${places} places of wip.open_prs`);
  const held = holders.map((r) => `${sign}${r.number}`).join(', ');
  verdict.fault(`${at} waits for a place: wip.open_prs is ${places}, and ${held} hold${holders.length > 1 ? '' : 's'} ${places === '1' ? 'it' : 'them'}. Finish one; once it is merged, run this job again, because nothing else starts it`);
}

const CHECKS: Record<string, Check> = {
  'ADR-0014': tracking,
  'ADR-0001': adrs,
  'ADR-0025': tools,
  'ADR-0011': forge,
  'ADR-0017': agentTooling,
  'ADR-0022': review,
  'ADR-0008': docs,
  'ADR-0027': infrastructure,
  'ADR-0028': writing,
  'ADR-0029': readingLoad,
  'ADR-0030': pipeline,
  'ADR-0031': taskRunner,
  'ADR-0032': ciCostControl,
  'ADR-0033': reviews,
  'ADR-0034': workInProgress,
  'ADR-0023': license,
  'ADR-0006': commits,
  'ADR-0009': branching,
  'ADR-0015': secrets,
  'ADR-0016': changes,
  'ADR-0019': vulnerabilities,
  'ADR-0020': admission,
  ...Object.fromEntries(Object.entries(WIRING).map(([n, entries]) => [n, wiring(n, entries)])),
  'ADR-0012': delivery, // after WIRING, which also holds ADR-0012
  'ADR-0018': dependencies, // after WIRING, which also holds ADR-0018
  'ADR-0024': codeScanning, // after WIRING, which also holds ADR-0024
};

// --- Arguments (ADR-0005): parseArgs tokenizes, the schema validates and defaults.

const USAGE = 'usage: ontrack-engineering-check <ADR number> [--from <ref>] [--branch <name>] [--draft]';
const Args = z.object({
  positionals: z.tuple([z.string().min(1)]),
  values: z.object({
    from: z.string().min(1).default('origin/HEAD'),
    branch: z.string().default(''),
    draft: z.boolean().default(false),
  }),
});
type Options = z.infer<typeof Args>['values'];

function args(argv: string[]): { number: string; opts: Options } {
  let tokens;
  try {
    tokens = parseArgs({ args: argv, strict: true, allowPositionals: true, options: { from: { type: 'string' }, branch: { type: 'string' }, draft: { type: 'boolean' } } });
  } catch (e) {
    // An unknown option, or one without its value: Node's message names it.
    if ((e as NodeJS.ErrnoException).code?.startsWith('ERR_PARSE_ARGS')) throw new CheckError(`${(e as Error).message}\n${USAGE}`);
    throw e;
  }
  const parsed = Args.safeParse(tokens);
  if (!parsed.success) {
    const [where, option] = parsed.error.issues[0].path;
    throw new CheckError(where === 'values' ? `option '--${String(option)}' needs a value\n${USAGE}` : USAGE);
  }
  return { number: parsed.data.positionals[0], opts: parsed.data.values };
}

async function main(argv: string[], root = process.cwd()): Promise<number> {
  const verdict = new Verdict(argv[0] ?? '');
  try {
    const { number, opts } = args(argv);
    const check = CHECKS[number];
    if (!check) throw new CheckError(`this package ships no check for ${number}`);
    const file = findAdr(root, number);
    DECIDED = await decided(root);
    check(verdict, root, file, opts);
  } catch (e) {
    verdict.refused(e);
  }
  return verdict.exitCode;
}

process.exitCode = await main(process.argv.slice(2));
