import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { HistoryError, baseOf, branchTouches, commitsAfter, currentBranch, defaultBranch, rangeTouches, versionRange } from './branch-history.ts';

// The CI that runs these tests names its own branch.
for (const name of ['GITHUB_HEAD_REF', 'CI_MERGE_REQUEST_SOURCE_BRANCH_NAME', 'CI_COMMIT_BRANCH']) delete process.env[name];

// A repository on `main` with no commit and no remote.
function empty() {
  const dir = mkdtempSync(join(tmpdir(), 'history-'));
  const git = (...args: string[]) => {
    const r = spawnSync('git', args, { cwd: dir, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim();
  };
  git('init', '-q', '-b', 'main');
  for (const [k, v] of [['user.email', 'test@example.invalid'], ['user.name', 'Test'], ['commit.gpgsign', 'false'], ['tag.gpgsign', 'false']]) git('config', k, v);
  // One commit that writes `path`; returns its SHA.
  const commit = (message: string, path = 'README.md') => {
    mkdirSync(join(dir, 'src'), { recursive: true });
    writeFileSync(join(dir, path), message);
    git('add', '.');
    git('commit', '-q', '-m', message);
    return git('rev-parse', 'HEAD');
  };
  return { dir, git, commit };
}

test('branch: its name, and whether it is the default one', () => {
  const { dir, git, commit } = empty();
  commit('chore: init');
  assert.deepEqual(currentBranch(dir), { name: 'main', isDefault: true, guessed: true });
  git('switch', '-q', '-c', 'master');
  assert.deepEqual(currentBranch(dir), { name: 'master', isDefault: false, guessed: true });
  git('symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/team/trunk');
  git('update-ref', 'refs/remotes/origin/team/trunk', 'HEAD');
  assert.equal(defaultBranch(dir), 'team/trunk');
  assert.deepEqual(currentBranch(dir, 'team/trunk'), { name: 'team/trunk', isDefault: true, guessed: false });
  git('switch', '-q', '--detach');
  assert.equal(currentBranch(dir).name, '');
  process.env.GITHUB_HEAD_REF = 'feat/x';
  try {
    assert.equal(currentBranch(dir).name, 'feat/x');
    assert.equal(currentBranch(dir, 'fix/y').name, 'fix/y');
  } finally {
    delete process.env.GITHUB_HEAD_REF;
  }
});

test('base: none without origin, refused when it is not a commit', () => {
  const { dir, git, commit } = empty();
  assert.equal(baseOf(dir, 'origin/HEAD'), null);
  assert.equal(branchTouches(dir, null, ['src/']), false);
  commit('feat: a', 'src/a.ts');
  assert.equal(branchTouches(dir, null, ['src/']), true);
  assert.equal(branchTouches(dir, null, ['docs/']), false);
  assert.throws(() => baseOf(dir, 'develop'), /^Error: develop is not a commit here/);
  git('remote', 'add', 'origin', 'https://example.invalid/x.git');
  assert.throws(() => baseOf(dir, 'origin/HEAD'), HistoryError);
  git('switch', '-q', '-c', 'feat/x');
  commit('docs: b');
  assert.equal(baseOf(dir, 'main'), 'main');
  assert.equal(branchTouches(dir, 'main', ['src/']), false);
  assert.equal(branchTouches(dir, 'main', ['README.md']), true);
});

test('base: a remote.origin setting without a URL is no origin', () => {
  const { dir, git } = empty();
  // As a global gitconfig that fetches pull request refs leaves it.
  git('config', 'remote.origin.fetch', '+refs/pull/*/head:refs/remotes/origin/pr/*');
  assert.equal(baseOf(dir, 'origin/HEAD'), null);
});

test('version: from the previous tag to its own, or HEAD', () => {
  const { dir, git, commit } = empty();
  commit('feat: a', 'src/a.ts');
  assert.deepEqual(versionRange(dir, '1.0.0'), { previous: null, end: 'HEAD' });
  // A tag on the first commit has nothing before it.
  git('tag', 'v1.0.0');
  assert.deepEqual(versionRange(dir, '1.0.0'), { previous: null, end: 'v1.0.0' });
  commit('docs: b');
  assert.deepEqual(versionRange(dir, '1.1.0'), { previous: 'v1.0.0', end: 'HEAD' });
  assert.equal(rangeTouches(dir, 'v1.0.0', 'HEAD', ['src/']), false);
  assert.equal(rangeTouches(dir, null, 'HEAD', ['src/']), true);
  git('tag', 'pkg-v1.1.0');
  assert.deepEqual(versionRange(dir, '1.1.0'), { previous: 'v1.0.0', end: 'pkg-v1.1.0' });
});

test('covers: the commits after it, and those on the paths', () => {
  const { dir, commit } = empty();
  const first = commit('chore: init');
  commit('feat(api)!: a', 'src/a.ts');
  commit('docs: b\n\nBREAKING CHANGE: c');
  const last = commit('docs: d');
  const after = (covers: string, paths?: string[]) => {
    const r = commitsAfter(dir, covers, 'HEAD', paths);
    return 'refused' in r ? r.refused : r.commits.map((c) => [c.subject, c.breaking]);
  };
  assert.deepEqual(after(first), [['docs: d', false], ['docs: b', true], ['feat(api)!: a', true]]);
  assert.deepEqual(after(first.slice(0, 7), ['src/']), [['feat(api)!: a', true]]);
  assert.deepEqual(after(last), []);
});

test('covers: a SHA the branch holds, never a ref', () => {
  const { dir, git, commit } = empty();
  const first = commit('chore: init');
  git('tag', 'v1.0.0');
  git('switch', '-q', '-c', 'other');
  const elsewhere = commit('feat: elsewhere');
  git('switch', '-q', 'main');
  const refused = (covers: string) => {
    const r = commitsAfter(dir, covers, 'HEAD');
    return 'refused' in r ? r.refused : '';
  };
  for (const ref of ['HEAD', 'main', 'v1.0.0', 'HEAD~1', '--all']) assert.match(refused(ref), /not a commit id/, ref);
  for (const sha of [elsewhere, '0123456789abcdef0123456789abcdef01234567', git('rev-parse', 'HEAD^{tree}')]) assert.match(refused(sha), /not a commit of this branch/, sha);
  assert.equal(refused(first), '');
});

test('covers: a commit git cannot read on the way is a failure, not a no', () => {
  const { dir, commit } = empty();
  const first = commit('chore: init');
  const lost = commit('feat: a');
  commit('feat: b');
  rmSync(join(dir, '.git', 'objects', lost.slice(0, 2), lost.slice(2)));
  assert.throws(() => commitsAfter(dir, first, 'HEAD'), /^Error: git merge-base failed: /);
});

test('a HEAD git cannot read is a failure, not an empty history', () => {
  const { dir, commit } = empty();
  assert.equal(rangeTouches(dir, null, 'HEAD', ['.']), false);
  const lost = commit('chore: init');
  rmSync(join(dir, '.git', 'objects', lost.slice(0, 2), lost.slice(2)));
  assert.throws(() => rangeTouches(dir, null, 'HEAD', ['.']), HistoryError);
  assert.throws(() => versionRange(dir, '1.0.0'), HistoryError);
});

test('a git read that fails throws', () => {
  const dir = mkdtempSync(join(tmpdir(), 'no-git-'));
  assert.throws(() => currentBranch(dir), (e) => e instanceof HistoryError && /^git branch failed: .*not a git repository/.test(e.message));
  assert.throws(() => defaultBranch(join(dir, 'missing')), /git symbolic-ref did not run/);
});
