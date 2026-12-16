# Curb CI spend

A how-to for [ADR-0032, CI cost control](../../adr/ADR-0032-ci-cost-control.md). Its
rules apply when `pipeline.budget.amount` is not `none`. This page shows
how to write them on GitHub Actions and on GitLab CI.

## Heavy jobs: release branch, drafts, queue

A heavy job is one that runs tests or builds an image on a standard
runner. Rules 1, 4 and 5 all skip it, with one condition. A skipped job
reports success, so a required check stays satisfied.

**GitHub Actions, without a merge queue.** The heavy job skips on the
release tool's branch and on drafts. `ready_for_review` is not a default
type of `pull_request`, so name it: without it, marking a draft ready
starts no run, and the skipped checks stay green.

```yaml
on:
  pull_request:
    types: [opened, synchronize, reopened, ready_for_review]
  push:
    branches: [main]

jobs:
  test:
    if: >-
      github.event_name != 'pull_request' || (
        !github.event.pull_request.draft &&
        !startsWith(github.head_ref, 'release-please--'))
    runs-on: ubuntu-latest
```

The prefix is the release tool's
([ADR-0012, delivery](../../adr/ADR-0012-delivery.md)):
`release-please--` or `releaser-pleaser--`.

**GitHub Actions, with a merge queue.** The heavy job runs in the queue
and on the default branch, never on a pull request. The queue tests the
merged result anyway, so the pull request run was a second one.

```yaml
on:
  pull_request:
  merge_group:
  push:
    branches: [main]

jobs:
  test:
    if: github.event_name != 'pull_request'
    runs-on: ubuntu-latest
```

**GitLab CI.** The same conditions, under `rules:`. A merge train runs
`merge_train` pipelines.

```yaml
test:
  rules:
    - if: $CI_MERGE_REQUEST_SOURCE_BRANCH_NAME =~ /^releaser-pleaser--/
      when: never
    - if: $CI_MERGE_REQUEST_TITLE =~ /^Draft:/
      when: never
    - when: on_success
```

With a merge train, keep the heavy job off ordinary merge request
pipelines instead:

```yaml
test:
  rules:
    - if: $CI_PIPELINE_SOURCE == "merge_request_event" && $CI_MERGE_REQUEST_EVENT_TYPE != "merge_train"
      when: never
    - when: on_success
```

Scans never take these conditions
([ADR-0030, pipeline optimization](../../adr/ADR-0030-pipeline-optimization.md)).

## One light job

The quick controls share one job on the cheapest runner: linters, the
pull request title, prose, manifests, quick scans. Each step runs even
when an earlier one failed, so one push shows every failure.

```yaml
lint:
  runs-on: ubuntu-slim
  timeout-minutes: 10
  steps:
    - uses: actions/checkout@<sha>
      with:
        persist-credentials: false
    - run: mise run lint
    - if: ${{ !cancelled() }}
      run: vale $(git ls-files '*.md')
    - if: ${{ !cancelled() }}
      run: <the next quick control>
```

`ubuntu-slim` has one CPU, runs in a container with no Docker, and stops a
job after 15 minutes. Keep tests and image builds off it.

Fusing jobs renames the required checks. Change the ruleset in the same
pull request as the workflows.

## Dependency bots

One grouped pull request per ecosystem, weekly, rebased only on conflict.
Security updates keep their own schedule
([ADR-0019, vulnerabilities](../../adr/ADR-0019-vulnerabilities.md)).

**Dependabot**, in `.github/dependabot.yml`:

```yaml
version: 2
updates:
  - package-ecosystem: npm
    directory: /
    schedule:
      interval: weekly
    rebase-strategy: disabled
    groups:
      npm:
        patterns: ["*"]
```

**Renovate**, in `renovate.json`:

```json
{
  "schedule": ["before 6am on monday"],
  "rebaseWhen": "conflicted",
  "packageRules": [
    { "matchManagers": ["npm"], "groupName": "npm" }
  ],
  "vulnerabilityAlerts": { "schedule": ["at any time"] }
}
```

## When the budget runs out

`pipeline.budget.on_exhaustion` names what happens. It is set at the
forge, not in the repository:

| Value | On GitHub |
| --- | --- |
| `block` | a spending limit of 0: jobs stop at the free quota |
| `cap` | a budget at `pipeline.budget.amount`, with its alerts |
| `self-hosted` | `runs-on` reads a repository variable, switched to a self-hosted runner |
