# Optimize a pipeline

A how-to for [ADR-0030, pipeline optimization](../../adr/ADR-0030-pipeline-optimization.md).
Its four rules hold on any forge; this page shows how to write them on
GitHub Actions and on GitLab CI.

## Skip jobs, not the pipeline

A first job detects what changed. The heavy jobs skip when their files did
not.

**GitHub Actions.** A job skipped by `if:` reports success, so a required
check stays satisfied. The detection job is `git diff`, with no new action
to pin:

```yaml
changes:
  runs-on: ubuntu-latest
  timeout-minutes: 5
  outputs:
    code: ${{ steps.diff.outputs.code }}
  steps:
    - uses: actions/checkout@<sha> # with fetch-depth: 0, persist-credentials: false
    - id: diff
      env:
        BASE: ${{ github.event.pull_request.base.sha || github.event.merge_group.base_sha }}
      run: |
        if git diff --quiet "$BASE" HEAD -- src/ package-lock.json; then
          echo code=false >> "$GITHUB_OUTPUT"
        else
          echo code=true >> "$GITHUB_OUTPUT"
        fi
test:
  needs: changes
  if: needs.changes.outputs.code == 'true'
```

Without a base, on a push to the default branch, `BASE` is empty and
everything should run: test for it in the script.

**GitLab CI.** `rules: changes:` on a job is the narrowed job. Compare with
the default branch, so that a branch pipeline does not compare with the
previous push only. Never put `changes:` under `workflow: rules`: no
pipeline would start, and "Pipelines must succeed" would block the merge.

```yaml
test:
  rules:
    - changes:
        paths: [src/**/*, package-lock.json]
        compare_to: refs/heads/main
```

## Cache by trust

**GitHub Actions.** `actions/cache`, a `cache:` input, and setup-node,
setup-go, setup-uv and mise-action cache. The last four do so by default:
in a trusted job, turn it off (`package-manager-cache: false` for
setup-node, `cache: false` for the others). Declare `permissions:` on
every workflow, or the job may hold the repository's default write token.

**GitLab CI.** A job inherits the top-level or `default:` cache. In a job
with an `environment:`, a `release:`, `id_tokens:` or `secrets:`, write
`cache: []`. Keep "Use separate caches for protected branches" on, in the
project's CI/CD settings.

## Timeouts

**GitHub Actions.** `timeout-minutes` on each job. A job that calls a
reusable workflow takes none: the called jobs carry it.

**GitLab CI.** `timeout:` under `default:` covers every job; a job may set
its own, in GitLab's duration syntax (`20 minutes`, `1h 30m`).

## Cancel superseded runs

**GitHub Actions.** For a workflow that also runs on the default branch:

```yaml
concurrency:
  group: ${{ github.workflow }}-${{ github.event.pull_request.number || github.ref }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}
```

A workflow on `pull_request` alone may write `cancel-in-progress: true`.

**GitLab CI.** Jobs are interruptible by default here, deploys are not, and
the default branch never auto-cancels:

```yaml
workflow:
  rules:
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH
      auto_cancel:
        on_new_commit: none
    - when: always
default:
  interruptible: true
  timeout: 20 minutes
deploy:
  environment: production
  interruptible: false
  cache: []
```

"Auto-cancel redundant pipelines" must stay on in the project's CI/CD
settings.
