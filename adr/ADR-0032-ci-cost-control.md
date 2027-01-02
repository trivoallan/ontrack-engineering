---
adr: ADR-0032
slug: ci-cost-control
title: CI cost control
summary: >-
  When a repository pays for its CI, one merge must not start dozens of
  runs. Release and draft pull requests skip the heavy jobs, dependency
  bots group their updates weekly, and quick controls share one cheap job.
status: proposed
revision: 1
date:
authors: []
supersedes: []
domain: Delivery
requires: [ADR-0001, ADR-0031]
check: npx --no-install ontrack-engineering-check ADR-0032
instructions:
  - "When `pipeline.budget.amount` is not `none`, run the `check` task green before pushing, and push fix-ups together rather than one by one."
  - "When `pipeline.budget.amount` is not `none`, a pull request job on a standard runner skips on the release branch and on drafts, or runs only in the merge queue. Scans never skip."
  - "When `pipeline.budget.amount` is not `none`, dependency bots open one grouped pull request per ecosystem, weekly, rebased only on conflict. Security updates stay immediate."
traits:
  pipeline:
    budget:
      amount:
      on_exhaustion:
---

# CI cost control

## Status

Proposed

## Context

A billed forge rounds each job up to the minute. One merge then starts
many runs:

- the default branch runs its CI;
- the release pull request is updated, and runs everything;
- dependency bots rebase their pull requests, each running everything.

Three private repositories ran out of credits the day they adopted this
track. They burned 1,020 minutes, against 30 to 60 on a normal day.

A public repository is not billed. Going public is a licence decision
([ADR-0023, license](ADR-0023-license.md)), not a CI one.

## Decision

**What ontrack-engineering fixes, when `pipeline.budget.amount` is not
`none`:**

1. **The release pull request skips the heavy jobs**, tests and image
   builds: the default branch tested that code. Scans still run.
2. **Dependency bots open one grouped pull request per ecosystem, weekly,
   rebased only on conflict.** Security updates stay immediate
   ([ADR-0019, vulnerabilities](ADR-0019-vulnerabilities.md)).
3. **Quick controls share one light job**, on the cheapest runner. It
   runs every step before failing.
4. **A draft runs only the light job**, until marked ready.
5. **With a merge queue, a pull request runs only the light job.** The
   queue runs the heavy jobs.
6. **An agent runs the `check` task green before pushing**
   ([ADR-0031, task runner](ADR-0031-task-runner.md)).

Skipped jobs report success
([ADR-0030, pipeline optimization](ADR-0030-pipeline-optimization.md)).
Prefer a merge queue to `up-to-date` where the forge offers one
([ADR-0011, forge and CI](ADR-0011-forge-and-ci.md)): otherwise each merge
reruns every open pull request.

| Rule | GitHub Actions | GitLab CI |
| --- | --- | --- |
| 1. release | `if:` on `github.head_ref` | `rules:` on the source branch |
| 2. bots | Dependabot or Renovate | Renovate |
| 3. light job | `ubuntu-slim` | the smallest hosted runner |
| 4. draft | `if:` on `draft`, `ready_for_review` in `types:` | `rules:` on the `Draft:` title |
| 5. queue | heavy jobs on `merge_group` only | heavy jobs on merge trains only |

Examples: [curb CI spend](https://github.com/trivoallan/ontrack-engineering/blob/main/docs/how-to/curb-ci-spend.md).

**What ontrack-engineering recommends, and why.**

| Key | Recommended value | Reason |
| --- | --- | --- |
| `pipeline.budget.on_exhaustion` | `cap` | an alert comes first, and delivery goes on. `block` stops the required checks |

Everything below disappears when you rule, from this sentence up to the
Consequences heading, which stays. To rule, follow the steps in
[ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md).

**The `check:` line stays.** Once this ADR is `accepted`, `ontrack check`
reads rule 2 in the bot's configuration
([ADR-0018, dependencies](ADR-0018-dependencies.md)). In GitHub Actions,
it reads rules 1, 4 and 5 in each pull request job on a standard runner,
scans apart. It reads no budget, nor rules 3 and 6. On GitLab, it exits
78, "not checked".

## Consequences

### Positive

- A merge starts a fixed number of runs, not one per open pull request.
- Fusing the quick controls into one light job cut 36 % of the minutes
  measured on the three repositories, and half the cost on `ubuntu-slim`.

### Negative

- A failing test shows only once a draft is ready, or in the queue,
  which ejects the pull request.
- Dependency updates arrive once a week.
- Fusing jobs renames the required checks: the ruleset moves with the
  workflows.

### Neutral

- A public repository rules `pipeline.budget.amount: none`, and nothing
  here applies.
- `self-hosted` brings a runner to run and patch
  ([ADR-0027, infrastructure](ADR-0027-infrastructure.md)).

## Alternatives Considered

### Revisions of ADR-0018 and ADR-0030

No new ADR. But every repository would rule both again, and their rules
would bind repositories that pay nothing.

### One job running the `check` task

The biggest gain, about half the minutes, and the same command locally
and in CI. Rejected: tests would run on one CPU, slower than today.

### Fusing workflows only

No change to the ruleset, and a small gain.

### Skipping scans on the release pull request

Scans are never narrowed (ADR-0019, ADR-0024, ADR-0030).

### A budget in minutes

Forges bill in currency, and a minute on `ubuntu-slim` costs a third of a
standard one.

### Public by default, as a rule

The strongest lever, but a licence and confidentiality decision.

## References

- Original to ontrack-engineering.
- [ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md): how ADRs are ruled on.
- [ADR-0012, delivery](ADR-0012-delivery.md): the release tool, whose branch rule 1 reads.
- [Curb CI spend](https://github.com/trivoallan/ontrack-engineering/blob/main/docs/how-to/curb-ci-spend.md): the how-to, per forge.
- GitHub: [Actions billing](https://docs.github.com/en/actions/concepts/billing-and-usage), [1 vCPU Linux runner](https://github.blog/changelog/2026-01-22-1-vcpu-linux-runner-now-generally-available-in-github-actions/), [merge queue](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/merging-a-pull-request-with-a-merge-queue), [Dependabot groups](https://docs.github.com/en/code-security/dependabot/working-with-dependabot/dependabot-options-reference#groups--).
- Renovate: [`rebaseWhen`](https://docs.renovatebot.com/configuration-options/#rebasewhen).
- GitLab: [merge trains](https://docs.gitlab.com/ci/pipelines/merge_trains/).
- Read on 2026-12-16.

**The keys.**

| Key | What it holds | Allowed values |
| --- | --- | --- |
| `pipeline.budget.amount` | the monthly spend allowed beyond the forge's free quota, in US dollars | a number, `0` or more, or `none` when the CI is not billed |
| `pipeline.budget.on_exhaustion` | what happens when the budget runs out | `block` (CI stops), `cap` (pay up to the amount, alert before), `self-hosted` (fall back to a self-hosted runner), or `none` when the amount is `none` |

**`rejected` means the repository pays for its CI without these rules.**
Every key is required: an empty key is not a value. The value is written
in this file and nowhere else; whoever needs it links here. See ADR-0001
for the check command.
