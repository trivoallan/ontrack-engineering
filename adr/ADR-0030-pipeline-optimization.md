---
adr: ADR-0030
slug: pipeline-optimization
title: Pipeline optimization
summary: >-
  An agent speeds up CI by narrowing jobs, never required workflows, and
  caches only in untrusted jobs. Every job has a timeout, and a pull
  request cancels its superseded runs.
status: proposed
revision: 1
date:
authors: []
supersedes: []
check: npx --no-install ontrack-engineering-check ADR-0030
instructions:
  - "Before adding `paths:` or `paths-ignore:` to a workflow, read the default branch's ruleset. If one of its jobs is required, or it runs on `merge_group`, skip jobs with `if:` instead."
  - "Before adding a cache, read the job's `permissions:` and secrets. Never cache in a job that publishes, deploys, signs, reads a secret or holds a write permission."
  - "Give every job a `timeout-minutes` within `pipeline.timeout`. Give every workflow on `pull_request` a `concurrency` group keyed on the pull request, cancelling pull request runs only."
traits:
  pipeline:
    timeout:
    cache:
---

# Pipeline optimization

## Status

Proposed

## Context

An agent asked to make CI faster reaches for two tools. Each can break the
repository:

- **A `paths:` filter on a workflow.** A pull request outside the paths
  never starts it. If it produces a required check, the pull request waits
  forever.
- **A cache in the wrong job.** Restored in a job that publishes, it lets
  an earlier, less trusted run write the release: cache poisoning.

The track knew both rules only in workflow comments. Speed is rarely the
problem; an agent that optimizes without these rules is.

## Decision

**What ontrack-engineering fixes, whatever you rule:**

1. **Narrow jobs, not workflows.** A workflow that produces a required
   check, or runs on `merge_group`, has no `paths:` or `paths-ignore:`.
   A first job detects what changed, and the heavy jobs skip with `if:`,
   which reports success. Scans are never narrowed:
   [ADR-0019, vulnerabilities](ADR-0019-vulnerabilities.md),
   [ADR-0024, code scanning](ADR-0024-code-scanning.md) and the audit of
   [ADR-0011, forge and CI](ADR-0011-forge-and-ci.md).
2. **Cache by trust.** A job with no secret and no write permission may
   cache. A job that publishes, deploys, signs, reads a secret or holds a
   write permission never does.
3. **Every job has `timeout-minutes`.** GitHub's default is 360 minutes.
4. **A pull request cancels its superseded runs**, through a
   `concurrency` group keyed on it. A run on the default branch or a
   release is never cancelled.

**The detection job** is `git diff`, with no new dependency:

```yaml
changes:
  runs-on: ubuntu-latest
  timeout-minutes: 5
  outputs:
    code: ${{ steps.diff.outputs.code }}
  steps:
    - uses: actions/checkout@<sha> # fetch-depth: 0, persist-credentials: false
    - id: diff
      env:
        BASE: ${{ github.event.pull_request.base.sha || github.event.merge_group.base_sha }}
      run: |
        if git diff --quiet "$BASE" HEAD -- src/ package-lock.json; then
          echo code=false >> "$GITHUB_OUTPUT"
        else
          echo code=true >> "$GITHUB_OUTPUT"
        fi
```

A heavy job then carries `needs: changes` and an `if:` on its output.
**The concurrency group**, for a workflow that also runs on the default
branch:

```yaml
concurrency:
  group: ${{ github.workflow }}-${{ github.event.pull_request.number || github.ref }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}
```

**What ontrack-engineering recommends, and why.**

| Key | Recommended value | Reason |
| --- | --- | --- |
| `pipeline.timeout` | `30` | runs take minutes; thirty stops a hang long before six hours |
| `pipeline.cache` | `untrusted-only` | a cache saves minutes where nothing trusted runs |

Everything below disappears when you rule, from this sentence up to the
Consequences heading, which stays. To rule, follow the steps in
[ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md).

**The `check:` line stays.** Once this ADR is `accepted`, `ontrack check`
reads the committed workflows against the four rules. A job calling a
reusable workflow needs no timeout. A job with no
permissions counts as trusted: it may write. Actions that cache by
default, such as setup-node and mise-action, count as caching. In GitHub
Actions, it also reads the ruleset. Outside
it, a filtered workflow leaves rule 1 unread, and the check exits 78,
"not checked". It exits 78 on GitLab too: this revision reads GitHub
Actions only.

## Consequences

### Positive

- An agent's optimization cannot leave a pull request waiting forever on
  a check, nor put a poisoned cache in a release.
- A hung run stops, and a superseded one frees its runner.

### Negative

- A required workflow runs on every pull request, even one that touches
  only documentation. The detection job keeps that run short.
- A trusted job rebuilds without a cache, so a release takes longer.

### Neutral

- GitLab's `rules: changes:` has the same gap under "Pipelines must
  succeed". A later revision rules it.

## Alternatives Considered

### Rules added to ADR-0011

One ADR fewer. But ADR-0011 is already the longest of the track, and its
keys rule the forge, not speed.

### `dorny/paths-filter` as the detection job

Fewer lines, and it reads globs. It is one more action to pin and to
admit ([ADR-0020, adding dependencies](ADR-0020-adding-dependencies.md)),
for what `git diff` does.

### A required aggregate job

One final job that needs all others, so the ruleset names one check
whatever jobs are added. Useful, but a convention of its own: it changes
the ruleset, not the speed.

### No keys

The four rules hold without keys. But a repository picks its maximum
timeout, and one with a strict supply chain may want no cache at all.

## References

- Original to ontrack-engineering.
- [ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md): how ADRs are ruled on.
- [ADR-0011, forge and CI](ADR-0011-forge-and-ci.md): the gate, the merge queue and zizmor.
- GitHub: [skipped jobs report success](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/collaborating-on-repositories-with-code-quality-features/troubleshooting-required-status-checks#handling-skipped-but-required-checks), [`concurrency`](https://docs.github.com/en/actions/writing-workflows/workflow-syntax-for-github-actions#concurrency), [`timeout-minutes`](https://docs.github.com/en/actions/writing-workflows/workflow-syntax-for-github-actions#jobsjob_idtimeout-minutes).
- zizmor's [`cache-poisoning` audit](https://docs.zizmor.sh/audits/#cache-poisoning).
- Read on 2026-12-12.

**The keys.**

| Key | What it holds | Allowed values |
| --- | --- | --- |
| `pipeline.timeout` | the most minutes a job's `timeout-minutes` may hold | a positive whole number, or `none` for no maximum |
| `pipeline.cache` | where a job may cache | `untrusted-only` or `none` |

**`rejected` means the repository optimizes its pipeline without these
rules.** Every key is required: an empty key is not a value. The value is
written in this file and nowhere else; whoever needs it links here. See
ADR-0001 for the check command.
