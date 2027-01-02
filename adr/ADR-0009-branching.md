---
adr: ADR-0009
slug: branching
title: Branching
summary: >-
  Rule how branches are named and how they merge. Recommended: GitHub
  flow, squash merges, and the prefixes feat, fix and docs.
status: proposed
revision: 2
date:
authors: []
supersedes: []
domain: Workflow
requires: [ADR-0001, ADR-0006, ADR-0012, ADR-0018]
check: npx --no-install ontrack-engineering-check ADR-0009
traits:
  branching:
    model:
    merge:
    prefixes:
---

# Branching

## Status

Proposed

## Context

Unruled, an agent starting a piece of work does not know how to name its branch.
Nor does it know whether it may push to the default branch, or whether its eight
commits will land as eight or as one. It guesses all three, differently each
time.

The three models below work the same on any forge. What a pipeline runs on a
branch is a separate convention
([ADR-0011, forge and CI](ADR-0011-forge-and-ci.md)).

## Decision

**What ontrack-engineering recommends, and why.**

| Key | Recommended value | Reason |
| --- | --- | --- |
| `branching.model` | `github-flow` | it is what the rest of ontrack-engineering already assumes: **one change, one branch, one pull request, one review**. The other two models would mean rewriting that cycle |
| `branching.merge` | `squash` | a change becomes **one** commit on the default branch, whose history then reads as the list of changes shipped |
| `branching.prefixes` | `[feat, fix, docs]` | these are already commit types: nothing new to remember, and a branch name says what it carries |

**Squashing moves the message that matters, and it surprises once.** The commits
of the branch disappear from the history. What remains is the merge message, and
versions are derived from it. So **that** message must carry the Conventional
Commits type and any breaking-change marker.

**Branch prefixes are a subset of the eleven commit types, not a second list**
([ADR-0006, commits](ADR-0006-commits.md)). Keep those that usefully name a branch. If
you add one, **take it from the eleven**: a twelfth would be a standard that
competes with the commit one.

Everything below disappears when you rule, from this sentence up to the
Consequences heading, which stays. To rule, follow the steps in
[ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md).

**Rule [ADR-0012, delivery](ADR-0012-delivery.md) and
[ADR-0018, dependencies](ADR-0018-dependencies.md) with this ADR, or before it.** They name
the tools whose branches the check leaves alone. Otherwise your bots' pull
requests fail it.

**The `check:` line stays.** Once this ADR is `accepted`, `ontrack check` reads
the name of the branch being worked on. In CI, it also reads the forge's merge
settings, which change with no pull request. They are not read anywhere else.

- **In GitHub Actions**, give the step the job's token
  (`GH_TOKEN: ${{ github.token }}`). Read access is enough, on every plan.
- **In GitLab CI**, give the job a `GITLAB_TOKEN`, as the text after the
  References describes. Without it, the settings are not read.

## Consequences

### Positive

- The default branch stays shippable, and its history is one commit per
  change.
- A branch name tells an agent and a reviewer what the branch carries
  before anyone opens it.

### Negative

- `squash` loses the detailed history of a branch on the default branch;
  it survives only in the closed pull request.
- The merge message has to be written with care, because it is the one that
  counts.

### Neutral

- Protecting the default branch against direct pushes is a forge setting,
  not something this ADR enforces.

## Alternatives Considered

### `github-flow`

A short branch per change, a pull request, a review, and the default branch
stays shippable at all times. The name comes from GitHub; nothing in the
model is specific to it.

### `trunk-based`

Push to the default branch, and hide what is not ready behind a flag. Very
fast, and expensive: it needs the flags, and a pipeline you trust.

### `gitflow`

Extra `develop`, `release` and `hotfix` branches. Made for software shipped
as versions installed by third parties; costly for a service deployed
continuously.

## References

- Suggested skills: `worktree` and `pull-request` from `source-control@melodic-software`; `finishing-a-development-branch` from `superpowers@superpowers-marketplace`.
- [ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md): how ontrack-engineering ADRs are ruled on.
- [ADR-0006, commits](ADR-0006-commits.md): the commit format and its eleven types.

**The keys.**

| Key | What it holds | Allowed values |
| --- | --- | --- |
| `branching.model` | how work reaches the default branch | `github-flow`, `trunk-based`, `gitflow` |
| `branching.merge` | what a branch becomes once merged | `squash` (one commit), `merge-commit` (history kept under a merge commit), `rebase` (commits replayed as they are) |
| `branching.prefixes` | the prefixes allowed in a branch name | a list taken from the eleven commit types, for example `[feat, fix, docs]` |

**A prefix is not a branch name.** The form is
`prefix/description-in-kebab-case`, with a slash, in lower case, for example
`feat/schema-port` or `fix/dead-glossary-link`. This form is not a trait: it
follows from the prefixes, and a key for a separator would be noise.

**The eleven commit types**, listed here so you have nothing to look up:

```text
feat fix docs style refactor perf test build ci chore revert
```

**Tidy intermediate commits still help review**, but they are not enough: with
`squash`, only the merge message stays.

**What the check reads in the branch name.** The name comes from the first of
these it finds:

1. `--branch <name>`, appended to the `check:` line;
2. `GITHUB_HEAD_REF`, set on a pull request in GitHub Actions, whose checkout
   has no branch;
3. GitLab CI's `CI_MERGE_REQUEST_SOURCE_BRANCH_NAME`, then `CI_COMMIT_BRANCH`;
4. the current branch.

| Branch | What the check wants |
| --- | --- |
| the default branch, or a checkout with no branch name | nothing |
| `release-please--…` or `releaser-pleaser--…` | nothing, when ADR-0012's `delivery.release_tool` names that tool |
| `dependabot/…` or `renovate/…` | nothing, when ADR-0018's `dependencies.updater` names that tool |
| any other | `<prefix>/<description-in-kebab-case>`, with a prefix from `branching.prefixes` |

**What the check reads in the merge settings.**

| Ruling | On GitHub | On GitLab |
| --- | --- | --- |
| `merge: squash` | the only method allowed | `squash_option: always`. `merge_method` is free, so a merge commit may follow the squash |
| `merge: merge-commit` | the only method allowed | `squash_option: never`, `merge_method: merge` |
| `merge: rebase` | the only method allowed | `squash_option: never`, `merge_method: ff` |
| `model: github-flow` | a merged branch is deleted | a merged branch is deleted |

On GitLab ([ADR-0011, forge and CI](ADR-0011-forge-and-ci.md)'s `forge.vendor: gitlab`), it
reads them through the API, with `curl`. The job token cannot. `GITLAB_TOKEN` is
a CI variable, masked and protected, that holds a project access token with
`read_api`. If the check says the API did not return the settings, raise the
token's role.

**The name of the default branch is not a trait, on purpose.** It can be
read from the repository (`git symbolic-ref refs/remotes/origin/HEAD`), and
a key that copies a checkable fact only goes stale.

**Two of the three keys are checked, the third is not.** `branching.model`
and `branching.merge` have a closed set. `branching.prefixes` is a free
list: the schema checks that you wrote one, never what it contains.
Consistency with the eleven types is kept by review.

**All three keys are required**: an empty key is not a value. The value is
written in this file and nowhere else; whoever needs it links here. See
ADR-0001 for the check command.

**Revisions.** What changed in the convention at each revision, and what
a repository that already ruled must rule on again.

- Revision 2: in CI, the check reads the forge's merge settings. On GitHub, only the method of `branching.merge` is allowed. On GitLab, the squash and merge settings follow it. With `github-flow`, merged branches are deleted. The keys are unchanged: nothing to rule on again. On GitHub, give the ADR-0009 step `GH_TOKEN`; on GitLab, a `GITLAB_TOKEN` variable if you want the settings read. Align the settings if the check fails.
