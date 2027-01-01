import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PipelineError, readGitlabPipeline, readWorkflow } from './pipelines.ts';

const workflow = (text: string) => readWorkflow('w.yml', text);
const gitlab = (text: string) => readGitlabPipeline('.gitlab-ci.yml', text);
const step = (run: string) => `jobs:\n  a:\n    steps:\n      - run: ${run}\n`;

test('triggers read the same in every form', () => {
  const forms = ['on: [push, pull_request]', 'on: [\n  push,\n  pull_request # both\n]', 'on:\n  - push\n  - pull_request', 'on:\n  push:\n  pull_request:', 'on: { push: , "pull_request": {} }', '"on": { push: null, pull_request: {} }'];
  for (const on of forms) assert.deepEqual([...workflow(on).on.keys()], ['push', 'pull_request'], on);
  assert.deepEqual([...workflow('on: push').on.keys()], ['push']);
  for (const on of ['on:\n  push:\n    branches: main\n    paths: [src/**]', 'on: { push: { branches: [main], paths: [src/**] } }']) {
    assert.deepEqual(workflow(on).on.get('push'), { branches: ['main'], paths: true });
  }
  const types = workflow("on:\n  pull_request:\n    types:\n      - opened\n  schedule:\n    - cron: '0 6 * * 1'\n");
  assert.deepEqual(types.on.get('pull_request'), { types: ['opened'], paths: false });
  assert.deepEqual(types.on.get('schedule'), { paths: false });
});

test('concurrency: a group alone, or with its cancellation', () => {
  assert.deepEqual(workflow('concurrency: ci').concurrency, { group: 'ci', cancel: '' });
  assert.deepEqual(workflow('concurrency: { group: ci, cancel-in-progress: true }').concurrency, { group: 'ci', cancel: 'true' });
  assert.equal(workflow('on: push').concurrency, null);
});

test('permissions: what a job may write, its own before the workflow\'s', () => {
  const writes = (top: string, own: string) => workflow(`${top}\njobs:\n  a:\n    runs-on: x\n${own}`).jobs[0].writes;
  assert.equal(writes('', ''), null);
  assert.deepEqual(writes('permissions: { contents: write, issues: read }', ''), ['contents']);
  assert.deepEqual(writes('permissions: write-all', ''), ['write-all']);
  assert.deepEqual(writes('permissions: write-all', '    permissions: {}\n'), []);
  assert.deepEqual(writes('permissions: read-all', '    permissions: { id-token: write }\n'), ['id-token']);
});

test('jobs: their checks, runner, timeout, secrets and environment, anchors followed', () => {
  const { jobs } = workflow(`jobs:
  a: &a
    name: unit
    if: \${{ !github.event.pull_request.draft }}
    runs-on: { group: big, labels: [self-hosted] }
    timeout-minutes: 5
    environment: prod
    steps:
      - uses: actions/setup-node@abc # v6
        with: { cache: npm }
        env: { A: "\${{ secrets.NPM }}", B: "\${{ secrets.GITHUB_TOKEN }}" }
  b: *a
  c:
    uses: o/r/.github/workflows/x.yml@abc
`);
  for (const job of jobs.slice(0, 2)) {
    assert.deepEqual([job.checks, job.runsOn, job.timeout, job.secrets, job.environment, job.reusable], [[job.id, 'unit'], ['big', 'self-hosted'], '5', ['NPM'], true, false]);
    assert.equal(job.if, '${{ !github.event.pull_request.draft }}');
    assert.deepEqual([job.steps[0].uses, job.steps[0].with], ['actions/setup-node', { cache: 'npm' }]);
  }
  assert.deepEqual([jobs[2].reusable, jobs[2].timeout, jobs[2].runsOn, jobs[2].steps], [true, null, [], []]);
});

test('env: a step holds the workflow\'s and the job\'s too', () => {
  const { jobs } = workflow('env: { A: 1, B: 1 }\njobs:\n  a:\n    env: { B: 2, C: 2 }\n    steps:\n      - run: x\n        env: { C: 3 }\n');
  assert.deepEqual(jobs[0].steps[0].env, { A: '1', B: '2', C: '3' });
});

test('a scan is a command or an action, never a mention', () => {
  const scans = (run: string) => workflow(step(run.startsWith('|') ? run : `|\n          ${run}`)).jobs[0].scans;
  for (const run of ['grype .', './bin/grype .', 'npm ci && grype .', 'mise exec -- grype .', 'mise exec grype@1 -- grype .', 'FOO="a b" sudo grype .', 'docker run --rm anchore/grype:latest .', 'if true; then grype .; fi', '|\n          set -e\n          syft . \\\n            | grype\n']) {
    assert.deepEqual(scans(run), ['grype'], run);
  }
  assert.deepEqual(scans('npx -y semgrep ci; uvx zizmor .'), ['semgrep', 'zizmor']);
  for (const run of ['echo grype', 'mise install grype', 'cat grype.json', '|\n          # grype .\n          npm test\n']) assert.deepEqual(scans(run), [], run);
  for (const run of ['|\n          # example; grype .\n', 'echo "example; grype ."', "echo 'a && grype'", 'docker run --name grype alpine echo hi', 'docker run -it -v grype:/x -w/src alpine', 'echo ${{ inputs.x || \'grype\' }}', '|\n          cat <<EOF > x\n          grype .\n          EOF\n', '|\n          case $t in\n            grype) echo x ;;\n          esac\n', 'npm run grype', 'docker ps', 'grype=1; echo $((grype))', '((grype > 1)) && echo x', 'echo "$((grype + 1))"', '|\n          cat <<\'EOF\'\n          $(grype .)\n          EOF\n', '|\n          cat<<\\EOF\n          $(grype .)\n          EOF\n', '|\n          cat <<EOF\n          \\$(grype .)\n          EOF\n']) {
    assert.deepEqual(scans(run), [], run);
  }
  for (const run of ['echo "found $(grype .)"', 'x=`grype .`', '(cd x && grype .)', '"./bin/grype" .', 'docker run --rm -it -v "$PWD:/src" --name scan reg.io:5000/anchore/grype:v1 dir:/src', 'docker run tools grype .', '|\n          cat <<\'EOF\'\n          x\n          EOF\n          grype .\n', 'echo a\\;b; grype .', 'npm exec -- grype .', '|\n          cat <<EOF\n          it\'s $(grype .)\n          EOF\n', 'echo $(($(grype .) + 1))', '((cd x); (grype .))', 'cat <<< x; grype .', 'echo $((1 << n)); grype .']) {
    assert.deepEqual(scans(run), ['grype'], run);
  }
  const uses = (action: string) => workflow(`jobs:\n  a:\n    steps:\n      # anchore/scan-action@v1\n      - uses: ${action}@abc\n`).jobs[0].scans;
  assert.deepEqual(['anchore/scan-action', 'github/codeql-action/upload-sarif', 'actions/checkout'].map(uses), [['grype'], ['upload-sarif'], []]);
});

test('a file the forge would refuse throws, naming where', () => {
  const refused: [string, RegExp][] = [
    ['on: [push', /^w\.yml cannot be read: .*line 1/],
    ['', /it is empty/],
    ['- push', /the file has a form the forge does not accept/],
    ['on: push\non: push', /unique/],
    ['jobs:\n  a:\n    if: !github.event.pull_request.draft\n', /Unresolved tag/],
    ['jobs:\n  a: [x]', /jobs\.a has a form/],
    ['jobs:\n  a:\n    steps: [x]', /jobs\.a\.steps\.0 has a form/],
    ['on:\n  push:\n    branches: { a: b }', /on\.push has a form/],
    ['jobs: *none', /cannot be read/],
    ['on: push\njobs:\n  a:\n    steps: &s [*s]', /jobs\.a\.steps\.0 is an alias of what holds it/],
    ['on: push\n---\non: push', /more than one YAML document/],
    ['on: { push: [main] }', /on\.push has a form/],
    ['on: { push: main }', /on\.push has a form/],
  ];
  for (const [text, why] of refused) assert.throws(() => workflow(text), (e) => e instanceof PipelineError && why.test(e.message), text);
});

test('GitLab: a job holds what extends, default and the global cache give it', () => {
  const { jobs } = gitlab(`spec:
  inputs: {}
---
cache: { paths: [x/] }
default: { timeout: 20m, interruptible: true }
.base: { timeout: 5m, rules: [{ changes: [a] }] }
.other: { extends: .base, timeout: 6m }
plain: { script: [x] }
both: { extends: [.base, .other], script: [x], cache: [] }
alone: { inherit: { default: false }, script: [x] }
some: { inherit: { default: [timeout] }, script: [x] }
loop: { extends: loop, script: [x] }
unknown: { extends: .from-include, script: [x] }
`);
  const of = (id: string) => jobs.find((j) => j.id === id)!;
  assert.deepEqual(jobs.map((j) => j.id), ['plain', 'both', 'alone', 'some', 'loop', 'unknown']);
  const read = (id: string) => [of(id).timeout, of(id).interruptible, of(id).cached, of(id).changes];
  assert.deepEqual(read('plain'), ['20m', true, true, false]);
  assert.deepEqual(read('both'), ['6m', true, false, true]);
  assert.deepEqual(read('alone'), [null, false, false, false]);
  assert.deepEqual(read('some'), ['20m', false, false, false]);
  assert.deepEqual(read('loop'), read('plain'));
  assert.deepEqual(read('unknown'), read('plain'));
});

test('GitLab: references, merge keys and anchors are followed', () => {
  const { jobs } = gitlab(`.scan: { script: [npm ci, grype .], rules: [{ changes: [a] }] }
.env: &env { environment: { name: prod } }
a:
  <<: *env
  script: [echo, !reference [.scan, script]]
  rules: [!reference [.scan, rules]]
b: { script: !reference [.gone, script], id_tokens: { T: { aud: x } }, secrets: { S: { vault: v } }, release: { tag_name: v1 } }
`);
  assert.deepEqual([jobs[0].scans, jobs[0].changes, jobs[0].environment], [['grype'], true, true]);
  assert.deepEqual([jobs[1].scans, jobs[1].idTokens, jobs[1].secrets, jobs[1].release, jobs[1].environment], [[], true, true, true, false]);
  // `extends:` applies before a reference is followed.
  const child = gitlab('.base: { script: [grype .] }\n.child: { extends: .base }\na: { script: !reference [.child, script] }\n');
  assert.deepEqual(child.jobs[0].scans, ['grype']);
  assert.throws(() => gitlab('.unused: &u { x: *u }\na: { script: x }'), /\.unused\.x is an alias of what holds it/);
  const keeps = (condition: string) => gitlab(`workflow: { rules: [{ if: '${condition}', auto_cancel: { on_new_commit: none } }, { when: always }] }\na: { script: x }`).keepsDefaultBranch;
  assert.deepEqual(['$CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH', '$CI_DEFAULT_BRANCH == $CI_COMMIT_REF_NAME', '$CI_COMMIT_BRANCH != $CI_DEFAULT_BRANCH', '$CI_MERGE_REQUEST_TARGET_BRANCH_NAME == $CI_DEFAULT_BRANCH'].map(keeps), [true, true, false, false]);
  assert.throws(() => gitlab('.unused: { script: !reference [.unused, script] }\na: { script: x }'), /more than ten deep/);
  assert.throws(() => gitlab('a: { script: !reference [a, script] }'), /!reference \[a, script\] goes more than ten deep/);
  assert.throws(() => gitlab('a: [x]'), /job a is not a mapping/);
});

test('GitLab: the workflow rules', () => {
  const rules = (text: string) => { const { changes, keepsDefaultBranch } = gitlab(`workflow:\n  rules:\n${text}`); return [changes, keepsDefaultBranch]; };
  assert.deepEqual(rules('    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH\n      auto_cancel: { on_new_commit: none }\n'), [false, true]);
  // The cancellation of another entry says nothing of the default branch.
  assert.deepEqual(rules('    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH\n    - if: $CI_COMMIT_TAG\n      auto_cancel: { on_new_commit: none }\n'), [false, false]);
  assert.deepEqual(rules('    - { changes: [src/**] }\n'), [true, false]);
});

test('secrets: found wherever a job names one', () => {
  const secrets = (job: string) => readWorkflow('w.yml', `on: push\njobs:\n  a: ${job}\n`).jobs[0].secrets;
  assert.deepEqual(secrets("{ steps: [{ name: '${{ secrets.LABEL }}', run: x }] }"), ['LABEL']);
  assert.deepEqual(secrets("{ env: '${{ fromJSON(1) }}', container: { image: x, credentials: { password: '${{ secrets.P }}' } } }"), ['P']);
  assert.deepEqual(secrets("{ env: '${{ secrets.ENV }}' }"), ['ENV']);
});
