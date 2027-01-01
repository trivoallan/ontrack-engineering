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
// What may stand before the command that runs: shell keywords, variables, flags and package runners.
const BEFORE = /^(?:(?:if|then|do|else|elif|while|until|!|\(|\{|time|exec|sudo|command|env|npx|uvx|bunx)\s+|(?:npm|pnpm|yarn|pipx)\s+(?:exec|dlx|run)\s+|mise\s+(?:exec|x)\s(?:.*?\s)?--\s+|-\S*\s+|\w+=(?:"[^"]*"|'[^']*'|\S*)\s+)/;
const program = (word: string) => word.replace(/^["']|["']$/g, '').replace(/^.*\//, '').replace(/[:@].*$/, '');

// The scanners a shell script runs: the program of each command, or the image of a `docker run`.
function scannersRun(script: string): Scan[] {
  return script.replace(/\\\r?\n/g, ' ').split(/\r?\n|&&|\|\|?|;|\$\(|`/).flatMap((part) => {
    let command = part.trim();
    for (let m = command.match(BEFORE); m; m = command.match(BEFORE)) command = command.slice(m[0].length);
    const words = command.split(/\s+/).map(program);
    const ran = /^(?:docker|podman)$/.test(words[0]) && words.includes('run') ? words : words.slice(0, 1);
    return ran.filter((w) => SCANNERS.has(w));
  });
}

// --- YAML. The failsafe schema keeps every scalar as written: `on`, `1.10` and
// `true` are text, and an empty value is ''.

class Reference { path: string[]; constructor(path: string[]) { this.path = path; } }
const REFERENCE: CollectionTag = { tag: '!reference', collection: 'seq', resolve: (seq) => new Reference(seq.toJSON() as string[]) as never };

function load<T>(file: string, text: string, schema: z.ZodType<T>, customTags: CollectionTag[] = []): T {
  const fail = (why: string) => new PipelineError(`${file} cannot be read: ${why}`);
  const docs = parseAllDocuments(text, { schema: 'failsafe', merge: customTags.length > 0, customTags });
  // GitLab's `spec:` header is a document of its own, before the pipeline.
  const doc = Array.isArray(docs) ? docs.at(-1) : undefined;
  if (!doc) throw fail('it is empty');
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
const RawJob = z.looseObject({
  name: Text.optional(),
  uses: Text.optional(),
  if: Text.default(''),
  'runs-on': z.union([List, z.object({ group: Text.optional(), labels: List.optional() }).transform((r) => [...(r.group ? [r.group] : []), ...(r.labels ?? [])])]).default([]),
  'timeout-minutes': Text.optional(),
  permissions: Permissions.optional(),
  environment: z.unknown().optional(),
  env: Values.default({}),
  steps: z.preprocess((v) => (v === '' ? [] : v), z.array(RawStep)).default([]),
});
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
    // `schedule` holds a list, and an event alone holds nothing.
    const filters = Filters.safeParse(typeof value === 'object' && !Array.isArray(value) ? value : {});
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
      secrets: [...JSON.stringify(job).matchAll(/\$\{\{\s*secrets\.(?!GITHUB_TOKEN\b)([\w-]+)/g)].map((m) => m[1]),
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
const isBlock = (v: unknown): v is Block => typeof v === 'object' && v !== null && !Array.isArray(v);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v.flat(Infinity) : v ? [v] : []);
// What GitLab reads as set: not an empty value, `[]` or `{}`.
const isSet = (v: unknown) => (typeof v === 'object' && v !== null ? Object.keys(v).length > 0 : !!v);

// `over` on top of `under`: maps merge key by key, anything else replaces.
function merged(under: Block, over: Block): Block {
  const out = { ...under };
  for (const [k, v] of Object.entries(over)) out[k] = isBlock(v) && isBlock(out[k]) ? merged(out[k], v) : v;
  return out;
}

/** The root `.gitlab-ci.yml`, resolved as GitLab runs it. Throws PipelineError when it cannot be read. */
export function readGitlabPipeline(file: string, text: string): GitlabPipeline {
  const raw = load(file, text, z.record(Text, z.unknown()), [REFERENCE]);
  // GitLab follows a `!reference` up to ten deep; a longer one is a loop.
  const resolved = (v: unknown, depth = 0): unknown => {
    if (v instanceof Reference) {
      if (depth >= 10) throw new PipelineError(`${file} cannot be read: !reference [${v.path.join(', ')}] goes more than ten deep`);
      return resolved(v.path.reduce((at: unknown, k) => (isBlock(at) ? at[k] : undefined), raw), depth + 1);
    }
    if (Array.isArray(v)) return v.map((i) => resolved(i, depth));
    return isBlock(v) ? Object.fromEntries(Object.entries(v).map(([k, i]) => [k, resolved(i, depth)])) : v;
  };
  const blocks = resolved(raw) as Block;
  const extended = (id: string, seen: string[] = []): Block => {
    const own = blocks[id];
    if (!isBlock(own) || seen.includes(id)) return {};
    const parents = list(own.extends).map((p) => extended(String(p), [...seen, id]));
    return merged(parents.reduce<Block>(merged, {}), own);
  };
  const defaults: Block = { ...(isSet(blocks.cache) ? { cache: blocks.cache } : {}), ...(isBlock(blocks.default) ? blocks.default : {}) };
  const jobs = Object.keys(blocks).filter((id) => !KEYWORDS.has(id) && !id.startsWith('.')).map((id): GitlabJob => {
    if (!isBlock(blocks[id])) throw new PipelineError(`${file} cannot be read: job ${id} is not a mapping`);
    const own = extended(id);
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
  const rules = list(isBlock(blocks.workflow) ? blocks.workflow.rules : []).filter(isBlock);
  return {
    changes: rules.some((r) => 'changes' in r),
    keepsDefaultBranch: rules.some((r) => /CI_DEFAULT_BRANCH/.test(String(r.if)) && isBlock(r.auto_cancel) && r.auto_cancel.on_new_commit === 'none'),
    jobs,
  };
}
