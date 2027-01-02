---
adr: ADR-0011
slug: forge-and-ci
title: Forge and continuous integration
summary: >-
  Rule the forge and what its pipeline enforces. Recommended: checks that
  block the merge, workflows audited by zizmor, and actions pinned by SHA.
status: proposed
revision: 7
date:
authors: []
supersedes: []
domain: Delivery
requires: [ADR-0001]
check: npx --no-install ontrack-engineering-check ADR-0011
instructions:
  - "Pin an action to the commit its tag points to, read from the action's repository (`git ls-remote https://github.com/<owner>/<repo> refs/tags/<tag>`, the `^{}` line for an annotated tag), never from memory; when you cannot read it, write no SHA and say which pins are missing."
traits:
  forge:
    vendor:
    gate:
    audit:
    integration:
---

# Forge and continuous integration

## Status

Proposed

## Context

An agent opening a pull request must know three things. Does a red pipeline
block the merge? Only if a ruleset, on the forge, requires the check. Does a
tool read the workflows it writes? Nobody else does. Is the default branch
tested as merged? Two green pull requests can leave it red once both merge.

## Decision

**Five rules, on either forge, for every job:**

1. Deploy only from the default branch.
2. Deploy secrets live in the forge's protected secrets, never in a file.
3. Pin actions by commit SHA, `actions/*` included, and images by digest,
   never `latest`.
4. No job writes a secret's value to a log.
5. A fork's contribution receives no secret, and no job holding the
   repository's rights runs its code (`pull_request_target`).

An agent names a workflow's secrets; a person sets their values. Departing
from a rule is written in your own ADR, with its reason.

**What each value fixes** is a table after the References. The stages a
pipeline holds follow it. Who reviews and who merges is
[ADR-0022, review and merge](ADR-0022-review-and-merge.md)'s convention. How
to set the forge:
[on GitHub](https://github.com/trivoallan/ontrack-engineering/blob/main/docs/how-to/set-up-the-pipeline-gate.md),
[on GitLab](https://github.com/trivoallan/ontrack-engineering/blob/main/docs/how-to/set-up-the-pipeline-gate-on-gitlab.md).

Everything below disappears when you rule, from this sentence up to the
Consequences heading, which stays. To rule, follow the steps in
[ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md).

**What ontrack-engineering recommends, and why.**

| Key | Recommended value | Reason |
| --- | --- | --- |
| `forge.vendor` | the forge the repository is on | rulesets and `gh` do not exist on GitLab |
| `forge.gate` | `blocking` | a check that prevents nothing is a report |
| `forge.audit` | `zizmor` | it reads workflows for movable references, injections and wide permissions. actionlint checks that they parse, not that they are safe |
| `forge.integration` | `queue` when an organization owns the repository, `up-to-date` otherwise | the default branch then holds exactly what a pipeline ran on. GitHub offers queues to an organization's public repositories, and to private ones on Enterprise Cloud |

**The `check:` line stays.** Once this ADR is `accepted`, `ontrack check`
verifies that the pipeline is committed, and runs zizmor on the workflows. In
CI only, it reads the forge's settings. Any value it has no row for passes,
with nothing to check. The how-to pages say what it reads, and the token it
needs.

## Consequences

### Positive

- Nothing merges on red, and the default branch holds what a pipeline ran
  on.

### Negative

- A flaky pipeline blocks everyone.
- zizmor enforces rule 3 and part of rule 5. Rules 1, 2 and 4 stay with
  review.

### Neutral

- The ruleset lives on the forge, outside the repository.

## Alternatives Considered

### `forge.integration: queue`, `up-to-date` or `none`

A queue costs a `merge_group` trigger per required workflow.
`up-to-date` costs about N² runs for N parallel pull requests. `none` is
cheapest, and the default branch can turn red with no pull request at
fault.

### actionlint, or CodeQL's `actions` language

Neither flagged what zizmor found.

## References

- [ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md): how to rule.
- [Test a workflow](https://github.com/trivoallan/ontrack-engineering/blob/main/docs/how-to/test-a-workflow.md); [what the tools catch](https://github.com/trivoallan/ontrack-engineering/blob/main/docs/evidence/forge-and-ci.md).

**What each value fixes.**

| Key | Value | What it means |
| --- | --- | --- |
| `forge.vendor` | `github` | also read when the key is absent |
| | `gitlab` | self-managed Community Edition. Another forge rules `rejected` |
| `forge.gate` | `blocking` | the forge refuses a red merge |
| | `informative` | a pipeline runs, and blocks nothing |
| | `none` | no pipeline |
| `forge.audit` | `zizmor` | a job runs it, pinned, on every pull request. A finding is silenced only inline, with its reason: the agent proposes it, a person merges it |
| `forge.integration` | `queue` | needs `blocking`. Workflows behind a required check, or uploading code scanning, also run on `merge_group`. Queuing is merging, so `review.by` governs it |
| | `up-to-date` | needs `blocking`, with strict checks. The agent may update its own branch, then reports the new result |
| | `none` | a workflow runs on pushes to the default branch |

**Stages follow from other ADRs**; an agent adds no other.

| Stage | Exists when |
| --- | --- |
| `lint`, `test` | a tracked file carries the command |
| `scan` | `vulnerabilities.scanner` is not `none` (ADR-0019) |
| `audit` | `forge.audit` is not `none` |
| `build` | always |
| `image` | a `delivery.target` is `container` (ADR-0012) |
| `release` | `delivery.release_tool` is neither `manual` nor `none` |
| `deploy` | `deployment.manifests` is a relative path; one job per environment |
| propose elsewhere | `deployment.manifests` is a URL |

**Before writing a deploy job**, the agent asks once what no key says:

- the names of the registry and cluster credentials;
- the namespace, or the platform's service declaration;
- the apply tool: ontrack-engineering prescribes none;
- who reviews a change proposed elsewhere;
- the service URL.

The job prints the URL and the deployed commit. On failure, it prints the
stage that failed, with a link to its log.

**Revisions.** What changed in the convention at each revision, and what
a repository that already ruled must rule on again.

- Revision 2: a new key, `forge.audit` (zizmor, another tool or none, recommended zizmor), three rules for zizmor, and an audit stage. Rule on `forge.audit`; nothing else to rule on again.
- Revision 3: a new key, `forge.review` (peer, author or agent, recommended peer). It says who can accept a change, and what author leaves beside each value of `forge.gate`. Rule on `forge.review`; nothing else to rule on again.
- Revision 4: `forge.review` moves to [ADR-0022, review and merge](ADR-0022-review-and-merge.md) as `review.by`, with what it leaves beside each value of `forge.gate`. Rule on `review.by` there, then delete `forge.review` from this file: the check fails while it remains.
- Revision 5: a new key, `forge.integration` (queue, up-to-date or none; recommended queue when an organization owns the repository, up-to-date otherwise), and what each value fixes. Rule on `forge.integration`; nothing else to rule on again.
- Revision 6: a new key, `forge.vendor` (github or gitlab), and what each value of the other keys means on self-managed GitLab CE. An absent key reads as github: a repository on GitHub has nothing to rule on. A repository that ruled this ADR rejected because its forge is GitLab may rule it again, with `forge.vendor: gitlab`.
- Revision 7: with `forge.gate: blocking`, the check reads the forge's setting. In GitHub Actions, a ruleset must require at least one status check on the default branch. In GitLab CI with a `GITLAB_TOKEN`, "Pipelines must succeed" must be on. The keys are unchanged: nothing to rule on again. On GitHub, give the ADR-0011 step `GH_TOKEN`; on GitLab, a `GITLAB_TOKEN` variable if you want the setting read. Turn the setting on if the check fails.
