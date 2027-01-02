// What the checks ask of the branch's history: which branch this is, where it
// starts, what a version holds, and what came after a report's `covers:` commit.
// It reads git and judges nothing: each check decides what its answer means.
// A git read that fails throws HistoryError, so it never passes for "nothing found".
import { spawnSync } from 'node:child_process';

/** A question git could not answer. The message does not name the ADR: the caller does. */
export class HistoryError extends Error {}

/** `breaking` when its subject has a `!` or its body a BREAKING CHANGE footer; `id` is abbreviated. */
export type Commit = { id: string; subject: string; breaking: boolean };

function run(root: string, args: string[], input?: string) {
  const r = spawnSync('git', args, { cwd: root, encoding: 'utf8', input, maxBuffer: 64 * 1024 * 1024 });
  if (r.error) throw new HistoryError(`git ${args[0]} did not run: ${r.error.message}`);
  const failed = () => new HistoryError(`git ${args[0]} failed: ${r.stderr.trim() || `exit code ${r.status}`}`);
  return { status: r.status ?? -1, out: r.stdout.trim(), err: r.stderr.trim(), failed };
}

// git's output. `none` holds the exit codes that mean "nothing found" for that
// command; any other failure throws.
function git(root: string, args: string[], none: number[] = [], input?: string): string {
  const { status, out, failed } = run(root, args, input);
  if (status === 0) return out;
  if (none.includes(status)) return '';
  throw failed();
}

const lines = (text: string) => text.split('\n').filter(Boolean);
const isCommit = (root: string, rev: string) =>
  git(root, ['rev-parse', '--verify', '--quiet', '--end-of-options', `${rev}^{commit}`], [1]) !== '';

// Whether `rev` names an object, readable or not: HEAD does not before the
// first commit. A commit it names but git cannot read then fails where it is read.
const names = (root: string, rev: string) => git(root, ['rev-parse', '--verify', '--quiet', '--end-of-options', rev], [1]) !== '';

// Whether `end` holds `commit`. git also exits 1 when it cannot read a commit on
// the way, as in a damaged clone: only what it prints tells that from a no.
function holds(root: string, end: string, commit: string): boolean {
  const { status, err, failed } = run(root, ['merge-base', '--is-ancestor', commit, end]);
  if (status === 0) return true;
  if (status === 1 && !err) return false;
  throw failed();
}

// The branch origin/HEAD points to; '' when it is not set.
const remoteDefault = (root: string) =>
  git(root, ['symbolic-ref', '--quiet', '--short', 'refs/remotes/origin/HEAD'], [1]).replace(/^origin\//, '');

/** The branch `origin/HEAD` points to, or `main` when it is not set. */
export const defaultBranch = (root: string): string => remoteDefault(root) || 'main';

/**
 * The branch a check reads: `given`, else the one the CI names (GitHub Actions
 * and GitLab CI check out a detached HEAD), else the current one. `name` is
 * empty on a detached checkout the CI says nothing of, as in a tag pipeline.
 * `guessed` says that `origin/HEAD` is not set, so `main` was taken for the default.
 */
export function currentBranch(root: string, given = ''): { name: string; isDefault: boolean; guessed: boolean } {
  const { GITHUB_HEAD_REF, CI_MERGE_REQUEST_SOURCE_BRANCH_NAME, CI_COMMIT_BRANCH } = process.env;
  const name = given || GITHUB_HEAD_REF || CI_MERGE_REQUEST_SOURCE_BRANCH_NAME || CI_COMMIT_BRANCH || git(root, ['branch', '--show-current']);
  return { name, isDefault: name === defaultBranch(root), guessed: !remoteDefault(root) };
}

/**
 * The base of the commits a check reads, `<base>..HEAD`: `from`, or null to read
 * every commit. A repository with no `origin` yet (a new project, no remote, no
 * remote-tracking ref) has no default base: every commit is new. Throws when
 * `from` is otherwise not a commit.
 */
export function baseOf(root: string, from: string): string | null {
  if (isCommit(root, from)) return from;
  // Its URL, not its name: a global `remote.origin.fetch` makes `git remote` list an origin no one added.
  const origin = git(root, ['config', '--get', 'remote.origin.url'], [1]) || git(root, ['for-each-ref', '--count=1', 'refs/remotes/origin/']);
  if (from === 'origin/HEAD' && !origin) return null;
  throw new HistoryError(`${from} is not a commit here, so no commit was scanned; fetch it (git remote set-head origin --auto sets origin/HEAD), or pass the base with --from <ref>`);
}

/**
 * The base of a pull request: `from` when it is not the default, else the branch
 * the CI says it targets, which is not always the default one, else `from`.
 */
export const targetOf = (from: string): string => (from === 'origin/HEAD' && ciTarget() ? `origin/${ciTarget()}` : from);

/** The branch the CI says this run's pull request targets; '' outside a pull request. */
export const ciTarget = (): string => process.env.GITHUB_BASE_REF || process.env.CI_MERGE_REQUEST_TARGET_BRANCH_NAME || '';

/**
 * The lines the branch adds and removes since `base`. A moved file counts its
 * edits alone, a binary one nothing, and nor does a file that `.gitattributes`
 * marks `linguist-generated`.
 */
export function changedLines(root: string, base: string): number {
  // With -z, a move is `added\tremoved\t`, then the old and the new path.
  const fields = git(root, ['diff', '--numstat', '-z', '--find-renames', `${base}...HEAD`]).split('\0');
  const files: { path: string; lines: number }[] = [];
  for (let i = 0; i < fields.length - 1; i += 1) {
    const [, added, removed, path] = fields[i].match(/^(\S+)\t(\S+)\t([\s\S]*)$/)!;
    files.push({ path: path || fields[(i += 2)], lines: (Number(added) || 0) + (Number(removed) || 0) });
  }
  if (!files.length) return 0;
  const attributes = git(root, ['check-attr', '-z', 'linguist-generated', '--stdin'], [], files.map((f) => `${f.path}\0`).join('')).split('\0');
  // `path`, `attribute`, `value`, for each file in turn.
  return files.reduce((sum, f, n) => sum + (['set', 'true'].includes(attributes[3 * n + 2]) ? 0 : f.lines), 0);
}

/** Whether the branch changes `paths` against `base`; without a base, whether any commit does. */
export function branchTouches(root: string, base: string | null, paths: string[]): boolean {
  if (base === null) return rangeTouches(root, null, 'HEAD', paths);
  return git(root, ['diff', '--name-only', `${base}...HEAD`, '--', ...paths]) !== '';
}

/** Whether a commit after `start`, up to `end`, touches `paths`; every commit up to `end` when `start` is null. */
export const rangeTouches = (root: string, start: string | null, end: string, paths: string[]): boolean =>
  // A repository before its first commit has no HEAD to read, and nothing touched.
  (start !== null || names(root, end)) && git(root, ['log', '-1', '--no-show-signature', '--format=%H', start === null ? end : `${start}..${end}`, '--', ...paths]) !== '';

/**
 * The commits of a version: after `previous`, the tag before it (null for a
 * first version), up to `end`, its own tag once it exists, `HEAD` until then.
 */
export function versionRange(root: string, version: string): { previous: string | null; end: string } {
  const [tag] = lines(git(root, ['tag', '--list', `v${version}`, `*-v${version}`]));
  const last = tag ? `${tag}^` : 'HEAD';
  const tagged = names(root, last) && git(root, ['tag', '--merged', last]) !== '';
  return { previous: tagged ? git(root, ['describe', '--tags', '--abbrev=0', last]) : null, end: tag ?? 'HEAD' };
}

/**
 * The commits after `covers`, the commit a report says it read, up to `end`,
 * newest first, and only those that touch `paths` when given. `refused` says
 * why `covers` cannot be used: it must be the SHA of a commit that `end`
 * holds, never a ref, which moves while the report stays.
 */
export function commitsAfter(root: string, covers: string, end: string, paths: string[] = []): { commits: Commit[] } | { refused: string } {
  if (!/^[0-9a-f]{7,64}$/i.test(covers)) return { refused: "which is not a commit id: write the commit's SHA" };
  // The objects the id abbreviates, never a ref: a branch named `deadbee` would
  // move. cat-file exits 128 on an object the repository lacks.
  const ids = lines(git(root, ['rev-parse', `--disambiguate=${covers}`])).filter((o) => git(root, ['cat-file', '-t', o], [128]) === 'commit');
  if (ids.length !== 1 || !holds(root, end, ids[0])) return { refused: 'which is not a commit of this branch' };
  const log = (...args: string[]) => lines(git(root, ['log', '--no-show-signature', ...args, `${ids[0]}..${end}`, '--', ...paths]));
  const footers = new Set(log('--format=%h', '-E', '--grep=^BREAKING[ -]CHANGE:'));
  return {
    commits: log('--format=%h %s').map((l) => {
      const [id, ...rest] = l.split(' ');
      const subject = rest.join(' ');
      return { id, subject, breaking: footers.has(id) || /^\w+(?:\([^)]*\))?!:/.test(subject) };
    }),
  };
}
