import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { privateKey, keyLine, onPath, barePath } from './test-helpers.ts';
import { parseGlossary, readingRule, renderFiles, sentenceRule } from './glossary.ts';
import { codeSpanRule, referenceRule } from './reading-load.ts';

const here = dirname(fileURLToPath(import.meta.url));
const script = join(here, 'ontrack-engineering-check.ts');
const modules = join(here, '..', 'node_modules');

// Path -> content, for ADRs and committed files alike.
type Files = Record<string, string>;

function git(cwd: string, ...args: string[]): string {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout;
}

// A throwaway repository with a ruled ADR-0006, a base commit at origin/HEAD,
// then `messages` committed on top. `traits` is the raw `commits:` block body.
function repo({ traits, messages = [], withCommitlint = true }: { traits: string; messages?: string[]; withCommitlint?: boolean }) {
  const dir = mkdtempSync(join(tmpdir(), 'gc-test-'));
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'config', 'user.email', 'test@example.invalid');
  git(dir, 'config', 'user.name', 'Test');
  git(dir, 'config', 'commit.gpgsign', 'false');
  mkdirSync(join(dir, 'docs', 'adr', 'trivoallan'), { recursive: true });
  writeFileSync(
    join(dir, 'docs', 'adr', 'trivoallan', 'ADR-0006-commits.md'),
    `---\nadr: ADR-0006\nstatus: accepted\ncheck: npx --no-install ontrack-engineering-check ADR-0006\ntraits:\n  commits:\n${traits}\n---\n\n# Commits\n`,
  );
  writeFileSync(join(dir, '.gitignore'), 'node_modules\n');
  if (withCommitlint) symlinkSync(modules, join(dir, 'node_modules'));
  git(dir, 'add', '.');
  git(dir, 'commit', '-q', '-m', 'chore: init');
  git(dir, 'update-ref', 'refs/remotes/origin/HEAD', 'HEAD');
  for (const m of messages) git(dir, 'commit', '-q', '--allow-empty', '-m', m);
  return dir;
}

function check(cwd: string, ...args: string[]) {
  return spawnSync(process.execPath, [script, 'ADR-0006', ...args], { cwd, encoding: 'utf8' });
}

const commitlint = (scopes: string) => `    scopes: ${scopes}\n    tool: commitlint`;

test('ADR-0006: a new repository with no origin lints every commit', () => {
  const dir = repo({ traits: commitlint('[]'), messages: ['bad message', 'feat: fine'] });
  git(dir, 'update-ref', '-d', 'refs/remotes/origin/HEAD');
  const r = check(dir);
  assert.notEqual(r.status, 0);
  assert.match(r.stdout, /no origin remote yet, so every commit is read/);
  assert.match(r.stdout + r.stderr, /bad message/);
});

test('ADR-0006: origin without origin/HEAD says how to set it', () => {
  const dir = repo({ traits: commitlint('[]'), messages: ['feat: fine'] });
  git(dir, 'remote', 'add', 'origin', 'https://example.invalid/r.git');
  git(dir, 'update-ref', '-d', 'refs/remotes/origin/HEAD');
  const r = check(dir);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /ADR-0006: commits\.tool is commitlint, but origin\/HEAD is not a commit here.*git remote set-head origin --auto.*--from/);
});

test('ADR missing', () => {
  const dir = mkdtempSync(join(tmpdir(), 'gc-test-'));
  const r = check(dir);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /docs\/adr\/\*\/ADR-0006-\*\.md/);
});

// trivoallan/governance#113: ontrack keeps the repository's own ADRs in
// docs/adr/local/, numbered apart from any package's.
test('a local ADR with the same number is not this package\'s', () => {
  const dir = repo({ traits: '    tool: none' });
  mkdirSync(join(dir, 'docs/adr/local'), { recursive: true });
  writeFileSync(join(dir, 'docs/adr/local/ADR-0006-own.md'), '---\nstatus: accepted\n---\n');
  const r = check(dir);
  assert.doesNotMatch(r.stderr, /several files match/);
  assert.equal(r.status, 0, r.stderr);
});

// Installed under an alias, the script reads docs/adr/<alias>/ and nothing else.
// Built here: node does not strip types under node_modules.
test('installed, only the namespace of its alias is read', () => {
  const dir = mkdtempSync(join(tmpdir(), 'gc-test-'));
  const pkg = join(dir, 'node_modules', 'aliased');
  const tsc = spawnSync(join(modules, '.bin', 'tsc'), ['--outDir', join(pkg, 'dist')], { cwd: join(here, '..'), encoding: 'utf8' });
  assert.equal(tsc.status, 0, tsc.stdout);
  writeFileSync(join(pkg, 'package.json'), '{"type":"module"}');
  for (const dependency of ['yaml', 'zod']) symlinkSync(join(modules, dependency), join(dir, 'node_modules', dependency));
  const run = () => spawnSync(process.execPath, [join(pkg, 'dist', 'ontrack-engineering-check.js'), 'ADR-0006'], { cwd: dir, encoding: 'utf8' });
  const adr = '---\nadr: ADR-0006\nstatus: accepted\ntraits:\n  commits:\n    tool: none\n---\n';
  mkdirSync(join(dir, 'docs/adr/other'), { recursive: true });
  writeFileSync(join(dir, 'docs/adr/other/ADR-0006-x.md'), adr);
  assert.match(run().stderr, /no file matches docs\/adr\/aliased\/ADR-0006-\*\.md/);
  mkdirSync(join(dir, 'docs/adr/aliased'), { recursive: true });
  writeFileSync(join(dir, 'docs/adr/aliased/ADR-0006-commits.md'), adr);
  assert.doesNotMatch(run().stderr, /several files match|no file matches/);
});

// npm links every `bin` entry into node_modules/.bin; `governance-check` is gone.
test('the command ships one compiled script', () => {
  const { bin, files } = JSON.parse(readFileSync(join(here, '..', 'package.json'), 'utf8')) as { bin: Record<string, string>; files: string[] };
  assert.deepEqual(Object.keys(bin).sort(), ['ontrack-engineering-check', 'ontrack-engineering-glossary']);
  assert.ok(files.includes(bin['ontrack-engineering-check']));
  // ADR-0028's generator ships beside the check, with the module both import.
  assert.ok(files.includes(bin['ontrack-engineering-glossary']) && files.includes('dist/glossary.js'));
});

test('no check for that ADR', () => {
  const dir = repo({ traits: '    tool: none' });
  const r = spawnSync(process.execPath, [script, 'ADR-0003'], { cwd: dir, encoding: 'utf8' });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /this package ships no check for ADR-0003/);
});

test('not ruled', () => {
  const r = check(repo({ traits: '    scopes:\n    tool:' }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /commits\.tool is not set/);
});

for (const tool of ['none', 'hook']) {
  test(`tool is ${tool}`, () => {
    const r = check(repo({ traits: `    scopes: []\n    tool: ${tool} # a comment`, withCommitlint: false }));
    assert.equal(r.status, 0);
    assert.equal(r.stdout, `ADR-0006: commits.tool is ${tool}, nothing to check\n`);
  });
}

test('conforming commits', () => {
  const r = check(repo({ traits: commitlint('[api, docs]'), messages: ['feat(api): add x', 'docs: fix typo'] }));
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('conforming commits, block list of scopes', () => {
  const r = check(repo({ traits: '    scopes:\n      - api\n      - "docs"\n    tool: commitlint', messages: ['fix(docs): y'] }));
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('scope outside the list', () => {
  const r = check(repo({ traits: commitlint('[api, docs]'), messages: ['fix(backend): y'] }));
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /scope-enum/);
});

// What Dependabot can write: a capital after the prefix, and lines past 100 characters.
const LONG = `Bumps the actions group with 1 update: ${'x'.repeat(100)}.`;
const bumped = (branch: string, updater: string | null, message: string) => {
  const dir = repo({ traits: commitlint('[api]') });
  if (updater) {
    writeFileSync(join(dir, 'docs/adr/trivoallan/ADR-0018-dependencies.md'), `---\nadr: ADR-0018\nstatus: accepted\ntraits:\n  dependencies:\n    updater: ${updater}\n---\n`);
    git(dir, 'add', '.');
    git(dir, 'commit', '-q', '-m', 'docs: rule updates');
  }
  git(dir, 'checkout', '-q', '-b', branch);
  git(dir, 'commit', '-q', '--allow-empty', '-m', message);
  return spawnSync(process.execPath, [script, 'ADR-0006'], { cwd: dir, encoding: 'utf8', env: { ...process.env, GITHUB_HEAD_REF: '' } });
};

test('ADR-0006: the wording of Dependabot is not linted on its branch', () => {
  const r = bumped('dependabot/github_actions/x', 'dependabot', `chore: Bump x ${'y'.repeat(100)}\n\n${LONG}\n\nSigned-off-by: ${'z'.repeat(110)}`);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /is a Dependabot branch \(.*ADR-0018.* dependencies\.updater: dependabot\), so the case and length rules are off/);
});

test('ADR-0006: the type and the scope of Dependabot are still linted', () => {
  let r = bumped('dependabot/x', 'dependabot', 'chore(deps): Bump x');
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /scope-enum/);
  r = bumped('dependabot/x', 'dependabot', 'Bump x from 1 to 2');
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /type-empty/);
});

test('ADR-0006: every rule applies on another branch, or when Dependabot is not ruled', () => {
  for (const [branch, updater] of [['feat/x', 'dependabot'], ['dependabot/x', null], ['dependabot/x', 'renovate']] as const) {
    const r = bumped(branch, updater, `chore: Bump x\n\n${LONG}`);
    assert.notEqual(r.status, 0, `${branch}, ${updater}`);
    assert.match(r.stdout + r.stderr, /subject-case/);
    assert.match(r.stdout + r.stderr, /body-max-line-length/);
  }
});

test('no scope allowed', () => {
  const r = check(repo({ traits: commitlint('[]'), messages: ['feat(api): x'] }));
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /scope-empty/);
});

test('other base', () => {
  const dir = repo({ traits: commitlint('[api]'), messages: ['fix(backend): old'] });
  git(dir, 'branch', 'develop');
  git(dir, 'commit', '-q', '--allow-empty', '-m', 'fix(api): new');
  assert.notEqual(check(dir).status, 0);
  assert.equal(check(dir, '--from', 'develop').status, 0);
});

test('commitlint not installed', () => {
  const r = check(repo({ traits: commitlint('[api]'), messages: ['fix(api): x'], withCommitlint: false }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /@commitlint\/(cli|config-conventional) is not installed/);
});

test('unknown tool', () => {
  const r = check(repo({ traits: '    scopes: []\n    tool: husky', withCommitlint: false }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /ADR-0006: commits\.tool has an unknown value: husky/);
});

test('one value where a list is expected', () => {
  const r = check(repo({ traits: commitlint('api'), withCommitlint: false }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /ADR-0006: commits\.scopes is not a list/);
});

// --- Arguments

test('arguments: option without its value', () => {
  const r = check(repo({ traits: '    tool: none' }), '--from');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /--from/);
  assert.equal(r.stdout, '');
});

test('arguments: unknown option', () => {
  const r = check(repo({ traits: '    tool: none' }), '--form', 'develop');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /--form/);
  assert.equal(r.stdout, '');
});

test('arguments: no ADR number gives the usage line', () => {
  const r = spawnSync(process.execPath, [script], { cwd: repo({ traits: '    tool: none' }), encoding: 'utf8' });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /^usage: ontrack-engineering-check <ADR number>/m);
});

test('arguments: two ADR numbers give the usage line', () => {
  const r = check(repo({ traits: '    tool: none' }), 'ADR-0009');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /^usage: ontrack-engineering-check <ADR number>/m);
});

test('repository left untouched', () => {
  const dir = repo({ traits: commitlint('[api]'), messages: ['fix(backend): x'] });
  const before = git(dir, 'status', '--porcelain', '--ignored');
  check(dir);
  assert.equal(git(dir, 'status', '--porcelain', '--ignored'), before);
});

// --- Wiring checks

// A throwaway repository holding ruled ADRs and committed files.
// `adrs` maps a file name under docs/adr/trivoallan/ to the raw body of its
// `traits:` block; `files` are committed, `untracked` are only written.
function wired({ adrs, files = {}, untracked = {} }: { adrs: Files; files?: Files; untracked?: Files }) {
  const dir = mkdtempSync(join(tmpdir(), 'gc-wiring-'));
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'config', 'user.email', 'test@example.invalid');
  git(dir, 'config', 'user.name', 'Test');
  git(dir, 'config', 'commit.gpgsign', 'false');
  const write = (path: string, text: string) => {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  };
  for (const [name, traits] of Object.entries(adrs)) {
    write(`docs/adr/trivoallan/${name}`, `---\nadr: ${name.slice(0, 8)}\nstatus: accepted\ntraits:\n${traits}\n---\n\n# ADR\n`);
  }
  for (const [path, text] of Object.entries(files)) write(path, text);
  git(dir, 'add', '.');
  git(dir, 'commit', '-q', '-m', 'chore: init');
  for (const [path, text] of Object.entries(untracked)) write(path, text);
  return dir;
}

// GITHUB_ACTIONS cleared: these tests run in CI, where it is true and the checks would read the forge.
const run = (cwd: string, number: string) => spawnSync(process.execPath, [script, number], { cwd, encoding: 'utf8', env: { ...process.env, GITHUB_ACTIONS: '' } });
const deps = (updater: string, automerge = 'none') =>
  ({ 'ADR-0018-dependencies.md': `  dependencies:\n    updater: ${updater}\n    automerge: ${automerge}` });
// The twelve arc42 sections under <root>architecture/arc42/, `mdx` of them as .mdx.
const arc42 = (root: string, skip = 0, mdx: number[] = []) => Object.fromEntries(
  Array.from({ length: 12 }, (_, i) => i + 1).filter((n) => n !== skip)
    .map((n) => [`${root}architecture/arc42/${String(n).padStart(2, '0')}-x.${mdx.includes(n) ? 'mdx' : 'md'}`, 'x\n']),
);

test('wiring: row passes', () => {
  const r = run(wired({
    adrs: deps('dependabot', 'patch'),
    files: { '.github/dependabot.yml': 'version: 2\n', '.github/workflows/automerge.yml': 'uses: dependabot/fetch-metadata@abc\n' },
  }), 'ADR-0018');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /dependencies\.updater is dependabot, found \.github\/dependabot\.yml/);
  assert.match(r.stdout, /dependencies\.automerge is patch, found \.github\/workflows\/automerge\.yml/);
});

// --- ADR-0018: "Allow auto-merge", read in GitHub Actions. A `gh` on PATH that prints `answer`, or fails.
const automerged = (automerge = 'patch', updater = 'dependabot') => wired({
  adrs: deps(updater, automerge),
  files: { '.github/dependabot.yml': 'version: 2\n', 'renovate.json': '{}\n', '.github/workflows/automerge.yml': 'uses: dependabot/fetch-metadata@abc\n' },
});
function ci18(cwd: string, answer: string | null) {
  const bin = join(cwd, '.fake-bin');
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(bin, 'gh'), `#!/bin/sh\n${answer === null ? 'echo "HTTP 403" >&2; exit 1' : `echo "$@" > "${join(cwd, '.argv')}"; echo ${answer}`}\n`, { mode: 0o755 });
  return spawnSync(process.execPath, [script, 'ADR-0018'], { cwd, encoding: 'utf8', env: { ...process.env, PATH: [bin, barePath].join(':'), GITHUB_ACTIONS: 'true', GITHUB_REPOSITORY: 'o/r' } });
}

test('ADR-0018: "Allow auto-merge" on', () => {
  const dir = automerged();
  const r = ci18(dir, 'true');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /dependencies\.automerge is patch, "Allow auto-merge" is on/);
  assert.match(readFileSync(join(dir, '.argv'), 'utf8'), /autoMergeAllowed.*owner=o.*name=r/);
});

test('ADR-0018: "Allow auto-merge" off', () => {
  const r = ci18(automerged('minor'), 'false');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /dependencies\.automerge is minor, but "Allow auto-merge" is off/);
});

test('ADR-0018: "Allow auto-merge" unreadable', () => {
  let r = ci18(automerged(), null);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /gh api graphql failed, so "Allow auto-merge" cannot be read: HTTP 403/);
  r = ci18(automerged(), 'null');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /did not return autoMergeAllowed/);
});

test('ADR-0018: "Allow auto-merge" not read locally, nor without automerge, nor with renovate', () => {
  let r = run(automerged(), 'ADR-0018');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /"Allow auto-merge" not read outside GitHub Actions/);
  for (const dir of [automerged('none'), automerged('patch', 'renovate')]) {
    r = ci18(dir, null);
    assert.equal(r.status, 0, r.stderr);
    assert.doesNotMatch(r.stdout + r.stderr, /Allow auto-merge/);
  }
});

test('wiring: row fails and names what it looked for', () => {
  const r = run(wired({ adrs: deps('dependabot') }), 'ADR-0018');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /\.github\/dependabot\.yml or \.github\/dependabot\.yaml/);
});

test('wiring: untracked file does not count', () => {
  const r = run(wired({ adrs: deps('dependabot'), untracked: { '.github/dependabot.yml': 'version: 2\n' } }), 'ADR-0018');
  assert.notEqual(r.status, 0);
});

test('wiring: every entry must match', () => {
  const r = run(wired({ adrs: { 'ADR-0010-architecture-documentation.md': '  architecture:\n    document: arc42\n    model: none\n    diagrams: mermaid' }, files: arc42('docs/', 7) }), 'ADR-0010');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /docs\/architecture\/arc42\/07-\*\.md or docs\/architecture\/arc42\/07-\*\.mdx/);
  assert.doesNotMatch(r.stderr, /06-/);
});

test('wiring: value none passes even with a file present', () => {
  const r = run(wired({ adrs: deps('none'), files: { '.github/dependabot.yml': 'version: 2\n' } }), 'ADR-0018');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^ADR-0018: dependencies\.updater is none, nothing to check$/m);
});

test('wiring: unforeseen value passes', () => {
  const r = run(wired({ adrs: deps('foo') }), 'ADR-0018');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^ADR-0018: dependencies\.updater is foo, nothing to check$/m);
});

test('wiring: unforeseen value of the spec scenario passes', () => {
  const r = run(wired({ adrs: deps('something-else') }), 'ADR-0018');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^ADR-0018: dependencies\.updater is something-else, nothing to check$/m);
});

test('wiring: a list where one value is expected fails, every entry reported', () => {
  const r = run(wired({ adrs: { 'ADR-0012-delivery.md': '  delivery:\n    target: [container]\n    release_tool: none\n  deployment:\n    manifests:' } }), 'ADR-0012');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /^ADR-0012: delivery\.target is not one value in /m);
  assert.match(r.stderr, /^ADR-0012: deployment\.manifests is not set/m);
  assert.match(r.stdout, /delivery\.release_tool is none, nothing to check/);
});

test('wiring: trait not set', () => {
  const r = run(wired({ adrs: { 'ADR-0018-dependencies.md': '  dependencies:\n    updater:\n    automerge: none' } }), 'ADR-0018');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /dependencies\.updater is not set/);
});

test('wiring: arc42 under another root', () => {
  const adrs = {
    'ADR-0008-documentation.md': '  docs:\n    tool: none\n    root: site/\n    audience: public',
    'ADR-0010-architecture-documentation.md': '  architecture:\n    document: arc42\n    model: none\n    diagrams: mermaid',
  };
  const moved = run(wired({ adrs, files: arc42('site/') }), 'ADR-0010');
  assert.notEqual(moved.status, 0);
  assert.match(moved.stderr, /docs\/architecture\/arc42\/01-\*\.md/);
  const r = run(wired({ adrs, files: arc42('docs/') }), 'ADR-0010');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /docs\/architecture\/arc42\/01-x\.md/);
});

test('wiring: the gate says the ruleset is not read locally', () => {
  const r = run(wired({ adrs: { 'ADR-0011-forge-and-ci.md': '  forge:\n    gate: blocking\n    audit: none\n    integration: none' }, files: { '.github/workflows/ci.yml': 'on: push\n' } }), 'ADR-0011');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^ADR-0011: ruleset not read outside GitHub Actions$/m);
});

const delivery = (release: string, target: string, manifests: string) => ({
  'ADR-0012-delivery.md': `  delivery:\n    target: ${target}\n    environments: []\n    release_tool: ${release}\n    cadence: ${release === 'none' ? 'none' : 'continuous'}\n    train: none\n    registry:\n  deployment:\n    manifests: ${manifests}`,
});

test('wiring: manifests elsewhere', () => {
  const r = run(wired({ adrs: delivery('manual', 'none', 'https://github.com/acme/deploy') }), 'ADR-0012');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /deployment\.manifests is https:\/\/github\.com\/acme\/deploy, nothing to check/);
});

test('wiring: provenance step present', () => {
  const r = run(wired({
    adrs: { 'ADR-0021-build-provenance.md': '  supply_chain:\n    build_level: 2' },
    files: { '.github/workflows/release.yml': 'run: npm publish --provenance\n' },
  }), 'ADR-0021');
  assert.equal(r.status, 0, r.stderr);
});

test('wiring: several traits in one ADR', () => {
  const r = run(wired({ adrs: delivery('release-please', 'none', 'none') }), 'ADR-0012');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /delivery\.release_tool is release-please, but/);
  assert.match(r.stdout, /delivery\.target is none, nothing to check/);
});

test('wiring: arc42 sections in mdx, as ontrack writes them', () => {
  const r = run(wired({ adrs: { 'ADR-0010-architecture-documentation.md': '  architecture:\n    document: arc42\n    model: none\n    diagrams: mermaid' }, files: arc42('docs/', 0, [3, 5, 7]) }), 'ADR-0010');
  assert.equal(r.status, 0, r.stderr);
});

test('wiring: arc42 files directly in architecture/ do not count', () => {
  const flat = Object.fromEntries(Object.entries(arc42('docs/')).map(([p, t]) => [p.replace('arc42/', ''), t]));
  const r = run(wired({ adrs: { 'ADR-0010-architecture-documentation.md': '  architecture:\n    document: arc42\n    model: none\n    diagrams: mermaid' }, files: flat }), 'ADR-0010');
  assert.notEqual(r.status, 0);
});

test('wiring: Starlight site in a subfolder, as ontrack has it', () => {
  const r = run(wired({
    adrs: { 'ADR-0008-documentation.md': '  docs:\n    tool: starlight\n    root: docs/\n    audience: public\n    channels: [main]' },
    files: { 'package.json': '{"name":"x"}\n', 'site/package.json': '{"dependencies":{"@astrojs/starlight":"0.43.1"}}\n', 'docs/a.md': 'x\n' },
  }), 'ADR-0008');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /docs\.tool is starlight, found site\/package\.json/);
});

// ADR-0008 revision 3: docs.channels and the triggers of the Pages deploy.
const site = (channels: string | null, tool = 'starlight') =>
  ({ 'ADR-0008-documentation.md': `  docs:\n    tool: ${tool}\n    root: docs/\n    audience: public${channels === null ? '' : `\n    channels: ${channels}`}` });
const siteFiles = { 'package.json': '{"dependencies":{"@astrojs/starlight":"1"}}\n', 'docs/a.md': 'x\n' };
const pages = (on: string) => ({ ...siteFiles, '.github/workflows/docs.yml': `name: docs\n${on}\njobs:\n  deploy:\n    steps:\n      - uses: actions/deploy-pages@abc # v5\n` });

test('docs: ontrack today fails on the missing tag trigger', () => {
  const r = run(wired({ adrs: site('[release, main]'), files: pages('on:\n  pull_request:\n  push:\n    branches: [main]') }), 'ADR-0008');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /docs\.channels is release, main, but \.github\/workflows\/docs\.yml is not triggered by a push of tags/);
});

const passing: [string, string, string][] = [
  ['both triggers, flow lists', '[release, main]', "on:\n  push:\n    branches: [main]\n    tags: ['v*']"],
  ['both triggers, block lists', '[release, main]', "on:\n  workflow_dispatch:\n  push:\n    branches:\n      - main\n    tags:\n      - 'v*'\n  pull_request:"],
  ['main only', '[main]', 'on:\n  push:\n    branches: [main]'],
  ['release only', '[release]', "on:\n  push:\n    tags: ['v*']"],
  ['unfiltered push', '[release, main]', 'on: push'],
  ['unfiltered push in a list', '[release, main]', "'on': [push, pull_request]"],
  ['unfiltered push key', '[release, main]', 'on:\n  push:\n  pull_request:'],
];
for (const [name, channels, on] of passing) {
  test(`docs: ${name} passes`, () => {
    const r = run(wired({ adrs: site(channels), files: pages(on) }), 'ADR-0008');
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /docs\.channels is .*, \.github\/workflows\/docs\.yml runs on/);
  });
}

const failing: [string, string, string, RegExp][] = [
  ['tags filter only, main listed', '[release, main]', "on:\n  push:\n    tags: ['v*']", /not triggered by a push to main/],
  ['branches filter only, release listed', '[release]', 'on:\n  push:\n    branches: [main]', /not triggered by a push of tags/],
  ['pull_request only', '[main]', 'on: pull_request', /not triggered by a push to main/],
  ['no on key', '[main]', '', /not triggered by a push to main/],
  ['other branch', '[main]', 'on:\n  push:\n    branches: [develop]', /not triggered by a push to main/],
];
for (const [name, channels, on, message] of failing) {
  test(`docs: ${name} fails`, () => {
    const r = run(wired({ adrs: site(channels), files: pages(on) }), 'ADR-0008');
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, message);
  });
}

test('docs: one of several deploy workflows has the triggers', () => {
  const r = run(wired({ adrs: site('[release, main]'), files: {
    ...pages('on:\n  push:\n    branches: [main]\n    tags: [v*]'),
    '.github/workflows/a-preview.yml': 'on: pull_request\njobs:\n  x:\n    steps:\n      - uses: actions/deploy-pages@abc\n',
  } }), 'ADR-0008');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /docs\.yml runs on a push of tags and a push to main/);
});

test('docs: another host deploys the site', () => {
  const r = run(wired({ adrs: site('[release, main]'), files: { ...siteFiles, '.github/workflows/ci.yml': 'on: push\n' } }), 'ADR-0008');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /no workflow holds actions\/deploy-pages, so the triggers are not checked/);
});

test('docs: default branch not main', () => {
  const dir = wired({ adrs: site('[main]'), files: pages('on:\n  push:\n    branches: [trunk]') });
  git(dir, 'branch', '-m', 'trunk');
  git(dir, 'update-ref', 'refs/remotes/origin/trunk', 'HEAD');
  git(dir, 'symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/trunk');
  const r = run(dir, 'ADR-0008');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /runs on a push to trunk/);
});

test('docs: channels without a site', () => {
  const r = run(wired({ adrs: site('[main]', 'none') }), 'ADR-0008');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /docs\.channels is set, but docs\.tool is none; remove docs\.channels/);
});

test('docs: no site, no channels', () => {
  const r = run(wired({ adrs: site(null, 'none'), files: { 'docs/a.md': 'x\n' } }), 'ADR-0008');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /docs\.tool is none, no channels to check/);
});

const invalid: [string, string | null, RegExp][] = [
  ['site without channels', null, /docs\.channels is not set/],
  ['empty channels', '', /docs\.channels is not set/],
  ['empty list', '[]', /docs\.channels is not set/],
  ['not a list', 'release', /docs\.channels is not a list/],
  ['unknown channel', '[release, beta]', /docs\.channels has an unknown value: beta/],
  ['duplicate channel', '[main, main]', /docs\.channels holds main twice/],
];
for (const [name, channels, message] of invalid) {
  test(`docs: ${name}`, () => {
    const r = run(wired({ adrs: site(channels), files: siteFiles }), 'ADR-0008');
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, message);
  });
}

test('docs: tool not set reports once and still fails', () => {
  const r = run(wired({ adrs: { 'ADR-0008-documentation.md': '  docs:\n    tool:\n    root: docs/\n    audience: public' }, files: { 'docs/a.md': 'x\n' } }), 'ADR-0008');
  assert.notEqual(r.status, 0);
  assert.equal(r.stderr.match(/docs\.tool is not set/g)?.length, 1);
});

// One passing case for each remaining row.
const rows: [string, Files, Files][] = [
  ['ADR-0008', { 'ADR-0008-documentation.md': '  docs:\n    tool: starlight\n    root: docs/\n    audience: public\n    channels: [main]' },
    { 'package.json': '{"dependencies":{"@astrojs/starlight":"1"}}\n', 'docs/index.md': 'x\n' }],
  ['ADR-0008', { 'ADR-0008-documentation.md': '  docs:\n    tool: docusaurus\n    root: ./website\n    audience: team\n    channels: [release]' },
    { 'website/docusaurus.config.ts': 'x\n', 'website/a.md': 'x\n' }],
  ['ADR-0008', { 'ADR-0008-documentation.md': '  docs:\n    tool: mkdocs\n    root: docs\n    audience: team\n    channels: [release]' },
    { 'mkdocs.yml': 'x\n', 'docs/a.md': 'x\n' }],
  ['ADR-0010', { 'ADR-0010-architecture-documentation.md': '  architecture:\n    document: arc42\n    model: likec4\n    diagrams: mermaid' },
    { ...arc42('docs/'), 'docs/architecture/model/system.c4': 'x\n' }],
  ['ADR-0012', delivery('release-please', 'container', 'deploy/'),
    { '.github/workflows/release.yml': 'uses: googleapis/release-please-action@abc\n', 'app/Dockerfile': 'FROM x\n', 'deploy/k.yaml': 'x\n' }],
];
for (const [number, adrs, files] of rows) {
  test(`wiring: ${number} ${Object.values(adrs)[0].split('\n')[1].trim()} passes`, () => {
    const r = run(wired({ adrs, files }), number);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.doesNotMatch(r.stdout, /nothing to check/, 'every trait of this case has a row');
  });
}

test('wiring: renovate passes, its automerge has no row', () => {
  const r = run(wired({ adrs: deps('renovate', 'patch'), files: { '.github/renovate.json5': '{}\n' } }), 'ADR-0018');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /dependencies\.updater is renovate, found \.github\/renovate\.json5/);
  assert.match(r.stdout, /dependencies\.automerge is patch, nothing to check/);
});

// Renovate's documented file names, written out here and not read from the check.
const RENOVATE_PATHS = [
  'renovate.json', 'renovate.jsonc', 'renovate.json5',
  '.github/renovate.json', '.github/renovate.jsonc', '.github/renovate.json5',
  '.gitlab/renovate.json', '.gitlab/renovate.jsonc', '.gitlab/renovate.json5',
  '.renovaterc', '.renovaterc.json', '.renovaterc.jsonc', '.renovaterc.json5',
];

test('wiring: renovate passes with any one file Renovate reads', () => {
  for (const path of RENOVATE_PATHS) {
    const r = run(wired({ adrs: deps('renovate'), files: { [path]: '{}\n' } }), 'ADR-0018');
    assert.equal(r.status, 0, path + r.stderr);
    assert.ok(r.stdout.includes(`dependencies.updater is renovate, found ${path}\n`), r.stdout);
  }
});

test('wiring: renovate without its file fails and names every accepted path', () => {
  const r = run(wired({ adrs: deps('renovate') }), 'ADR-0018');
  assert.equal(r.status, 1);
  const named = r.stderr.match(/no tracked file matches (.*)/)?.[1].split(' or ') ?? [];
  assert.deepEqual(named.sort(), [...RENOVATE_PATHS].sort());
});

test('wiring: repository left untouched', () => {
  const dir = wired({ adrs: deps('dependabot'), untracked: { 'scratch.txt': 'x\n' } });
  const before = git(dir, 'status', '--porcelain', '--ignored');
  run(dir, 'ADR-0018');
  assert.equal(git(dir, 'status', '--porcelain', '--ignored'), before);
});

// --- Checks that run a tool

// A repository on `main` with ruled ADRs, `origin/HEAD -> origin/main` at the
// first commit, then `branch` checked out and `commits` ({ path: text } each) on it.
function branched({ adrs, files = {}, branch, commits = [] }: { adrs: Files; files?: Files; branch?: string; commits?: Files[] }) {
  const dir = wired({ adrs, files });
  git(dir, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  git(dir, 'symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/main');
  if (branch) git(dir, 'switch', '-q', '-c', branch);
  for (const c of commits) {
    for (const [path, text] of Object.entries(c)) {
      mkdirSync(dirname(join(dir, path)), { recursive: true });
      writeFileSync(join(dir, path), text);
    }
    git(dir, 'add', '.');
    git(dir, 'commit', '-q', '-m', 'chore: change');
  }
  return dir;
}

// A stand-in for `name`, in the repository's node_modules/.bin, or in <dir>/.tools
// for a tool that must come from PATH (see onTools): it logs its arguments to
// <dir>/.fake-<name>.log and exits with $FAKE_EXIT_<first argument>.
function stub(dir: string, name: string, at = join('node_modules', '.bin')) {
  const bin = join(dir, at);
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(bin, name), `#!/bin/sh\necho "$@" >> "${join(dir, `.fake-${name}.log`)}"\neval "exit \\\${FAKE_EXIT_$1:-0}"\n`, { mode: 0o755 });
  return () => readFileSync(join(dir, `.fake-${name}.log`), 'utf8');
}

// The branch variables of GitHub Actions and GitLab CI, cleared so a CI run of these tests does not leak into them.
// GITHUB_ACTIONS cleared too: these tests run in CI, and a test that wants it sets it.
const NO_CI_BRANCH = { GITHUB_HEAD_REF: '', GITHUB_BASE_REF: '', CI_MERGE_REQUEST_TARGET_BRANCH_NAME: '', CI_MERGE_REQUEST_IID: '', CI_MERGE_REQUEST_SOURCE_BRANCH_NAME: '', CI_COMMIT_BRANCH: '', GITHUB_ACTIONS: '', GITHUB_EVENT_PATH: '', CI_MERGE_REQUEST_DRAFT: '' };

// A PATH with <dir>/.tools first, then git and node only.
const onTools = (dir: string) => [join(dir, '.tools'), barePath].join(':');

const runWith = (cwd: string, args: string[], env: Record<string, string> = {}) =>
  spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8', env: { ...process.env, ...NO_CI_BRANCH, ...env } });

const branchingAdr = (prefixes: string) => ({ 'ADR-0009-branching.md': `  branching:\n    model: github-flow\n    merge: squash\n    prefixes: ${prefixes}` });
const secretsAdr = (guard: string) => ({ 'ADR-0015-secrets.md': `  secrets:\n    storage: keychain\n    guard: ${guard}` });
const changesAdr = (framework: string, schema: string) => ({ 'ADR-0016-changes.md': `  changes:\n    framework: ${framework}\n    schema: ${schema}` });

// A decoy in node_modules/.bin, as any npm package's bin could be: it exits 99.
function decoy(dir: string, name: string) {
  const bin = join(dir, 'node_modules', '.bin');
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(bin, name), '#!/bin/sh\nexit 99\n', { mode: 0o755 });
}

test('tool: an npm bin does not stand in for a pinned tool', () => {
  const dir = branched({ adrs: secretsAdr('gitleaks'), branch: 'feat/x' });
  decoy(dir, 'gitleaks');
  const log = stub(dir, 'gitleaks', '.tools');
  const r = runWith(dir, ['ADR-0015'], { PATH: onTools(dir) });
  assert.equal(r.status, 0, r.stderr);
  assert.match(log(), /^git --log-opts=origin\/HEAD\.\.HEAD --redact --verbose --no-banner$/m);
});

test('tool: missing is named', () => {
  const r = runWith(branched({ adrs: secretsAdr('gitleaks') }), ['ADR-0015'], { PATH: barePath });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /secrets\.guard is gitleaks, but gitleaks is not installed/);
});

// ADR-0009

test('ADR-0009: conforming branch', () => {
  const r = runWith(branched({ adrs: branchingAdr('[feat, fix, docs]'), branch: 'feat/schema-port' }), ['ADR-0009']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /branch feat\/schema-port matches/);
});

test('ADR-0009: prefix outside the list', () => {
  const r = runWith(branched({ adrs: branchingAdr('[feat, fix, docs]'), branch: 'chore/bump' }), ['ADR-0009']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /feat, fix, docs/);
});

test('ADR-0009: description not in kebab case', () => {
  const r = runWith(branched({ adrs: branchingAdr('[feat]'), branch: 'feat/Schema_Port' }), ['ADR-0009']);
  assert.notEqual(r.status, 0);
});

test('ADR-0009: block list of prefixes', () => {
  const r = runWith(branched({ adrs: branchingAdr('\n      - feat\n      - fix'), branch: 'fix/a-b-1' }), ['ADR-0009']);
  assert.equal(r.status, 0, r.stderr);
});

test('ADR-0009: pull request in CI', () => {
  const dir = branched({ adrs: branchingAdr('[fix]') });
  git(dir, 'switch', '-q', '--detach');
  const r = runWith(dir, ['ADR-0009'], { GITHUB_HEAD_REF: 'fix/dead-link' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /fix\/dead-link/);
});

test('ADR-0009: merge request pipeline in GitLab', () => {
  const dir = branched({ adrs: branchingAdr('[fix]') });
  git(dir, 'switch', '-q', '--detach');
  const r = runWith(dir, ['ADR-0009'], { CI_MERGE_REQUEST_SOURCE_BRANCH_NAME: 'oops', CI_COMMIT_BRANCH: 'fix/other' });
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stderr, /branch oops is not/);
});

test('ADR-0009: branch pipeline in GitLab', () => {
  const dir = branched({ adrs: branchingAdr('[fix]') });
  git(dir, 'switch', '-q', '--detach');
  const r = runWith(dir, ['ADR-0009'], { CI_COMMIT_BRANCH: 'fix/dead-link' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /fix\/dead-link/);
});

test('ADR-0009: detached with no name has nothing to check', () => {
  const dir = branched({ adrs: branchingAdr('[fix]') });
  git(dir, 'switch', '-q', '--detach');
  const r = runWith(dir, ['ADR-0009']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /nothing to check/);
});

test('ADR-0009: explicit branch wins', () => {
  const r = runWith(branched({ adrs: branchingAdr('[docs]'), branch: 'chore/x' }), ['ADR-0009', '--branch', 'docs/readme'], { GITHUB_HEAD_REF: 'chore/y' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /docs\/readme/);
});

// A `gh` on PATH that prints the repository's merge settings; `null` makes it fail.
function ci09(cwd: string, settings: object | null) {
  const bin = join(cwd, '.fake-bin');
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(cwd, '.settings.json'), JSON.stringify(settings));
  const body = settings === null ? 'echo "HTTP 401: Bad credentials" >&2; exit 1' : `cat "${join(cwd, '.settings.json')}"`;
  writeFileSync(join(bin, 'gh'), `#!/bin/sh\n${body}\n`, { mode: 0o755 });
  return runWith(cwd, ['ADR-0009', '--branch', 'feat/x'], { PATH: [bin, barePath].join(':'), GITHUB_ACTIONS: 'true', GITHUB_REPOSITORY: 'o/r' });
}
const squashOnly = { mergeCommitAllowed: false, squashMergeAllowed: true, rebaseMergeAllowed: false, deleteBranchOnMerge: true };

test('ADR-0009: merge settings not read outside GitHub Actions', () => {
  const r = runWith(branched({ adrs: branchingAdr('[feat]') }), ['ADR-0009', '--branch', 'feat/x']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^ADR-0009: merge settings not read outside GitHub Actions$/m);
});

test('ADR-0009: merge settings match in CI', () => {
  const r = ci09(branched({ adrs: branchingAdr('[feat]') }), squashOnly);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /allows only squash merges and deletes merged branches/);
});

test('ADR-0009: merge settings drift in CI', () => {
  const r = ci09(branched({ adrs: branchingAdr('[feat]') }), { ...squashOnly, mergeCommitAllowed: true, deleteBranchOnMerge: false });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /branching\.merge is squash .* merge-commit is allowed, merged branches are not deleted/);
});

test('ADR-0009: squash ruled but squash off in CI', () => {
  const r = ci09(branched({ adrs: branchingAdr('[feat]') }), { ...squashOnly, squashMergeAllowed: false, rebaseMergeAllowed: true });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /squash is not allowed, rebase is allowed/);
});

test('ADR-0009: merge settings unreadable in CI', () => {
  const r = ci09(branched({ adrs: branchingAdr('[feat]') }), null);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /gh api graphql failed, so the merge settings cannot be read: HTTP 401/);
});

test('ADR-0009: bad branch name and drift both reported', () => {
  const dir = branched({ adrs: branchingAdr('[fix]') });
  const r = ci09(dir, { ...squashOnly, rebaseMergeAllowed: true });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /branch feat\/x is not/);
  assert.match(r.stderr, /rebase is allowed/);
});

test('ADR-0009: a git read that fails does not hide the merge settings', () => {
  const dir = wired({ adrs: branchingAdr('[feat]') });
  rmSync(join(dir, '.git'), { recursive: true });
  const r = runWith(dir, ['ADR-0009']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /^ADR-0009: git branch failed: .*not a git repository/m);
  assert.match(r.stdout, /merge settings not read outside GitHub Actions/);
});

test('ADR-0009: prefixes not ruled do not hide the merge settings', () => {
  const r = ci09(branched({ adrs: branchingAdr('') }), { ...squashOnly, rebaseMergeAllowed: true });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /branching\.prefixes is not set/);
  assert.match(r.stderr, /rebase is allowed/);
});

test('ADR-0009: default branch', () => {
  const r = runWith(branched({ adrs: branchingAdr('[feat]') }), ['ADR-0009']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, 'ADR-0009: main is the default branch, nothing to check\nADR-0009: merge settings not read outside GitHub Actions\n');
});

test('ADR-0009: default branch without origin/HEAD', () => {
  const dir = wired({ adrs: branchingAdr('[feat]') });
  git(dir, 'branch', '-M', 'main');
  assert.match(runWith(dir, ['ADR-0009']).stdout, /main is the default branch/);
  git(dir, 'branch', '-m', 'master');
  const r = runWith(dir, ['ADR-0009']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /branch master is not .*; origin\/HEAD is not set, so main is taken for the default branch: if it is master, run git remote set-head origin --auto/);
});

const releaseAdr = (tool: string) => ({ 'ADR-0012-delivery.md': `  delivery:\n    release_tool: ${tool}` });

test('ADR-0009: release tool branch', () => {
  const dir = branched({ adrs: { ...branchingAdr('[feat]'), ...releaseAdr('release-please') } });
  git(dir, 'switch', '-q', '--detach');
  const r = runWith(dir, ['ADR-0009'], { GITHUB_HEAD_REF: 'release-please--branches--main--components--ontrack-governance' });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, 'ADR-0009: release-please--branches--main--components--ontrack-governance is a tool branch (ADR-0012 delivery.release_tool: release-please), nothing to check\nADR-0009: merge settings not read outside GitHub Actions\n');
});

test('ADR-0009: releaser-pleaser branch', () => {
  const r = runWith(branched({ adrs: { ...branchingAdr('[feat]'), ...releaseAdr('releaser-pleaser') } }), ['ADR-0009', '--branch', 'releaser-pleaser--branches--main']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /tool branch/);
});

test('ADR-0009: update tool branch', () => {
  for (const [updater, name] of [['dependabot', 'dependabot/npm_and_yarn/zod-4.1.0'], ['renovate', 'renovate/zod-4.x']]) {
    const r = runWith(branched({ adrs: { ...branchingAdr('[feat]'), ...deps(updater) } }), ['ADR-0009', '--branch', name]);
    assert.equal(r.status, 0, `${name}: ${r.stderr}`);
    assert.match(r.stdout, /tool branch/);
  }
});

test('ADR-0009: tool branch refused without its ADR', () => {
  const r = runWith(branched({ adrs: branchingAdr('[feat]') }), ['ADR-0009', '--branch', 'dependabot/npm_and_yarn/zod-4.1.0']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /dependabot\/npm_and_yarn\/zod-4\.1\.0 is not <prefix>/);
  assert.match(r.stderr, /no ADR-0018 in docs\/adr\/\*\/ rules dependencies\.updater/);
});

test('ADR-0009: tool branch refused when another tool is ruled', () => {
  let r = runWith(branched({ adrs: { ...branchingAdr('[feat]'), ...deps('renovate') } }), ['ADR-0009', '--branch', 'dependabot/x']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /dependabot\/x is not <prefix>/);
  assert.match(r.stderr, /ADR-0018 dependencies\.updater is not dependabot/);
  r = runWith(branched({ adrs: { ...branchingAdr('[feat]'), ...releaseAdr('none') } }), ['ADR-0009', '--branch', 'release-please--branches--main']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /ADR-0012 delivery\.release_tool is not release-please/);
  r = runWith(branched({ adrs: { ...branchingAdr('[feat]'), ...releaseAdr('release-please') } }), ['ADR-0009', '--branch', 'releaser-pleaser--branches--main']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /releaser-pleaser--branches--main is not <prefix>/);
  assert.match(r.stderr, /ADR-0012 delivery\.release_tool is not releaser-pleaser/);
  r = runWith(branched({ adrs: { ...branchingAdr('[feat]'), ...deps('none') } }), ['ADR-0009', '--branch', 'dependabot/x']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /ADR-0018 dependencies\.updater is not dependabot/);
});

test('ADR-0009: ADR present with an empty key exempts nothing', () => {
  let r = runWith(branched({ adrs: { ...branchingAdr('[feat]'), ...releaseAdr('') } }), ['ADR-0009', '--branch', 'release-please--branches--main']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /release-please--branches--main is not <prefix>/);
  assert.match(r.stderr, /ADR-0012 delivery\.release_tool is not release-please/);
  r = runWith(branched({ adrs: { ...branchingAdr('[feat]'), ...deps('') } }), ['ADR-0009', '--branch', 'dependabot/x']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /dependabot\/x is not <prefix>/);
  assert.match(r.stderr, /ADR-0018 dependencies\.updater is not dependabot/);
});

test('ADR-0009: inherited object members are not tools', () => {
  const r = runWith(branched({ adrs: { ...branchingAdr('[feat]'), ...deps('constructor') } }), ['ADR-0009', '--branch', 'dependabot/x']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /dependabot\/x is not <prefix>/);
});

test('ADR-0009: rejected ADR exempts nothing', () => {
  const files = { 'docs/adr/trivoallan/ADR-0018-dependencies.md': '---\nadr: ADR-0018\nstatus: rejected\n---\n\n# ADR\n' };
  const r = runWith(branched({ adrs: branchingAdr('[feat]'), files }), ['ADR-0009', '--branch', 'dependabot/x']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /dependabot\/x is not <prefix>/);
  assert.match(r.stderr, /not exempt: ADR-0018 is rejected, not accepted/);
});

// The ruling comes from the traits ontrack hands over, not from whichever file is named ADR-0018.
test('ADR-0009: a second ADR-0018 file does not hide the ruling', () => {
  const dir = branched({
    adrs: { ...branchingAdr('[feat]'), ...deps('dependabot') },
    files: { 'docs/adr/other/ADR-0018-x.md': '---\nstatus: accepted\n---\n' },
  });
  const r = runWith(dir, ['ADR-0009', '--branch', 'dependabot/x']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /dependabot\/x is a tool branch/);
});

test('ADR-0009: tool prefix needs its separator', () => {
  const r = runWith(branched({ adrs: { ...branchingAdr('[feat]'), ...deps('dependabot') } }), ['ADR-0009', '--branch', 'dependabot-tweaks']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /dependabot-tweaks is not <prefix>/);
});

test('ADR-0009: prefixes not set', () => {
  const r = runWith(branched({ adrs: branchingAdr(''), branch: 'feat/x' }), ['ADR-0009']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /branching\.prefixes is not set/);
});

// ADR-0015

test('ADR-0015: gitleaks status passed through, --from honoured', () => {
  const dir = branched({ adrs: secretsAdr('gitleaks'), branch: 'feat/x' });
  const log = stub(dir, 'gitleaks', '.tools');
  git(dir, 'branch', 'develop');
  const r = runWith(dir, ['ADR-0015', '--from', 'develop'], { PATH: onTools(dir), FAKE_EXIT_git: '1' });
  assert.equal(r.status, 1);
  assert.match(log(), /--log-opts=develop\.\.HEAD/);
});

test('ADR-0015: betterleaks runs with the gitleaks arguments', () => {
  const dir = branched({ adrs: secretsAdr('betterleaks'), branch: 'feat/x' });
  decoy(dir, 'betterleaks');
  const log = stub(dir, 'betterleaks', '.tools');
  const r = runWith(dir, ['ADR-0015'], { PATH: onTools(dir), FAKE_EXIT_git: '1' });
  assert.equal(r.status, 1);
  assert.match(log(), /^git --log-opts=origin\/HEAD\.\.HEAD --redact --verbose --no-banner$/m);
});

test('ADR-0015: no origin/HEAD', () => {
  const dir = branched({ adrs: secretsAdr('gitleaks'), branch: 'feat/x' });
  git(dir, 'symbolic-ref', '--delete', 'refs/remotes/origin/HEAD');
  stub(dir, 'gitleaks', '.tools');
  const r = runWith(dir, ['ADR-0015'], { PATH: onTools(dir) });
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stderr, /^ADR-0015: secrets\.guard is gitleaks, but origin\/HEAD is not a commit here/m);
  assert.match(r.stderr, /--from/);
  assert.ok(!existsSync(join(dir, '.fake-gitleaks.log')), 'gitleaks ran');
});

test('ADR-0015: a new repository with no origin scans every commit', () => {
  const dir = branched({ adrs: secretsAdr('gitleaks'), branch: 'feat/x' });
  for (const ref of git(dir, 'for-each-ref', '--format=%(refname)', 'refs/remotes/').split('\n').filter(Boolean)) git(dir, 'update-ref', '-d', ref);
  const log = stub(dir, 'gitleaks', '.tools');
  const r = runWith(dir, ['ADR-0015'], { PATH: onTools(dir) });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /ADR-0015: no origin remote yet, so every commit is read/);
  assert.match(log(), /--log-opts=HEAD /);
});

test('ADR-0015: --from names no commit', () => {
  const dir = branched({ adrs: secretsAdr('gitleaks'), branch: 'feat/x' });
  stub(dir, 'gitleaks', '.tools');
  const r = runWith(dir, ['ADR-0015', '--from', 'origin/nope'], { PATH: onTools(dir) });
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stderr, /but origin\/nope is not a commit here/);
});

test('ADR-0015: guard none', () => {
  const r = runWith(branched({ adrs: secretsAdr('none') }), ['ADR-0015'], { PATH: barePath });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, 'ADR-0015: secrets.guard is none, nothing to check\n');
});

test('ADR-0015: guard not set', () => {
  const r = runWith(branched({ adrs: secretsAdr('') }), ['ADR-0015']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /secrets\.guard is not set/);
});

test('ADR-0015: a list where one value is expected', () => {
  const dir = branched({ adrs: secretsAdr('[gitleaks]') });
  const r = runWith(dir, ['ADR-0015'], { PATH: barePath });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /^ADR-0015: secrets\.guard is not one value in /m);
  assert.doesNotMatch(r.stdout + r.stderr, /nothing to check|not installed/);
});

test('ADR-0016: a list where one value is expected', () => {
  const r = runWith(branched({ adrs: changesAdr('openspec', '[spec-driven]') }), ['ADR-0016'], { PATH: barePath });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /^ADR-0016: changes\.schema is not one value in /m);
});

test('ADR-0009: one value where a list is expected', () => {
  const r = runWith(branched({ adrs: branchingAdr('feat'), branch: 'feat/x' }), ['ADR-0009']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /ADR-0009: branching\.prefixes is not a list/);
});

const realGitleaks = { skip: !onPath('gitleaks') && 'gitleaks not on PATH' };

test('ADR-0015 with gitleaks: no leak', realGitleaks, () => {
  const r = runWith(branched({ adrs: secretsAdr('gitleaks'), branch: 'feat/x', commits: [{ 'a.txt': 'hello\n' }] }), ['ADR-0015']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('ADR-0015 with gitleaks: leak in a branch commit, redacted', realGitleaks, () => {
  const key = privateKey();
  const r = runWith(branched({ adrs: secretsAdr('gitleaks'), branch: 'feat/x', commits: [{ id_rsa: key }] }), ['ADR-0015']);
  assert.notEqual(r.status, 0);
  assert.doesNotMatch(r.stdout + r.stderr, keyLine(key));
});

test('ADR-0015 with betterleaks: leak in a branch commit, redacted', { skip: !onPath('betterleaks') && 'betterleaks not on PATH' }, () => {
  const key = privateKey();
  const r = runWith(branched({ adrs: secretsAdr('betterleaks'), branch: 'feat/x', commits: [{ id_rsa: key }] }), ['ADR-0015']);
  assert.notEqual(r.status, 0);
  assert.doesNotMatch(r.stdout + r.stderr, keyLine(key));
});

test('ADR-0015 with gitleaks: leak before the base', realGitleaks, () => {
  const r = runWith(branched({ adrs: secretsAdr('gitleaks'), files: { id_rsa: privateKey() }, branch: 'feat/x', commits: [{ 'a.txt': 'hello\n' }] }), ['ADR-0015']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('ADR-0015 with gitleaks: a leak without its base is not a pass', realGitleaks, () => {
  const key = privateKey();
  const dir = branched({ adrs: secretsAdr('gitleaks'), branch: 'feat/x', commits: [{ id_rsa: key }] });
  git(dir, 'symbolic-ref', '--delete', 'refs/remotes/origin/HEAD');
  const r = runWith(dir, ['ADR-0015']);
  assert.notEqual(r.status, 0, r.stdout);
  assert.doesNotMatch(r.stdout + r.stderr, keyLine(key));
});

// ADR-0016

const openspecFiles = (schema: string) => ({ 'openspec/config.yaml': `schema: ${schema} # comment\n`, 'openspec/specs/.keep': '' });

test('ADR-0016: ruled schema in use, both commands run', () => {
  const dir = branched({ adrs: changesAdr('openspec', 'spec-driven'), files: openspecFiles('spec-driven') });
  const log = stub(dir, 'openspec');
  const r = runWith(dir, ['ADR-0016']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(log(), 'schema validate spec-driven\nvalidate --all --no-interactive\n');
});

test('ADR-0016: config names another schema', () => {
  const dir = branched({ adrs: changesAdr('openspec', 'spec-driven-with-adr'), files: openspecFiles('spec-driven') });
  const log = stub(dir, 'openspec');
  const r = runWith(dir, ['ADR-0016']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /spec-driven-with-adr, but openspec\/config\.yaml has schema: spec-driven$/m);
  assert.match(log(), /validate --all/, 'the openspec commands still run');
});

test('ADR-0016: no config file', () => {
  const dir = branched({ adrs: changesAdr('openspec', 'spec-driven') });
  stub(dir, 'openspec');
  const r = runWith(dir, ['ADR-0016']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /there is no openspec\/config\.yaml/);
});

test('ADR-0016: invalid change', () => {
  const dir = branched({ adrs: changesAdr('openspec', 'spec-driven'), files: openspecFiles('spec-driven') });
  stub(dir, 'openspec');
  assert.notEqual(runWith(dir, ['ADR-0016'], { FAKE_EXIT_validate: '1' }).status, 0);
  assert.notEqual(runWith(dir, ['ADR-0016'], { FAKE_EXIT_schema: '1' }).status, 0);
});

test('ADR-0016: a schema openspec does not ship says how to get it', () => {
  const dir = branched({ adrs: changesAdr('openspec', 'spec-driven-with-adr'), files: openspecFiles('spec-driven-with-adr') });
  stub(dir, 'openspec');
  let r = runWith(dir, ['ADR-0016'], { FAKE_EXIT_schema: '1' });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /spec-driven-with-adr, which openspec does not ship: copy it into openspec\/schemas\/spec-driven-with-adr\/ as ADR-0016 says, or rule spec-driven/);
  mkdirSync(join(dir, 'openspec', 'schemas', 'spec-driven-with-adr'), { recursive: true });
  r = runWith(dir, ['ADR-0016'], { FAKE_EXIT_schema: '1' });
  assert.notEqual(r.status, 0);
  assert.doesNotMatch(r.stderr, /does not ship/);
});

const withChanges = (changes: Record<string, string>) => {
  const dir = branched({ adrs: changesAdr('openspec', 'spec-driven'), files: { ...openspecFiles('spec-driven'), ...changes } });
  stub(dir, 'openspec');
  return runWith(dir, ['ADR-0016']);
};

test('ADR-0016: complete change not archived', () => {
  const r = withChanges({ 'openspec/changes/add-x/tasks.md': '# Tasks\n\n- [x] 1.1 Do it\n- [ X ] 1.2 Then this\n' });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /^ADR-0016: change add-x has every task checked; archive it in this pull request \(openspec archive add-x\)$/m);
});

test('ADR-0016: a schema not ruled does not hide a complete change', () => {
  const dir = branched({ adrs: changesAdr('openspec', ''), files: { ...openspecFiles('spec-driven'), 'openspec/changes/add-x/tasks.md': '- [x] 1.1 Do it\n' } });
  const log = stub(dir, 'openspec');
  const r = runWith(dir, ['ADR-0016']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /changes\.schema is not set/);
  assert.match(r.stderr, /change add-x has every task checked/);
  assert.equal(log(), 'validate --all --no-interactive\n');
});

test('ADR-0016: change with an open task', () => {
  const r = withChanges({
    'openspec/changes/add-x/tasks.md': '- [x] 1.1 Do it\n- [ ] 1.2 Merge the release pull request\n',
    'openspec/changes/add-y/tasks.md': '- [x] 1.1 Do it\n- [~] 1.2 Half done\n',
  });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^ADR-0016: no complete change left in openspec\/changes\/$/m);
});

test('ADR-0016: change without tasks', () => {
  const r = withChanges({ 'openspec/changes/add-x/proposal.md': '# Proposal\n', 'openspec/changes/add-y/tasks.md': '# Tasks\n' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^ADR-0016: change add-x has no task, archive not checked$/m);
  assert.match(r.stdout, /^ADR-0016: change add-y has no task, archive not checked$/m);
});

test('ADR-0016: archived change', () => {
  const r = withChanges({ 'openspec/changes/archive/2026-01-01-add-x/tasks.md': '- [x] 1.1 Do it\n' });
  assert.equal(r.status, 0, r.stderr);
});

test('ADR-0016: framework none', () => {
  const r = runWith(branched({ adrs: changesAdr('none', 'none') }), ['ADR-0016'], { PATH: barePath });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, 'ADR-0016: changes.framework is none, nothing to check\n');
});

test('ADR-0016: schema none with openspec', () => {
  const r = runWith(branched({ adrs: changesAdr('openspec', 'none') }), ['ADR-0016']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /goes with changes\.framework: none/);
});

test('ADR-0016 with openspec: ruled schema in use and valid', { skip: !onPath('openspec') && 'openspec not on PATH' }, () => {
  const r = runWith(branched({ adrs: changesAdr('openspec', 'spec-driven'), files: openspecFiles('spec-driven') }), ['ADR-0016']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('tool checks leave the repository untouched', () => {
  for (const [number, adrs, files] of [
    ['ADR-0009', branchingAdr('[feat]'), {}],
    ['ADR-0015', secretsAdr('gitleaks'), {}],
    ['ADR-0016', changesAdr('openspec', 'spec-driven'), openspecFiles('spec-driven')],
  ] as [string, Files, Files][]) {
    const dir = branched({ adrs, files, branch: 'feat/x', commits: [{ 'a.txt': 'x\n' }] });
    const before = git(dir, 'status', '--porcelain', '--ignored');
    runWith(dir, [number]);
    assert.equal(git(dir, 'status', '--porcelain', '--ignored'), before, number);
  }
});

// ADR-0007 holds the coverage threshold; the `test` script has to carry it too.
test('coverage threshold in npm test is the one ADR-0007 rules', () => {
  const root = join(here, '..');
  const { scripts } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { scripts: { test: string } };
  const adr = readFileSync(join(root, 'docs', 'adr', 'trivoallan', 'ADR-0007-tests.md'), 'utf8');
  const applied = scripts.test.match(/--test-coverage-lines=(\S+)/)?.[1];
  const ruled = adr.match(/^\s*coverage_target:\s*(\S+)\s*$/m)?.[1];
  assert.ok(applied, 'package.json: the test script has no --test-coverage-lines=<n>');
  assert.ok(ruled, 'ADR-0007: no tests.coverage_target');
  assert.equal(applied, ruled, `ADR-0007 rules coverage_target: ${ruled}, but the test script applies --test-coverage-lines=${applied}`);
});

// --- ADR-0022: where the review happens, read with ADR-0017's agent host and, in CI, the ruleset

const reviewAdr = (by: string, approvals: string, hosts?: string, key = 'hosts'): Files => ({
  'ADR-0022-review-and-merge.md': `  review:\n    by: ${by}\n    approvals: ${approvals}`,
  ...(hosts === undefined ? {} : { 'ADR-0017-agent-tooling.md': `  agent:\n    ${key}: ${hosts}` }),
});
const settings = (permissions: object) => ({ '.claude/settings.json': `${JSON.stringify({ permissions })}\n` });
const bothDenied = settings({ deny: ['Bash(gh pr merge:*)', 'Bash(gh pr review:*)'] });
// GITHUB_ACTIONS cleared: these tests run in CI, where it is true.
const local = (cwd: string) => runWith(cwd, ['ADR-0022'], { GITHUB_ACTIONS: '' });

// A `gh` on PATH that answers the two calls the check makes: the default branch, then its rules.
// `rules` is the JSON GitHub returns for rules/branches; `fail` makes every call fail.
function ci(cwd: string, rules: object[] | null) {
  const bin = join(cwd, '.fake-bin');
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(cwd, '.rules.json'), JSON.stringify(rules ?? []));
  const body = rules === null
    ? 'echo "HTTP 403: Resource not accessible by integration" >&2; exit 1'
    : `case "$2" in */rules/branches/*) cat "${join(cwd, '.rules.json')}";; *) echo main;; esac`;
  writeFileSync(join(bin, 'gh'), `#!/bin/sh\n${body}\n`, { mode: 0o755 });
  return runWith(cwd, ['ADR-0022'], { PATH: [bin, barePath].join(':'), GITHUB_ACTIONS: 'true', GITHUB_REPOSITORY: 'o/r' });
}
const prRule = (parameters: object) => ({ type: 'pull_request', parameters });
const peerRule = prRule({ required_approving_review_count: 1, dismiss_stale_reviews_on_push: true, require_last_push_approval: true });

test('ADR-0022: merge denied', () => {
  const r = local(wired({ adrs: reviewAdr('maintainer', '0', '[claude-code]'), files: bothDenied }));
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /ADR-0022: review\.by is maintainer, \.claude\/settings\.json denies Bash\(gh pr merge:\*\)/);
  assert.match(r.stdout, /denies Bash\(gh pr review:\*\)/);
  assert.match(r.stdout, /^ADR-0022: ruleset not read outside GitHub Actions$/m);
});

test('ADR-0022: space form of the rule passes', () => {
  const r = local(wired({ adrs: reviewAdr('maintainer', '0', '[claude-code]'), files: settings({ deny: ['Read(./.env)', 'Bash(gh pr merge *)', 'Bash(gh pr review *)'] }) }));
  assert.equal(r.status, 0, r.stderr);
});

test('ADR-0022: maintainer without the review deny', () => {
  const r = local(wired({ adrs: reviewAdr('maintainer', '0', '[claude-code]'), files: settings({ deny: ['Bash(gh pr merge:*)'] }) }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /permissions\.deny has no Bash\(gh pr review entry/);
});

test('ADR-0022: peer needs no merge deny', () => {
  const r = local(wired({ adrs: reviewAdr('peer', '1', '[claude-code]'), files: settings({ deny: ['Bash(gh pr review:*)'] }) }));
  assert.equal(r.status, 0, r.stderr);
});

test('ADR-0022: merge only asked', () => {
  const r = local(wired({ adrs: reviewAdr('maintainer', '0', '[claude-code]'), files: settings({ deny: ['Bash(gh pr review:*)'], ask: ['Bash(gh pr merge:*)'] }) }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /permissions\.deny has no Bash\(gh pr merge entry/);
});

test('ADR-0022: review only asked', () => {
  const r = local(wired({ adrs: reviewAdr('peer', '1', '[claude-code]'), files: settings({ ask: ['Bash(gh pr review:*)'] }) }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /permissions\.deny has no Bash\(gh pr review entry/);
});

test('ADR-0022: no agent host', () => {
  const r = local(wired({ adrs: reviewAdr('maintainer', '0', '[]') }));
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^ADR-0022: review\.by is maintainer, but ADR-0017 agent\.hosts is empty, no deny to check$/m);
});

test('ADR-0022: revision 1 key in ADR-0017', () => {
  const r = local(wired({ adrs: reviewAdr('maintainer', '0', 'claude-code', 'host'), files: bothDenied }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /agent\.host became agent\.hosts \(a list\) in ADR-0017 revision 2; write agent\.hosts: \[claude-code\]/);
});

const opencode = (permissions: object[], path = 'opencode.json') => ({ [path]: `${JSON.stringify({ permissions })}\n` });
const ocDeny = (resource: string) => ({ action: 'shell', resource, effect: 'deny' });
const ocBoth = [ocDeny('gh pr merge *'), ocDeny('gh pr review *')];

test('ADR-0022: opencode denies review and merge', () => {
  const r = local(wired({ adrs: reviewAdr('maintainer', '0', '[opencode]'), files: opencode(ocBoth) }));
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /opencode\.json denies gh pr merge with \{"action":"shell","resource":"gh pr merge \*","effect":"deny"\}/);
  assert.match(r.stdout, /opencode\.json denies gh pr review with/);
});

test('ADR-0022: opencode peer needs only the review deny', () => {
  const r = local(wired({ adrs: reviewAdr('peer', '1', '[opencode]'), files: opencode([ocDeny('gh pr review *')]) }));
  assert.equal(r.status, 0, r.stderr);
});

test('ADR-0022: opencode maintainer without the merge deny', () => {
  const r = local(wired({ adrs: reviewAdr('maintainer', '0', '[opencode]'), files: opencode([ocDeny('gh pr review *')]) }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /no rule in opencode\.json denies gh pr merge$/m);
});

test('ADR-0022: opencode action read as a pattern', () => {
  const r = local(wired({ adrs: reviewAdr('maintainer', '0', '[opencode]'), files: opencode([{ action: 'sh*', resource: 'gh pr *', effect: 'deny' }]) }));
  assert.equal(r.status, 0, r.stderr);
});

test('ADR-0022: a later opencode allow defeats the deny', () => {
  const r = local(wired({ adrs: reviewAdr('maintainer', '0', '[opencode]'), files: opencode([...ocBoth, { action: '*', resource: '*', effect: 'allow' }]) }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /opencode\.json rule \{"action":"\*","resource":"\*","effect":"allow"\} decides gh pr review/);
});

test('ADR-0022: an opencode deny for one flag only fails', () => {
  const r = local(wired({ adrs: reviewAdr('peer', '1', '[opencode]'), files: opencode([ocDeny('gh pr review * --approve')]) }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /no rule in opencode\.json denies gh pr review$/m);
});

test('ADR-0022: no opencode rule applies', () => {
  const r = local(wired({ adrs: reviewAdr('peer', '1', '[opencode]'), files: { 'opencode.json': '{}\n' } }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /no rule in opencode\.json denies gh pr review/);
});

test('ADR-0022: .opencode config overrides the root', () => {
  const files = { ...opencode(ocBoth), ...opencode([{ action: 'shell', resource: 'gh *', effect: 'allow' }], '.opencode/opencode.json') };
  const r = local(wired({ adrs: reviewAdr('maintainer', '0', '[opencode]'), files }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /\.opencode\/opencode\.json rule .* decides gh pr review/);
});

test('ADR-0022: opencode V1 permission object', () => {
  const files = { 'opencode.json': `${JSON.stringify({ permission: { bash: { 'gh pr review *': 'deny' } } })}\n` };
  const r = local(wired({ adrs: reviewAdr('peer', '1', '[opencode]'), files }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /opencode\.json holds the V1 key permission; convert it to the V2 permissions array/);
});

test('ADR-0022: opencode jsonc refused', () => {
  const r = local(wired({ adrs: reviewAdr('peer', '1', '[opencode]'), files: opencode(ocBoth, 'opencode.jsonc') }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /opencode\.jsonc is tracked, but the check reads only opencode\.json/);
});

test('ADR-0022: opencode config malformed', () => {
  for (const [text, message] of [['{ x\n', /opencode\.json is not valid JSON/], ['null\n', /opencode\.json is not a JSON object/], ['{"permissions":{}}\n', /opencode\.json permissions is not an array/]] as const) {
    const r = local(wired({ adrs: reviewAdr('peer', '1', '[opencode]'), files: { 'opencode.json': text } }));
    assert.notEqual(r.status, 0, text);
    assert.match(r.stderr, message);
  }
});

test('ADR-0022: no opencode config tracked', () => {
  const r = local(wired({ adrs: reviewAdr('peer', '1', '[opencode]') }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /no tracked opencode\.json or \.opencode\/opencode\.json/);
});

test('ADR-0022: one host of two fails', () => {
  const files = { ...bothDenied, 'opencode.json': '{}\n' };
  const r = local(wired({ adrs: reviewAdr('maintainer', '0', '[claude-code, opencode]'), files }));
  assert.notEqual(r.status, 0);
  assert.match(r.stdout, /\.claude\/settings\.json denies Bash\(gh pr merge:\*\)/);
  assert.match(r.stderr, /but no rule in opencode\.json denies gh pr review/);
});

test('ADR-0022: unknown host has no deny to check', () => {
  const r = local(wired({ adrs: reviewAdr('maintainer', '0', '[cursor]') }));
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /cursor is not a host ontrack-engineering knows, no deny to check/);
});

// --- ADR-0017: the agent hosts and each one's committed settings

const agentAdr = (hosts: string, key = 'hosts'): Files => ({ 'ADR-0017-agent-tooling.md': `  agent:\n    ${key}: ${hosts}` });

test('ADR-0017: both hosts wired', () => {
  const r = run(wired({ adrs: agentAdr('[claude-code, opencode]'), files: { '.claude/settings.json': '{}\n', 'opencode.json': '{}\n' } }), 'ADR-0017');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /agent\.hosts holds claude-code, found \.claude\/settings\.json/);
  assert.match(r.stdout, /agent\.hosts holds opencode, found opencode\.json/);
});

test('ADR-0017: opencode config under .opencode/', () => {
  const r = run(wired({ adrs: agentAdr('[opencode]'), files: { '.opencode/opencode.json': '{}\n' } }), 'ADR-0017');
  assert.equal(r.status, 0, r.stderr);
});

test('ADR-0017: one host file missing', () => {
  const r = run(wired({ adrs: agentAdr('[claude-code, opencode]'), files: { '.claude/settings.json': '{}\n' } }), 'ADR-0017');
  assert.notEqual(r.status, 0);
  assert.match(r.stdout, /holds claude-code, found \.claude\/settings\.json/);
  assert.match(r.stderr, /holds opencode, but no tracked file matching opencode\.json or \.opencode\/opencode\.json/);
});

test('ADR-0017: revision 1 key', () => {
  for (const [value, list] of [['claude-code', '[claude-code]'], ['none', '[]'], ['', '[]']]) {
    const r = run(wired({ adrs: agentAdr(value, 'host') }), 'ADR-0017');
    assert.notEqual(r.status, 0, value);
    assert.ok(r.stderr.includes(`agent.host became agent.hosts (a list) in ADR-0017 revision 2; write agent.hosts: ${list}`), r.stderr);
  }
});

test('ADR-0017: no host', () => {
  const r = run(wired({ adrs: agentAdr('[]') }), 'ADR-0017');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^ADR-0017: agent\.hosts is empty, nothing to check$/m);
});

test('ADR-0017: hosts not set', () => {
  const r = run(wired({ adrs: agentAdr('') }), 'ADR-0017');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /agent\.hosts is not set/);
});

test('ADR-0017: unknown host', () => {
  const r = run(wired({ adrs: agentAdr('[claude-code, cursor]') }), 'ADR-0017');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /agent\.hosts has an unknown value: cursor$/m);
});

test('ADR-0017: hosts not a list', () => {
  const r = run(wired({ adrs: agentAdr('claude-code') }), 'ADR-0017');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /agent\.hosts is not a list/);
});

test('ADR-0017: untracked opencode config', () => {
  const r = run(wired({ adrs: agentAdr('[opencode]'), untracked: { 'opencode.json': '{}\n' } }), 'ADR-0017');
  assert.notEqual(r.status, 0);
});

test('ADR-0017: copilot wired', () => {
  const r = run(wired({ adrs: agentAdr('[copilot]'), files: { '.claude/settings.json': '{}\n' } }), 'ADR-0017');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^ADR-0017: agent\.hosts holds copilot, found \.claude\/settings\.json$/m);
});

test('ADR-0017: copilot without settings', () => {
  const r = run(wired({ adrs: agentAdr('[copilot]') }), 'ADR-0017');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /agent\.hosts holds copilot, but no tracked file matching \.claude\/settings\.json/);
});

// --- ADR-0022 with copilot: PreToolUse hooks in .claude/settings.json, since Copilot CLI ignores permissions

const block = (cmd: string) => ({ type: 'command', command: `grep -q '${cmd}' && { echo 'blocked (ADR-0022)' >&2; exit 2; } || exit 0` });
const hooks = (cmds: string[], matcher: string | undefined = 'Bash') => ({
  hooks: { PreToolUse: [{ ...(matcher === undefined ? {} : { matcher }), hooks: cmds.map(block) }] },
});
const claude = (obj: object) => ({ '.claude/settings.json': `${JSON.stringify(obj)}\n` });
const bothHooks = claude(hooks(['gh pr review', 'gh pr merge']));

test('ADR-0022: copilot hooks block review and merge', () => {
  const r = local(wired({ adrs: reviewAdr('maintainer', '0', '[copilot]'), files: bothHooks }));
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /\.claude\/settings\.json blocks gh pr review in a PreToolUse hook on Bash/);
  assert.match(r.stdout, /\.claude\/settings\.json blocks gh pr merge in a PreToolUse hook on Bash/);
});

for (const matcher of [undefined, '', '*', '.*', 'Bash|Edit']) {
  test(`ADR-0022: copilot matcher ${JSON.stringify(matcher)} covers Bash`, () => {
    const r = local(wired({ adrs: reviewAdr('maintainer', '0', '[copilot]'), files: claude(hooks(['gh pr review', 'gh pr merge'], matcher)) }));
    assert.equal(r.status, 0, r.stderr);
  });
}

test('ADR-0022: copilot with deny entries only', () => {
  const r = local(wired({ adrs: reviewAdr('maintainer', '0', '[copilot]'), files: bothDenied }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /hooks\.PreToolUse has no gh pr review hook on Bash \(Copilot CLI ignores permissions\.deny\)/);
  assert.match(r.stderr, /no gh pr merge hook on Bash/);
});

test('ADR-0022: copilot peer needs only the review hook', () => {
  const r = local(wired({ adrs: reviewAdr('peer', '1', '[copilot]'), files: claude(hooks(['gh pr review'])) }));
  assert.equal(r.status, 0, r.stderr);
});

test('ADR-0022: copilot hook on another tool', () => {
  for (const matcher of ['Edit', '[']) {
    const r = local(wired({ adrs: reviewAdr('maintainer', '0', '[copilot]'), files: claude(hooks(['gh pr review', 'gh pr merge'], matcher)) }));
    assert.notEqual(r.status, 0, matcher);
  }
});

test('ADR-0022: copilot settings untracked or not JSON', () => {
  let r = local(wired({ adrs: reviewAdr('maintainer', '0', '[copilot]'), untracked: bothHooks }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /\.claude\/settings\.json is not tracked/);
  r = local(wired({ adrs: reviewAdr('maintainer', '0', '[copilot]'), files: { '.claude/settings.json': '{ hooks\n' } }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /\.claude\/settings\.json is not valid JSON/);
});

test('ADR-0022: claude-code and copilot together', () => {
  const both = claude({ permissions: { deny: ['Bash(gh pr merge:*)', 'Bash(gh pr review:*)'] }, ...hooks(['gh pr review', 'gh pr merge']) });
  const r = local(wired({ adrs: reviewAdr('maintainer', '0', '[claude-code, copilot]'), files: both }));
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /denies Bash\(gh pr merge:\*\)/);
  assert.match(r.stdout, /blocks gh pr merge in a PreToolUse hook on Bash/);
});

test('ADR-0022: ADR-0017 missing', () => {
  const r = local(wired({ adrs: reviewAdr('maintainer', '0') }));
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /ADR-0017 is not in this repository, no deny to check/);
});

test('ADR-0022: agent merges', () => {
  const r = local(wired({ adrs: reviewAdr('agent', '0', '[claude-code]') }));
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^ADR-0022: review\.by is agent, nothing to check$/m);
});

test('ADR-0022: leftover merge_by', () => {
  const r = local(wired({ adrs: { 'ADR-0022-review-and-merge.md': '  review:\n    merge_by: person' } }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /review\.merge_by was replaced by review\.by/);
});

test('ADR-0022: by not set', () => {
  const r = local(wired({ adrs: reviewAdr('', '0', '[claude-code]') }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /review\.by is not set/);
});

test('ADR-0022: approvals not set', () => {
  const r = local(wired({ adrs: reviewAdr('maintainer', '', '[claude-code]') }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /review\.approvals is not set/);
});

test('ADR-0022: unknown value', () => {
  const r = local(wired({ adrs: reviewAdr('bot', '0', '[claude-code]') }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /review\.by has an unknown value: bot/);
});

test('ADR-0022: approvals not a number', () => {
  for (const v of ['two', '1.5', '-1']) {
    const r = local(wired({ adrs: reviewAdr('peer', v, '[claude-code]') }));
    assert.notEqual(r.status, 0, v);
    assert.match(r.stderr, /review\.approvals is not a whole number/, v);
  }
});

test('ADR-0022: peer with zero approvals', () => {
  const r = local(wired({ adrs: reviewAdr('peer', '0', '[claude-code]') }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /review\.by is peer, so review\.approvals must be 1 or more, not 0/);
});

test('ADR-0022: maintainer with approvals', () => {
  const r = local(wired({ adrs: reviewAdr('maintainer', '1', '[claude-code]') }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /review\.by is maintainer, so review\.approvals must be 0, not 1/);
});

test('ADR-0022: settings not committed', () => {
  const r = local(wired({ adrs: reviewAdr('maintainer', '0', '[claude-code]'), untracked: bothDenied }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /\.claude\/settings\.json is not tracked/);
});

test('ADR-0022: settings not JSON', () => {
  const r = local(wired({ adrs: reviewAdr('maintainer', '0', '[claude-code]'), files: { '.claude/settings.json': '{ deny\n' } }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /\.claude\/settings\.json is not valid JSON/);
});

test('ADR-0022: peer ruleset complete in CI', () => {
  const r = ci(wired({ adrs: reviewAdr('peer', '1', '[]') }), [{ type: 'required_status_checks', parameters: {} }, peerRule]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /the ruleset on main requires a pull request with 1 approval/);
  assert.match(r.stdout, /bypass list is not verified/);
});

test('ADR-0022: rules from several rulesets combine', () => {
  const r = ci(wired({ adrs: reviewAdr('peer', '2', '[]') }), [
    prRule({ required_approving_review_count: 2 }),
    prRule({ required_approving_review_count: 1, dismiss_stale_reviews_on_push: true, require_last_push_approval: true }),
  ]);
  assert.equal(r.status, 0, r.stderr);
});

test('ADR-0022: peer ruleset without last-push approval', () => {
  const r = ci(wired({ adrs: reviewAdr('peer', '1', '[]') }), [prRule({ required_approving_review_count: 1, dismiss_stale_reviews_on_push: true })]);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /does not require approval of the most recent push/);
});

test('ADR-0022: peer ruleset keeps stale approvals', () => {
  const r = ci(wired({ adrs: reviewAdr('peer', '1', '[]') }), [prRule({ required_approving_review_count: 1, require_last_push_approval: true })]);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /does not dismiss stale approvals on push/);
});

test('ADR-0022: no pull request rule in CI', () => {
  const r = ci(wired({ adrs: reviewAdr('maintainer', '0', '[]') }), [{ type: 'deletion' }]);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /no ruleset requires a pull request on main/);
});

test('ADR-0022: maintainer ruleset asks for an approval', () => {
  const r = ci(wired({ adrs: reviewAdr('maintainer', '0', '[]') }), [prRule({ required_approving_review_count: 1 })]);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /a maintainer cannot approve their own pull request/);
});

test('ADR-0022: maintainer ruleset in CI', () => {
  const r = ci(wired({ adrs: reviewAdr('maintainer', '0', '[]') }), [prRule({ required_approving_review_count: 0 })]);
  assert.equal(r.status, 0, r.stderr);
});

test('ADR-0022: ruleset count differs from the ADR', () => {
  const r = ci(wired({ adrs: reviewAdr('peer', '2', '[]') }), [peerRule]);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /requires 1 approval\(s\) where review\.approvals rules 2/);
});

test('ADR-0022: rules unreadable in CI', () => {
  const r = ci(wired({ adrs: reviewAdr('peer', '1', '[]') }), null);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /gh api repos\/o\/r failed: HTTP 403/);
});

test('ADR-0022: gh missing in CI', () => {
  // An empty PATH dir: barePath holds /usr/bin, where CI runners install gh.
  const dir = wired({ adrs: reviewAdr('peer', '1', '[]') });
  const empty = join(dir, '.empty-bin');
  mkdirSync(empty);
  const r = runWith(dir, ['ADR-0022'], { PATH: empty, GITHUB_ACTIONS: 'true', GITHUB_REPOSITORY: 'o/r' });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /gh is not installed/);
});

// --- ADR-0023: the licence the manifest declares and the file at the root

const licenseAdr = (spdx: string): Files => ({ 'ADR-0023-license.md': `  license:\n    spdx: ${spdx}` });
const pkg = (license?: string) => ({ 'package.json': `${JSON.stringify(license === undefined ? { name: 'x' } : { name: 'x', license })}\n` });

test('ADR-0023: ruled and wired', () => {
  const r = run(wired({ adrs: licenseAdr('MIT'), files: { ...pkg('MIT'), LICENSE: 'MIT License\n' } }), 'ADR-0023');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /package\.json declares MIT/);
  assert.match(r.stdout, /LICENSE found/);
});

test('ADR-0023: manifest disagrees', () => {
  const r = run(wired({ adrs: licenseAdr('MIT'), files: { ...pkg('ISC'), LICENSE: 'x\n' } }), 'ADR-0023');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /package\.json has license ISC where license\.spdx rules MIT/);
});

test('ADR-0023: MIT-0 is not MIT', () => {
  const r = run(wired({ adrs: licenseAdr('MIT'), files: { ...pkg('MIT-0'), LICENSE: 'x\n' } }), 'ADR-0023');
  assert.notEqual(r.status, 0);
});

test('ADR-0023: manifest without a licence field', () => {
  const r = run(wired({ adrs: licenseAdr('MIT'), files: { ...pkg(), LICENSE: 'x\n' } }), 'ADR-0023');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /package\.json has no license field/);
});

test('ADR-0023: no licence file', () => {
  const r = run(wired({ adrs: licenseAdr('Apache-2.0'), files: { 'pyproject.toml': '[project]\nname = "x"\nlicense = "Apache-2.0"\n' } }), 'ADR-0023');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /no tracked LICENSE, LICENSE\.md, LICENSE\.txt or COPYING at the root/);
});

test('ADR-0023: licence file in a subfolder does not count', () => {
  const r = run(wired({ adrs: licenseAdr('MIT'), files: { ...pkg('MIT'), 'docs/LICENSE': 'x\n' } }), 'ADR-0023');
  assert.notEqual(r.status, 0);
});

test('ADR-0023: untracked licence file does not count', () => {
  const r = run(wired({ adrs: licenseAdr('MIT'), files: pkg('MIT'), untracked: { LICENSE: 'x\n' } }), 'ADR-0023');
  assert.notEqual(r.status, 0);
});

test('ADR-0023: private repository', () => {
  const r = run(wired({ adrs: licenseAdr('UNLICENSED'), files: pkg('UNLICENSED') }), 'ADR-0023');
  assert.equal(r.status, 0, r.stderr);
});

test('ADR-0023: value not set', () => {
  const r = run(wired({ adrs: licenseAdr(''), files: pkg('MIT') }), 'ADR-0023');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /license\.spdx is not set/);
});

test('ADR-0023: pyproject.toml string and table forms', () => {
  for (const line of ['license = "MIT"', "license = 'MIT'", 'license = { text = "MIT" }']) {
    const r = run(wired({ adrs: licenseAdr('MIT'), files: { 'pyproject.toml': `[project]\nname = "x"\n${line}\n\n[tool.x]\nlicense = "other"\n`, 'LICENSE.md': 'x\n' } }), 'ADR-0023');
    assert.equal(r.status, 0, `${line}: ${r.stderr}`);
    assert.match(r.stdout, /pyproject\.toml declares MIT/);
  }
});

test('ADR-0023: pyproject.toml licence outside [project] does not count', () => {
  const r = run(wired({ adrs: licenseAdr('MIT'), files: { 'pyproject.toml': '[project]\nname = "x"\n\n[tool.x]\nlicense = "MIT"\n', LICENSE: 'x\n' } }), 'ADR-0023');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /pyproject\.toml has no license field/);
});

test('ADR-0023: both manifests checked', () => {
  const r = run(wired({ adrs: licenseAdr('MIT'), files: { ...pkg('MIT'), 'pyproject.toml': '[project]\nlicense = "Apache-2.0"\n', COPYING: 'x\n' } }), 'ADR-0023');
  assert.notEqual(r.status, 0);
  assert.match(r.stdout, /package\.json declares MIT/);
  assert.match(r.stderr, /pyproject\.toml has license Apache-2\.0/);
});

test('ADR-0023: no manifest', () => {
  const r = run(wired({ adrs: licenseAdr('MIT'), files: { LICENSE: 'x\n' } }), 'ADR-0023');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /no root manifest \(package\.json, pyproject\.toml\) is tracked/);
});

test('ADR-0023: package.json not JSON', () => {
  const r = run(wired({ adrs: licenseAdr('MIT'), files: { 'package.json': '{ nope\n', LICENSE: 'x\n' } }), 'ADR-0023');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /package\.json is not valid JSON/);
});

// --- ADR-0011: forge.audit runs zizmor on the committed workflows

const forgeAdr = (gate: string, audit: string, integration = 'none'): Files => ({ 'ADR-0011-forge-and-ci.md': `  forge:\n    gate: ${gate}\n    audit: ${audit}\n    integration: ${integration}` });
const pinned = 'on:\n  pull_request:\n  push:\n    branches: [main]\npermissions: {}\njobs:\n  a:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@08eba0b27e820071cde6df949e0beb9ba4906955 # v4.3.0\n        with:\n          persist-credentials: false\n      - run: echo hi\n';
const tagged = pinned.replace('@08eba0b27e820071cde6df949e0beb9ba4906955 # v4.3.0', '@v4');

// A zizmor stand-in: logs its arguments, prints a version, exits $FAKE_ZIZMOR_EXIT.
function fakeZizmor(dir: string) {
  const bin = join(dir, '.tools');
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(bin, 'zizmor'), `#!/bin/sh\necho "$@" >> "${join(dir, '.zizmor.log')}"\n[ "$1" = --version ] && { echo "zizmor 0.0.0-fake"; exit 0; }\nexit \${FAKE_ZIZMOR_EXIT:-0}\n`, { mode: 0o755 });
  return () => readFileSync(join(dir, '.zizmor.log'), 'utf8');
}

test('ADR-0011: audit runs zizmor offline, without config, on the committed workflows', () => {
  const dir = wired({ adrs: forgeAdr('blocking', 'zizmor'), files: { '.github/workflows/ci.yml': pinned, '.github/workflows/b.yaml': pinned }, untracked: { '.github/workflows/scratch.yml': tagged } });
  const log = fakeZizmor(dir);
  const r = runWith(dir, ['ADR-0011'], { PATH: onTools(dir) });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /zizmor 0\.0\.0-fake/);
  assert.match(r.stdout, /ruleset not read outside GitHub Actions/);
  const call = log().split('\n').find((l) => l.startsWith('--offline'))!;
  assert.match(call, /^--offline --no-config --no-progress /);
  assert.match(call, /\.github\/workflows\/ci\.yml/);
  assert.match(call, /\.github\/workflows\/b\.yaml/);
  assert.doesNotMatch(call, /scratch\.yml/);
});

test('ADR-0011: a zizmor finding fails the check', () => {
  const dir = wired({ adrs: forgeAdr('blocking', 'zizmor'), files: { '.github/workflows/ci.yml': tagged } });
  fakeZizmor(dir);
  const r = runWith(dir, ['ADR-0011'], { PATH: onTools(dir), FAKE_ZIZMOR_EXIT: '14' });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /ADR-0011: forge\.audit is zizmor, and zizmor reported findings no inline ignore covers/);
});

test('ADR-0011: leftover forge.review', () => {
  const adrs = { 'ADR-0011-forge-and-ci.md': '  forge:\n    gate: blocking\n    audit: none\n    integration: none\n    review: author' };
  const r = runWith(wired({ adrs, files: { '.github/workflows/ci.yml': pinned } }), ['ADR-0011'], { PATH: barePath });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /^ADR-0011: forge\.review moved to ADR-0022 review\.by; rule on it there and remove it here$/m);
  assert.match(r.stdout, /forge\.audit is none, nothing to check/);
});

test('ADR-0011: audit none', () => {
  const r = runWith(wired({ adrs: forgeAdr('blocking', 'none'), files: { '.github/workflows/ci.yml': pinned } }), ['ADR-0011'], { PATH: barePath });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /ADR-0011: forge\.audit is none, nothing to check/);
});

test('ADR-0011: no workflow to audit', () => {
  const r = runWith(wired({ adrs: forgeAdr('none', 'zizmor') }), ['ADR-0011'], { PATH: barePath });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /forge\.audit is zizmor, but no workflow is committed, nothing to audit/);
});

test('ADR-0011: zizmor missing', () => {
  const r = runWith(wired({ adrs: forgeAdr('blocking', 'zizmor'), files: { '.github/workflows/ci.yml': pinned } }), ['ADR-0011'], { PATH: barePath });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /forge\.audit is zizmor, but zizmor is not installed/);
});

test('ADR-0011: audit not set', () => {
  const r = runWith(wired({ adrs: forgeAdr('blocking', ''), files: { '.github/workflows/ci.yml': pinned } }), ['ADR-0011'], { PATH: barePath });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /forge\.audit is not set/);
});

test('ADR-0011: gate and audit both fail, both reported', () => {
  const r = runWith(wired({ adrs: forgeAdr('blocking', '') }), ['ADR-0011'], { PATH: barePath });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /forge\.gate is blocking, but no tracked file matches/);
  assert.match(r.stderr, /forge\.audit is not set/);
});

// --- ADR-0011: forge.integration, in the repository and, in CI, in the default branch's rules

const wf = (on: string, jobs = '  test:\n    runs-on: ubuntu-latest\n    steps:\n      - run: echo hi\n') => `on:\n${on}\npermissions: {}\njobs:\n${jobs}`;
const queued = wf('  pull_request:\n  merge_group:');
const codeql = (on: string) => wf(on, '  analyze:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: github/codeql-action/analyze@abc # v4\n');
const integrate = (integration: string, files: Files, gate = 'blocking', extra: Files = {}) =>
  wired({ adrs: { ...forgeAdr(gate, 'none', integration), ...extra }, files });
// GITHUB_ACTIONS cleared: these tests run in CI, where it is true.
const local11 = (cwd: string) => runWith(cwd, ['ADR-0011'], { GITHUB_ACTIONS: '' });
function ci11(cwd: string, rules: object[]) {
  const bin = join(cwd, '.fake-bin');
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(cwd, '.rules.json'), JSON.stringify(rules));
  writeFileSync(join(bin, 'gh'), `#!/bin/sh\ncase "$2" in */rules/branches/*) cat "${join(cwd, '.rules.json')}";; *) echo main;; esac\n`, { mode: 0o755 });
  return runWith(cwd, ['ADR-0011'], { PATH: [bin, barePath].join(':'), GITHUB_ACTIONS: 'true', GITHUB_REPOSITORY: 'o/r' });
}
const queueRule = (merge_method = 'SQUASH', grouping_strategy = 'ALLGREEN') => ({ type: 'merge_queue', parameters: { merge_method, grouping_strategy } });
const requires = (strict: boolean, ...contexts: string[]) =>
  ({ type: 'required_status_checks', parameters: { strict_required_status_checks_policy: strict, required_status_checks: contexts.map((context) => ({ context })) } });

test('ADR-0011: integration not set', () => {
  const r = local11(integrate('', { '.github/workflows/ci.yml': queued }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /forge\.integration is not set/);
  assert.match(r.stdout, /forge\.audit is none, nothing to check/);
  assert.match(r.stdout, /ruleset not read outside GitHub Actions/);
});

test('ADR-0011: integration unknown value', () => {
  const r = local11(integrate('merge-queue', { '.github/workflows/ci.yml': queued }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /forge\.integration has an unknown value: merge-queue/);
});

test('ADR-0011: queue without a gate', () => {
  const r = local11(integrate('queue', { '.github/workflows/ci.yml': queued }, 'informative'));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /forge\.integration is queue, but queue requires forge\.gate: blocking, and forge\.gate is informative/);
});

test('ADR-0011: queue with no merge_group workflow', () => {
  const r = local11(integrate('queue', { '.github/workflows/ci.yml': wf('  pull_request:') }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /no committed workflow runs on merge_group, so the queue would wait for checks that never run/);
});

test('ADR-0011: queue triggers read in flow and block-list forms', () => {
  for (const ci of ['on: [pull_request, merge_group]\njobs:\n  test:\n    runs-on: x\n', 'on:\n  - pull_request\n  - merge_group\njobs:\n  test:\n    runs-on: x\n']) {
    const r = local11(integrate('queue', { '.github/workflows/ci.yml': ci }));
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /forge\.integration is queue, \.github\/workflows\/ci\.yml run\(s\) on merge_group/);
    assert.match(r.stdout, /^ADR-0011: ruleset not read outside GitHub Actions$/m);
  }
});

test('ADR-0011: CodeQL left out of the queue', () => {
  const r = local11(integrate('queue', { '.github/workflows/ci.yml': queued, '.github/workflows/codeql.yml': codeql('  pull_request:') }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /\.github\/workflows\/codeql\.yml uploads code scanning results and does not run on merge_group/);
  assert.equal(local11(integrate('queue', { '.github/workflows/codeql.yml': codeql('  pull_request:\n  merge_group:') })).status, 0);
});

test('ADR-0011: none with a push workflow', () => {
  const r = local11(integrate('none', { '.github/workflows/ci.yml': wf('  push:\n    branches:\n      - main') }));
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /forge\.integration is none, \.github\/workflows\/ci\.yml runs on a push to main/);
});

test('ADR-0011: none without a push workflow', () => {
  const r = local11(integrate('none', { '.github/workflows/ci.yml': wf('  pull_request:'), '.github/workflows/b.yml': wf('  push:\n    branches: [release]') }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /no committed workflow runs on a push to main, so a broken main would go unseen/);
});

test('ADR-0011: none with no pipeline has nothing to check', () => {
  const r = local11(integrate('none', {}, 'none'));
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /forge\.integration is none, and forge\.gate is none: no pipeline, nothing to check/);
});

test('ADR-0011: up-to-date outside GitHub Actions', () => {
  const r = local11(integrate('up-to-date', { '.github/workflows/ci.yml': wf('  pull_request:') }));
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^ADR-0011: ruleset not read outside GitHub Actions$/m);
});

test('ADR-0011: up-to-date strict in CI', () => {
  const r = ci11(integrate('up-to-date', { '.github/workflows/ci.yml': wf('  pull_request:') }), [requires(true, 'test')]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /the required status checks on main are strict/);
});

test('ADR-0011: up-to-date not strict in CI', () => {
  const dir = integrate('up-to-date', { '.github/workflows/ci.yml': wf('  pull_request:') });
  const r = ci11(dir, [requires(false, 'test')]);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /the required status checks on main are not strict, so a branch need not be up to date to merge/);
  assert.match(ci11(dir, []).stderr, /no ruleset requires status checks on main/);
});

const squashing = branchingAdr('[feat, fix]');

test('ADR-0011: queue ruleset complete in CI', () => {
  const named = wf('  pull_request:\n  merge_group:', '  unit:\n    name: test\n    runs-on: x\n');
  const r = ci11(integrate('queue', { '.github/workflows/ci.yml': named }, 'blocking', squashing), [queueRule(), requires(false, 'test', 'other-app')]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /the merge queue on main uses SQUASH and ALLGREEN/);
  assert.match(r.stdout, /required check other-app comes from no committed job, not checked/);
});

test('ADR-0011: queue merges another way in CI', () => {
  const r = ci11(integrate('queue', { '.github/workflows/ci.yml': queued }, 'blocking', squashing), [queueRule('MERGE')]);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /merges with MERGE, where branching\.merge squash needs SQUASH/);
});

test('ADR-0011: HEADGREEN refused in CI', () => {
  const r = ci11(integrate('queue', { '.github/workflows/ci.yml': queued }, 'blocking', squashing), [queueRule('SQUASH', 'HEADGREEN')]);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /groups with HEADGREEN, so a pull request whose own checks fail could land; use ALLGREEN/);
});

test('ADR-0011: required check without merge_group in CI', () => {
  const files = { '.github/workflows/ci.yml': wf('  pull_request:'), '.github/workflows/q.yml': wf('  merge_group:', '  other:\n    runs-on: x\n') };
  const r = ci11(integrate('queue', files, 'blocking', squashing), [queueRule(), requires(false, 'test')]);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /the required check test comes from \.github\/workflows\/ci\.yml, which does not run on merge_group/);
});

test('ADR-0011: no queue rule in CI, merge method not ruled', () => {
  const dir = integrate('queue', { '.github/workflows/ci.yml': queued });
  const r = ci11(dir, [requires(false, 'test')]);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /no ruleset requires a merge queue on main/);
  const unruled = ci11(dir, [queueRule('REBASE'), requires(false, 'test')]);
  assert.equal(unruled.status, 0, unruled.stderr);
  assert.match(unruled.stdout, /no ADR-0009 in this repository, so the queue's merge method is not compared/);
});

test('ADR-0011: gate blocking, in CI, needs a required status check', () => {
  const dir = integrate('none', { '.github/workflows/ci.yml': pinned });
  let r = ci11(dir, []);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /forge\.gate is blocking, but no ruleset requires a status check on main/);
  r = ci11(dir, [requires(false)]);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /no ruleset requires a status check on main/);
  r = ci11(dir, [requires(false, 'test', 'lint')]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /forge\.gate is blocking, the ruleset on main requires test, lint/);
});

test('ADR-0011: gate informative reads no rule', () => {
  const r = ci11(integrate('none', { '.github/workflows/ci.yml': pinned }, 'informative'), []);
  assert.equal(r.status, 0, r.stderr);
  assert.doesNotMatch(r.stdout, /ruleset on/);
});

test('ADR-0011: the rules are read once for the gate and the integration', () => {
  const r = local11(integrate('up-to-date', { '.github/workflows/ci.yml': wf('  pull_request:') }));
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.match(/ruleset not read outside GitHub Actions/g)?.length, 1);
});

test('ADR-0011: rules that cannot be read hide no other fault', () => {
  const dir = integrate('nope', { '.github/workflows/ci.yml': pinned });
  const r = runWith(dir, ['ADR-0011'], { GITHUB_ACTIONS: 'true', GITHUB_REPOSITORY: '' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /GITHUB_REPOSITORY/);
  assert.match(r.stderr, /forge\.integration has an unknown value: nope/);
});

// Against the real zizmor, when it is on the PATH.
const real = { skip: !onPath('zizmor') && 'zizmor is not on the PATH' };

test('ADR-0011 with zizmor: a tag pin is refused', real, () => {
  const r = run(wired({ adrs: forgeAdr('blocking', 'zizmor'), files: { '.github/workflows/ci.yml': tagged } }), 'ADR-0011');
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /unpinned-uses/);
});

test('ADR-0011 with zizmor: the repository config is not read', real, () => {
  const r = run(wired({ adrs: forgeAdr('blocking', 'zizmor'), files: { '.github/workflows/ci.yml': tagged, 'zizmor.yml': 'rules:\n  unpinned-uses:\n    disable: true\n', '.github/zizmor.yml': 'rules:\n  unpinned-uses:\n    disable: true\n' } }), 'ADR-0011');
  assert.notEqual(r.status, 0);
});

test('ADR-0011 with zizmor: an inline ignore is honoured', real, () => {
  const wf = pinned.replace('      - run: echo hi\n', '      - run: echo "${{ github.event.pull_request.title }}" # zizmor: ignore[template-injection] echoed only\n');
  const r = run(wired({ adrs: forgeAdr('blocking', 'zizmor'), files: { '.github/workflows/ci.yml': wf } }), 'ADR-0011');
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('ADR-0011 with zizmor: clean workflows pass', real, () => {
  const r = run(wired({ adrs: forgeAdr('blocking', 'zizmor'), files: { '.github/workflows/ci.yml': pinned } }), 'ADR-0011');
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

// --- ADR-0024: a scan workflow that sends its SARIF somewhere

const scanAdr = (tool: string, failOn = 'high'): Files => ({ 'ADR-0024-code-scanning.md': `  code_scanning:\n    tool: ${tool}\n    fail_on: ${failOn}` });
const grypeWf = 'jobs:\n  scan:\n    steps:\n      - uses: anchore/scan-action@abc\n      - uses: github/codeql-action/upload-sarif@abc\n';

test('ADR-0024: CodeQL in advanced setup passes', () => {
  const r = run(wired({ adrs: scanAdr('codeql'), files: { '.github/workflows/codeql.yml': 'steps:\n  - uses: github/codeql-action/init@abc\n  - uses: github/codeql-action/analyze@abc\n' } }), 'ADR-0024');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /code_scanning\.tool is codeql, found \.github\/workflows\/codeql\.yml/);
  assert.match(r.stdout, /code_scanning\.fail_on is high, nothing to check/);
});

test('ADR-0024: CodeQL default setup only fails', () => {
  const r = run(wired({ adrs: scanAdr('codeql'), files: { '.github/workflows/scan.yml': grypeWf } }), 'ADR-0024');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /holds github\/codeql-action\/analyze/);
});

test('ADR-0024: CodeQL init without analyze fails', () => {
  const r = run(wired({ adrs: scanAdr('codeql'), files: { '.github/workflows/codeql.yml': 'steps:\n  - uses: github/codeql-action/init@abc\n' } }), 'ADR-0024');
  assert.notEqual(r.status, 0);
});

test('ADR-0024: another tool uploading SARIF passes', () => {
  const r = run(wired({ adrs: scanAdr('semgrep'), files: { '.github/workflows/sast.yml': 'steps:\n  - run: semgrep ci --sarif > semgrep.sarif\n  - uses: github/codeql-action/upload-sarif@abc\n' } }), 'ADR-0024');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /found \.github\/workflows\/sast\.yml/);
});

test('ADR-0024: private repository keeps the SARIF as an artifact', () => {
  const r = run(wired({ adrs: scanAdr('semgrep'), files: { '.github/workflows/sast.yml': 'steps:\n  - run: semgrep ci --sarif > semgrep.sarif\n  - uses: actions/upload-artifact@abc\n' } }), 'ADR-0024');
  assert.equal(r.status, 0, r.stderr);
});

test("ADR-0024: Grype's upload does not count for another tool", () => {
  const r = run(wired({ adrs: scanAdr('semgrep'), files: { '.github/workflows/scan.yml': grypeWf, '.github/workflows/sast.yml': 'steps:\n  - run: semgrep ci\n' } }), 'ADR-0024');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /holds semgrep, and github\/codeql-action\/upload-sarif or actions\/upload-artifact/);
});

test('ADR-0024: none has nothing to check', () => {
  const r = run(wired({ adrs: scanAdr('none', 'none') }), 'ADR-0024');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /code_scanning\.tool is none, nothing to check/);
});

// --- ADR-0024 in CI: the ruleset's "Require code scanning results" rule. A `gh` that answers as ADR-0022's `ci` stand-in.
const codeqlWf = { '.github/workflows/codeql.yml': 'steps:\n  - uses: github/codeql-action/analyze@abc\n' };
function ci24(cwd: string, rules: object[]) {
  const bin = join(cwd, '.fake-bin');
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(cwd, '.rules.json'), JSON.stringify(rules));
  writeFileSync(join(bin, 'gh'), `#!/bin/sh\ncase "$2" in */rules/branches/*) cat "${join(cwd, '.rules.json')}";; *) echo main;; esac\n`, { mode: 0o755 });
  return spawnSync(process.execPath, [script, 'ADR-0024'], { cwd, encoding: 'utf8', env: { ...process.env, PATH: [bin, barePath].join(':'), GITHUB_ACTIONS: 'true', GITHUB_REPOSITORY: 'o/r' } });
}
const scanRule = (...tools: [string, string][]) => ({ type: 'code_scanning', parameters: { code_scanning_tools: tools.map(([tool, security_alerts_threshold]) => ({ tool, security_alerts_threshold, alerts_threshold: 'errors' })) } });

test('ADR-0024: the ruleset blocks CodeQL alerts at fail_on', () => {
  const r = ci24(wired({ adrs: scanAdr('codeql'), files: codeqlWf }), [scanRule(['CodeQL', 'high_or_higher'])]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /code_scanning\.fail_on is high, the ruleset on main blocks CodeQL security alerts at high_or_higher/);
});

test('ADR-0024: no code scanning rule for CodeQL', () => {
  for (const rules of [[], [scanRule(['Semgrep', 'high_or_higher'])]]) {
    const r = ci24(wired({ adrs: scanAdr('codeql'), files: codeqlWf }), rules);
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /no ruleset requires code scanning results from CodeQL on main/);
  }
});

test('ADR-0024: the threshold differs from fail_on, the strictest rule applies', () => {
  const dir = wired({ adrs: scanAdr('codeql', 'medium'), files: codeqlWf });
  let r = ci24(dir, [scanRule(['CodeQL', 'critical'])]);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /blocks CodeQL security alerts at critical, where medium needs medium_or_higher/);
  r = ci24(dir, [scanRule(['CodeQL', 'critical']), scanRule(['CodeQL', 'medium_or_higher'])]);
  assert.equal(r.status, 0, r.stderr);
});

test('ADR-0024: the ruleset is not read locally, with another tool, or with fail_on none', () => {
  let r = run(wired({ adrs: scanAdr('codeql'), files: codeqlWf }), 'ADR-0024');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^ADR-0024: ruleset not read outside GitHub Actions$/m);
  r = ci24(wired({ adrs: scanAdr('semgrep'), files: { '.github/workflows/sast.yml': 'steps:\n  - run: semgrep ci\n  - uses: actions/upload-artifact@abc\n' } }), []);
  assert.equal(r.status, 0, r.stderr);
  r = ci24(wired({ adrs: scanAdr('codeql', 'none'), files: codeqlWf }), []);
  assert.equal(r.status, 0, r.stderr);
});

test('ADR-0024: fail_on not set', () => {
  const r = run(wired({ adrs: scanAdr('none', '') }), 'ADR-0024');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /code_scanning\.fail_on is not set/);
});

// --- Rulings read from another ADR: accepted and not superseded (adr-checks)

const adrText = (adr: string, status: string, traits: string, extra = '') =>
  `---\nadr: ${adr}\nstatus: ${status}\n${extra}traits:\n${traits}\n---\n\n# ADR\n`;

test('ruling: a proposed copy does not count', () => {
  const files = { 'docs/adr/trivoallan/ADR-0012-delivery.md': adrText('ADR-0012', 'proposed', '  delivery:\n    release_tool: release-please') };
  const r = runWith(branched({ adrs: branchingAdr('[feat]'), files }), ['ADR-0009', '--branch', 'release-please--branches--main']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /not exempt: ADR-0012 is proposed, not accepted/);
});

test('ruling: a local ADR supersedes the package\'s', () => {
  const files = { 'docs/adr/local/ADR-0003-updates.md': adrText('ADR-0003', 'accepted', '  updates:\n    bot: none', 'supersedes: [trivoallan/ADR-0018]\n') };
  const r = runWith(branched({ adrs: { ...branchingAdr('[feat]'), ...deps('dependabot') }, files }), ['ADR-0009', '--branch', 'dependabot/x']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /not exempt: no ADR in force rules dependencies\.updater/);
});

test('ruling: read from the local ADR that supersedes the package\'s', () => {
  const files = { 'docs/adr/local/ADR-0003-updates.md': adrText('ADR-0003', 'accepted', '  dependencies:\n    updater: dependabot', 'supersedes: [trivoallan/ADR-0018]\n') };
  const r = runWith(branched({ adrs: { ...branchingAdr('[feat]'), ...deps('renovate') }, files }), ['ADR-0009', '--branch', 'dependabot/x']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /dependabot\/x is a tool branch/);
});

test('ruling: read from the last ADR of a supersession chain', () => {
  const files = {
    'docs/adr/local/ADR-0003-a.md': adrText('ADR-0003', 'accepted', '  dependencies:\n    updater: renovate', 'supersedes: [trivoallan/ADR-0018]\n'),
    'docs/adr/local/ADR-0004-b.md': adrText('ADR-0004', 'accepted', '  dependencies:\n    updater: dependabot', 'supersedes: [ADR-0003]\n'),
  };
  const r = runWith(branched({ adrs: { ...branchingAdr('[feat]'), ...deps('renovate') }, files }), ['ADR-0009', '--branch', 'dependabot/x']);
  assert.equal(r.status, 0, r.stderr);
});

test('ruling: a supersession cycle ends', () => {
  const files = {
    'docs/adr/local/ADR-0003-a.md': adrText('ADR-0003', 'accepted', '  x:\n    y: z', 'supersedes: [trivoallan/ADR-0018, ADR-0004]\n'),
    'docs/adr/local/ADR-0004-b.md': adrText('ADR-0004', 'accepted', '  x:\n    y: z', 'supersedes: [ADR-0003]\n'),
  };
  const r = runWith(branched({ adrs: { ...branchingAdr('[feat]'), ...deps('dependabot') }, files }), ['ADR-0009', '--branch', 'dependabot/x']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /no ADR in force rules dependencies\.updater/);
});

test('ruling: a block list, by adr value, from the same directory', () => {
  const files = { 'docs/adr/trivoallan/ADR-0026-x.md': adrText('ADR-0026', 'accepted', '  x:\n    y: z', 'supersedes:\n  - ADR-0018\n') };
  const r = runWith(branched({ adrs: { ...branchingAdr('[feat]'), ...deps('dependabot') }, files }), ['ADR-0009', '--branch', 'dependabot/x']);
  assert.match(r.stderr, /not exempt: no ADR in force rules dependencies\.updater/);
});

test('ruling: a superseding ADR that is not accepted supersedes nothing', () => {
  const files = { 'docs/adr/local/ADR-0003-updates.md': adrText('ADR-0003', 'proposed', '  updates:\n    bot: none', 'supersedes: [trivoallan/ADR-0018]\n') };
  const r = runWith(branched({ adrs: { ...branchingAdr('[feat]'), ...deps('dependabot') }, files }), ['ADR-0009', '--branch', 'dependabot/x']);
  assert.equal(r.status, 0, r.stderr);
});

// --- ONTRACK_TRAITS (ontrack ADR-0037): `ontrack check` hands over the rulings; a run by hand asks ontrack.

const withTraits = (cwd: string, args: string[], traits: string) =>
  spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8', env: { ...process.env, ...NO_CI_BRANCH, ONTRACK_TRAITS: traits } });

test('ONTRACK_TRAITS: the rulings it holds win over the files', () => {
  const dir = repo({ traits: commitlint('[]'), messages: ['bad message'] });
  const r = withTraits(dir, ['ADR-0006'], '{"commits":{"tool":"none"}}');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /ADR-0006: commits\.tool is none, nothing to check/);
});

test('ONTRACK_TRAITS: a value YAML read as a number is read as text', () => {
  const dir = wired({ adrs: { 'ADR-0022-review-and-merge.md': '  review:\n    by: agent\n    approvals: 0' } });
  const r = withTraits(dir, ['ADR-0022'], '{"review":{"by":"agent","approvals":0}}');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /ADR-0022: review\.by is agent, nothing to check/);
  const bad = withTraits(dir, ['ADR-0022'], '{"review":{"by":"agent","approvals":2.5}}');
  assert.notEqual(bad.status, 0);
  assert.match(bad.stderr, /review\.approvals is not a whole number/);
});

test('ONTRACK_TRAITS: not a JSON object stops the check', () => {
  const dir = repo({ traits: '    tool: none' });
  for (const traits of ['{', '[]', 'null']) {
    const r = withTraits(dir, ['ADR-0006'], traits);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /ONTRACK_TRAITS is not a JSON object; run this check through `npx ontrack check`/);
  }
});

test('ONTRACK_TRAITS unset: two ADRs in force deciding one key stop the check, as ontrack check', () => {
  const files = { 'docs/adr/local/ADR-0003-updates.md': adrText('ADR-0003', 'accepted', '  dependencies:\n    updater: renovate') };
  const r = runWith(branched({ adrs: { ...branchingAdr('[feat]'), ...deps('dependabot') }, files }), ['ADR-0009', '--branch', 'dependabot/x']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /trait "dependencies\.updater" is decided by both/);
});

test('ADR-0022: agent host not ruled yet', () => {
  const files = { 'docs/adr/trivoallan/ADR-0017-agent-tooling.md': adrText('ADR-0017', 'proposed', '  agent:\n    host: claude-code') };
  const r = local(wired({ adrs: reviewAdr('maintainer', '0'), files }));
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /but ADR-0017 is proposed, not accepted, no deny to check/);
});

// --- Pinned tools from mise (ADR-0025)

const toolsAdr = (manager: string): Files => ({ 'ADR-0025-tools.md': `  tools:\n    manager: ${manager}` });

// A mise stand-in in <dir>/.tools: `mise -C <root> which <tool>` prints <dir>/.mise/<tool>
// when that file exists, and fails as mise does otherwise.
function fakeMise(dir: string) {
  mkdirSync(join(dir, '.tools'), { recursive: true });
  writeFileSync(join(dir, '.tools', 'mise'), `#!/bin/sh\n[ "$3" = which ] || exit 2\nf="${join(dir, '.mise')}/$4"\n[ -x "$f" ] && { echo "$f"; exit 0; }\necho "mise ERROR $4 is not a mise bin" >&2\nexit 1\n`, { mode: 0o755 });
}
const miseTool = (dir: string, name: string) => stub(dir, name, '.mise');

test('tool: a pinned tool is resolved by mise', () => {
  const dir = branched({ adrs: { ...secretsAdr('gitleaks'), ...toolsAdr('mise') }, branch: 'feat/x' });
  fakeMise(dir);
  const fromMise = miseTool(dir, 'gitleaks');
  decoy(dir, 'gitleaks');
  writeFileSync(join(dir, '.tools', 'gitleaks'), '#!/bin/sh\nexit 98\n', { mode: 0o755 });
  const r = runWith(dir, ['ADR-0015'], { PATH: onTools(dir) });
  assert.equal(r.status, 0, r.stderr);
  assert.match(fromMise(), /^git --log-opts=/m);
});

test('tool: a pinned tool missing from mise is not taken from PATH', () => {
  const dir = wired({ adrs: { ...forgeAdr('blocking', 'zizmor'), ...toolsAdr('mise') }, files: { '.github/workflows/ci.yml': pinned } });
  fakeMise(dir);
  const log = fakeZizmor(dir);
  const r = runWith(dir, ['ADR-0011'], { PATH: onTools(dir) });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /forge\.audit is zizmor, but mise does not provide zizmor/);
  assert.match(r.stderr, /mise install --locked/);
  assert.throws(log);
});

test('tool: mise ruled but not installed', () => {
  const dir = branched({ adrs: { ...secretsAdr('gitleaks'), ...toolsAdr('mise') } });
  const r = runWith(dir, ['ADR-0015'], { PATH: barePath });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /but mise is not installed/);
});

test('tool: manager not ruled, the pinned tool comes from PATH', () => {
  const files = { 'docs/adr/trivoallan/ADR-0025-tools.md': adrText('ADR-0025', 'proposed', '  tools:\n    manager: mise') };
  const dir = branched({ adrs: secretsAdr('gitleaks'), files, branch: 'feat/x' });
  const log = stub(dir, 'gitleaks', '.tools');
  const r = runWith(dir, ['ADR-0015'], { PATH: onTools(dir) });
  assert.equal(r.status, 0, r.stderr);
  assert.match(log(), /^git /m);
});

test('ADR-0025: every tool pinned', () => {
  const dir = wired({ adrs: { ...toolsAdr('mise'), ...secretsAdr('gitleaks'), ...forgeAdr('blocking', 'zizmor') } });
  fakeMise(dir);
  miseTool(dir, 'gitleaks');
  miseTool(dir, 'zizmor');
  const r = runWith(dir, ['ADR-0025'], { PATH: onTools(dir) });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /gitleaks \(ADR-0015 secrets\.guard\): .*\.mise\/gitleaks/);
  assert.match(r.stdout, /zizmor \(ADR-0011 forge\.audit\): .*\.mise\/zizmor/);
});

test('ADR-0025: a known tool not pinned fails', () => {
  const dir = wired({ adrs: { ...toolsAdr('mise'), ...forgeAdr('blocking', 'zizmor') } });
  fakeMise(dir);
  const r = runWith(dir, ['ADR-0025'], { PATH: onTools(dir) });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /mise does not find zizmor \(ADR-0011 forge\.audit\)/);
  assert.match(r.stderr, /mise install --locked/);
  assert.match(r.stdout, /ADR-0015 secrets\.guard: no ADR-0015 in this repository, names no tool here/);
});

test('ADR-0025: an unforeseen tool not found is a note', () => {
  const dir = wired({ adrs: { ...toolsAdr('mise'), ...secretsAdr('trufflehog'), ...forgeAdr('blocking', 'none') } });
  fakeMise(dir);
  const r = runWith(dir, ['ADR-0025'], { PATH: onTools(dir) });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /trufflehog \(ADR-0015 secrets\.guard\): note: mise does not find it/);
  assert.match(r.stdout, /ADR-0011 forge\.audit is none, names no tool/);
});

test('ADR-0025: a superseded ADR names no tool', () => {
  const files = { 'docs/adr/local/ADR-0003-secrets.md': adrText('ADR-0003', 'accepted', '  s:\n    g: x', 'supersedes: [trivoallan/ADR-0015]\n') };
  const dir = wired({ adrs: { ...toolsAdr('mise'), ...secretsAdr('gitleaks') }, files });
  fakeMise(dir);
  const r = runWith(dir, ['ADR-0025'], { PATH: onTools(dir) });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /ADR-0015 secrets\.guard: no ADR in force rules secrets\.guard, names no tool here/);
});

test('ADR-0025: script lists without verifying', () => {
  const r = runWith(wired({ adrs: { ...toolsAdr('script'), ...secretsAdr('gitleaks') } }), ['ADR-0025'], { PATH: barePath });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^ {2}gitleaks \(ADR-0015 secrets\.guard\)$/m);
  assert.match(r.stdout, /with script, the pins of the tools above are not verified/);
});

test('ADR-0025: none while a tool is named', () => {
  const r = runWith(wired({ adrs: { ...toolsAdr('none'), ...secretsAdr('gitleaks') } }), ['ADR-0025'], { PATH: barePath });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /none is a valid value only when no accepted ADR names such a tool/);
});

test('ADR-0025: none with no tool named passes', () => {
  const r = runWith(wired({ adrs: { ...toolsAdr('none'), ...secretsAdr('none') } }), ['ADR-0025'], { PATH: barePath });
  assert.equal(r.status, 0, r.stderr);
});

test('ADR-0025: mise not installed', () => {
  const r = runWith(wired({ adrs: { ...toolsAdr('mise'), ...secretsAdr('gitleaks') } }), ['ADR-0025'], { PATH: barePath });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /tools\.manager is mise, but mise is not installed/);
});

test('ADR-0025: manager not set', () => {
  const r = runWith(wired({ adrs: toolsAdr('') }), ['ADR-0025'], { PATH: barePath });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /tools\.manager is not set/);
});

// --- ADR-0001: the shipped schema on the ruled copies

const own = (name: string) => readFileSync(join(here, '..', 'docs', 'adr', 'trivoallan', name), 'utf8');
const adr1 = { 'docs/adr/trivoallan/ADR-0001-record-architecture-decisions.md': own('ADR-0001-record-architecture-decisions.md') };
const adr6 = (text = own('ADR-0006-commits.md')) => ({ 'docs/adr/trivoallan/ADR-0006-commits.md': text });
const proposed9 = { 'docs/adr/trivoallan/ADR-0009-branching.md': readFileSync(join(here, '..', 'adr', 'ADR-0009-branching.md'), 'utf8') };

test('ADR-0001: ruled ADRs pass, a proposed one is skipped', () => {
  const dir = wired({ adrs: {}, files: { ...adr1, ...adr6(), ...proposed9 } });
  const r = runWith(dir, ['ADR-0001'], { PATH: barePath });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /checking 2 ruled ADR\(s\)/);
});

test('ADR-0001: a half-ruled ADR is refused and named', () => {
  const dir = wired({ adrs: {}, files: { ...adr1, ...adr6(own('ADR-0006-commits.md').replace('tool: commitlint', 'tool:')) } });
  const r = runWith(dir, ['ADR-0001'], { PATH: barePath });
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /ADR-0006-commits\.md/);
  assert.match(r.stdout + r.stderr, /commits\.tool/);
});

test('ADR-0001: a decoy mdschema does not stand in, nothing is copied', () => {
  const dir = wired({ adrs: {}, files: { ...adr1, ...adr6(own('ADR-0006-commits.md').replace('tool: commitlint', 'tool:')) } });
  mkdirSync(join(dir, 'node_modules', '.bin'), { recursive: true });
  writeFileSync(join(dir, 'node_modules', '.bin', 'mdschema'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
  const before = git(dir, 'status', '--porcelain');
  const r = runWith(dir, ['ADR-0001'], { PATH: [join(dir, 'node_modules', '.bin'), barePath].join(':') });
  assert.notEqual(r.status, 0);
  assert.equal(git(dir, 'status', '--porcelain'), before);
});

test('ADR-0001: mdschema comes from the platform package, with no install script', () => {
  const manifest = JSON.parse(readFileSync(join(here, '..', 'package.json'), 'utf8'));
  assert.equal(manifest.dependencies['@jackchuka/mdschema'], undefined);
  const name = `@jackchuka/mdschema-${process.platform === 'win32' ? 'windows' : process.platform}-${process.arch}`;
  assert.ok(manifest.optionalDependencies[name], name);
  const platform = JSON.parse(readFileSync(join(here, '..', 'node_modules', name, 'package.json'), 'utf8'));
  assert.deepEqual([platform.os, platform.cpu, platform.scripts], [[process.platform], [process.arch], undefined]);
});

test('ADR-0001: another format has nothing to check', () => {
  const dir = wired({ adrs: { 'ADR-0001-record-architecture-decisions.md': '  record-architecture-decisions:\n    format: madr' } });
  const r = runWith(dir, ['ADR-0001'], { PATH: barePath });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /format is madr, nothing to check/);
});

test('ADR-0001: a flat local ADR is refused with the git mv, and stays put', () => {
  const dir = wired({ adrs: {}, files: { ...adr1, 'docs/adr/ADR-0001-question-banks.md': '---\nstatus: accepted\n---\n' } });
  const r = runWith(dir, ['ADR-0001'], { PATH: barePath });
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /git mv docs\/adr\/ADR-0001-question-banks\.md docs\/adr\/local\//);
  assert.ok(existsSync(join(dir, 'docs/adr/ADR-0001-question-banks.md')));
});

test('ADR-0001: the commands printed for flat ADRs run as they are', () => {
  for (const local of [{}, { 'docs/adr/local/ADR-0003-c.md': '---\nstatus: accepted\n---\n' }] as Files[]) {
    const dir = wired({ adrs: {}, files: { ...adr1, ...local, 'docs/adr/ADR-0001-a.md': 'x\n', 'docs/adr/ADR-0002-b.md': 'x\n' } });
    const r = runWith(dir, ['ADR-0001'], { PATH: barePath });
    const commands = r.stdout.split('\n').filter((l) => l.startsWith('  ')).join('\n');
    const sh = spawnSync('sh', ['-e', '-c', commands], { cwd: dir, encoding: 'utf8' });
    assert.equal(sh.status, 0, sh.stderr);
    for (const f of ['ADR-0001-a.md', 'ADR-0002-b.md']) assert.ok(existsSync(join(dir, 'docs/adr/local', f)), f);
  }
});

test('ADR-0001: a flat ADR is refused whatever the format', () => {
  const dir = wired({
    adrs: { 'ADR-0001-record-architecture-decisions.md': '  record-architecture-decisions:\n    format: madr' },
    files: { 'docs/adr/ADR-0002-x.md': '---\nstatus: accepted\n---\n' },
  });
  const r = runWith(dir, ['ADR-0001'], { PATH: barePath });
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /docs\/adr\/ADR-0002-x\.md/);
});

test('ADR-0001: local/ and other pages in docs/adr/ pass the location step', () => {
  const dir = wired({
    adrs: { 'ADR-0001-record-architecture-decisions.md': '  record-architecture-decisions:\n    format: madr' },
    files: { 'docs/adr/local/ADR-0001-own.md': '---\nstatus: accepted\n---\n', 'docs/adr/README.md': '# ADRs\n' },
  });
  const r = runWith(dir, ['ADR-0001'], { PATH: barePath });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /format is madr, nothing to check/);
});

test('ADR-0001: format not set', () => {
  const r = runWith(wired({ adrs: { 'ADR-0001-record-architecture-decisions.md': '  record-architecture-decisions:\n    format:' } }), ['ADR-0001'], { PATH: barePath });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /record-architecture-decisions\.format is not set/);
});

// Installed under an alias, a message naming another ADR carries the namespace.
test('installed, another ADR is named <namespace>/<number>', () => {
  const dir = branched({ adrs: {}, files: { 'docs/adr/aliased/ADR-0009-branching.md': adrText('ADR-0009', 'accepted', '  branching:\n    prefixes: [feat]') } });
  const pkg = join(dir, 'node_modules', 'aliased');
  const tsc = spawnSync(join(modules, '.bin', 'tsc'), ['--outDir', join(pkg, 'dist')], { cwd: join(here, '..'), encoding: 'utf8' });
  assert.equal(tsc.status, 0, tsc.stdout);
  writeFileSync(join(pkg, 'package.json'), '{"type":"module"}');
  for (const dependency of ['yaml', 'zod']) symlinkSync(join(modules, dependency), join(dir, 'node_modules', dependency));
  // No ontrack is installed here: the rulings come from ONTRACK_TRAITS, as `ontrack check` passes them.
  const env = { ...process.env, ...NO_CI_BRANCH, ONTRACK_TRAITS: '{"branching":{"prefixes":["feat"]}}' };
  const r = spawnSync(process.execPath, [join(pkg, 'dist', 'ontrack-engineering-check.js'), 'ADR-0009', '--branch', 'dependabot/x'], { cwd: dir, encoding: 'utf8', env });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /no aliased\/ADR-0018 in docs\/adr\/\*\/ rules dependencies\.updater/);
  const { ONTRACK_TRAITS: _, ...bare } = env;
  const without = spawnSync(process.execPath, [join(pkg, 'dist', 'ontrack-engineering-check.js'), 'ADR-0009'], { cwd: dir, encoding: 'utf8', env: bare });
  assert.equal(without.status, 1);
  assert.match(without.stderr, /ONTRACK_TRAITS is not set, and no @trivoallan\/ontrack is installed/);
});

// ADR-0027: two rows, a relative source, and no tracked state file.
const infra = (tool = 'terraform', source = 'infrastructure/terraform') =>
  ({ 'ADR-0027-infrastructure.md': `  infrastructure:\n    tool: ${tool}\n    source: ${source}\n    state: terraform-cloud\n    apply: manual` });
const tf = { 'infrastructure/terraform/main.tf': 'x\n', 'infrastructure/terraform/.terraform.lock.hcl': 'x\n' };

test('ADR-0027: ruled and wired', () => {
  const r = run(wired({ adrs: infra(), files: tf }), 'ADR-0027');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /infrastructure\.tool is terraform, found infrastructure\/terraform\/\.terraform\.lock\.hcl/);
  assert.match(r.stdout, /infrastructure\.source is infrastructure\/terraform, found infrastructure\/terraform\//);
  assert.match(r.stdout, /infrastructure\.state is terraform-cloud, nothing to check/);
  assert.match(r.stdout, /infrastructure\.apply is manual, nothing to check/);
  assert.match(r.stdout, /^ADR-0027: no state file is tracked$/m);
});

test('ADR-0027: opentofu lock file, another tool has nothing to check', () => {
  assert.equal(run(wired({ adrs: infra('opentofu'), files: tf }), 'ADR-0027').status, 0);
  const r = run(wired({ adrs: infra('pulumi', 'infra'), files: { 'infra/Pulumi.yaml': 'x\n' } }), 'ADR-0027');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /infrastructure\.tool is pulumi, nothing to check/);
});

test('ADR-0027: missing lock file', () => {
  const r = run(wired({ adrs: infra(), files: { 'infrastructure/terraform/main.tf': 'x\n' } }), 'ADR-0027');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /infrastructure\.tool is terraform, but no tracked file matches \*\*\/\.terraform\.lock\.hcl/);
});

test('ADR-0027: state file tracked', () => {
  const r = run(wired({ adrs: infra(), files: { ...tf, 'infrastructure/terraform/terraform.tfstate': '{}\n' } }), 'ADR-0027');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /^ADR-0027: infrastructure\/terraform\/terraform\.tfstate is tracked, but the state does not enter the repository/m);
  assert.match(r.stderr, /ADR-0015/);
});

test('ADR-0027: state backup tracked with another tool', () => {
  const r = run(wired({ adrs: infra('pulumi', 'infra'), files: { 'infra/Pulumi.yaml': 'x\n', 'old/terraform.tfstate.backup': '{}\n' } }), 'ADR-0027');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /old\/terraform\.tfstate\.backup is tracked/);
});

test('ADR-0027: untracked state file does not fail', () => {
  const r = run(wired({ adrs: infra(), files: tf, untracked: { 'infrastructure/terraform/terraform.tfstate': '{}\n' } }), 'ADR-0027');
  assert.equal(r.status, 0, r.stderr);
});

test('ADR-0027: source is a URL', () => {
  const r = run(wired({ adrs: infra('terraform', 'https://github.com/acme/infra'), files: tf }), 'ADR-0027');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /infrastructure\.source is https:\/\/github\.com\/acme\/infra, but it is not a relative path/);
});

test('ADR-0027: several faults in one run', () => {
  const r = run(wired({ adrs: infra('terraform', 'nowhere'), files: { ...tf, 'a.tfstate': '{}\n' } }), 'ADR-0027');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /infrastructure\.source is nowhere, but no tracked file under nowhere\//);
  assert.match(r.stderr, /a\.tfstate is tracked/);
});

// --- forge.vendor: the checks on a GitLab forge

const onGitLab = (gate = 'blocking', audit = 'none', integration = 'up-to-date', vendor = 'gitlab'): Files => ({
  'ADR-0011-forge-and-ci.md': `  forge:\n    vendor: ${vendor}\n    gate: ${gate}\n    audit: ${audit}\n    integration: ${integration}`,
});
const gitlabCi = { '.gitlab-ci.yml': 'test:\n  script: [true]\n' };
// Not a line may say that a setting of the forge was found.

// --- ADR-0009 on GitLab: a `curl` on PATH that prints the project, or fails when `project` is null.
// It reads the header on stdin, as curl does, and records its arguments, so a test can show the token never reaches them.
function gl09(cwd: string, project: object | null, env: Record<string, string> = {}) {
  const bin = join(cwd, '.fake-bin');
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(cwd, '.project.json'), JSON.stringify(project));
  const body = project === null ? 'echo \'{"message":"401 Unauthorized"}\'; exit 22' : `cat "${join(cwd, '.project.json')}"`;
  writeFileSync(join(bin, 'curl'), `#!/bin/sh\ncat > /dev/null\necho "$@" > "${join(cwd, '.argv')}"\n${body}\n`, { mode: 0o755 });
  return runWith(cwd, ['ADR-0009', '--branch', 'feat/x'], {
    PATH: [bin, barePath].join(':'), GITLAB_CI: 'true', GITLAB_TOKEN: 'glpat-secret', CI_API_V4_URL: 'https://gitlab.example/api/v4', CI_PROJECT_ID: '7', ...env,
  });
}
const glRepo = () => branched({ adrs: { ...branchingAdr('[feat]'), ...onGitLab() } });
const glSquash = { merge_method: 'merge', squash_option: 'always', remove_source_branch_after_merge: true };

test('ADR-0009 on GitLab: merge settings not read outside GitLab CI, nor without a token', () => {
  let r = runWith(glRepo(), ['ADR-0009', '--branch', 'feat/x'], { GITLAB_CI: '' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^ADR-0009: merge settings not read outside GitLab CI$/m);
  r = gl09(glRepo(), glSquash, { GITLAB_TOKEN: '' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /merge settings not read, GITLAB_TOKEN is not set/);
});

test('ADR-0009 on GitLab: merge settings match, token kept off the command line', () => {
  const dir = glRepo();
  const r = gl09(dir, glSquash);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /follow branching\.merge: squash and delete merged branches/);
  const argv = readFileSync(join(dir, '.argv'), 'utf8');
  assert.match(argv, /https:\/\/gitlab\.example\/api\/v4\/projects\/7/);
  assert.doesNotMatch(argv, /glpat-secret/);
});

test('ADR-0009 on GitLab: merge settings drift', () => {
  const r = gl09(glRepo(), { merge_method: 'merge', squash_option: 'default_on', remove_source_branch_after_merge: false });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /squash_option is default_on, not always, merged branches are not deleted/);
});

test('ADR-0009 on GitLab: rebase needs fast-forward merges', () => {
  const dir = branched({ adrs: { 'ADR-0009-branching.md': '  branching:\n    model: trunk-based\n    merge: rebase\n    prefixes: [feat]', ...onGitLab() } });
  const r = gl09(dir, { merge_method: 'rebase_merge', squash_option: 'never', remove_source_branch_after_merge: false });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /merge_method is rebase_merge, not ff/);
  assert.doesNotMatch(r.stderr, /not deleted/);
});

test('ADR-0009 on GitLab: settings unreadable', () => {
  let r = gl09(glRepo(), null);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /the GitLab API failed, so the merge settings cannot be read: .*401/);
  r = gl09(glRepo(), { merge_method: 'merge' });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /did not return squash_option, remove_source_branch_after_merge/);
});

const readsNoSetting = (r: { stdout: string }) => assert.doesNotMatch(r.stdout, /ruleset on|are strict|merge queue on/);

test('forge.vendor: absent reads as github', () => {
  const r = local11(integrate('up-to-date', { '.github/workflows/ci.yml': wf('  pull_request:') }));
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /forge\.gate is blocking, found \.github\/workflows\/ci\.yml/);
});

test('forge.vendor: github is the same as absent', () => {
  const r = local11(wired({ adrs: onGitLab('blocking', 'none', 'up-to-date', 'github'), files: gitlabCi }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /no tracked file matches \.github\/workflows/);
});

test('forge.vendor: an unknown, empty or list value fails', () => {
  for (const vendor of ['gitea', '', '[gitlab]']) {
    const r = local11(wired({ adrs: onGitLab('blocking', 'none', 'up-to-date', vendor), files: { '.github/workflows/ci.yml': wf('  pull_request:') } }));
    assert.notEqual(r.status, 0, vendor);
    assert.match(r.stderr, /ADR-0011: forge\.vendor is .*github.*gitlab/, vendor);
  }
});

test('forge.vendor gitlab: the gate reads .gitlab-ci.yml at the root', () => {
  for (const gate of ['blocking', 'informative']) {
    const r = local11(wired({ adrs: onGitLab(gate, 'none', 'none'), files: gitlabCi }));
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /found \.gitlab-ci\.yml/);
    readsNoSetting(r);
  }
});

// ADR-0011 on GitLab: the same curl stand-in as ADR-0009's.
function gl11(cwd: string, project: object | null, env: Record<string, string> = {}) {
  const bin = join(cwd, '.fake-bin');
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(cwd, '.project.json'), JSON.stringify(project));
  const body = project === null ? 'echo \'{"message":"401 Unauthorized"}\'; exit 22' : `cat "${join(cwd, '.project.json')}"`;
  writeFileSync(join(bin, 'curl'), `#!/bin/sh\ncat > /dev/null\n${body}\n`, { mode: 0o755 });
  return runWith(cwd, ['ADR-0011'], {
    PATH: [bin, barePath].join(':'), GITLAB_CI: 'true', GITLAB_TOKEN: 'glpat-secret', CI_API_V4_URL: 'https://gitlab.example/api/v4', CI_PROJECT_ID: '7', ...env,
  });
}

test('forge.vendor gitlab: gate blocking reads "Pipelines must succeed"', () => {
  const dir = wired({ adrs: onGitLab('blocking', 'none', 'none'), files: gitlabCi });
  let r = gl11(dir, { only_allow_merge_if_pipeline_succeeds: true });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /forge\.gate is blocking, "Pipelines must succeed" is on/);
  r = gl11(dir, { only_allow_merge_if_pipeline_succeeds: false });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /"Pipelines must succeed" is off in the project's merge checks/);
  r = gl11(dir, {});
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /ADR-0011: the GitLab API did not return only_allow_merge_if_pipeline_succeeds/);
  r = gl11(dir, null);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /ADR-0011: the GitLab API failed, so the merge checks cannot be read/);
  r = gl11(dir, {}, { GITLAB_TOKEN: '' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /ADR-0011: merge checks not read, GITLAB_TOKEN is not set/);
  r = local11(dir);
  assert.match(r.stdout, /ADR-0011: merge checks not read outside GitLab CI/);
});

test('forge.vendor gitlab: gate informative reads no setting', () => {
  const r = gl11(wired({ adrs: onGitLab('informative', 'none', 'none'), files: gitlabCi }), null);
  assert.equal(r.status, 0, r.stderr);
  assert.doesNotMatch(r.stdout, /merge checks/);
});

test('forge.vendor gitlab: no pipeline file', () => {
  for (const files of [{}, { 'sub/.gitlab-ci.yml': 'x\n' }, { '.github/workflows/ci.yml': wf('  pull_request:') }] as Files[]) {
    const r = local11(wired({ adrs: onGitLab(), files }));
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /no tracked file matches \.gitlab-ci\.yml/);
  }
});

test('forge.vendor gitlab: queue is refused', () => {
  const r = local11(wired({ adrs: onGitLab('blocking', 'none', 'queue'), files: gitlabCi }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /merge trains are not in Community Edition/);
});

test('forge.vendor gitlab: zizmor is refused and not run', () => {
  const dir = wired({ adrs: onGitLab('blocking', 'zizmor'), files: { ...gitlabCi, '.github/workflows/ci.yml': wf('  pull_request:') } });
  stub(dir, 'zizmor', '.tools');
  const r = runWith(dir, ['ADR-0011'], { PATH: onTools(dir), GITHUB_ACTIONS: '' });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /zizmor reads GitHub Actions workflows only/);
  assert.ok(!existsSync(join(dir, '.fake-zizmor.log')), 'zizmor ran');
});

test('forge.vendor gitlab: integration is not read, even in GitHub Actions', () => {
  for (const integration of ['up-to-date', 'none']) {
    const r = runWith(wired({ adrs: onGitLab('blocking', 'none', integration), files: gitlabCi }), ['ADR-0011'], { PATH: barePath, GITHUB_ACTIONS: 'true', GITHUB_REPOSITORY: 'o/r' });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /merge settings and triggers are not read on GitLab/);
    readsNoSetting(r);
  }
});

test('forge.vendor gitlab: up-to-date still requires a blocking gate', () => {
  const r = local11(wired({ adrs: onGitLab('informative'), files: gitlabCi }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /up-to-date requires forge\.gate: blocking/);
});

test('forge.vendor gitlab: the gh denies do not count', () => {
  const files = settings({ deny: ['Bash(gh pr merge:*)', 'Bash(gh pr review:*)'] });
  const r = local(wired({ adrs: { ...onGitLab(), ...reviewAdr('maintainer', '0', '[claude-code]') }, files }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /no Bash\(glab mr approve entry/);
  assert.match(r.stderr, /no Bash\(glab mr merge entry/);
  assert.match(r.stderr, /no Bash\(glab mr accept entry/);
});

test('forge.vendor gitlab: the glab denies of each host', () => {
  const hook = (command: string) => ({ type: 'command', command: `grep -q '${command}' && exit 2 || exit 0` });
  const cases: [string, Files][] = [
    ['claude-code', settings({ deny: ['Bash(glab mr merge:*)', 'Bash(glab mr accept:*)', 'Bash(glab mr approve:*)'] })],
    ['opencode', opencode([ocDeny('glab mr approve *'), ocDeny('glab mr merge *'), ocDeny('glab mr accept *')])],
    ['copilot', { '.claude/settings.json': JSON.stringify({ hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [hook('glab mr approve'), hook('glab mr merge'), hook('glab mr accept')] }] } }) }],
  ];
  for (const [host, files] of cases) {
    const dir = wired({ adrs: { ...onGitLab(), ...reviewAdr('maintainer', '0', `[${host}]`) }, files });
    // No gh on this PATH: reading GitHub's ruleset would fail.
    const r = runWith(dir, ['ADR-0022'], { PATH: barePath, GITHUB_ACTIONS: 'true', GITHUB_REPOSITORY: 'o/r' });
    assert.equal(r.status, 0, `${host}: ${r.stderr}`);
    assert.match(r.stdout, /^ADR-0022: protected branches are not read on GitLab$/m);
    readsNoSetting(r);
  }
});

test('forge.vendor gitlab: a deny on merge alone leaves its alias open', () => {
  const hook = (command: string) => ({ type: 'command', command: `grep -q '${command}' && exit 2 || exit 0` });
  const cases: [string, Files][] = [
    ['claude-code', settings({ deny: ['Bash(glab mr merge:*)', 'Bash(glab mr approve:*)'] })],
    ['opencode', opencode([ocDeny('glab mr approve *'), ocDeny('glab mr merge *')])],
    ['copilot', { '.claude/settings.json': JSON.stringify({ hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [hook('glab mr approve'), hook('glab mr merge')] }] } }) }],
  ];
  for (const [host, files] of cases) {
    const r = local(wired({ adrs: { ...onGitLab(), ...reviewAdr('maintainer', '0', `[${host}]`) }, files }));
    assert.notEqual(r.status, 0, host);
    assert.match(r.stderr, /glab mr accept/, host);
  }
});

test('forge.vendor gitlab: peer needs only the approve deny', () => {
  const r = local(wired({ adrs: { ...onGitLab(), ...reviewAdr('peer', '1', '[claude-code]') }, files: settings({ deny: ['Bash(glab mr approve:*)'] }) }));
  assert.equal(r.status, 0, r.stderr);
});

test('forge.vendor gitlab: a row that reads only .github/ is not measured', () => {
  const cases: [string, Files, string][] = [
    ['ADR-0024', { 'ADR-0024-code-scanning.md': '  code_scanning:\n    tool: semgrep\n    fail_on: high' }, 'code_scanning.tool is semgrep'],
    ['ADR-0024', { 'ADR-0024-code-scanning.md': '  code_scanning:\n    tool: codeql\n    fail_on: high' }, 'code_scanning.tool is codeql'],
    ['ADR-0021', { 'ADR-0021-build-provenance.md': '  supply_chain:\n    build_level: 2' }, 'supply_chain.build_level is 2'],
    ['ADR-0018', deps('dependabot', 'patch'), 'dependencies.updater is dependabot'],
    ['ADR-0018', deps('dependabot', 'patch'), 'dependencies.automerge is patch'],
    ['ADR-0012', delivery('release-please', 'none', 'none'), 'delivery.release_tool is release-please'],
  ];
  for (const [number, adrs, what] of cases) {
    const r = run(wired({ adrs: { ...onGitLab(), ...adrs } }), number);
    assert.equal(r.status, 0, `${what}: ${r.stderr}`);
    assert.ok(r.stdout.includes(`${number}: ${what}, not measured on GitLab, not checked`), r.stdout);
  }
});

test('forge.vendor gitlab: a row that holds on any forge still fails', () => {
  for (const [number, adrs] of [['ADR-0018', deps('renovate', 'none')], ['ADR-0012', delivery('none', 'container', 'none')]] as [string, Files][]) {
    const r = run(wired({ adrs: { ...onGitLab(), ...adrs } }), number);
    assert.notEqual(r.status, 0, number);
  }
});

test('forge.vendor: read only from an accepted ADR-0011', () => {
  for (const status of ['rejected', 'proposed']) {
    const files = { 'docs/adr/trivoallan/ADR-0011-forge-and-ci.md': adrText('ADR-0011', status, status === 'rejected' ? '' : '  forge:\n    vendor: gitlab') };
    const dir = wired({ adrs: reviewAdr('maintainer', '0', '[]'), files });
    const r = runWith(dir, ['ADR-0022'], { GITHUB_ACTIONS: '', GITLAB_CI: 'true' });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /^ADR-0022: ruleset not read outside GitHub Actions$/m, status);
    assert.notEqual(run(wired({ adrs: deps('dependabot'), files }), 'ADR-0018').status, 0, status);
  }
});

test('forge.vendor: the shipped schema', () => {
  // Without the key, whatever this repository rules.
  const full = own('ADR-0011-forge-and-ci.md').replace(/^    vendor: .*\n/m, '');
  const check = (text: string) => runWith(wired({ adrs: {}, files: { ...adr1, 'docs/adr/trivoallan/ADR-0011-forge-and-ci.md': text } }), ['ADR-0001'], { PATH: barePath });
  const withVendor = (v: string) => full.replace(/^  forge:$/m, `  forge:\n    vendor: ${v}`);
  assert.match(withVendor('gitlab'), /vendor: gitlab/);
  for (const text of [full, withVendor('github'), withVendor('gitlab')]) assert.equal(check(text).status, 0, check(text).stdout);
  const bad = check(withVendor('gitea'));
  assert.notEqual(bad.status, 0);
  assert.match(bad.stdout + bad.stderr, /forge\.vendor/);
});

// --- ADR-0001 rule 10: one value, or one per path, for five keys

// A shipped convention, ruled: `traits` takes the place of its traits block.
const ruledCopy = (name: string, traits: string) => readFileSync(join(here, '..', 'adr', name), 'utf8')
  .replace('status: proposed', 'status: accepted').replace(/^date:$/m, 'date: 2027-01-02')
  .replace(/^traits:\n(?: .*\n)*/m, `traits:\n${traits}\n`)
  .replace(/^Everything below disappears[\s\S]*?(?=^## Consequences)/m, '');
const parts = { 'backend/main.py': 'x\n', 'frontend/app.ts': 'x\n' };
// [file, traits above the key, the key, two values it allows]
const byPath: [string, string, string, string, string][] = [
  ['ADR-0003-architecture.md', '  architecture:\n', 'pattern', 'hexagonal', 'layered'],
  ['ADR-0004-languages.md', '  languages:\n    main:\n  ', 'name', 'Python', 'TypeScript'],
  ['ADR-0005-validation.md', '  validation:\n    data_files: none\n', 'boundary', 'pydantic', 'zod'],
  ['ADR-0007-tests.md', '  tests:\n', 'coverage_target', '90', 'none'],
  ['ADR-0012-delivery.md', '  delivery:\n    environments: []\n    release_tool: none\n    release_notes: none\n    registry: none\n', 'target', 'container', 'none'],
];
const check1 = (name: string, traits: string, files: Files = parts) =>
  runWith(wired({ adrs: {}, files: { ...adr1, ...files, [`docs/adr/trivoallan/${name}`]: ruledCopy(name, traits) } }), ['ADR-0001'], { PATH: barePath });
const pattern3 = (value: string, files?: Files) => check1('ADR-0003-architecture.md', `  architecture:\n    pattern:${value}`, files);

test('ADR-0001: each key that takes one value per path', () => {
  for (const [name, above, key, a, b] of byPath) {
    for (const value of [` ${a}`, `\n        backend/: ${a}\n        frontend/: ${b}`, `\n        backend/: ${a}\n        default: ${b}`]) {
      const r = check1(name, `${above}    ${key}:${value}`);
      assert.equal(r.status, 0, `${name}${value}\n${r.stdout}${r.stderr}`);
    }
    const empty = check1(name, `${above}    ${key}:`);
    assert.notEqual(empty.status, 0, name);
    assert.match(empty.stderr, new RegExp(`${name.slice(0, 8)}: \\S+\\.${key} is not set in `));
  }
});

test('ADR-0001: a value or a path at fault is named', () => {
  for (const [value, message] of [
    [' ports', /ADR-0003: architecture\.pattern has an unknown value: ports/],
    [' [hexagonal, layered]', /ADR-0003: architecture\.pattern is not one value/],
    ['\n      backend/: ports', /architecture\.pattern, backend\/, has an unknown value: ports/],
    ['\n      backend/:', /architecture\.pattern, backend\/, is not set/],
    ['\n      backend/: { a: b }', /architecture\.pattern, backend\/, is not one value/],
    ['\n      gone/: layered', /architecture\.pattern, gone\/, holds no tracked file/],
    ['\n      default: layered', /architecture\.pattern names no path/],
    [' {}', /architecture\.pattern names no path/],
    ...['backend', './backend/', '/backend/', 'frontend/../backend/', '"**/"', '/'].map((p) => [`\n      ${p}: layered`, /is not a directory written from/]),
  ] as [string, RegExp][]) {
    const r = pattern3(value);
    assert.notEqual(r.status, 0, value);
    assert.match(r.stderr, message);
  }
});

test('ADR-0001: a map under another key is still refused', () => {
  const r = check1('ADR-0005-validation.md', '  validation:\n    boundary: zod\n    data_files:\n      backend/: json-schema');
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /validation\.data_files/);
});

test('ADR-0001: a superseded copy may name a directory that is gone', () => {
  const traits = (value: string) => `  architecture:\n    pattern:${value}`;
  const local = `---\nadr: ADR-0009\nstatus: accepted\nsupersedes: [trivoallan/ADR-0003]\ntraits:\n${traits(' microkernel')}\n---\n# X\n`;
  const r = pattern3('\n      gone/: layered', { ...parts, 'docs/adr/local/ADR-0009-x.md': local });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('wiring: delivery.target per path', () => {
  const target = (map: string, files: Files) => run(wired({ adrs: delivery('none', map, 'none'), files }), 'ADR-0012');
  const map = '\n      backend/: container\n      frontend/: platform';
  const ok = target(map, { ...parts, 'backend/Dockerfile': 'FROM x\n' });
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /delivery\.target, backend\/, is container, found backend\/Dockerfile/);
  assert.match(ok.stdout, /delivery\.target, frontend\/, is platform, nothing to check/);
  for (const files of [parts, { ...parts, Dockerfile: 'FROM x\n' }] as Files[]) {
    const r = target(map, files);
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /delivery\.target, backend\/, is container, but no tracked file matches/);
  }
  // The longest path holds a file, and `default` only what no path does.
  const nested = { ...parts, 'backend/web/Dockerfile': 'FROM x\n' };
  assert.notEqual(target('\n      backend/: container\n      backend/web/: platform', nested).status, 0);
  assert.notEqual(target('\n      backend/: platform\n      default: container', nested).status, 0);
  assert.equal(target('\n      backend/: platform\n      default: container', { ...nested, Dockerfile: 'FROM x\n' }).status, 0);
  assert.match(target('\n      backend/:', parts).stderr, /delivery\.target, backend\/, is not set/);
});

test('tracking.tool: the shipped schema accepts gitlab-issues', () => {
  const text = own('ADR-0014-work-tracking.md').replace('tool: github-issues', 'tool: gitlab-issues').replace(/project: .*/, 'project: group/subgroup/project');
  assert.match(text, /tool: gitlab-issues/);
  const r = runWith(wired({ adrs: {}, files: { ...adr1, 'docs/adr/trivoallan/ADR-0014-work-tracking.md': text } }), ['ADR-0001'], { PATH: barePath });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

for (const key of ['signals', 'labels']) {
  test(`tracking.${key}: the shipped schema accepts entries and [], and refuses an empty key`, () => {
    const schema = (entries: string) => {
      const text = own('ADR-0014-work-tracking.md').replace(/^(    project: .*)$/m, `$1\n    ${key}:${entries}`);
      assert.match(text, new RegExp(`^    ${key}:`, 'm'));
      return runWith(wired({ adrs: {}, files: { ...adr1, 'docs/adr/trivoallan/ADR-0014-work-tracking.md': text } }), ['ADR-0001'], { PATH: barePath });
    };
    for (const entries of [' []', '\n      - name: ontrack\n        means: A ruling']) {
      const r = schema(entries);
      assert.equal(r.status, 0, r.stdout + r.stderr);
    }
    const empty = schema('');
    assert.notEqual(empty.status, 0);
    assert.match(empty.stdout + empty.stderr, new RegExp(`tracking\\.${key}`));
  });
}

// ADR-0028: the glossary row, the generated styles in sync, .vale.ini, Vale in CI.
const budgets = (adr = 'none', change = 'none', pr = 'none', docs = 'none') =>
  `\n    reading_time:\n      adr: ${adr}\n      change: ${change}\n      docs: ${docs}\n      pull_request: ${pr}`;
const sentences = (english = 'none', french = 'none') =>
  `\n    sentence_length:\n      english: ${english}\n      french: ${french}`;
const writing = (glossary = 'docs/glossary.md', reading = budgets(), sentence = sentences()) =>
  ({ 'ADR-0028-writing.md': `  writing:\n    glossary: ${glossary}\n    loanwords: keep${reading}${sentence}` });
const french = (key = 'default') => ({ 'ADR-0002-localization.md': `  localization:\n    language:\n      ${key}: french` });
const GLOSSARY = '| english | french | avoid french | definition |\n| --- | --- | --- | --- |\n| merge request | merge request | requête de fusion | |\n';
const INI = (style = 'GlossaryFrench') => `StylesPath = .vale/styles\nMinAlertLevel = error\n\n[*.{md,mdx}]\nBasedOnStyles = ${style}\n`;
const vale = (glossary = GLOSSARY): Record<string, string> => ({
  'docs/glossary.md': glossary,
  ...Object.fromEntries(renderFiles(parseGlossary(glossary), 'docs/glossary.md')),
  '.vale.ini': INI(),
  '.github/workflows/docs.yml': 'jobs:\n  vale:\n    steps:\n      - uses: vale-cli/vale-action@abc # v3\n        with:\n          fail_on_error: true\n',
});
const FR_AVOID = '.vale/styles/GlossaryFrench/Avoid.yml';

test('ADR-0028: ruled and wired', () => {
  const r = run(wired({ adrs: { ...writing(), ...french() }, files: vale() }), 'ADR-0028');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /writing\.glossary is docs\/glossary\.md, found docs\/glossary\.md/);
  assert.match(r.stdout, /writing\.loanwords is keep, nothing to check/);
  assert.match(r.stdout, /ADR-0028: the styles under \.vale\/styles\/ match docs\/glossary\.md/);
  assert.match(r.stdout, /ADR-0028: \.github\/workflows\/docs\.yml runs Vale/);
  assert.match(r.stdout, /commit messages and pull request bodies are not checked/);
});

test('ADR-0028: rule out of date', () => {
  const files = { ...vale(), 'docs/glossary.md': `${GLOSSARY}| fork | fork | bifurcation | |\n` };
  const r = run(wired({ adrs: { ...writing(), ...french() }, files }), 'ADR-0028');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /GlossaryFrench\/Avoid\.yml differs from docs\/glossary\.md: run `npx --no-install ontrack-engineering-glossary docs\/glossary\.md`/);
});

test('ADR-0028: rule not tracked', () => {
  const { [FR_AVOID]: _, ...files } = vale();
  const r = run(wired({ adrs: { ...writing(), ...french() }, files }), 'ADR-0028');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /\.vale\/styles\/GlossaryFrench\/Avoid\.yml is not tracked/);
});

test('ADR-0028: stale style', () => {
  const files = { ...vale(), '.vale/styles/GlossaryGerman/Avoid.yml': 'swap: {}\n' };
  const r = run(wired({ adrs: { ...writing(), ...french() }, files }), 'ADR-0028');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /\.vale\/styles\/GlossaryGerman\/Avoid\.yml is not generated from docs\/glossary\.md: delete it/);
});

test('ADR-0028: an English glossary with nothing to avoid', () => {
  const english = '| english | definition |\n| --- | --- |\n| gate | a required check |\n';
  const files = { ...vale(english), '.vale.ini': 'StylesPath = .vale/styles\nMinAlertLevel = error\n' };
  assert.equal(Object.keys(files).filter((f) => f.startsWith('.vale/styles/')).length, 0);
  const ruled = run(wired({ adrs: { ...writing(), 'ADR-0002-localization.md': '  localization:\n    language:\n      default: english' }, files }), 'ADR-0028');
  assert.equal(ruled.status, 0, ruled.stderr);
  assert.match(ruled.stdout, /no form to avoid in english, so GlossaryEnglish has nothing to check/);
  const unruled = run(wired({ adrs: writing(), files }), 'ADR-0028');
  assert.equal(unruled.status, 0, unruled.stderr);
  assert.match(unruled.stdout, /no form to avoid in any language/);
});

test('ADR-0028: .vale.ini names another language', () => {
  const r = run(wired({ adrs: { ...writing(), ...french('documentation') }, files: { ...vale(), '.vale.ini': INI('GlossaryEnglish') } }), 'ADR-0028');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /\.vale\.ini does not name GlossaryFrench/);
});

test('ADR-0028: documentation language with no column', () => {
  const adrs = { ...writing(), 'ADR-0002-localization.md': '  localization:\n    language:\n      default: german' };
  const r = run(wired({ adrs, files: vale() }), 'ADR-0028');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /the glossary has no `german` column/);
});

test('ADR-0028: ADR-0002 not ruled', () => {
  const proposed = { 'docs/adr/trivoallan/ADR-0002-localization.md': '---\nadr: ADR-0002\nstatus: proposed\ntraits:\n  localization:\n    language:\n      default:\n---\n' };
  const ok = run(wired({ adrs: writing(), files: { ...vale(), ...proposed } }), 'ADR-0028');
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /ADR-0002 is proposed, not accepted, so \.vale\.ini only has to name a Glossary style/);
  const none = run(wired({ adrs: writing(), files: { ...vale(), '.vale.ini': INI('Vale') } }), 'ADR-0028');
  assert.notEqual(none.status, 0);
  assert.match(none.stdout, /no .*ADR-0002 in this repository/);
  assert.match(none.stderr, /\.vale\.ini names no Glossary style the generator writes/);
});

test('ADR-0028: plain avoid column', () => {
  const glossary = '| english | french | avoid |\n| --- | --- | --- |\n| gate | gate | porte |\n';
  const r = run(wired({ adrs: { ...writing(), ...french() }, files: { ...vale(), 'docs/glossary.md': glossary } }), 'ADR-0028');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /docs\/glossary\.md: line 1: the `avoid` column must name its language, as in `avoid french`/);
});

test('ADR-0028: Vale not in CI, or not failing', () => {
  const { '.github/workflows/docs.yml': _, ...files } = vale();
  const none = run(wired({ adrs: writing(), files }), 'ADR-0028');
  assert.notEqual(none.status, 0);
  assert.match(none.stderr, /no workflow runs Vale so that it fails/);
  const soft = run(wired({ adrs: writing(), files: { ...files, '.github/workflows/docs.yml': 'steps:\n  - uses: vale-cli/vale-action@abc\n' } }), 'ADR-0028');
  assert.notEqual(soft.status, 0);
  const cli = run(wired({ adrs: writing(), files: { ...files, '.github/workflows/docs.yml': 'steps:\n  - run: vale docs/\n' } }), 'ADR-0028');
  assert.equal(cli.status, 0, cli.stderr);
});

// ADR-0031: CI runs a task, and the task runs Vale.
test('ADR-0028: Vale through a task runner', () => {
  const { '.github/workflows/docs.yml': _, ...files } = vale();
  const step = (cmd: string) => ({ ...files, '.github/workflows/ci.yml': `steps:\n  - run: ${cmd}\n` });
  const mise = '[tasks.test]\nrun = "npm test"\n\n[tasks.lint]\ndescription = "Vale"\nrun = "vale $(git ls-files \'*.md\')"\n\n[tasks."check:docs"]\nrun = [\n  "true",\n  "vale docs/",\n]\n';
  let r = run(wired({ adrs: writing(), files: { ...step('mise run lint'), 'mise.toml': mise } }), 'ADR-0028');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /\.github\/workflows\/ci\.yml runs Vale/);
  r = run(wired({ adrs: writing(), files: { ...step('mise run check:docs'), 'mise.toml': mise } }), 'ADR-0028');
  assert.equal(r.status, 0, r.stderr);
  r = run(wired({ adrs: writing(), files: { ...step('mise run test'), 'mise.toml': mise } }), 'ADR-0028');
  assert.match(r.stderr, /no workflow runs Vale so that it fails/);
  r = run(wired({ adrs: writing(), files: step('mise run lint') }), 'ADR-0028');
  assert.match(r.stderr, /no workflow runs Vale so that it fails/);
  r = run(wired({ adrs: writing(), files: { ...step('npm run lint'), 'package.json': '{"scripts":{"lint":"vale docs/"}}\n' } }), 'ADR-0028');
  assert.equal(r.status, 0, r.stderr);
  r = run(wired({ adrs: writing(), files: { ...step('npm run lint'), 'package.json': '{"scripts":{"lint":"eslint ."}}\n' } }), 'ADR-0028');
  assert.match(r.stderr, /no workflow runs Vale so that it fails/);
  r = run(wired({ adrs: writing(), files: step('npm run lint') }), 'ADR-0028');
  assert.match(r.stderr, /no workflow runs Vale so that it fails/);
});

test('ADR-0028: GitLab looks in .gitlab-ci.yml', () => {
  const { '.github/workflows/docs.yml': _, ...files } = vale();
  const adrs = { ...writing(), 'ADR-0011-forge-and-ci.md': '  forge:\n    vendor: gitlab' };
  const r = run(wired({ adrs, files: { ...files, '.gitlab-ci.yml': 'vale:\n  script:\n    - vale docs/\n' } }), 'ADR-0028');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /\.gitlab-ci\.yml runs Vale/);
});

test('ADR-0028: contradictory glossary', () => {
  const glossary = '| english | french | avoid french |\n| --- | --- | --- |\n| gate | gate | |\n| door | porte | gate |\n';
  const r = run(wired({ adrs: writing(), files: { ...vale(), 'docs/glossary.md': glossary } }), 'ADR-0028');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /docs\/glossary\.md: line 4: `gate` is listed under avoid french, but line 3 uses it in french/);
});

test('ADR-0028: same form, two languages', () => {
  const glossary = '| english | french | avoid french |\n| --- | --- | --- |\n| library | bibliothèque | |\n| bookshop | librairie | library |\n';
  const r = run(wired({ adrs: { ...writing(), ...french() }, files: vale(glossary) }), 'ADR-0028');
  assert.equal(r.status, 0, r.stderr);
});

test('ADR-0028: no glossary', () => {
  const r = run(wired({ adrs: writing('none') }), 'ADR-0028');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /writing\.glossary is none, nothing to check/);
});

test('ADR-0028: several faults in one run', () => {
  const { '.vale.ini': _, ...files } = vale();
  const r = run(wired({ adrs: writing(), files: { ...files, 'docs/glossary.md': `${GLOSSARY}| fork | fork | bifurcation | |\n` } }), 'ADR-0028');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /differs from docs\/glossary\.md/);
  assert.match(r.stderr, /\.vale\.ini is not tracked/);
});

// ADR-0028 writing.reading_time: the script rules, their .vale.ini sections, warnings shown.
const READING_INI = `${INI().replace('MinAlertLevel = error', 'MinAlertLevel = warning')}\n[docs/adr/local/*.md]\nReadingTime.Adr = YES\n`;
const reading = (minutes = 3): Record<string, string> =>
  ({ ...vale(), '.vale.ini': READING_INI, '.vale/styles/ReadingTime/Adr.yml': readingRule(minutes) });

test('ADR-0028: reading budget wired', () => {
  const r = run(wired({ adrs: { ...writing('docs/glossary.md', budgets('3')), ...french() }, files: reading() }), 'ADR-0028');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /ReadingTime\/Adr\.yml matches writing\.reading_time\.adr: 3/);
  assert.match(r.stdout, /writing\.reading_time\.pull_request is none/);
});

test('ADR-0028: reading rule missing, then out of date', () => {
  const { '.vale/styles/ReadingTime/Adr.yml': _, ...files } = reading();
  const missing = run(wired({ adrs: { ...writing('docs/glossary.md', budgets('3')), ...french() }, files }), 'ADR-0028');
  assert.notEqual(missing.status, 0);
  assert.match(missing.stderr, /ReadingTime\/Adr\.yml is not tracked for writing\.reading_time\.adr: 3; write it as:\nextends: script/);
  const stale = run(wired({ adrs: { ...writing('docs/glossary.md', budgets('4')), ...french() }, files: reading(3) }), 'ADR-0028');
  assert.notEqual(stale.status, 0);
  assert.match(stale.stderr, /does not match writing\.reading_time\.adr: 4[\s\S]*if words > 800 \{/);
});

test('ADR-0028: reading warnings hidden, or no section', () => {
  const hidden = run(wired({ adrs: { ...writing('docs/glossary.md', budgets('3')), ...french() }, files: { ...reading(), '.vale.ini': READING_INI.replace('MinAlertLevel = warning', 'MinAlertLevel = error') } }), 'ADR-0028');
  assert.notEqual(hidden.status, 0);
  assert.match(hidden.stderr, /set MinAlertLevel = warning/);
  const nosection = run(wired({ adrs: { ...writing('docs/glossary.md', budgets('3')), ...french() }, files: { ...reading(), '.vale.ini': INI().replace('MinAlertLevel = error', 'MinAlertLevel = warning') } }), 'ADR-0028');
  assert.notEqual(nosection.status, 0);
  assert.match(nosection.stderr, /no \[docs\/adr\/local\/\*\.md\] section enabling the rule; add:\n\[docs\/adr\/local\/\*\.md\]\nReadingTime\.Adr = YES/);
});

test('ADR-0028: change budget without OpenSpec', () => {
  const adrs = { ...writing('none', budgets('none', '2')), 'ADR-0016-changes.md': '  changes:\n    framework: none' };
  const r = run(wired({ adrs }), 'ADR-0028');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /change has no files to check/);
});

test('ADR-0028: change budget with OpenSpec', () => {
  const adrs = { ...writing('none', budgets('none', '2')), 'ADR-0016-changes.md': '  changes:\n    framework: openspec' };
  const ini = 'MinAlertLevel = warning\n[openspec/changes/*/{proposal,design,tasks}.md]\nReadingTime.Change = YES\n\n[openspec/changes/archive/**/*.md]\nReadingTime.Change = NO\n';
  const files = { '.vale.ini': ini, '.vale/styles/ReadingTime/Change.yml': readingRule(2) };
  const r = run(wired({ adrs, files }), 'ADR-0028');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /ReadingTime\/Change\.yml matches writing\.reading_time\.change: 2/);
  const open = run(wired({ adrs, files: { ...files, '.vale.ini': ini.replace(/\n\[openspec\/changes\/archive[\s\S]*$/, '') } }), 'ADR-0028');
  assert.notEqual(open.status, 0);
  assert.match(open.stderr, /no \[openspec\/changes\/archive\/\*\*\/\*\.md\] section keeping the archive out of writing\.reading_time\.change; add it after \[openspec\/changes\/\*\/\{proposal,design,tasks\}\.md\]:\n\[openspec\/changes\/archive\/\*\*\/\*\.md\]\nReadingTime\.Change = NO/);
});

test('ADR-0028: docs budget wired, ADRs left out', () => {
  const adrs = { ...writing('none', budgets('none', 'none', 'none', '5')), 'ADR-0008-documentation.md': '  docs:\n    tool: none\n    root: docs/\n    audience: public' };
  const ini = 'MinAlertLevel = warning\n[docs/**/*.md]\nReadingTime.Docs = YES\n\n[docs/adr/*/*.md]\nReadingTime.Docs = NO\n';
  const files = { '.vale.ini': ini, '.vale/styles/ReadingTime/Docs.yml': readingRule(5) };
  const r = run(wired({ adrs, files }), 'ADR-0028');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /ReadingTime\/Docs\.yml matches writing\.reading_time\.docs: 5/);
  const open = run(wired({ adrs, files: { ...files, '.vale.ini': ini.replace(/\n\[docs\/adr[\s\S]*$/, '') } }), 'ADR-0028');
  assert.notEqual(open.status, 0);
  assert.match(open.stderr, /no \[docs\/adr\/\*\/\*\.md\] section keeping the ADRs out of writing\.reading_time\.docs; add it after \[docs\/\*\*\/\*\.\{md,mdx\}\]:\n\[docs\/adr\/\*\/\*\.md\]\nReadingTime\.Docs = NO/);
});

test('ADR-0028: docs budget with MDX pages', () => {
  const adrs = { ...writing('none', budgets('none', 'none', 'none', '5')), 'ADR-0008-documentation.md': '  docs:\n    tool: starlight\n    root: docs/\n    audience: public' };
  const ini = 'MinAlertLevel = warning\n[docs/**/*.md]\nReadingTime.Docs = YES\n\n[docs/adr/*/*.md]\nReadingTime.Docs = NO\n';
  const files = { '.vale.ini': ini, '.vale/styles/ReadingTime/Docs.yml': readingRule(5), 'docs/tutorial.mdx': '# Tutorial\n' };
  const old = run(wired({ adrs, files }), 'ADR-0028');
  assert.notEqual(old.status, 0);
  assert.match(old.stderr, /no \[docs\/\*\*\/\*\.\{md,mdx\}\] section enabling the rule; add:\n\[docs\/\*\*\/\*\.\{md,mdx\}\]\nReadingTime\.Docs = YES/);
  const r = run(wired({ adrs, files: { ...files, '.vale.ini': ini.replace('[docs/**/*.md]', '[docs/**/*.{md,mdx}]') } }), 'ADR-0028');
  assert.equal(r.status, 0, r.stderr);
});

test('ADR-0028: docs budget outside docs/, or no root', () => {
  const site = { ...writing('none', budgets('none', 'none', 'none', '5')), 'ADR-0008-documentation.md': '  docs:\n    tool: none\n    root: site/\n    audience: public' };
  const files = { '.vale.ini': 'MinAlertLevel = warning\n[site/**/*.md]\nReadingTime.Docs = YES\n', '.vale/styles/ReadingTime/Docs.yml': readingRule(5) };
  const r = run(wired({ adrs: site, files }), 'ADR-0028');
  assert.equal(r.status, 0, r.stderr);
  const none = run(wired({ adrs: writing('none', budgets('none', 'none', 'none', '5')) }), 'ADR-0028');
  assert.equal(none.status, 0, none.stderr);
  assert.match(none.stdout, /rules no docs\.root, so docs has no files to check/);
});

test('ADR-0028: reading budget empty, absent or invalid', () => {
  const empty = run(wired({ adrs: writing('none', budgets('')) }), 'ADR-0028');
  assert.notEqual(empty.status, 0);
  assert.match(empty.stderr, /writing\.reading_time\.adr is not set/);
  const moved = run(wired({ adrs: writing('none', '') }), 'ADR-0028');
  assert.equal(moved.status, 0, moved.stdout + moved.stderr);
  assert.match(moved.stdout, /writing\.reading_time is not in .*: the reading budgets are ADR-0029's since revision 7/);
  const absent = run(wired({ adrs: writing('none', '\n    reading_time:\n      adr: none') }), 'ADR-0028');
  assert.notEqual(absent.status, 0);
  assert.match(absent.stderr, /writing\.reading_time\.pull_request is not set/);
  const bad = run(wired({ adrs: writing('none', budgets('0')) }), 'ADR-0028');
  assert.notEqual(bad.status, 0);
  assert.match(bad.stderr, /writing\.reading_time\.adr is not a positive whole number or none: 0/);
});

test('ADR-0028: no glossary, a budget', () => {
  const r = run(wired({ adrs: writing('none', budgets('3')) }), 'ADR-0028');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /ReadingTime\/Adr\.yml is not tracked/);
});

test('ADR-0028: glossary not tracked', () => {
  const { 'docs/glossary.md': _, ...files } = vale();
  const r = run(wired({ adrs: writing(), files }), 'ADR-0028');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /writing\.glossary is docs\/glossary\.md, but no tracked file matches docs\/glossary\.md/);
});

// --- A GH_TOKEN that cannot see the repository: the checks that read forge settings name the token to pass.
function blind(cwd: string, args: string[], stderr: string) {
  const bin = join(cwd, '.fake-bin');
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(bin, 'gh'), `#!/bin/sh\necho "${stderr}" >&2; exit 1\n`, { mode: 0o755 });
  return runWith(cwd, args, { PATH: [bin, barePath].join(':'), GITHUB_ACTIONS: 'true', GITHUB_REPOSITORY: 'o/r' });
}
const unresolved = "gh: Could not resolve to a Repository with the name 'o/r'.";
const tokenHint = (number: string) => new RegExp(`${number}: GH_TOKEN cannot read o/r\\. Give this step GH_TOKEN: \\$\\{\\{ github\\.token \\}\\}; a GitHub App token needs this repository in its installation\\.`);

test('ADR-0009: a token that cannot see the repository is named', () => {
  const r = blind(branched({ adrs: branchingAdr('[feat]') }), ['ADR-0009', '--branch', 'feat/x'], unresolved);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, tokenHint('ADR-0009'));
  assert.doesNotMatch(r.stderr, /Could not resolve/);
});

test('ADR-0018: a token that cannot see the repository is named', () => {
  const r = blind(automerged(), ['ADR-0018'], unresolved);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, tokenHint('ADR-0018'));
});

test('ADR-0022: a token that cannot see the repository is named', () => {
  const r = blind(wired({ adrs: reviewAdr('peer', '1', '[]') }), ['ADR-0022'], 'gh: Not Found (HTTP 404)');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, tokenHint('ADR-0022'));
});

test('ruleset: a 404 on the rules, not the repository, keeps the API error', () => {
  const dir = wired({ adrs: reviewAdr('peer', '1', '[]') });
  const bin = join(dir, '.fake-bin');
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(bin, 'gh'), '#!/bin/sh\ncase "$2" in */rules/branches/*) echo "gh: Not Found (HTTP 404)" >&2; exit 1;; *) echo main;; esac\n', { mode: 0o755 });
  const r = runWith(dir, ['ADR-0022'], { PATH: [bin, barePath].join(':'), GITHUB_ACTIONS: 'true', GITHUB_REPOSITORY: 'o/r' });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /gh api repos\/o\/r\/rules\/branches\/main failed: gh: Not Found \(HTTP 404\)/);
  assert.doesNotMatch(r.stderr, /GH_TOKEN cannot read/);
});

// --- ADR-0019 rule 2: Grype runs on pull requests and on a schedule, and scans the development dependencies.
const vulnAdr = (scanner = 'grype'): Files => ({ 'ADR-0019-vulnerabilities.md': `  vulnerabilities:\n    sbom: cyclonedx\n    scanner: ${scanner}\n    fail_on: critical` });
const grypeFlow = (on: string, env = "        env:\n          SYFT_JAVASCRIPT_INCLUDE_DEV_DEPENDENCIES: 'true'\n") =>
  `on:\n${on}jobs:\n  scan:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: anchore/sbom-action@abc # v0\n${env}        with:\n          output-file: sbom.cdx.json\n      - uses: anchore/scan-action@abc # v0\n        with:\n          sbom: sbom.cdx.json\n`;
const bothTriggers = "  pull_request:\n  schedule:\n    - cron: '0 6 * * 1'\n";

test('ADR-0019: Grype on pull requests and a schedule, with the development dependencies', () => {
  const r = run(wired({ adrs: vulnAdr(), files: { '.github/workflows/vulnerabilities.yml': grypeFlow(bothTriggers) } }), 'ADR-0019');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /vulnerabilities\.yml runs Grype on pull_request/);
  assert.match(r.stdout, /vulnerabilities\.yml runs Grype on schedule/);
  assert.match(r.stdout, /every workflow that runs Grype sets SYFT_JAVASCRIPT_INCLUDE_DEV_DEPENDENCIES/);
});

test('ADR-0019: development dependencies left out', () => {
  const r = run(wired({ adrs: vulnAdr(), files: { '.github/workflows/vulnerabilities.yml': grypeFlow(bothTriggers, '') } }), 'ADR-0019');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /vulnerabilities\.yml scans no development dependencies: Syft leaves them out of a lockfile by default; set SYFT_JAVASCRIPT_INCLUDE_DEV_DEPENDENCIES/);
});

test('ADR-0019: a Syft configuration includes the development dependencies', () => {
  const r = run(wired({ adrs: vulnAdr(), files: {
    '.github/workflows/vulnerabilities.yml': grypeFlow(bothTriggers, ''),
    '.syft.yaml': 'javascript:\n  search-remote-licenses: false\n  include-dev-dependencies: true\n',
  } }), 'ADR-0019');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /\.syft\.yaml includes the development dependencies/);
});

test('ADR-0019: grype on the command line, with the variable before syft', () => {
  const flow = `on: [pull_request, schedule]\njobs:\n  scan:\n    runs-on: ubuntu-latest\n    steps:\n      - run: SYFT_JAVASCRIPT_INCLUDE_DEV_DEPENDENCIES=true syft . -o cyclonedx-json=sbom.cdx.json\n      - run: grype sbom:./sbom.cdx.json --fail-on critical --only-fixed\n`;
  const r = run(wired({ adrs: vulnAdr(), files: { '.github/workflows/scan.yml': flow } }), 'ADR-0019');
  assert.equal(r.status, 0, r.stderr);
});

test('ADR-0019: Grype in a comment scans nothing', () => {
  const flow = "on: [pull_request, schedule]\nenv: { SYFT_JAVASCRIPT_INCLUDE_DEV_DEPENDENCIES: 'true' }\njobs:\n  scan:\n    steps:\n      # anchore/scan-action@v1 was here\n      - run: echo grype\n";
  const r = run(wired({ adrs: vulnAdr(), files: { '.github/workflows/scan.yml': flow } }), 'ADR-0019');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no workflow runs Grype/);
});

test('ADR-0019: no schedule, and no workflow at all', () => {
  let r = run(wired({ adrs: vulnAdr(), files: { '.github/workflows/vulnerabilities.yml': grypeFlow('  pull_request:\n') } }), 'ADR-0019');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /no workflow that runs Grype is triggered by schedule/);
  assert.doesNotMatch(r.stderr, /triggered by pull_request/);
  r = run(wired({ adrs: vulnAdr(), files: { '.github/workflows/ci.yml': pinned } }), 'ADR-0019');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /no workflow runs Grype/);
});

test('ADR-0019: another scanner, GitLab, and no scanner ruled', () => {
  let r = run(wired({ adrs: vulnAdr('trivy') }), 'ADR-0019');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /vulnerabilities\.scanner is trivy, nothing to check/);
  r = run(wired({ adrs: { ...vulnAdr(), 'ADR-0011-forge-and-ci.md': '  forge:\n    vendor: gitlab' } }), 'ADR-0019');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /not read on GitLab/);
  r = run(wired({ adrs: { 'ADR-0019-vulnerabilities.md': '  vulnerabilities:\n    sbom: none' } }), 'ADR-0019');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /vulnerabilities\.scanner is not set/);
});

// ADR-0028 writing.reading_time.track: a track's ADRs, Context and Decision only; empty takes `adr`.
const trackPkg = { 'package.json': JSON.stringify({ name: 't', ontrack: { adr: 'adr', namespace: 't' } }) };
const trackIni = `${READING_INI}\n[adr/*.md]\nReadingTime.Track = YES\n`;

test('ADR-0028: track left out takes adr, outside a track says so', () => {
  const r = run(wired({ adrs: { ...writing('docs/glossary.md', budgets('3')), ...french() }, files: reading() }), 'ADR-0028');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /writing\.reading_time\.track is 3 \(from writing\.reading_time\.adr\), but package\.json names no ontrack\.adr folder/);
});

test('ADR-0028: track budget wired in a track repository', () => {
  const files = { ...reading(), ...trackPkg, '.vale.ini': trackIni, '.vale/styles/ReadingTime/Track.yml': readingRule(3, ['Context', 'Decision']) };
  const r = run(wired({ adrs: { ...writing('docs/glossary.md', `${budgets('3')}\n      track:`), ...french() }, files }), 'ADR-0028');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /ReadingTime\/Track\.yml matches writing\.reading_time\.track: 3/);
});

test('ADR-0028: track rule and section missing, then track none', () => {
  const missing = run(wired({ adrs: { ...writing('docs/glossary.md', `${budgets('3')}\n      track: 4`), ...french() }, files: { ...reading(), ...trackPkg } }), 'ADR-0028');
  assert.notEqual(missing.status, 0);
  assert.match(missing.stderr, /ReadingTime\/Track\.yml is not tracked for writing\.reading_time\.track: 4; write it as:\nextends: script\nmessage: "Reading time of Context and Decision over the 4-minute budget\."/);
  assert.match(missing.stderr, /no \[adr\/\*\.md\] section enabling the rule; add:\n\[adr\/\*\.md\]\nReadingTime\.Track = YES/);
  const none = run(wired({ adrs: { ...writing('docs/glossary.md', `${budgets('3')}\n      track: none`), ...french() }, files: { ...reading(), ...trackPkg } }), 'ADR-0028');
  assert.equal(none.status, 0, none.stderr);
  assert.match(none.stdout, /writing\.reading_time\.track is none, nothing to check/);
});

// ADR-0028 writing.sentence_length: one occurrence rule per language, enabled in some section.
const SENTENCE_INI = 'MinAlertLevel = warning\n[adr/*.md]\nSentenceLength.English = YES\n';

test('ADR-0028: sentence length wired', () => {
  const files = { '.vale.ini': SENTENCE_INI, '.vale/styles/SentenceLength/English.yml': sentenceRule(25) };
  const r = run(wired({ adrs: writing('none', budgets(), sentences('25')), files }), 'ADR-0028');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /SentenceLength\/English\.yml matches writing\.sentence_length\.english: 25/);
  assert.match(r.stdout, /enables SentenceLength\.English in \[adr\/\*\.md\]/);
  assert.match(r.stdout, /writing\.sentence_length\.french is none, nothing to check/);
});

test('ADR-0028: sentence length rule missing, stale, or not enabled', () => {
  const missing = run(wired({ adrs: writing('none', budgets(), sentences('none', '25')), files: { '.vale.ini': SENTENCE_INI } }), 'ADR-0028');
  assert.notEqual(missing.status, 0);
  assert.match(missing.stderr, /SentenceLength\/French\.yml is not tracked for writing\.sentence_length\.french: 25; write it as:\nextends: occurrence/);
  assert.match(missing.stderr, /enables SentenceLength\.French in no section; add it[^\n]*\n\[docs\/adr\/local\/\*\.md\]\nSentenceLength\.French = YES/);
  const stale = run(wired({ adrs: writing('none', budgets(), sentences('30')), files: { '.vale.ini': SENTENCE_INI, '.vale/styles/SentenceLength/English.yml': sentenceRule(25) } }), 'ADR-0028');
  assert.notEqual(stale.status, 0);
  assert.match(stale.stderr, /does not match writing\.sentence_length\.english: 30[\s\S]*max: 30/);
  const hidden = run(wired({ adrs: writing('none', budgets(), sentences('25')), files: { '.vale.ini': SENTENCE_INI.replace('warning', 'error'), '.vale/styles/SentenceLength/English.yml': sentenceRule(25) } }), 'ADR-0028');
  assert.match(hidden.stderr, /hides the sentence-length warnings/);
});

test('ADR-0028: sentence length not ruled', () => {
  const absent = run(wired({ adrs: writing('none', budgets(), '') }), 'ADR-0028');
  assert.equal(absent.status, 0, absent.stdout + absent.stderr);
  assert.match(absent.stdout, /writing\.sentence_length is not in .* \(revision 5\): nothing to check until you rule it/);
  const empty = run(wired({ adrs: writing('none', budgets(), sentences('')) }), 'ADR-0028');
  assert.match(empty.stderr, /writing\.sentence_length\.english is not set/);
  const bad = run(wired({ adrs: writing('none', budgets(), sentences('0')) }), 'ADR-0028');
  assert.match(bad.stderr, /writing\.sentence_length\.english is not a positive whole number or none: 0/);
});

// ADR-0028 writing.summary: a frontmatter summary within a word budget.
const summaryKeys = (adr = '40', change = 'none', track = '') =>
  `\n    summary:\n      adr: ${adr}\n      change: ${change}\n      track: ${track}`;
const withSummary = (keys = summaryKeys()) => writing('none', budgets(), `${sentences()}${keys}`);
const localAdr = (status: string, summary = '') =>
  `---\nadr: ADR-0001\nstatus: ${status}\n${summary ? `summary: >-\n  ${summary}\n` : ''}---\n# X\n`;

test('ADR-0028: summary present and within budget', () => {
  const files = { 'docs/adr/local/ADR-0001-x.md': localAdr('proposed', 'Use one thing. Because it is short.') };
  const r = run(wired({ adrs: withSummary(), files }), 'ADR-0028');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /1 file\(s\) within writing\.summary\.adr: 40/);
});

test('ADR-0028: summary missing, too long, or on a frozen ADR', () => {
  const missing = run(wired({ adrs: withSummary(), files: { 'docs/adr/local/ADR-0001-x.md': localAdr('proposed') } }), 'ADR-0028');
  assert.notEqual(missing.status, 0);
  assert.match(missing.stderr, /ADR-0001-x\.md has no summary: in its frontmatter \(writing\.summary\.adr\); add one, within 40 words:\nsummary: >-/);
  const long = run(wired({ adrs: withSummary(summaryKeys('3')), files: { 'docs/adr/local/ADR-0001-x.md': localAdr('proposed', "L'agent writes one two.") } }), 'ADR-0028');
  assert.match(long.stderr, /its summary runs 4 words, over writing\.summary\.adr: 3/);
  const frozen = run(wired({ adrs: withSummary(), files: { 'docs/adr/local/ADR-0001-x.md': localAdr('accepted') } }), 'ADR-0028');
  assert.equal(frozen.status, 0, frozen.stdout + frozen.stderr);
});

test('ADR-0028: summary required by the status as YAML reads it', () => {
  const check = (text: string) => run(wired({ adrs: withSummary(), files: { 'docs/adr/local/ADR-0001-x.md': text } }), 'ADR-0028');
  for (const status of ['proposed', 'proposed # draft', '"proposed"', "'proposed'"]) {
    const r = check(localAdr(status));
    assert.notEqual(r.status, 0, `status: ${status}`);
    assert.match(r.stderr, /ADR-0001-x\.md has no summary: in its frontmatter/, `status: ${status}`);
  }
  // A status line in the body is not the ADR's status.
  for (const status of ['accepted', '"accepted"', "'accepted'"]) {
    const r = check(`${localAdr(status)}\nstatus: proposed\n`);
    assert.equal(r.status, 0, `status: ${status}\n${r.stdout}${r.stderr}`);
  }
});

test('ADR-0028: summary of a change proposal and of a track', () => {
  const adrs = { ...withSummary(summaryKeys('40', '40')), 'ADR-0016-changes.md': '  changes:\n    framework: openspec' };
  const files = { 'openspec/changes/a/proposal.md': '## Why\n', 'openspec/changes/archive/b/proposal.md': '## Why\n' };
  const change = run(wired({ adrs, files }), 'ADR-0028');
  assert.match(change.stderr, /openspec\/changes\/a\/proposal\.md has no summary/);
  assert.doesNotMatch(change.stderr, /archive/);
  const track = { 'package.json': '{"ontrack":{"adr":"adr"}}', 'adr/ADR-0001-x.md': localAdr('proposed') };
  const t = run(wired({ adrs: withSummary(), files: track }), 'ADR-0028');
  assert.match(t.stderr, /adr\/ADR-0001-x\.md has no summary: in its frontmatter \(writing\.summary\.track\)/);
});

test('ADR-0028: summary not ruled, empty or invalid', () => {
  const absent = run(wired({ adrs: writing('none', budgets()) }), 'ADR-0028');
  assert.match(absent.stdout, /writing\.summary is not in .* \(revision 6\): nothing to check/);
  const empty = run(wired({ adrs: withSummary(summaryKeys('')) }), 'ADR-0028');
  assert.match(empty.stderr, /writing\.summary\.adr is not set/);
  const bad = run(wired({ adrs: withSummary(summaryKeys('0')) }), 'ADR-0028');
  assert.match(bad.stderr, /writing\.summary\.adr is not a positive whole number or none: 0/);
  const none = run(wired({ adrs: withSummary(summaryKeys('none', 'none', 'none')) }), 'ADR-0028');
  assert.equal(none.status, 0, none.stdout + none.stderr);
});

// ADR-0029 reading load: the budgets moved from ADR-0028, and the density rules.
const load = (adr = 'none', codeSpans = '5', extra = '\n      issue: 2\n      comment: 1') =>
  ({ 'ADR-0029-reading-load.md': `  reading:\n    budget:\n      adr: ${adr}\n      change: none\n      docs: none\n      pull_request: 1\n      track:${extra}\n    code_spans: ${codeSpans}` });
const LOAD_INI = 'MinAlertLevel = warning\n[docs/adr/local/*.md]\nReadingTime.Adr = YES\nReadingLoad.References = YES\nReadingLoad.CodeSpans = YES\n';
const loadFiles = (spans = 5): Record<string, string> => ({
  '.vale.ini': LOAD_INI,
  '.vale/styles/ReadingTime/Adr.yml': readingRule(2),
  '.vale/styles/ReadingLoad/References.yml': referenceRule(),
  '.vale/styles/ReadingLoad/CodeSpans.yml': codeSpanRule(spans),
});

test('ADR-0029: budgets and density rules wired', () => {
  const r = run(wired({ adrs: load('2'), files: loadFiles() }), 'ADR-0029');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /ReadingTime\/Adr\.yml matches reading\.budget\.adr: 2/);
  assert.match(r.stdout, /reading\.budget\.issue is 2; issue texts are not files/);
  assert.match(r.stdout, /ReadingLoad\/References\.yml matches a reference names its subject/);
  assert.match(r.stdout, /ReadingLoad\/CodeSpans\.yml matches reading\.code_spans: 5/);
  assert.match(r.stdout, /enables ReadingLoad\.CodeSpans in \[docs\/adr\/local\/\*\.md\]/);
});

test('ADR-0029: density rules missing, stale, not enabled or hidden', () => {
  const { '.vale/styles/ReadingLoad/References.yml': _, ...noRef } = loadFiles();
  const missing = run(wired({ adrs: load(), files: noRef }), 'ADR-0029');
  assert.notEqual(missing.status, 0);
  assert.match(missing.stderr, /ReadingLoad\/References\.yml is not tracked for a reference names its subject; write it as:\nextends: existence/);
  const stale = run(wired({ adrs: load('none', '7'), files: loadFiles(5) }), 'ADR-0029');
  assert.match(stale.stderr, /CodeSpans\.yml does not match reading\.code_spans: 7[\s\S]*spans \* 100 > 7 \* words/);
  const off = run(wired({ adrs: load(), files: { ...loadFiles(), '.vale.ini': 'MinAlertLevel = error\n' } }), 'ADR-0029');
  assert.match(off.stderr, /enables ReadingLoad\.References in no section/);
  assert.match(off.stderr, /hides the density warnings/);
  const none = run(wired({ adrs: load('none', 'none'), files: { ...loadFiles(), '.vale.ini': 'MinAlertLevel = warning\n[x]\nReadingLoad.References = YES\n' } }), 'ADR-0029');
  assert.equal(none.status, 0, none.stdout + none.stderr);
  assert.match(none.stdout, /reading\.code_spans is none/);
});

test('ADR-0029: a rule enabled at error, so that it blocks', () => {
  const blocking = LOAD_INI.replaceAll('= YES', '= error');
  const r = run(wired({ adrs: load('2'), files: { ...loadFiles(), '.vale.ini': blocking } }), 'ADR-0029');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /enables ReadingLoad\.References in \[docs\/adr\/local\/\*\.md\]/);
  for (const off of ['NO', 'errors']) {
    const not = run(wired({ adrs: load('2'), files: { ...loadFiles(), '.vale.ini': LOAD_INI.replaceAll('= YES', `= ${off}`) } }), 'ADR-0029');
    assert.notEqual(not.status, 0);
    assert.match(not.stderr, /no \[docs\/adr\/local\/\*\.md\] section enabling the rule/);
    assert.match(not.stderr, /enables ReadingLoad\.References in no section/);
    assert.match(not.stderr, /enables ReadingLoad\.CodeSpans in no section/);
  }
});

test('ADR-0029: keys empty, absent or invalid', () => {
  const empty = run(wired({ adrs: load('none', '') }), 'ADR-0029');
  assert.match(empty.stderr, /reading\.code_spans is not set/);
  const bad = run(wired({ adrs: load('none', 'x') }), 'ADR-0029');
  assert.match(bad.stderr, /reading\.code_spans is not a positive whole number or none: x/);
  const noIssue = run(wired({ adrs: load('none', 'none', '') }), 'ADR-0029');
  assert.match(noIssue.stderr, /reading\.budget\.issue is not set/);
});

// --- ADR-0030 pipeline optimization: the four rules, read from the committed workflows.
const pipe = (timeout = '30', cache = 'untrusted-only') => ({ 'ADR-0030-pipeline-optimization.md': `  pipeline:\n    timeout: ${timeout}\n    cache: ${cache}` });
const PR_CONC = 'concurrency:\n  group: ${{ github.workflow }}-${{ github.event.pull_request.number }}\n  cancel-in-progress: true\n';
// A workflow: `on`, top-level `extra` (permissions, concurrency), then the jobs.
const flow30 = (on: string, jobs: string, extra = `permissions:\n  contents: read\n${PR_CONC}`) => `on:\n${on}\n${extra}jobs:\n${jobs}`;
const job30 = (id: string, body = '', timeout = '10') =>
  `  ${id}:\n    runs-on: ubuntu-latest\n${timeout ? `    timeout-minutes: ${timeout}\n` : ''}${body}    steps:\n      - run: echo hi\n`;
const stepJob = (id: string, steps: string, body = '') => `  ${id}:\n    runs-on: ubuntu-latest\n    timeout-minutes: 10\n${body}    steps:\n${steps}`;
const ci30 = (cwd: string, rules: object[]) => {
  const bin = join(cwd, '.fake-bin');
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(cwd, '.rules.json'), JSON.stringify(rules));
  writeFileSync(join(bin, 'gh'), `#!/bin/sh\ncase "$2" in */rules/branches/*) cat "${join(cwd, '.rules.json')}";; *) echo main;; esac\n`, { mode: 0o755 });
  return runWith(cwd, ['ADR-0030'], { PATH: [bin, barePath].join(':'), GITHUB_ACTIONS: 'true', GITHUB_REPOSITORY: 'o/r' });
};

test('ADR-0030: workflows that follow the four rules pass', () => {
  const files = {
    '.github/workflows/ci.yml': flow30('  pull_request:', job30('test', '', '30') + stepJob('build', '      - uses: actions/setup-node@abc # v6\n        with:\n          cache: npm\n')),
    '.github/workflows/release.yml': flow30('  push:\n    branches: [main]', stepJob('publish', '      - uses: actions/setup-node@abc # v6\n        with:\n          package-manager-cache: false\n', '    permissions:\n      id-token: write\n') + '  call:\n    uses: o/r/.github/workflows/x.yml@abc\n', 'permissions: {}\n'),
    '.github/workflows/both.yml': flow30('  pull_request:\n  push:\n    branches: [main]', job30('a', '', '${{ inputs.t }}'), 'permissions: {}\nconcurrency:\n  group: ${{ github.workflow }}-${{ github.event.pull_request.number || github.ref }}\n  cancel-in-progress: ${{ github.event_name == \'pull_request\' }}\n'),
  };
  const r = run(wired({ adrs: pipe(), files }), 'ADR-0030');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /3 workflow\(s\) follow the rules/);
  assert.match(r.stdout, /job a sets timeout-minutes from an expression, not read/);
});

test('ADR-0030: no workflow, nothing to check', () => {
  const r = run(wired({ adrs: pipe('none', 'none') }), 'ADR-0030');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /no workflow is committed/);
});

test('ADR-0030: keys empty or invalid', () => {
  const empty = run(wired({ adrs: pipe('') }), 'ADR-0030');
  assert.notEqual(empty.status, 0);
  assert.match(empty.stderr, /pipeline\.timeout is not set/);
  const bad = run(wired({ adrs: pipe('0') }), 'ADR-0030');
  assert.match(bad.stderr, /pipeline\.timeout is not a positive whole number or none/);
  const cache = run(wired({ adrs: pipe('30', 'always') }), 'ADR-0030');
  assert.match(cache.stderr, /pipeline\.cache has an unknown value: always/);
});

test('ADR-0030: timeouts missing or over the maximum', () => {
  const files = { '.github/workflows/ci.yml': flow30('  push:', job30('a', '', '') + job30('b', '', '60')) };
  const r = run(wired({ adrs: pipe(), files }), 'ADR-0030');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /job a has no timeout-minutes/);
  assert.match(r.stderr, /job b has timeout-minutes: 60, over pipeline\.timeout 30/);
});

test('ADR-0030: concurrency missing, not keyed, not cancelling, or cancelling main', () => {
  const files = {
    '.github/workflows/none.yml': flow30('  pull_request:', job30('a'), 'permissions: {}\n'),
    '.github/workflows/key.yml': flow30('  pull_request:', job30('a'), 'concurrency:\n  group: ci\n  cancel-in-progress: true\n'),
    '.github/workflows/keep.yml': flow30('  pull_request:', job30('a'), 'concurrency:\n  group: x-${{ github.ref }}\n'),
    '.github/workflows/main.yml': flow30('  pull_request:\n  push:', job30('a'), 'concurrency:\n  group: x-${{ github.ref }}\n  cancel-in-progress: true\n'),
  };
  const r = run(wired({ adrs: pipe(), files }), 'ADR-0030');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /none\.yml runs on pull_request with no concurrency group/);
  assert.match(r.stderr, /key\.yml's concurrency group is not keyed on the pull request/);
  assert.match(r.stderr, /keep\.yml's concurrency does not cancel/);
  assert.match(r.stderr, /main\.yml cancels in progress on push or release too/);
});

test('ADR-0030: a cache in a trusted job, or any cache with none', () => {
  const cacheStep = '      - uses: actions/cache@abc # v4\n        with:\n          path: x\n';
  const files = {
    '.github/workflows/rel.yml': flow30('  push:', stepJob('write', cacheStep, '    permissions:\n      contents: write\n')
      + stepJob('secret', '      - uses: jdx/mise-action@abc\n        env:\n          T: ${{ secrets.NPM_TOKEN }}\n', '    permissions: {}\n')
      + stepJob('deploy', '      - uses: actions/setup-python@abc\n        with:\n          cache: pip\n', '    permissions: {}\n    environment: prod\n')
      + stepJob('bare', '      - uses: actions/setup-go@abc\n'), ''),
  };
  const r = run(wired({ adrs: pipe(), files }), 'ADR-0030');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /job write caches \(actions\/cache\), but it holds a write permission/);
  assert.match(r.stderr, /job secret caches \(jdx\/mise-action .*\), but it reads secrets\.NPM_TOKEN/);
  assert.match(r.stderr, /job deploy caches \(actions\/setup-python with cache: pip\), but it deploys to an environment/);
  assert.match(r.stderr, /job bare caches .*, but it declares no permissions/);
  const none = run(wired({ adrs: pipe('30', 'none'), files: { '.github/workflows/ci.yml': flow30('  push:', stepJob('t', cacheStep)) } }), 'ADR-0030');
  assert.match(none.stderr, /job t caches \(actions\/cache\), and pipeline\.cache is none/);
});

test('ADR-0030: paths filters on merge_group, on a scan, and on a required check', () => {
  const filtered = (on: string, jobs = job30('a')) => flow30(`  pull_request:\n    paths: [src/**]\n${on}`, jobs);
  const files = {
    '.github/workflows/q.yml': filtered('  merge_group:'),
    '.github/workflows/scan.yml': filtered('', stepJob('s', '      - uses: anchore/scan-action@abc\n')),
  };
  const r = run(wired({ adrs: pipe(), files }), 'ADR-0030');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /q\.yml runs on merge_group and has a paths filter/);
  assert.match(r.stderr, /scan\.yml runs a scan .* scans are never narrowed/);
  const narrow = { '.github/workflows/docs.yml': filtered('', job30('lint') + job30('test')) };
  const local = run(wired({ adrs: pipe(), files: narrow }), 'ADR-0030');
  assert.equal(local.status, 78, local.stdout + local.stderr);
  assert.match(local.stdout, /whether one produces a required check needs the ruleset/);
  const required = ci30(wired({ adrs: pipe(), files: narrow }), [requires(false, 'test')]);
  assert.equal(required.status, 1);
  assert.match(required.stderr, /docs\.yml has a paths filter and produces test, which the ruleset on main requires/);
  const free = ci30(wired({ adrs: pipe(), files: narrow }), [requires(false, 'other')]);
  assert.equal(free.status, 0, free.stdout + free.stderr);
  assert.match(free.stdout, /docs\.yml filters on paths and produces no required check/);
});

test('ADR-0030: rules that cannot be read hide no fault already found', () => {
  const files = { '.github/workflows/docs.yml': flow30('  pull_request:\n    paths: [src/**]', job30('lint', '', '')) };
  const r = runWith(wired({ adrs: pipe(), files }), ['ADR-0030'], { GITHUB_ACTIONS: 'true', GITHUB_REPOSITORY: '' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /job lint has no timeout-minutes/);
  assert.match(r.stderr, /GITHUB_REPOSITORY/);
});

test('ADR-0030: a fault reads the same in flow style', () => {
  const files = {
    '.github/workflows/pr.yml': `on: { pull_request: {} }\njobs:\n${job30('a')}`,
    '.github/workflows/rel.yml': flow30('  push:', stepJob('pub', '      - uses: actions/setup-python@abc\n        with: { cache: pip }\n', '    permissions: { contents: write }\n')),
    '.github/workflows/scan.yml': `on: { push: { paths: [src/**] } }\njobs:\n  s:\n    timeout-minutes: 5\n    steps:\n      - run: npm ci && ./bin/grype .\n`,
  };
  const r = run(wired({ adrs: pipe(), files }), 'ADR-0030');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /pr\.yml runs on pull_request with no concurrency group/);
  assert.match(r.stderr, /job pub caches \(actions\/setup-python with cache: pip\), but it holds a write permission/);
  assert.match(r.stderr, /scan\.yml runs a scan .* scans are never narrowed/);
});

test('a workflow that cannot be read fails the check, and hides no other fault', () => {
  const files = { '.github/workflows/a.yml': 'on: [push\n', '.github/workflows/b.yml': 'jobs: [x]\n', '.github/workflows/c.yml': prFlow(READY, heavy('test')), '.github/dependabot.yml': 'updates:\n  - package-ecosystem: npm\n' };
  const both = /a\.yml cannot be read: [\s\S]*b\.yml cannot be read: jobs has a form the forge does not accept/;
  const pipeline = run(wired({ adrs: pipe(), files }), 'ADR-0030');
  assert.equal(pipeline.status, 1);
  assert.match(pipeline.stderr, both);
  assert.match(pipeline.stderr, /c\.yml job test has no timeout-minutes/);
  const cost = run(wired({ adrs: { ...budget(), ...releaseTool }, files }), 'ADR-0032');
  assert.equal(cost.status, 1);
  assert.match(cost.stderr, both);
  assert.match(cost.stderr, /the npm entry rebases its pull requests/);
  assert.match(cost.stderr, /c\.yml job test runs on drafts/);
  const forge = ci11(integrate('up-to-date', files), [requires(false, 'test')]);
  assert.equal(forge.status, 1);
  assert.match(forge.stderr, both);
  assert.match(forge.stderr, /the required status checks on main are not strict/);
  for (const [integration, gate] of [['none', 'blocking'], ['none', 'none'], ['queue', 'blocking']]) {
    const r = local11(integrate(integration, { '.github/workflows/a.yml': 'on: [push\n' }, gate));
    assert.equal(r.status, 1);
    assert.match(r.stderr, /a\.yml cannot be read/);
    assert.doesNotMatch(r.stderr, /no committed workflow/);
  }
});

// On GitLab: .gitlab-ci.yml, with ADR-0011 forge.vendor: gitlab.
const glAdrs = (timeout = '30', cache = 'untrusted-only') => ({ ...pipe(timeout, cache), 'ADR-0011-forge-and-ci.md': '  forge:\n    vendor: gitlab\n    gate: blocking' });
const GL_WORKFLOW = 'workflow:\n  rules:\n    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH\n      auto_cancel:\n        on_new_commit: none\n    - when: always\n';
const GL_DEFAULT = 'default:\n  interruptible: true\n  timeout: 20 minutes\n';

test('ADR-0030: a .gitlab-ci.yml that follows the four rules passes', () => {
  const ci = GL_WORKFLOW + GL_DEFAULT + 'stages: [test, deploy]\n.node:\n  cache:\n    paths: [node_modules/]\n'
    + 'test:\n  extends: .node\n  script: [npm test]\n  rules:\n    - changes: [src/**/*]\n'
    + 'scan:\n  timeout: 1h\n  script:\n    - grype .\n'
    + 'deploy:\n  environment: prod\n  interruptible: false\n  timeout: 10m\n  script: [./deploy]\n';
  const r = run(wired({ adrs: glAdrs('60'), files: { '.gitlab-ci.yml': ci } }), 'ADR-0030');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /\.gitlab-ci\.yml follows the rules/);
});

test('ADR-0030: GitLab faults, one per rule', () => {
  const ci = 'workflow:\n  rules:\n    - changes: [src/**/*]\n' + 'cache:\n  paths: [x/]\n'
    + 'test:\n  timeout: 2h\n  script: [npm test]\n'
    + 'scan:\n  timeout: 5m\n  script: [trivy fs .]\n  rules:\n    - changes: [package-lock.json]\n'
    + 'release:\n  timeout: 5m\n  interruptible: true\n  release:\n    tag_name: v1\n  script: [echo]\n'
    + 'sign:\n  id_tokens:\n    T:\n      aud: x\n  script: [cosign]\n';
  const r = run(wired({ adrs: glAdrs(), files: { '.gitlab-ci.yml': ci } }), 'ADR-0030');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /changes: under workflow: rules/);
  assert.match(r.stderr, /does not keep the default branch from being cancelled/);
  assert.match(r.stderr, /job test has timeout: 2h, over pipeline\.timeout 30 minutes/);
  assert.match(r.stderr, /job scan runs a scan and has changes:/);
  assert.match(r.stderr, /job release deploys or releases and is interruptible/);
  assert.match(r.stderr, /job release uses a cache, but it deploys or releases/);
  assert.match(r.stderr, /job sign has no timeout/);
  assert.match(r.stderr, /job sign uses a cache, but it holds an ID token/);
  const quiet = run(wired({ adrs: glAdrs('30', 'none'), files: { '.gitlab-ci.yml': GL_WORKFLOW + 'test:\n  timeout: 3600\n  cache:\n    key: x\n  script: [t]\n' } }), 'ADR-0030');
  assert.match(quiet.stderr, /no job in \.gitlab-ci\.yml is interruptible/);
  assert.match(quiet.stderr, /job test has timeout: 3600, over pipeline\.timeout 30/);
  assert.match(quiet.stderr, /job test uses a cache, and pipeline\.cache is none/);
});

test('ADR-0030: GitLab without .gitlab-ci.yml, or an unread timeout', () => {
  const none = run(wired({ adrs: glAdrs() }), 'ADR-0030');
  assert.equal(none.status, 0, none.stdout + none.stderr);
  assert.match(none.stdout, /no \.gitlab-ci\.yml is committed/);
  const odd = run(wired({ adrs: glAdrs(), files: { '.gitlab-ci.yml': GL_WORKFLOW + GL_DEFAULT + 'test:\n  timeout: $T\n  cache: []\n  script: [t]\n' } }), 'ADR-0030');
  assert.equal(odd.status, 0, odd.stdout + odd.stderr);
  assert.match(odd.stdout, /job test sets timeout: \$T, not read/);
});

// --- ADR-0031 task runner: the five task names, listed from the runner.
const runner = (value: string) => ({ 'ADR-0031-task-runner.md': `  tasks:\n    runner: ${value}` });
const FIVE = ['setup', 'test', 'lint', 'build', 'check'];
const miseTasks = (names: string[], described = true) =>
  names.map((n) => `[tasks.${n}]\n${described ? `description = "${n}"\n` : ''}run = "true"\n`).join('\n');
// The real mise, trusting the throwaway repository's mise.toml.
const misePath = spawnSync('sh', ['-c', 'command -v mise'], { encoding: 'utf8' }).stdout.trim();
const withMise = (dir: string) => runWith(dir, ['ADR-0031'], {
  PATH: [dirname(misePath), barePath].join(':'),
  MISE_TRUSTED_CONFIG_PATHS: dir,
  MISE_GLOBAL_CONFIG_FILE: join(dir, 'no-global.toml'),
});

test('ADR-0031: mise with the five tasks passes', { skip: !misePath }, () => {
  const r = withMise(wired({ adrs: runner('mise'), files: { 'mise.toml': miseTasks([...FIVE, 'release']) } }));
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /setup, test, lint, build, check are all there/);
});

test('ADR-0031: mise with a task missing fails', { skip: !misePath }, () => {
  const r = withMise(wired({ adrs: runner('mise'), files: { 'mise.toml': miseTasks(['setup', 'test', 'check']) } }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /tasks\.runner is mise, but lint, build are missing; .*no-op/);
});

test('ADR-0031: mise with a task without description fails', { skip: !misePath }, () => {
  const r = withMise(wired({ adrs: runner('mise'), files: { 'mise.toml': miseTasks(FIVE, false) } }));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /setup, test, lint, build, check have no description/);
});

test('ADR-0031: mise not installed', () => {
  const r = runWith(wired({ adrs: runner('mise') }), ['ADR-0031'], { PATH: barePath });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /tasks\.runner is mise, but mise is not installed/);
});

test('ADR-0031: make reads the Makefile targets', () => {
  const makefile = '.PHONY: setup test\nVAR := x\nsetup test lint:\n\ttrue\nbuild: setup\n\ttrue\n';
  const bad = runWith(wired({ adrs: runner('make'), files: { Makefile: makefile } }), ['ADR-0031'], { PATH: barePath });
  assert.notEqual(bad.status, 0);
  assert.match(bad.stderr, /but check is missing/);
  const good = runWith(wired({ adrs: runner('make'), files: { Makefile: `${makefile}check: test lint\n` } }), ['ADR-0031'], { PATH: barePath });
  assert.equal(good.status, 0, good.stderr);
});

test('ADR-0031: make without a Makefile fails', () => {
  const r = runWith(wired({ adrs: runner('make') }), ['ADR-0031'], { PATH: barePath });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /no Makefile is committed/);
});

test('ADR-0031: scripts reads package.json', () => {
  const scripts = Object.fromEntries(FIVE.map((n) => [n, 'true']));
  const r = runWith(wired({ adrs: runner('scripts'), files: { 'package.json': JSON.stringify({ scripts }) } }), ['ADR-0031'], { PATH: barePath });
  assert.equal(r.status, 0, r.stderr);
  const none = runWith(wired({ adrs: runner('scripts') }), ['ADR-0031'], { PATH: barePath });
  assert.equal(none.status, 78, none.stderr);
});

test('ADR-0031: just reads the recipes, or is not checked without just', () => {
  const dir = wired({ adrs: runner('just') });
  mkdirSync(join(dir, '.tools'), { recursive: true });
  writeFileSync(join(dir, '.tools', 'just'), '#!/bin/sh\necho "build check lint setup"\n', { mode: 0o755 });
  const r = runWith(dir, ['ADR-0031'], { PATH: onTools(dir) });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /but test is missing/);
  const bare = runWith(dir, ['ADR-0031'], { PATH: barePath });
  assert.equal(bare.status, 78, bare.stderr);
});

test('ADR-0031: none checks nothing', () => {
  const r = runWith(wired({ adrs: runner('none') }), ['ADR-0031'], { PATH: barePath });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /tasks\.runner is none, nothing to check/);
});

test('ADR-0031: runner not set', () => {
  const r = runWith(wired({ adrs: runner('') }), ['ADR-0031'], { PATH: barePath });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /tasks\.runner is not set/);
});

// --- ADR-0020: the cooldown's first-party exclusions. A `curl` on PATH that serves
// one attestation naming `source`, or a 404 when `source` is null.
const admissionAdr = (firstParty: string) => ({ 'ADR-0020-adding-dependencies.md': `  admission:\n    approver: person\n    install_scripts: ignored\n    first_party: ${firstParty}` });
const lock = (packages: Record<string, object>) => `${JSON.stringify({ lockfileVersion: 3, packages: { '': { name: 'x' }, ...packages } })}\n`;
const ALIASED = { 'node_modules/mine': { name: '@o/pkg', version: '1.2.0' }, 'node_modules/other': { version: '3.0.0' } };
const AUDITED = { '.github/workflows/ci.yml': 'steps:\n  - run: npm audit signatures\n' };
function attested(cwd: string, source: string | null) {
  const bin = join(cwd, '.fake-bin');
  mkdirSync(bin, { recursive: true });
  const statement = { predicate: { buildDefinition: { externalParameters: { workflow: { repository: source } } } } };
  const body = JSON.stringify({ attestations: [
    { predicateType: 'https://github.com/npm/attestation/tree/main/specs/publish/v0.1', bundle: { dsseEnvelope: { payload: Buffer.from('{}').toString('base64') } } },
    { predicateType: 'https://slsa.dev/provenance/v1', bundle: { dsseEnvelope: { payload: Buffer.from(JSON.stringify(statement)).toString('base64') } } },
  ] });
  writeFileSync(join(bin, 'body.json'), body);
  writeFileSync(join(bin, 'curl'), `#!/bin/sh\necho "$@" >> "${join(cwd, '.argv')}"\n${source === null ? 'echo "curl: (22) The requested URL returned error: 404" >&2; exit 22' : `cat "${join(bin, 'body.json')}"`}\n`, { mode: 0o755 });
  return spawnSync(process.execPath, [script, 'ADR-0020'], { cwd, encoding: 'utf8', env: { ...process.env, PATH: [bin, barePath].join(':'), GITHUB_ACTIONS: '', npm_config_registry: 'https://registry.example.invalid/' } });
}
const excluding = (firstParty: string, files: Files = AUDITED) => wired({
  adrs: admissionAdr(firstParty),
  files: { '.npmrc': 'min-release-age=3\n# first party\nmin-release-age-exclude[]=@o/pkg\n', 'package-lock.json': lock(ALIASED), ...files },
});

test('ADR-0020: no exclusion, first_party not ruled yet', () => {
  const r = run(wired({ adrs: admissionAdr(''), files: { '.npmrc': 'min-release-age=3\n' } }), 'ADR-0020');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /excludes no package from the cooldown; admission\.first_party is not ruled yet/);
});

test('ADR-0020: approver unknown', () => {
  const r = run(wired({ adrs: { 'ADR-0020-adding-dependencies.md': '  admission:\n    approver: bot\n    install_scripts: ignored' } }), 'ADR-0020');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /admission\.approver has an unknown value: bot/);
});

test('ADR-0020: an exclusion with first_party not ruled', () => {
  const r = attested(excluding(''), 'https://github.com/o/pkg');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /excludes @o\/pkg from the cooldown, but admission\.first_party is not set/);
});

test('ADR-0020: an excluded package built by a listed repository', () => {
  const dir = excluding('[https://github.com/o/pkg]');
  const r = attested(dir, 'https://github.com/o/pkg');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /@o\/pkg@1\.2\.0 was built by https:\/\/github\.com\/o\/pkg/);
  assert.match(readFileSync(join(dir, '.argv'), 'utf8'), /^-sS --fail-with-body https:\/\/registry\.example\.invalid\/-\/npm\/v1\/attestations\/@o%2fpkg@1\.2\.0$/m);
});

test('ADR-0020: an owner pattern in first_party', () => {
  const r = attested(excluding('\n      - https://github.com/o/*'), 'https://github.com/o/pkg');
  assert.equal(r.status, 0, r.stderr);
});

test('ADR-0020: an excluded package built elsewhere', () => {
  const r = attested(excluding('[https://github.com/o/pkg]'), 'https://github.com/evil/pkg');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /@o\/pkg@1\.2\.0 is excluded from the cooldown, but its provenance names https:\/\/github\.com\/evil\/pkg, which admission\.first_party does not list/);
});

test('ADR-0020: an excluded package without provenance', () => {
  const r = attested(excluding('[https://github.com/o/pkg]'), null);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /@o\/pkg@1\.2\.0 is excluded from the cooldown but has no provenance attestation/);
});

test('ADR-0020: first_party none refuses every exclusion', () => {
  const r = attested(excluding('none'), 'https://github.com/o/pkg');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /which admission\.first_party does not list/);
});

test('ADR-0020: first_party that is not a repository', () => {
  const r = attested(excluding('[o/pkg]'), 'https://github.com/o/pkg');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /admission\.first_party has an unknown value: o\/pkg/);
});

test('ADR-0020: an exclusion with no workflow running npm audit signatures', () => {
  const r = attested(excluding('[https://github.com/o/pkg]', {}), 'https://github.com/o/pkg');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /no workflow runs npm audit signatures/);
});

test('ADR-0020: an exclusion nothing installs', () => {
  const dir = wired({
    adrs: admissionAdr('[https://github.com/o/pkg]'),
    files: { '.npmrc': 'min-release-age-exclude = @o/gone\n', 'package-lock.json': lock(ALIASED), ...AUDITED },
  });
  const r = attested(dir, 'https://github.com/o/pkg');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /@o\/gone is excluded from the cooldown, and package-lock\.json installs no such package/);
});

// --- ADR-0032 CI cost control: the bots' configuration and the heavy pull request jobs.
const budget = (amount = '20', exhaustion = 'cap') => ({ 'ADR-0032-ci-cost-control.md': `  pipeline:\n    budget:\n      amount: ${amount}\n      on_exhaustion: ${exhaustion}` });
const releaseTool = { 'ADR-0012-delivery.md': '  delivery:\n    release_tool: release-please' };
const queueAdr = { 'ADR-0011-forge-and-ci.md': '  forge:\n    integration: queue' };
const DEPENDABOT_OK = 'version: 2\nupdates:\n  - package-ecosystem: npm\n    directory: /\n    schedule:\n      interval: weekly\n    rebase-strategy: disabled\n    groups:\n      npm:\n        patterns: ["*"]\n';
const prFlow = (types: string, jobs: string) => `on:\n  pull_request:\n${types}  push:\n    branches: [main]\njobs:\n${jobs}`;
const heavy = (id: string, cond = '') => `  ${id}:\n${cond ? `    if: ${cond}\n` : ''}    runs-on: ubuntu-latest\n    steps:\n      - run: npm test\n`;
const SKIPS = ">-\n      !github.event.pull_request.draft &&\n      !startsWith(github.head_ref, 'release-please--')";
const READY = '    types: [opened, synchronize, reopened, ready_for_review]\n';

test('ADR-0032: a public repository has nothing to check', () => {
  const r = run(wired({ adrs: budget('none', 'none') }), 'ADR-0032');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /the CI is not billed, nothing to check/);
});

test('ADR-0032: keys empty, invalid or inconsistent', () => {
  assert.match(run(wired({ adrs: budget('') }), 'ADR-0032').stderr, /pipeline\.budget\.amount is not set/);
  assert.match(run(wired({ adrs: budget('lots') }), 'ADR-0032').stderr, /pipeline\.budget\.amount is not a number, 0 or more, or none/);
  assert.match(run(wired({ adrs: budget('20', 'panic') }), 'ADR-0032').stderr, /pipeline\.budget\.on_exhaustion has an unknown value: panic/);
  assert.match(run(wired({ adrs: budget('none', 'cap') }), 'ADR-0032').stderr, /on_exhaustion is none when, and only when, the amount is none/);
  const zero = run(wired({ adrs: budget('0', 'cap') }), 'ADR-0032');
  assert.equal(zero.status, 1);
  assert.match(zero.stderr, /a cap at 0 is block/);
});

test('ADR-0032: grouped weekly bots and skipping heavy jobs pass', () => {
  const files = {
    '.github/dependabot.yml': DEPENDABOT_OK,
    'renovate.json': JSON.stringify({ schedule: ['before 6am on monday'], rebaseWhen: 'conflicted', packageRules: [{ matchManagers: ['npm'], groupName: 'npm' }] }),
    '.github/workflows/ci.yml': prFlow(READY, heavy('test', SKIPS)
      + '  lint:\n    runs-on: ubuntu-slim\n    steps:\n      - run: vale .\n'
      + "  scan:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: github/codeql-action/analyze@abc\n"
      + "  publish:\n    if: github.event_name == 'push'\n    runs-on: ubuntu-latest\n    steps:\n      - run: npm publish\n"
      + '  call:\n    uses: o/r/.github/workflows/x.yml@abc\n'),
    '.github/workflows/release.yml': 'on:\n  push:\njobs:\n' + heavy('build'),
  };
  const r = run(wired({ adrs: { ...budget(), ...releaseTool }, files }), 'ADR-0032');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /the committed files follow the rules/);
});

test('ADR-0032: bots that rebase, run daily or do not group fail', () => {
  const files = {
    '.github/dependabot.yml': 'version: 2\nupdates:\n  - package-ecosystem: npm\n    directory: /\n    schedule:\n      interval: daily\n  - package-ecosystem: github-actions\n    schedule:\n      interval: weekly\n    rebase-strategy: disabled\n    groups:\n      actions:\n        patterns: ["*"]\n',
    'renovate.json': '{"extends": ["config:recommended"]}',
    '.github/renovate.json': '{not json',
  };
  const r = run(wired({ adrs: budget(), files }), 'ADR-0032');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /the npm entry in \/ runs daily/);
  assert.match(r.stderr, /the npm entry in \/ rebases its pull requests/);
  assert.match(r.stderr, /the npm entry in \/ opens one pull request per dependency/);
  assert.doesNotMatch(r.stderr, /github-actions entry/);
  assert.match(r.stderr, /renovate\.json has no schedule/);
  assert.match(r.stderr, /renovate\.json rebases its pull requests/);
  assert.match(r.stderr, /renovate\.json groups no update/);
  assert.match(r.stderr, /\.github\/renovate\.json is not valid JSON/);
});

test('ADR-0032: heavy jobs on the release branch or drafts fail', () => {
  const files = {
    '.github/workflows/ci.yml': prFlow('', heavy('test') + heavy('image', '${{ !github.event.pull_request.draft }}')
      + "  scan:\n    if: ${{ !github.event.pull_request.draft }}\n    runs-on: ubuntu-latest\n    steps:\n      - run: grype .\n"),
  };
  const r = run(wired({ adrs: { ...budget(), ...releaseTool }, files }), 'ADR-0032');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /job test runs on the release pull request; skip it when github\.head_ref starts with release-please-- \(rule 1\)/);
  assert.match(r.stderr, /job test runs on drafts/);
  assert.match(r.stderr, /job image skips on drafts, but .* does not run on ready_for_review/);
  assert.match(r.stderr, /job scan is a scan and skips on drafts or the release branch/);
});

test('ADR-0032: with a merge queue, heavy jobs run only off pull requests', () => {
  const files = {
    '.github/workflows/ci.yml': prFlow('    types:\n      - opened\n      - ready_for_review\n', heavy('test', "github.event_name != 'pull_request'") + heavy('image', SKIPS)),
  };
  const r = run(wired({ adrs: { ...budget('10', 'block'), ...queueAdr }, files }), 'ADR-0032');
  assert.equal(r.status, 1);
  assert.doesNotMatch(r.stderr, /job test/);
  assert.match(r.stderr, /job image runs on pull requests on a standard runner; with a merge queue/);
});

test('ADR-0032: what is not read is not checked', () => {
  const noTool = run(wired({ adrs: budget(), files: { 'renovate.json5': '{}' } }), 'ADR-0032');
  const jsonc = run(wired({ adrs: { ...budget(), ...releaseTool }, files: { '.gitlab/renovate.jsonc': '{}' } }), 'ADR-0032');
  assert.equal(jsonc.status, 78, jsonc.stdout + jsonc.stderr);
  assert.equal(noTool.status, 78, noTool.stdout + noTool.stderr);
  assert.match(noTool.stdout, /renovate\.json5 is JSON5, not read/);
  assert.match(jsonc.stdout, /\.gitlab\/renovate\.jsonc is JSONC, not read/);
  assert.match(noTool.stdout, /no accepted ADR-0012 names a release tool/);
  assert.match(noTool.stdout, /no dependency bot configuration is committed/);
  const gitlab = run(wired({ adrs: { ...budget(), 'ADR-0011-forge-and-ci.md': '  forge:\n    vendor: gitlab' } }), 'ADR-0032');
  assert.equal(gitlab.status, 78);
  assert.match(gitlab.stdout, /\.gitlab-ci\.yml is not read/);
});

// --- ADR-0033 reviews: committed reports, fresh against their paths.
const SECURITY = '    - kind: security\n      at: pr\n      paths: [src/]\n      skill: claude-security\n      plugin: claude-security@claude-plugins-official';
const reviewsAdr = (body = SECURITY) => ({ 'ADR-0033-reviews.md': `  reviews:${body.startsWith(' [') ? body : `\n${body}`}` });
const devexRelease = '    - { kind: devex, at: release, paths: [src/, bin/], skill: none, plugin: none }';
const claudeHost = { 'ADR-0017-agent-tooling.md': '  agent:\n    hosts: [claude-code]' };
const report = (covers: string, findings = true) => `---\ncovers: ${covers}\n---\n\n# Security review\n${findings ? '\n## Findings\n\nNone.\n' : ''}`;
const head = (dir: string) => git(dir, 'rev-parse', 'HEAD').trim();
const commitFiles = (dir: string, files: Files) => {
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  git(dir, 'add', '.');
  git(dir, 'commit', '-q', '-m', 'chore: change');
};

test('ADR-0033: no review has nothing to check', () => {
  const r = runWith(branched({ adrs: reviewsAdr(' []') }), ['ADR-0033']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /reviews is \[\], nothing to check/);
});

test('ADR-0033: entries empty, invalid or repeated', () => {
  const err = (body: string) => runWith(branched({ adrs: reviewsAdr(body) }), ['ADR-0033']).stderr;
  assert.match(err(''), /reviews is not set/);
  assert.match(err(SECURITY.replace('at: pr', 'at: always')), /reviews entry 1 \(security\): at has an unknown value: always/);
  assert.match(err(SECURITY.replace('      at: pr\n', '')), /reviews entry 1 \(security\): at is not set/);
  assert.match(err(SECURITY.replace('[src/]', '[]')), /reviews entry 1 \(security\): paths is empty/);
  assert.match(err(SECURITY.replace('[src/]', 'src/')), /reviews entry 1 \(security\): paths is not a list/);
  assert.match(err(SECURITY.replace('Security', 'x').replace('kind: security', 'kind: Security')), /kind is not kebab-case/);
  assert.match(err(SECURITY.replace('@claude-plugins-official', '')), /plugin is not <plugin>@<marketplace> or none/);
  assert.match(err(`${SECURITY}\n${SECURITY}`), /reviews entry 2 \(security\): kind security appears twice/);
});

test('ADR-0033: no report is due on the default branch, a tool branch, or untouched paths', () => {
  assert.match(runWith(branched({ adrs: reviewsAdr() }), ['ADR-0033']).stdout, /main is no pull request branch/);
  const bot = runWith(branched({ adrs: reviewsAdr(), branch: 'dependabot/npm/x', commits: [{ 'src/a.ts': 'x' }] }), ['ADR-0033']);
  assert.equal(bot.status, 0, bot.stderr);
  assert.match(bot.stdout, /is a release or dependency tool branch/);
  const docs = runWith(branched({ adrs: reviewsAdr(), branch: 'docs/x', commits: [{ 'README.md': 'x' }] }), ['ADR-0033']);
  assert.equal(docs.status, 0, docs.stderr);
  assert.match(docs.stdout, /docs\/x touches no paths of the security review/);
});

test('ADR-0033: a pull request touching the paths needs a fresh report', () => {
  const dir = branched({ adrs: reviewsAdr(), branch: 'feat/x', commits: [{ 'src/a.ts': 'x' }] });
  const missing = runWith(dir, ['ADR-0033']);
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /docs\/reviews\/feat-x\/security\.md is missing/);
  commitFiles(dir, { 'docs/reviews/feat-x/security.md': report(head(dir)) });
  const ok = runWith(dir, ['ADR-0033']);
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.match(ok.stdout, /docs\/reviews\/feat-x\/security\.md covers the security review of feat\/x/);
  commitFiles(dir, { 'src/b.ts': 'y' });
  const stale = runWith(dir, ['ADR-0033']);
  assert.equal(stale.status, 1);
  assert.match(stale.stderr, /but 1 later commit\(s\) touch its paths: review again/);
});

test('ADR-0033: committing the reports due makes none of them stale', () => {
  const entry = (kind: string, at: string, paths: string) => `    - { kind: ${kind}, at: ${at}, paths: [${paths}], skill: none, plugin: none }`;
  const entries = [entry('security', 'pr', '.'), entry('devex', 'pr', '.'), entry('perf', 'pr', 'lib/'), entry('ux', 'release', '.')].join('\n');
  const dir = branched({ adrs: reviewsAdr(entries), branch: 'feat/x', files: { 'package.json': '{"version": "0.1.0"}' }, commits: [{ 'src/a.ts': 'x' }] });
  const read = head(dir);
  const due = ['docs/reviews/feat-x/security.md', 'docs/reviews/feat-x/devex.md', 'docs/releases/v0.1.0/ux.md'];
  for (const path of due) commitFiles(dir, { [path]: report(read) });
  const ok = runWith(dir, ['ADR-0033']);
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  // No perf report is due, so this one is a change like any other.
  commitFiles(dir, { 'docs/reviews/feat-x/perf.md': report(read) });
  const stale = runWith(dir, ['ADR-0033']);
  for (const path of due) assert.match(stale.stderr, new RegExp(`${path} covers \\w+, but 1 later commit\\(s\\) touch its paths: review again`));
});

test('ADR-0033: a draft owes no pr report until it is ready', () => {
  const dir = branched({ adrs: reviewsAdr(), branch: 'feat/x', commits: [{ 'src/a.ts': 'x' }] });
  for (const [args, env] of [[['--draft'], {}], [[], { CI_MERGE_REQUEST_DRAFT: 'true' }]] as const) {
    const r = runWith(dir, ['ADR-0033', ...args], env);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /feat\/x is a draft, no pr report is due until it is ready/);
  }
  const event = join(dir, '..', `event-${Date.now()}.json`);
  writeFileSync(event, JSON.stringify({ pull_request: { draft: true } }));
  assert.equal(runWith(dir, ['ADR-0033'], { GITHUB_EVENT_PATH: event }).status, 0);
  writeFileSync(event, JSON.stringify({ pull_request: { draft: false } }));
  assert.match(runWith(dir, ['ADR-0033'], { GITHUB_EVENT_PATH: event }).stderr, /docs\/reviews\/feat-x\/security\.md is missing/);
});

test('ADR-0033: a report needs a covers commit of the branch and a findings section', () => {
  const dir = branched({ adrs: reviewsAdr(), branch: 'feat/x', commits: [{ 'src/a.ts': 'x' }] });
  commitFiles(dir, { 'docs/reviews/feat-x/security.md': report('0123456789abcdef0123456789abcdef01234567', false) });
  const r = runWith(dir, ['ADR-0033']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /has no ## Findings section/);
  assert.match(r.stderr, /which is not a commit of this branch/);
  // A ref moves with the branch: the report would never go stale.
  commitFiles(dir, { 'docs/reviews/feat-x/security.md': report('HEAD') });
  assert.match(runWith(dir, ['ADR-0033']).stderr, /covers HEAD, which is not a commit id: write the commit's SHA/);
  commitFiles(dir, { 'docs/reviews/feat-x/security.md': '# no frontmatter\n\n## Findings\n' });
  assert.match(runWith(dir, ['ADR-0033']).stderr, /names no covers: commit/);
});

test('ADR-0033: a git read that fails is never an untouched path', () => {
  const dir = branched({ adrs: reviewsAdr(), branch: 'feat/x', commits: [{ 'src/a.ts': 'x' }] });
  // No commit in common with the base, as in a clone too shallow to hold it.
  git(dir, 'switch', '-q', '--orphan', 'feat/y');
  git(dir, 'checkout', '-q', 'feat/x', '--', '.');
  git(dir, 'commit', '-q', '-m', 'chore: new root');
  const r = runWith(dir, ['ADR-0033']);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stderr, /^ADR-0033: git diff failed: .*no merge base/m);
});

test('ADR-0033: with Claude Code, each entry\'s plugin is enabled', () => {
  const off = runWith(branched({ adrs: { ...reviewsAdr(), ...claudeHost } }), ['ADR-0033']);
  assert.equal(off.status, 1);
  assert.match(off.stderr, /the security review needs the claude-security plugin, which \.claude\/settings\.json does not enable/);
  const settings = JSON.stringify({ enabledPlugins: { 'claude-security@ontrack-tools': true } });
  const on = runWith(branched({ adrs: { ...reviewsAdr(`${SECURITY}\n${devexRelease}`), ...claudeHost }, files: { '.claude/settings.json': settings, 'package.json': '{"version": "0.1.0"}' } }), ['ADR-0033']);
  assert.equal(on.status, 0, on.stdout + on.stderr);
  assert.match(runWith(branched({ adrs: reviewsAdr() }), ['ADR-0033']).stdout, /so plugins are not read/);
});

test('ADR-0033: a release review covers the changes since the previous tag', () => {
  const dir = branched({ adrs: reviewsAdr(devexRelease), files: { 'package.json': '{"version": "1.0.0"}', 'src/a.ts': 'x' } });
  git(dir, 'tag', 'v1.0.0');
  const tagged = runWith(dir, ['ADR-0033']);
  assert.equal(tagged.status, 1);
  assert.match(tagged.stderr, /docs\/releases\/v1\.0\.0\/devex\.md is missing/);
  commitFiles(dir, { 'package.json': '{"version": "1.1.0"}', 'README.md': 'x' });
  const untouched = runWith(dir, ['ADR-0033']);
  assert.equal(untouched.status, 0, untouched.stderr);
  assert.match(untouched.stdout, /nothing under the paths of the devex review changed since v1\.0\.0, no devex report is due for v1\.1\.0/);
  commitFiles(dir, { 'src/a.ts': 'y' });
  assert.match(runWith(dir, ['ADR-0033']).stderr, /docs\/releases\/v1\.1\.0\/devex\.md is missing/);
  commitFiles(dir, { 'docs/releases/v1.1.0/devex.md': report(head(dir)) });
  const ok = runWith(dir, ['ADR-0033']);
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.match(ok.stdout, /covers the devex review of v1\.1\.0/);
});

test('ADR-0033: a release review without a version is not checked', () => {
  const dir = branched({ adrs: reviewsAdr(devexRelease), files: { 'pyproject.toml': '[project]\nname = "x"\n', 'src/a.py': 'x' } });
  const r = runWith(dir, ['ADR-0033']);
  assert.equal(r.status, 78, r.stdout + r.stderr);
  assert.match(r.stdout, /no version in package\.json or pyproject\.toml/);
  writeFileSync(join(dir, 'pyproject.toml'), '[project]\nversion = "2.0.0"\n');
  assert.match(runWith(dir, ['ADR-0033']).stderr, /docs\/releases\/v2\.0\.0\/devex\.md is missing/);
});

// --- ADR-0012 highlights: present for the version, and covering every changelog commit.
const highlightsAdr = (notes = 'highlights') => ({ 'ADR-0012-delivery.md': `  delivery:\n    target: none\n    environments: []\n    release_tool: manual\n    release_notes: ${notes}\n    registry: none\n  deployment:\n    manifests: none` });
const highlights = (covers?: string) => `---\ntitle: x 1.1.0\n${covers ? `covers: ${covers}\n` : ''}---\n\nWhat it brings.\n`;
const commitAs = (dir: string, message: string, files: Files = { 'src/a.ts': message }) => {
  commitFiles(dir, files);
  git(dir, 'commit', '-q', '--amend', '-m', message);
};

test('ADR-0012: other release notes read no highlights', () => {
  const r = runWith(branched({ adrs: highlightsAdr('changelog') }), ['ADR-0012']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.doesNotMatch(r.stdout + r.stderr, /highlights/);
});

test('ADR-0012: highlights missing, or without covers', () => {
  const dir = branched({ adrs: highlightsAdr(), files: { 'package.json': '{"version": "1.1.0"}' } });
  const missing = runWith(dir, ['ADR-0012']);
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /delivery\.release_notes is highlights, but docs\/releases\/v1\.1\.0\/highlights\.md is not committed/);
  // On disk but not committed: a clean checkout would not have it.
  mkdirSync(join(dir, 'docs/releases/v1.1.0'), { recursive: true });
  writeFileSync(join(dir, 'docs/releases/v1.1.0/highlights.md'), highlights(head(dir)));
  assert.match(runWith(dir, ['ADR-0012']).stderr, /highlights\.md is not committed/);
  // Committed, then deleted from the working tree: reported, not thrown.
  commitFiles(dir, { 'docs/releases/v1.1.0/highlights.md': highlights(head(dir)) });
  rmSync(join(dir, 'docs/releases/v1.1.0/highlights.md'));
  const deleted = runWith(dir, ['ADR-0012']);
  assert.equal(deleted.status, 1);
  assert.match(deleted.stderr, /highlights\.md is not committed/);
  commitFiles(dir, { 'docs/releases/v1.1.0/highlights.md': highlights() });
  assert.match(runWith(dir, ['ADR-0012']).stderr, /highlights\.md names no covers: commit/);
  commitFiles(dir, { 'docs/releases/v1.1.0/highlights.md': highlights('0123456789abcdef0123456789abcdef01234567') });
  assert.match(runWith(dir, ['ADR-0012']).stderr, /covers 0123456789abcdef0123456789abcdef01234567, which is not a commit of this branch/);
  // A ref moves with each commit, so it would cover commits nobody read.
  commitFiles(dir, { 'docs/releases/v1.1.0/highlights.md': highlights('HEAD') });
  assert.match(runWith(dir, ['ADR-0012']).stderr, /covers HEAD, which is not a commit id: write the commit's SHA/);
});

test('ADR-0012: covers names a commit, never a branch with a hex name', () => {
  const dir = branched({ adrs: highlightsAdr(), files: { 'package.json': '{"version": "1.1.0"}' } });
  const first = head(dir).slice(0, 7);
  commitAs(dir, 'feat: unread');
  // A branch named like the first commit's id, moved to the unread commit.
  git(dir, 'branch', first, 'HEAD');
  commitFiles(dir, { 'docs/releases/v1.1.0/highlights.md': highlights(first) });
  const r = runWith(dir, ['ADR-0012']);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /1 later changelog commit\(s\) are not in it/);
  assert.ok(r.stderr.includes('feat: unread'));
});

test('ADR-0012: a later changelog commit makes the highlights stale', () => {
  const dir = branched({ adrs: highlightsAdr(), files: { 'package.json': '{"version": "1.1.0"}' } });
  commitAs(dir, 'feat: first');
  commitFiles(dir, { 'docs/releases/v1.1.0/highlights.md': highlights(head(dir)) });
  const fresh = runWith(dir, ['ADR-0012']);
  assert.equal(fresh.status, 0, fresh.stdout + fresh.stderr);
  assert.match(fresh.stdout, /docs\/releases\/v1\.1\.0\/highlights\.md covers every changelog commit up to HEAD/);
  commitAs(dir, 'chore: tidy');
  commitAs(dir, 'docs(readme): a word');
  assert.equal(runWith(dir, ['ADR-0012']).status, 0);
  for (const message of ['fix(cli): a bug', 'perf: faster', 'refactor!: drop a flag', 'refactor: x\n\nBREAKING CHANGE: gone']) {
    const d = branched({ adrs: highlightsAdr(), files: { 'package.json': '{"version": "1.1.0"}' } });
    commitFiles(d, { 'docs/releases/v1.1.0/highlights.md': highlights(head(d)) });
    commitAs(d, message);
    const stale = runWith(d, ['ADR-0012']);
    assert.equal(stale.status, 1, message);
    assert.match(stale.stderr, /1 later changelog commit\(s\) are not in it; read them, then move covers:/, message);
    assert.ok(stale.stderr.includes(message.split('\n')[0]), message);
  }
});

test('ADR-0012: the highlights cover the commits up to the version tag', () => {
  const dir = branched({ adrs: highlightsAdr(), files: { 'package.json': '{"version": "1.1.0"}' } });
  commitFiles(dir, { 'docs/releases/v1.1.0/highlights.md': highlights(head(dir)) });
  git(dir, 'tag', 'v1.1.0');
  commitAs(dir, 'feat: after the release');
  const r = runWith(dir, ['ADR-0012']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /covers every changelog commit up to v1\.1\.0/);
});

test('ADR-0012: highlights without a version are not checked', () => {
  const r = runWith(branched({ adrs: highlightsAdr() }), ['ADR-0012']);
  assert.equal(r.status, 78, r.stdout + r.stderr);
  assert.match(r.stdout, /no version in package\.json or pyproject\.toml, so the highlights are not read/);
});

// --- ADR-0012 cadence: when a version goes out. A key given null is absent, as in a ruling taken before revision 6.
const cadence = (when: string | null, train: string | null, tool = 'manual') => {
  const key = (name: string, v: string | null) => (v === null ? '' : `\n    ${name}: ${v}`);
  const adr = `  delivery:\n    target: none\n    environments: []\n    release_tool: ${tool}${key('cadence', when)}${key('train', train)}\n    release_notes: none\n    registry: none\n  deployment:\n    manifests: none`;
  return runWith(wired({ adrs: { 'ADR-0012-delivery.md': adr } }), ['ADR-0012']);
};

test('ADR-0012: each cadence passes, and the check says it does not verify the releases', () => {
  for (const [when, train, said] of [
    ['continuous', 'none', /^ADR-0012: delivery\.cadence is continuous; the check does not verify that releases follow it$/m],
    ['on-demand', 'none', /^ADR-0012: delivery\.cadence is on-demand; the check does not verify that releases follow it$/m],
    ['train', 'every other Tuesday', /^ADR-0012: delivery\.cadence is train \(every other Tuesday\); the check does not verify that releases follow it$/m],
  ] as [string, string, RegExp][]) {
    const r = cadence(when, train);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, said);
  }
  const none = cadence('none', 'none', 'none');
  assert.equal(none.status, 0, none.stdout + none.stderr);
  assert.match(none.stdout, /delivery\.cadence is none, nothing to check/);
});

test('ADR-0012: a cadence or a train at fault is named', () => {
  for (const [when, train, tool, message] of [
    ['', 'none', 'manual', /delivery\.cadence is not set in/],
    ['continuous', '', 'manual', /delivery\.train is not set in/],
    ['continuous', null, 'manual', /delivery\.train is not set in/],
    [null, 'none', 'manual', /delivery\.cadence is not set in/],
    ['weekly', 'none', 'manual', /delivery\.cadence has an unknown value: weekly/],
    ['train', '[Monday, Friday]', 'manual', /delivery\.train is not one value/],
    ['train', 'none', 'manual', /delivery\.cadence is train, but delivery\.train is none/],
    ['on-demand', 'every Monday', 'manual', /delivery\.train is every Monday, but delivery\.cadence is on-demand/],
    ['none', 'none', 'release-please', /delivery\.cadence is none, but delivery\.release_tool is release-please/],
    ['continuous', 'none', 'none', /delivery\.cadence is continuous, but delivery\.release_tool is none/],
  ] as [string | null, string | null, string, RegExp][]) {
    const r = cadence(when, train, tool);
    assert.equal(r.status, 1, `${when} ${train} ${tool}\n${r.stdout}`);
    assert.match(r.stderr, message);
    assert.doesNotMatch(r.stdout, /does not verify that releases/);
  }
  // Both keys are read, so one run reports both.
  assert.match(cadence('', '').stderr, /delivery\.cadence is not set[\s\S]*delivery\.train is not set/);
});

test('ADR-0012: a ruling older than the cadence says what to rule on', () => {
  const r = cadence(null, null);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /delivery\.cadence and delivery\.train are not in .* \(revision 6\): nothing to check until you rule them/);
});

test('ADR-0012: the shipped schema reads the cadence and the train', () => {
  const schema = (when: string, train: string) => check1('ADR-0012-delivery.md', `  delivery:\n    target: none\n    environments: []\n    release_tool: manual\n    cadence: ${when}\n    train: ${train}\n    release_notes: changelog\n    registry: none`);
  const ok = schema('train', 'every other Tuesday');
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  for (const [when, train, key] of [['weekly', 'none', 'cadence'], ['', 'none', 'cadence'], ['train', '', 'train']]) {
    const r = schema(when, train);
    assert.notEqual(r.status, 0);
    assert.match(r.stdout + r.stderr, new RegExp(`delivery\\.${key}`));
  }
});

// --- ADR-0014: the declared labels, signals and sorting ones, against the forge. A `gh` or a `curl` on PATH that
// answers `labels`, or fails when it is null, and records its arguments.
type Label = { id?: number; name: string; description: string | null; is_project_label?: boolean };
const ONTRACK = 'A ruling this repository does not follow yet';
const declared = (...labels: [name: string, means: string][]) => labels.map(([name, means]) => `\n      - name: ${name}\n        means: ${means}`).join('');
const trackingAdr = (signals: string | null, tool = 'github-issues', project = 'o/r', labels: string | null = ' []') => {
  const key = (name: string, body: string | null) => (body === null ? '' : `\n    ${name}:${body}`);
  return { 'ADR-0014-work-tracking.md': `  tracking:\n    tool: ${tool}\n    project: ${project}${key('signals', signals)}${key('labels', labels)}` };
};
function forge14(adrs: Files, labels: Label[] | null, env: Record<string, string> = {}, stderr = 'HTTP 403') {
  const cwd = wired({ adrs });
  const bin = join(cwd, '.fake-bin');
  mkdirSync(bin);
  const fake = (name: string, answer: string) => {
    writeFileSync(join(bin, `${name}.out`), answer);
    writeFileSync(join(bin, name), `#!/bin/sh\necho "$@" >> "${join(cwd, '.argv')}"\n${labels === null ? `echo "${stderr}" >&2; exit 1` : `cat "${join(bin, `${name}.out`)}"`}\n`, { mode: 0o755 });
  };
  fake('gh', (labels ?? []).map((l) => JSON.stringify(l)).join('\n'));
  fake('curl', JSON.stringify(labels ?? []));
  const r = runWith(cwd, ['ADR-0014'], { PATH: [bin, barePath].join(':'), GITHUB_ACTIONS: 'true', ...env });
  return { ...r, calls: existsSync(join(cwd, '.argv')) ? readFileSync(join(cwd, '.argv'), 'utf8') : '' };
}

test('ADR-0014: each declared label is on the forge, and an undeclared one is not reported', () => {
  const r = forge14(trackingAdr(declared(['ontrack', ONTRACK])), [{ name: 'ontrack', description: ONTRACK }, { name: 'bug', description: null }]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /ADR-0014: the label ontrack is on o\/r, as tracking\.signals declares it/);
  assert.doesNotMatch(r.stdout + r.stderr, /bug/);
  assert.match(r.calls, /repos\/o\/r\/labels/);
});

test('ADR-0014: a missing label and another description each print the command that fixes it, and run nothing', () => {
  const adrs = trackingAdr(declared(['ontrack', ONTRACK], ['ontrack:apply', "Start the pull request's apply session"]));
  const r = forge14(adrs, [{ name: 'ontrack:apply', description: null }]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /the label ontrack is not on o\/r; run: gh label create 'ontrack' --description 'A ruling this repository does not follow yet' --repo o\/r$/m);
  assert.match(r.stderr, /the label ontrack:apply on o\/r has no description, .*; run: gh label edit 'ontrack:apply' --description 'Start the pull request'\\''s apply session' --repo o\/r$/m);
  assert.doesNotMatch(r.calls, /label (create|edit)/);
  const other = forge14(trackingAdr(declared(['ontrack', ONTRACK])), [{ name: 'ontrack', description: 'Old' }]);
  assert.equal(other.status, 1);
  assert.match(other.stderr, /the label ontrack on o\/r is described as "Old"/);
});

// GitHub refuses a second label that differs by case alone.
test('ADR-0014: GitHub label names match whatever their case', () => {
  const r = forge14(trackingAdr(declared(['ontrack', ONTRACK])), [{ name: 'Ontrack', description: ONTRACK }]);
  assert.equal(r.status, 0, r.stderr);
});

test('ADR-0014: the labels that sort issues are compared too', () => {
  const adrs = trackingAdr(declared(['ontrack', ONTRACK]), 'github-issues', 'o/r', declared(['bug', 'Something is broken']));
  const ok = forge14(adrs, [{ name: 'ontrack', description: ONTRACK }, { name: 'bug', description: 'Something is broken' }]);
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.match(ok.stdout, /the label bug is on o\/r, as tracking\.labels declares it/);
  const r = forge14(adrs, [{ name: 'bug', description: 'Old' }]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /the label ontrack is not on o\/r/);
  assert.match(r.stderr, /the label bug on o\/r is described as "Old", not as tracking\.labels says; run: gh label edit 'bug'/);
  const alone = forge14(trackingAdr(' []', 'github-issues', 'o/r', declared(['bug', 'x'])), []);
  assert.match(alone.stderr, /the label bug is not on o\/r/);
});

test('ADR-0014: a label is a signal or sorts issues, not both, and both lists are read at once', () => {
  const r = forge14(trackingAdr(declared(['ontrack', ONTRACK]), 'github-issues', 'o/r', declared(['Ontrack', 'x'])), []);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /tracking\.labels entry 1 \(Ontrack\): tracking\.signals already holds ontrack/);
  const two = forge14(trackingAdr('', 'github-issues', 'o/r', ''), []);
  assert.match(two.stderr, /tracking\.signals is not set[\s\S]*tracking\.labels is not set/);
});

test('ADR-0014: an entry at fault is named, before the forge is read', () => {
  const at = (labels: string) => {
    const r = forge14(trackingAdr(labels), []);
    assert.equal(r.status, 1, r.stdout);
    assert.equal(r.calls, '');
    return r.stderr;
  };
  assert.match(at('\n      - name: ontrack'), /tracking\.signals entry 1 \(ontrack\): means is not set/);
  assert.match(at('\n      - means: x'), /tracking\.signals entry 1: name is not set/);
  assert.match(at(declared(['ontrack', 'x'.repeat(101)])), /tracking\.signals entry 1 \(ontrack\): means is not at most 100 characters/);
  assert.match(at(declared(['a', 'x'], ['A', 'y'])), /tracking\.signals entry 2 \(A\): name A appears twice/);
  assert.match(at(''), /tracking\.signals is not set in .*; the ADR is not ruled/);
  assert.match(at(' ontrack'), /tracking\.signals is not a list/);
  // An entry written without its dash is not a ruling without the key.
  assert.match(at('\n      name: ontrack\n      means: x'), /tracking\.signals is not a list/);
  // Every entry is read, so one run names them all.
  assert.match(at('\n      - name: a\n      - name: b'), /entry 1 \(a\)[\s\S]*entry 2 \(b\)/);
});

test('ADR-0014: a meaning of 100 characters passes', () => {
  const means = 'é'.repeat(100);
  assert.equal(forge14(trackingAdr(declared(['ontrack', means])), [{ name: 'ontrack', description: means }]).status, 0);
});

test('ADR-0014: no label, and a ruling older than the key, have nothing to check', () => {
  const none = forge14(trackingAdr(' []'), null);
  assert.equal(none.status, 0, none.stderr);
  assert.match(none.stdout, /tracking\.signals is \[\], nothing to check/);
  assert.match(none.stdout, /tracking\.labels is \[\], nothing to check/);
  const old = forge14(trackingAdr(null, 'github-issues', 'o/r', null), null);
  assert.equal(old.status, 0, old.stderr);
  assert.match(old.stdout, /tracking\.signals is not in .* \(revision 3\): nothing to check until you rule it/);
  assert.match(old.stdout, /tracking\.labels is not in .* \(revision 3\): nothing to check until you rule it/);
  assert.equal(none.calls + old.calls, '');
});

test('ADR-0014: another tracker is not read', () => {
  for (const tool of ['linear', 'jira', 'none']) {
    const r = forge14(trackingAdr(declared(['ontrack', ONTRACK]), tool, 'PLAT'), null);
    assert.equal(r.status, 78, r.stderr);
    assert.match(r.stdout, new RegExp(`tracking\\.tool is ${tool}, whose labels are not read`));
    assert.equal(r.calls, '');
  }
});

test('ADR-0014: a forge that cannot be read leaves the check unchecked, and says why', () => {
  const adrs = trackingAdr(declared(['ontrack', ONTRACK]));
  const unread = (r: ReturnType<typeof forge14>, why: RegExp) => {
    assert.equal(r.status, 78, r.stdout + r.stderr);
    assert.match(r.stdout, why);
  };
  const local = forge14(adrs, [], { GITHUB_ACTIONS: '' });
  unread(local, /ADR-0014: the labels of o\/r are not read outside GitHub Actions/);
  assert.equal(local.calls, '');
  unread(forge14(adrs, null), /gh api failed, so the labels of o\/r cannot be read: HTTP 403.*issues: read/);
  unread(forge14(adrs, null, {}, 'gh: Not Found (HTTP 404)'), tokenHint('ADR-0014'));
  unread(forge14(adrs, [{ name: 'ontrack' } as Label]), /gh api did not return the labels of o\/r as expected/);
  unread(forge14(adrs, [], { PATH: dirname(process.execPath) }), /gh is not installed, so the labels of o\/r cannot be read/);
});

test('ADR-0014: a project that is no repository path is at fault', () => {
  const r = forge14(trackingAdr(declared(['ontrack', ONTRACK]), 'github-issues', 'PLAT'), []);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /tracking\.project is not owner\/repo: PLAT/);
  assert.equal(r.calls, '');
});

const gitlabJob = { GITHUB_ACTIONS: '', GITLAB_CI: 'true', GITLAB_TOKEN: 'glpat-secret', CI_API_V4_URL: 'https://gitlab.example/api/v4', CI_PROJECT_ID: '7' };
test('ADR-0014: on GitLab, the labels of tracking.project are read through the API', () => {
  const adrs = trackingAdr(declared(['ontrack', ONTRACK]), 'gitlab-issues', 'group/sub/project');
  const ok = forge14(adrs, [{ id: 3, name: 'ontrack', description: ONTRACK, is_project_label: true }], gitlabJob);
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.match(ok.calls, /https:\/\/gitlab\.example\/api\/v4\/projects\/group%2Fsub%2Fproject\/labels\?per_page=100&page=1/);
  assert.doesNotMatch(ok.calls, /glpat-secret/);
  const missing = forge14(adrs, [{ id: 3, name: 'Ontrack', description: ONTRACK, is_project_label: true }], gitlabJob);
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /run: glab label create --name 'ontrack' --description 'A ruling this repository does not follow yet' --repo group\/sub\/project$/m);
  const other = forge14(adrs, [{ id: 3, name: 'ontrack', description: null, is_project_label: true }], gitlabJob);
  assert.match(other.stderr, /run: glab label edit --label-id 3 --new-name 'ontrack' --description 'A ruling this repository does not follow yet' --repo group\/sub\/project$/m);
  const both = forge14(adrs, [{ id: 2, name: 'ontrack', description: 'Old', is_project_label: false }, { id: 3, name: 'ontrack', description: ONTRACK, is_project_label: true }], gitlabJob);
  assert.equal(both.status, 0, both.stderr);
  const group = forge14(adrs, [{ id: 3, name: 'ontrack', description: null, is_project_label: false }], gitlabJob);
  assert.equal(group.status, 1);
  assert.match(group.stderr, /it is a label of a parent group: change it there/);
});

test('ADR-0014: on GitLab, every page is read', () => {
  const page = Array.from({ length: 100 }, (_, i) => ({ id: i, name: `l${i}`, description: null }));
  const cwd = wired({ adrs: trackingAdr(declared(['ontrack', ONTRACK]), 'gitlab-issues', 'g/p') });
  const bin = join(cwd, '.fake-bin');
  mkdirSync(bin);
  writeFileSync(join(bin, '1'), JSON.stringify(page));
  writeFileSync(join(bin, '2'), JSON.stringify([{ id: 100, name: 'ontrack', description: ONTRACK }]));
  writeFileSync(join(bin, 'curl'), `#!/bin/sh\nfor a; do :; done\ncat "${bin}/\${a##*page=}"\n`, { mode: 0o755 });
  const paged = runWith(cwd, ['ADR-0014'], { PATH: [bin, barePath].join(':'), ...gitlabJob });
  assert.equal(paged.status, 0, paged.stdout + paged.stderr);
});

test('ADR-0014: GitLab labels that cannot be read leave the check unchecked', () => {
  const adrs = trackingAdr(declared(['ontrack', ONTRACK]), 'gitlab-issues', 'g/p');
  for (const [env, why] of [
    [{ ...gitlabJob, GITLAB_CI: '' }, /not read outside GitLab CI/],
    [{ ...gitlabJob, GITLAB_TOKEN: '' }, /not read, GITLAB_TOKEN is not set/],
    [gitlabJob, /the GitLab API failed, so the labels of g\/p cannot be read: HTTP 403/],
  ] as [Record<string, string>, RegExp][]) {
    const r = forge14(adrs, null, env);
    assert.equal(r.status, 78, r.stdout + r.stderr);
    assert.match(r.stdout, why);
  }
});

// --- ADR-0034 work in progress: the ready pull requests, ranked, and the size of this one. A `gh` on PATH
// answers the open pull requests as `gh api --jq` prints them, or fails when they are null.
type Pull = { number: number; draft?: boolean; bot?: boolean; ref?: string; body?: string | null };
const wipAdr = (open = '3', size = 'none'): Files => ({ 'ADR-0034-work-in-progress.md': `  wip:\n    open_prs: ${open}\n    pr_size: ${size}` });
const wipRepo = (adrs: Files = wipAdr(), commits: Files[] = [], files: Files = {}) => branched({ adrs, files, branch: 'feat/x', commits });
function wip34(cwd: string, number: number, pulls: Pull[] | null, env: Record<string, string> = {}, stderr = 'HTTP 403') {
  const bin = join(cwd, '.fake-bin');
  mkdirSync(bin, { recursive: true });
  const answer = (pulls ?? []).map((p) => JSON.stringify({ draft: false, bot: false, ref: `feat/n${p.number}`, body: null, ...p })).join('\n');
  writeFileSync(join(bin, 'pulls'), answer);
  writeFileSync(join(bin, 'gh'), `#!/bin/sh\necho "$@" >> "${join(bin, 'argv')}"\n${pulls === null ? `echo "${stderr}" >&2; exit 1` : `cat "${join(bin, 'pulls')}"`}\n`, { mode: 0o755 });
  writeFileSync(join(bin, 'event.json'), JSON.stringify({ pull_request: { number, draft: false, body: 'Oversized: stale event' } }));
  const r = runWith(cwd, ['ADR-0034'], {
    PATH: [bin, barePath].join(':'), GITHUB_ACTIONS: 'true', GITHUB_REPOSITORY: 'o/r', GITHUB_EVENT_PATH: join(bin, 'event.json'), GITHUB_BASE_REF: 'main', ...env,
  });
  return { ...r, calls: existsSync(join(bin, 'argv')) ? readFileSync(join(bin, 'argv'), 'utf8') : '' };
}
const ready = (...numbers: number[]): Pull[] => numbers.map((number) => ({ number }));

test('ADR-0034: the ready pull requests with the lowest numbers hold the places', () => {
  const dir = wipRepo();
  // The forge answers the newest first.
  for (const n of [4, 7, 9]) {
    const r = wip34(dir, n, ready(12, 9, 7, 4));
    assert.equal(r.status, 0, r.stdout + r.stderr);
  }
  const r = wip34(dir, 12, ready(12, 9, 7, 4));
  assert.equal(r.status, 1);
  assert.match(r.stderr, /ADR-0034: .*#4, #7, #9/);
  assert.match(r.stderr, /run this job again/);
});

test('ADR-0034: drafts, bots and the release pull request take no place and never fail on the count', () => {
  const adrs = { ...wipAdr('1'), ...releaseAdr('release-please') };
  const pulls: Pull[] = [{ number: 1, draft: true }, { number: 2, bot: true }, { number: 3, ref: 'release-please--branches--main' }, ...ready(4, 5), { number: 6, draft: true }, { number: 7, bot: true }, { number: 8, ref: 'release-please--branches--v1' }];
  for (const n of [4, 1, 2, 3, 6, 7, 8]) {
    const r = wip34(wipRepo(adrs), n, pulls);
    assert.equal(r.status, 0, `#${n}: ${r.stdout}${r.stderr}`);
  }
  assert.match(wip34(wipRepo(adrs), 5, pulls).stderr, /#4/);
  // Without a ruling that names the tool, its branch name exempts nothing.
  assert.equal(wip34(wipRepo(wipAdr('1')), 8, pulls).status, 1);
});

test('ADR-0034: what the forge holds is not checked without it, or outside a pull request', () => {
  const unread = (r: { status: number | null; stdout: string; stderr: string }, why: RegExp) => {
    assert.equal(r.status, 78, r.stdout + r.stderr);
    assert.match(r.stdout, why);
  };
  const local = wip34(wipRepo(), 1, ready(1), { GITHUB_ACTIONS: '' });
  unread(local, /ADR-0034: the open pull requests are not read outside GitHub Actions/);
  assert.equal(local.calls, '');
  unread(wip34(wipRepo(), 1, null), /gh api failed, so the open pull requests cannot be read: HTTP 403.*pull-requests: read/);
  unread(wip34(wipRepo(), 1, null, {}, 'gh: Not Found (HTTP 404)'), tokenHint('ADR-0034'));
  const push = wip34(wipRepo(), 1, ready(1), { GITHUB_EVENT_PATH: '' });
  unread(push, /ADR-0034: this run is on no pull request.*not read/);
  assert.equal(push.calls, '');
  // Closed while the job waited.
  unread(wip34(wipRepo(), 9, ready(1)), /#9 is not among the open pull requests/);
  // The default branch is no pull request, whatever its size.
  unread(runWith(branched({ adrs: wipAdr('none', '400') }), ['ADR-0034']), /main is the default branch/);
});

test('ADR-0034: none turns a rule off, and an empty or unknown value is at fault', () => {
  const off = wip34(wipRepo(wipAdr('none', 'none'), [{ 'a.txt': lines(900) }]), 9, ready(1, 2, 3, 9));
  assert.equal(off.status, 0, off.stderr);
  assert.match(off.stdout, /wip\.open_prs is none, nothing to check/);
  assert.match(off.stdout, /wip\.pr_size is none, nothing to check/);
  assert.equal(off.calls, '');
  // Both keys are read, so one run reports both.
  const empty = wip34(wipRepo(wipAdr('', '')), 1, ready(1));
  assert.equal(empty.status, 1);
  assert.match(empty.stderr, /wip\.open_prs is not set in .*; the ADR is not ruled/);
  assert.match(empty.stderr, /wip\.pr_size is not set in .*; the ADR is not ruled/);
  for (const value of ['0', '-1', '2.5', 'many']) {
    assert.match(wip34(wipRepo(wipAdr(value)), 1, ready(1)).stderr, /wip\.open_prs is not a positive whole number or none/, value);
  }
});

const lines = (n: number) => 'x\n'.repeat(n);
const sized = (commits: Files[], body: string | null = null, files: Files = {}, env: Record<string, string> = {}) =>
  wip34(wipRepo(wipAdr('none', '400'), commits, files), 1, [{ number: 1, body }], env);

test('ADR-0034: a pull request over the size gives its reason in the description, read live', () => {
  const at = sized([{ 'a.txt': lines(400) }]);
  assert.equal(at.status, 0, at.stderr);
  assert.match(at.stdout, /400 changed lines/);
  // Within the size, nothing is asked of the forge.
  assert.equal(at.calls, '');
  for (const body of [null, 'Big.', 'Oversized:', 'Oversized: \r\nNext line', 'Oversized: <!-- reason -->', 'Oversized: <reason>', '<!--\nOversized: reason\n-->', '<!--\nOversized: in a comment left open', 'Not Oversized: x']) {
    const r = sized([{ 'a.txt': lines(401) }], body);
    assert.equal(r.status, 1, String(body));
    assert.match(r.stderr, /401 changed lines, over wip\.pr_size: 400.*Oversized: <reason>/);
  }
  const ok = sized([{ 'a.txt': lines(401) }], 'Why.\r\n\r\nOversized: a mass rename\r\n');
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /Oversized: a mass rename$/m);
});

test('ADR-0034: an oversized branch is not checked when its description cannot be read', () => {
  const r = sized([{ 'a.txt': lines(401) }], null, {}, { GITHUB_ACTIONS: '' });
  assert.equal(r.status, 78, r.stderr);
  assert.match(r.stdout, /401 changed lines, over wip\.pr_size: 400.*Oversized: <reason>/);
  assert.match(r.stdout, /not read outside GitHub Actions/);
});

test('ADR-0034: the size leaves out generated files and counts additions and deletions', () => {
  const attributes = { '.gitattributes': 'lock.json linguist-generated\ngen/** linguist-generated=true\nsrc/** -linguist-generated\n', 'old.txt': lines(200), 'moved.txt': Array.from({ length: 300 }, (_, i) => `line ${i}\n`).join('') };
  const dir = wipRepo(wipAdr('none', '400'), [{ 'lock.json': lines(900), 'gen/deep/a b.ts': lines(900), 'src/é.ts': 'y\n'.repeat(150) }], attributes);
  git(dir, 'rm', '-q', 'old.txt');
  git(dir, 'mv', 'moved.txt', 'src/moved.txt');
  git(dir, 'commit', '-q', '-m', 'chore: move');
  const r = wip34(dir, 1, ready(1));
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /350 changed lines/);
});

test('ADR-0034: a pull request from the default branch of a fork is sized', () => {
  const dir = wipRepo(wipAdr('none', '400'), [{ 'a.txt': lines(401) }]);
  const r = wip34(dir, 1, ready(1), { GITHUB_HEAD_REF: 'main' });
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stderr, /401 changed lines/);
});

test('ADR-0034: the size is read against the branch the pull request targets', () => {
  const dir = wipRepo(wipAdr('none', '400'), [{ 'a.txt': lines(900) }]);
  git(dir, 'update-ref', 'refs/remotes/origin/feat/below', 'HEAD');
  commitFiles(dir, { 'b.txt': lines(10) });
  const r = wip34(dir, 1, ready(1), { GITHUB_BASE_REF: 'feat/below' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /10 changed lines/);
});

// On GitLab, a `curl` on PATH answers the merge requests, then each author.
type Merge = { iid: number; draft?: boolean; source_branch?: string; description?: string | null; author?: number };
function gl34(adrs: Files, iid: number, merges: Merge[], env: Record<string, string> = {}, commits: Files[] = []) {
  const cwd = wipRepo({ ...adrs, ...onGitLab() }, commits);
  const bin = join(cwd, '.fake-bin');
  mkdirSync(bin);
  writeFileSync(join(bin, 'mrs'), JSON.stringify(merges.map((m) => ({ draft: false, source_branch: 'feat/y', description: null, ...m, author: { id: m.author ?? 1 } }))));
  // User 99 is a bot.
  writeFileSync(join(bin, 'curl'), `#!/bin/sh\ncat > /dev/null\ncase "$*" in\n*/users/99*) echo '{"bot":true}' ;;\n*/users/*) echo '{"bot":false}' ;;\n*projects/7/merge_requests?state=opened*) cat "${join(bin, 'mrs')}" ;;\n*) exit 22 ;;\nesac\n`, { mode: 0o755 });
  return runWith(cwd, ['ADR-0034'], {
    PATH: [bin, barePath].join(':'), GITLAB_CI: 'true', GITLAB_TOKEN: 'glpat-secret', CI_API_V4_URL: 'https://gitlab.example/api/v4',
    CI_MERGE_REQUEST_IID: String(iid), CI_MERGE_REQUEST_PROJECT_ID: '7', CI_MERGE_REQUEST_TARGET_BRANCH_NAME: 'main', ...env,
  });
}

test('ADR-0034: on GitLab, the same rules apply to merge requests', () => {
  const adrs = { ...wipAdr('1', '400'), ...releaseAdr('releaser-pleaser') };
  const merges: Merge[] = [{ iid: 6 }, { iid: 5, description: 'Oversized: a mass rename' }, { iid: 3, source_branch: 'releaser-pleaser--branches--main' }, { iid: 2, author: 99 }, { iid: 1, draft: true }];
  for (const iid of [1, 2, 3, 5]) {
    const r = gl34(adrs, iid, merges);
    assert.equal(r.status, 0, `!${iid}: ${r.stdout}${r.stderr}`);
  }
  const over = gl34(adrs, 6, merges);
  assert.equal(over.status, 1);
  assert.match(over.stderr, /!6 waits for a place.*!5 holds it/);
  assert.equal(gl34(adrs, 5, merges, {}, [{ 'a.txt': lines(401) }]).status, 0);
  const noToken = gl34(adrs, 5, merges, { GITLAB_TOKEN: '' });
  assert.equal(noToken.status, 78, noToken.stderr);
  assert.match(noToken.stdout, /the open merge requests are not read, GITLAB_TOKEN is not set/);
  assert.match(gl34(adrs, 5, merges, { CI_MERGE_REQUEST_IID: '' }).stdout, /this run is on no merge request/);
});
