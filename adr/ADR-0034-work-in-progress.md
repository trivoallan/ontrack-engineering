---
adr: ADR-0034
slug: work-in-progress
title: Work in progress
summary: >-
  Bound how many pull requests wait on a person at once, and how large one
  is. Recommended: three open, 400 changed lines each, and a written reason
  above that.
status: proposed
revision: 1
date:
authors: []
supersedes: []
domain: Workflow
requires: [ADR-0001, ADR-0022]
check: npx --no-install ontrack-engineering-check ADR-0034
instructions:
  - "Before opening a pull request, count those that wait on a person. At `wip.open_prs`, open none, not even as a draft to get around it: finish one, or tell the person."
  - "Split a change over `wip.pr_size` changed lines, or write a line `Oversized: <reason>` in the pull request's description."
traits:
  wip:
    open_prs:
    pr_size:
---

# Work in progress

## Status

Proposed

## Context

An agent opens pull requests faster than a person reviews them. They pile
up, conflict with each other, and the review becomes a rubber stamp. The
person's review is the control that
[ADR-0022, review and merge](ADR-0022-review-and-merge.md) relies on.

## Decision

**What ontrack-engineering fixes:**

1. **A ready pull request takes a place**, whoever wrote it. The reviewer is
   the bottleneck, not the author.
2. **Three kinds take none:** a draft, a bot's, and the release pull request.
3. **The lowest numbers hold the places.** The others fail until one is free.
4. **The size is the lines added and removed** since the base branch. Files
   marked `linguist-generated` in `.gitattributes` do not count.
5. **A larger pull request says why**, on a line `Oversized: <reason>` of its
   description.

On GitLab, the same rules apply to merge requests.

**What ontrack-engineering recommends, and why.**

| Key | Recommended value | Reason |
| --- | --- | --- |
| `wip.open_prs` | `3`, or `none` with `review.by: agent` | a person can keep three changes in mind. With `agent`, nobody waits |
| `wip.pr_size` | `400` | past 200 to 400 lines, a reviewer finds fewer defects |

Everything below disappears when you rule, from this sentence up to the
Consequences heading, which stays. To rule, follow the steps in
[ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md).

Before you rule, mark your lockfiles and your changelog as generated, or
bots' pull requests go over the size:

```gitattributes
package-lock.json linguist-generated
CHANGELOG.md linguist-generated
```

**The `check:` line stays.** Once this ADR is `accepted`, `ontrack check`
reads the size from git. It reads the rest from the forge, in CI only, and
exits 78, "not checked", elsewhere.

- Check out the whole history: `fetch-depth: 0` on GitHub, `GIT_DEPTH: 0` on
  GitLab.
- On GitHub, give the step `GH_TOKEN: ${{ github.token }}`, and the job
  `pull-requests: read`. Set the workflow's `types:` to `[opened, synchronize,
  reopened, ready_for_review]`, or a draft marked ready is not checked again.
- On GitLab, give the job a `GITLAB_TOKEN` with `read_api`.
- Nothing starts the job again when a place frees up, or when the
  description changes: run it again.

## Consequences

### Positive

- Work is finished before more is started.
- A reviewer meets few changes at once, each of a size they can read.

### Negative

- A finished change can wait for a place, and someone must run its job again.
- The size rule also reads the pull requests of bots, which write no reason.
- An agent with a GitHub App's identity
  ([ADR-0026, agent identity](ADR-0026-agent-identity.md)) is a bot: its pull
  requests take no place.

### Neutral

- A line count says nothing of how hard a change is to read.
- Nothing is closed or merged automatically.

## Alternatives Considered

### A limit on age

A pull request open too long would be finished or closed. Rejected: 4 of the
467 pull requests of ontrack and this track stayed open more than seven days. An old one holds a place, which
makes it visible.

### A limit per author

Rejected: the same person reviews them all.

### Counting drafts

Rejected: a draft asks nothing of a person yet.

### A list of generated files of our own

Rejected: `.gitattributes` already holds one, and GitHub folds
the files it marks.

## References

- Original to ontrack-engineering, in the spirit of kanban's limits on work in progress.
- [ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md): how ADRs are ruled on.
- [ADR-0012, delivery](ADR-0012-delivery.md): the release tool, whose branch tells the release pull request.
- SmartBear: [best practices for peer code review](https://smartbear.com/learn/code-review/best-practices-for-peer-code-review/), its own study of a team at Cisco.
- GitHub: [generated files](https://docs.github.com/en/repositories/working-with-files/managing-files/customizing-how-changed-files-appear-on-github), [`pull_request` types](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#pull_request).
- GitLab: [merge requests API](https://docs.gitlab.com/api/merge_requests/), [users API](https://docs.gitlab.com/api/users/).
- Measured and read on 2027-01-02.

**The keys.**

| Key | What it holds | Allowed values |
| --- | --- | --- |
| `wip.open_prs` | the most pull requests that wait on a person at once | a positive whole number, or `none` |
| `wip.pr_size` | the most changed lines in a pull request without a written reason | a positive whole number, or `none` |

**`rejected` means the repository bounds neither.** Every key is required:
an empty key is not a value. The value is written in this file and nowhere
else; whoever needs it links here. See ADR-0001 for the check command.
