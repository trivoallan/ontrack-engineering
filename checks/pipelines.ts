// The pipelines a repository commits, read once as YAML: GitHub Actions
// workflows and .gitlab-ci.yml. The checks see triggers, jobs and scans, never
// the text. Every shape the forge accepts reads the same; a file it would
// refuse throws, so that no fault passes unread. Judges nothing.
import { parseAllDocuments, type CollectionTag } from 'yaml';
import { z } from 'zod';

/** A pipeline file that cannot be read: the check must fail, whatever it looks for. */
export class PipelineError extends Error {}

/** What a job scans with: a scanner's name, or `upload-sarif` for results sent to code scanning. */
export type Scan = string;

export type Trigger = { branches?: string[]; tags?: string[]; types?: string[]; paths: boolean };
/** `uses` has no `@ref`; `env` holds the workflow's and the job's too. */
export type Step = { uses: string; run: string; with: Record<string, string>; env: Record<string, string>; scans: Scan[] };
export type Job = {
  id: string;
  /** The checks it reports: its id, and its literal `name:`. */
  checks: string[];
  /** It calls a reusable workflow, whose jobs are not read. */
  reusable: boolean;
  if: string;
  runsOn: string[];
  timeout: string | null;
  /** The scopes it may write, its own or the workflow's (`write-all` as is); null when neither declares permissions. */
  writes: string[] | null;
  /** The secrets it reads, GITHUB_TOKEN aside. */
  secrets: string[];
  environment: boolean;
  steps: Step[];
  scans: Scan[];
};
export type Workflow = {
  file: string;
  /** Each event of `on:`, with its filters. */
  on: Map<string, Trigger>;
  concurrency: { group: string; cancel: string } | null;
  jobs: Job[];
};

export type GitlabJob = {
  id: string;
  timeout: string | null;
  interruptible: boolean;
  cached: boolean;
  /** `changes:` decides whether it runs. */
  changes: boolean;
  environment: boolean;
  release: boolean;
  idTokens: boolean;
  secrets: boolean;
  scans: Scan[];
};
export type GitlabPipeline = {
  /** `changes:` decides whether the pipeline runs. */
  changes: boolean;
  /** A `workflow: rules` entry keeps the default branch from being cancelled. */
  keepsDefaultBranch: boolean;
  /** The jobs that run, with what `extends:`, `default:` and the global `cache:` give them. */
  jobs: GitlabJob[];
};

// --- What a scan is, for both forges.

const SCANNERS = new Set(['grype', 'trivy', 'semgrep', 'codeql', 'zizmor', 'gitleaks', 'betterleaks']);
const SCAN_ACTIONS: Record<string, Scan> = {
  'anchore/scan-action': 'grype',
  'github/codeql-action/analyze': 'codeql',
  'github/codeql-action/upload-sarif': 'upload-sarif',
  'zizmorcore/zizmor-action': 'zizmor',
};
// The commands of a shell script, each as its words, unquoted. Quotes, comments,
// arithmetic and here-documents hold no command, save in a `$( )` or backticks.
// `literal` reads a text that only such a substitution can run from.
// ponytail: a lexer, not a shell: it expands nothing.
function commands(script: string, literal = false): string[][] {
  // An expression may hold quotes and `||`, which are not the shell's.
  const s = script.replace(/\$\{\{.*?\}\}/gs, '_').replace(/\r\n/g, '\n');
  const out: string[][] = [];
  let i = 0;
  // Where the arithmetic that opens at `at` with `((` ends, or -1 for nested subshells.
  const arithmeticEnd = (at: number) => {
    if (!s.startsWith('((', at)) return -1;
    let depth = 0;
    for (let j = at; j < s.length; j++) {
      if (s[j] === '(') depth++;
      else if (s[j] === ')' && --depth === 1) return s[j + 1] === ')' ? j + 1 : -1;
    }
    return -1;
  };
  const read = (until: string, text = false) => {
    let words: string[] = [];
    let word = '';
    let inWord = false;
    let quote = text ? 'text' : '';
    const hereDocs: { end: string; quoted: boolean }[] = [];
    const add = (c: string) => { word += c; inWord = true; };
    const endWord = () => { if (inWord) words.push(word); word = ''; inWord = false; };
    const endCommand = () => { endWord(); if (words.length) out.push(words); words = []; };
    for (; i < s.length; i++) {
      const c = s[i];
      const here = !quote && s[i - 1] !== '<' && /^<<-?[ \t]*(["'\\]?)([A-Za-z_]\w*)["']?/.exec(s.slice(i, i + 80));
      const arithmetic = c === '$' ? arithmeticEnd(i + 1) : c === '(' && !quote ? arithmeticEnd(i) : -1;
      if (quote === "'") {
        if (c === "'") quote = '';
        else add(c);
      } else if (c === '\\') {
        if (s[++i] !== '\n') add(s[i] ?? '');
      } else if (arithmetic !== -1) {
        out.push(...commands(s.slice(i, arithmetic).replace(/^\$?\(\(/, ''), true));
        i = arithmetic;
        add('_');
      } else if ((c === '$' && s[i + 1] === '(') || (c === '`' && until !== '`')) {
        i += c === '$' ? 2 : 1;
        read(c === '$' ? ')' : '`');
        add('_');
      } else if (quote) {
        if (c === quote) quote = '';
        else add(c);
      } else if (c === until) {
        endCommand();
        return;
      } else if (c === '"' || c === "'") {
        quote = c;
        add('');
      } else if (c === '#' && !inWord) {
        while (i + 1 < s.length && s[i + 1] !== '\n') i++;
      } else if (here) {
        endWord();
        hereDocs.push({ end: here[2], quoted: here[1] !== '' });
        i += here[0].length - 1;
      } else if (c === '(') {
        endCommand();
        i++;
        read(')');
      } else if (c === ')') {
        // The pattern of a `case`, not a command.
        endWord();
        words = [];
      } else if (c === '\n') {
        endCommand();
        for (const { end, quoted } of hereDocs.splice(0)) {
          const body: string[] = [];
          while (i < s.length) {
            const next = s.indexOf('\n', i + 1);
            const line = s.slice(i + 1, next === -1 ? s.length : next);
            i = next === -1 ? s.length : next;
            if (line.trim() === end) break;
            body.push(line);
          }
          if (!quoted) out.push(...commands(body.join('\n'), true));
        }
      } else if (/[;&|]/.test(c)) endCommand();
      else if (/\s/.test(c)) endWord();
      else add(c);
    }
    if (!text) endCommand();
  };
  read('', literal);
  return out;
}

// What may stand before the program a command runs, besides variables and flags.
const PREFIXES = new Set(['if', 'then', 'do', 'else', 'elif', 'while', 'until', '!', '{', 'time', 'exec', 'sudo', 'command', 'env', 'npx', 'uvx', 'bunx']);
const RUNNERS = /^(?:npm (?:exec|x)|pnpm (?:exec|dlx)|yarn (?:exec|dlx)|pipx run)$/;
// The flags of `docker run` that take no value.
const DOCKER_FLAGS = /^--(?:rm|init|interactive|tty|detach|privileged|read-only|publish-all|no-healthcheck|oom-kill-disable|sig-proxy|quiet|disable-content-trust|.+=.*)$/;
const program = (word = '') => word.replace(/^.*\//, '').replace(/[:@].*$/, '');

// The program a command runs; for a container, its image and the program given to it.
function programs(command: string[]): string[] {
  let words = command;
  for (;;) {
    if (PREFIXES.has(words[0]) || /^(?:\w+=|-)/.test(words[0] ?? '')) words = words.slice(1);
    else if (RUNNERS.test(words.slice(0, 2).join(' '))) words = words.slice(2);
    else if (words[0] === 'mise' && /^(?:exec|x)$/.test(words[1]) && words.includes('--')) words = words.slice(words.indexOf('--') + 1);
    else break;
  }
  const run = words.indexOf('run');
  if (!/^(?:docker|podman)$/.test(words[0]) || run === -1) return [program(words[0])];
  let at = run + 1;
  while (words[at]?.startsWith('-')) {
    // `-it` sets two flags, `-v x` takes a value, `-vx` holds it.
    const short = /^-[^-]/.test(words[at]) ? words[at].slice(1).replace(/^[itdPq]+/, '') : null;
    at += short === null ? (DOCKER_FLAGS.test(words[at]) ? 1 : 2) : short.length === 1 ? 2 : 1;
  }
  return [program(words[at]), program(words[at + 1])];
}

const scannersRun = (script: string): Scan[] => commands(script).flatMap(programs).filter((p) => SCANNERS.has(p));

// --- YAML. The failsafe schema keeps every scalar as written: `on`, `1.10` and
// `true` are text, and an empty value is ''.

class Reference { path: string[]; constructor(path: string[]) { this.path = path; } }
const REFERENCE: CollectionTag = { tag: '!reference', collection: 'seq', resolve: (seq) => new Reference(seq.toJSON() as string[]) as never };

// Where an alias stands for something that holds it, or null.
function loop(v: unknown, path: string[] = [], above: unknown[] = [], done = new Set<unknown>()): string[] | null {
  if (typeof v !== 'object' || v === null || done.has(v)) return null;
  if (above.includes(v)) return path;
  for (const [k, item] of Object.entries(v)) {
    const at = loop(item, [...path, k], [...above, v], done);
    if (at) return at;
  }
  done.add(v);
  return null;
}

function load<T>(file: string, text: string, schema: z.ZodType<T>, customTags: CollectionTag[] = []): T {
  const fail = (why: string) => new PipelineError(`${file} cannot be read: ${why}`);
  // Only GitLab takes two documents: a `spec:` header, then the pipeline.
  const gitlab = customTags.length > 0;
  const docs = parseAllDocuments(text, { schema: 'failsafe', merge: gitlab, customTags });
  const doc = Array.isArray(docs) ? docs.at(-1) : undefined;
  if (!doc) throw fail('it is empty');
  if (docs.length > 1 && !gitlab) throw fail('it holds more than one YAML document');
  for (const d of docs) {
    const [problem] = [...d.errors, ...d.warnings];
    if (problem) throw fail(problem.message.split('\n')[0].replace(/:$/, ''));
  }
  let value: unknown;
  try {
    value = doc.toJS();
  } catch (e) {
    throw fail((e as Error).message);
  }
  const at = loop(value);
  if (at) throw fail(`${at.join('.')} is an alias of what holds it`);
  const parsed = schema.safeParse(value);
  if (parsed.success) return parsed.data;
  const [issue] = parsed.error.issues;
  throw fail(`${issue.path.join('.') || 'the file'} has a form the forge does not accept`);
}

const Text = z.string();
// One value or a list of them; an empty one is no value.
const List = z.union([Text.transform((v) => (v ? [v] : [])), z.array(Text)]);
const mapping = <T extends z.ZodType>(value: T) => z.preprocess((v) => (v === '' ? {} : v), z.record(Text, value));
// A map an expression may stand for, which is not evaluated.
const Values = z.union([Text.transform((): Record<string, string> => ({})), z.record(Text, Text)]);

// --- GitHub Actions.

const Filters = z.object({ branches: List.optional(), tags: List.optional(), types: List.optional(), paths: List.optional(), 'paths-ignore': List.optional() });
const Permissions = z.union([Text.transform((v) => (v === 'write-all' ? [v] : [])), z.record(Text, Text).transform((m) => Object.keys(m).filter((k) => m[k] === 'write'))]);
const RawStep = z.object({ uses: Text.default(''), run: Text.default(''), with: Values.default({}), env: Values.default({}) });
// `source` keeps the whole job, as written, for the secrets it names anywhere.
const RawJob = z.preprocess((v) => (typeof v === 'object' && v !== null && !Array.isArray(v) ? { ...v, source: JSON.stringify(v) } : v), z.object({
  source: z.string(),
  name: Text.optional(),
  uses: Text.optional(),
  if: Text.default(''),
  'runs-on': z.union([List, z.object({ group: Text.optional(), labels: List.optional() }).transform((r) => [...(r.group ? [r.group] : []), ...(r.labels ?? [])])]).default([]),
  'timeout-minutes': Text.optional(),
  permissions: Permissions.optional(),
  environment: z.unknown().optional(),
  env: Values.default({}),
  steps: z.preprocess((v) => (v === '' ? [] : v), z.array(RawStep)).default([]),
}));
const RawWorkflow = z.object({
  on: z.union([List.transform((l) => Object.fromEntries(l.map((e) => [e, ''] as [string, unknown]))), z.record(Text, z.unknown())]).default({}),
  permissions: Permissions.optional(),
  concurrency: z.union([Text.transform((group) => ({ group, 'cancel-in-progress': '' })), z.object({ group: Text.default(''), 'cancel-in-progress': Text.default('') })]).optional(),
  env: Values.default({}),
  jobs: mapping(RawJob).default({}),
});

/** A GitHub Actions workflow. Throws PipelineError when GitHub would not accept its shape. */
export function readWorkflow(file: string, text: string): Workflow {
  const raw = load(file, text, RawWorkflow);
  const on = new Map(Object.entries(raw.on).map(([event, value]): [string, Trigger] => {
    // An event holds filters or nothing; `schedule` holds a list.
    const nothing = value === '' || value === 'null' || value === '~' || (event === 'schedule' && Array.isArray(value));
    const filters = Filters.safeParse(nothing ? {} : value);
    if (!filters.success) throw new PipelineError(`${file} cannot be read: on.${event} has a form the forge does not accept`);
    const { paths, 'paths-ignore': ignored, ...rest } = filters.data;
    return [event, { ...rest, paths: !!(paths ?? ignored) }];
  }));
  const jobs = Object.entries(raw.jobs).map(([id, job]): Job => {
    const steps = job.steps.map((s): Step => {
      const uses = s.uses.replace(/@.*$/, '');
      return { uses, run: s.run, with: s.with, env: { ...raw.env, ...job.env, ...s.env }, scans: [...(SCAN_ACTIONS[uses] ? [SCAN_ACTIONS[uses]] : []), ...scannersRun(s.run)] };
    });
    return {
      id,
      checks: [id, ...(job.name ? [job.name] : [])],
      reusable: job.uses !== undefined,
      if: job.if,
      runsOn: job['runs-on'],
      timeout: job['timeout-minutes'] || null,
      writes: job.permissions ?? raw.permissions ?? null,
      secrets: [...job.source.matchAll(/\$\{\{\s*secrets\.(?!GITHUB_TOKEN\b)([\w-]+)/g)].map((m) => m[1]),
      environment: !!job.environment,
      steps,
      scans: steps.flatMap((s) => s.scans),
    };
  });
  const c = raw.concurrency;
  return { file, on, concurrency: c ? { group: c.group, cancel: c['cancel-in-progress'] } : null, jobs };
}

// --- GitLab CI. The root file only: an `include:` is not read, and what it would bring is left out.

type Block = Record<string, unknown>;
const KEYWORDS = new Set(['default', 'workflow', 'stages', 'types', 'variables', 'include', 'image', 'services', 'cache', 'before_script', 'after_script', 'spec']);
const isBlock = (v: unknown): v is Block => typeof v === 'object' && v !== null && !Array.isArray(v) && !(v instanceof Reference);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v.flat(Infinity) : v ? [v] : []);
// What GitLab reads as set: not an empty value, `[]` or `{}`.
const isSet = (v: unknown) => (typeof v === 'object' && v !== null ? Object.keys(v).length > 0 : !!v);

// The condition that selects the default branch, either way round.
const IS_DEFAULT = /\$CI_COMMIT_(?:BRANCH|REF_NAME)\s*==\s*\$CI_DEFAULT_BRANCH\b|\$CI_DEFAULT_BRANCH\s*==\s*\$CI_COMMIT_(?:BRANCH|REF_NAME)\b/;

// `over` on top of `under`: maps merge key by key, anything else replaces.
function merged(under: Block, over: Block): Block {
  const out = { ...under };
  for (const [k, v] of Object.entries(over)) out[k] = isBlock(v) && isBlock(out[k]) ? merged(out[k], v) : v;
  return out;
}

/** The root `.gitlab-ci.yml`, resolved as GitLab runs it. Throws PipelineError when it cannot be read. */
export function readGitlabPipeline(file: string, text: string): GitlabPipeline {
  const raw = load(file, text, z.record(Text, z.unknown()), [REFERENCE]);
  // `extends:` first, then `!reference`, which GitLab follows up to ten deep; a longer one is a loop.
  const extended = (id: string, seen: string[] = []): Block => {
    const own = raw[id];
    if (!isBlock(own) || seen.includes(id)) return {};
    const parents = list(own.extends).map((p) => extended(String(p), [...seen, id]));
    return merged(parents.reduce<Block>(merged, {}), own);
  };
  const resolved = (v: unknown, depth = 0): unknown => {
    if (v instanceof Reference) {
      if (depth >= 10) throw new PipelineError(`${file} cannot be read: !reference [${v.path.join(', ')}] goes more than ten deep`);
      const [id, ...keys] = v.path;
      return resolved(keys.reduce((at: unknown, k) => (isBlock(at) ? at[k] : undefined), extended(id)), depth + 1);
    }
    if (Array.isArray(v)) return v.map((i) => resolved(i, depth));
    return isBlock(v) ? Object.fromEntries(Object.entries(v).map(([k, i]) => [k, resolved(i, depth)])) : v;
  };
  // GitLab resolves every entry, a template no job uses included.
  for (const v of Object.values(raw)) resolved(v);
  const [cache, byDefault, workflow] = ['cache', 'default', 'workflow'].map((k) => resolved(raw[k]));
  const defaults: Block = { ...(isSet(cache) ? { cache } : {}), ...(isBlock(byDefault) ? byDefault : {}) };
  const jobs = Object.keys(raw).filter((id) => !KEYWORDS.has(id) && !id.startsWith('.')).map((id): GitlabJob => {
    if (!isBlock(raw[id])) throw new PipelineError(`${file} cannot be read: job ${id} is not a mapping`);
    const own = resolved(extended(id)) as Block;
    const inherit = isBlock(own.inherit) ? own.inherit.default : undefined;
    const given = Object.entries(defaults).filter(([k]) => inherit !== 'false' && (!Array.isArray(inherit) || inherit.includes(k)));
    const job: Block = { ...Object.fromEntries(given), ...own };
    const only = job.only;
    return {
      id,
      timeout: typeof job.timeout === 'string' && job.timeout ? job.timeout : null,
      interruptible: job.interruptible === 'true',
      cached: isSet(job.cache),
      changes: list(job.rules).some((r) => isBlock(r) && 'changes' in r) || (isBlock(only) && 'changes' in only),
      environment: isSet(job.environment),
      release: isSet(job.release),
      idTokens: isSet(job.id_tokens),
      secrets: isSet(job.secrets),
      scans: scannersRun(['before_script', 'script', 'after_script'].flatMap((k) => list(job[k])).join('\n')),
    };
  });
  const rules = list(isBlock(workflow) ? workflow.rules : []).filter(isBlock);
  return {
    changes: rules.some((r) => 'changes' in r),
    keepsDefaultBranch: rules.some((r) => IS_DEFAULT.test(String(r.if)) && isBlock(r.auto_cancel) && r.auto_cancel.on_new_commit === 'none'),
    jobs,
  };
}
