---
adr: ADR-0022
slug: review-and-merge
title: Review and merge
summary: >-
  A person reviews every change before it lands, and an agent never merges
  its own work. Recommended: the maintainer's merge is the review.
status: proposed
revision: 4
date:
authors: []
supersedes: []
domain: Agents
requires: [ADR-0001, ADR-0017]
check: npx --no-install ontrack-engineering-check ADR-0022
instructions:
  - "Open a pull request ready for review, not as a draft, say when its checks are green, and never approve a pull request, yours or another's, under any account."
  - "When `review.by` is `maintainer`, merge nothing, even when asked to, not with `gh pr merge`, not with `--auto`, not through the API, not by pushing to the default branch, and give the maintainer the merge command instead."
  - "When `review.by` is `peer`, merge only once GitHub accepts the merge, never by working around the ruleset; when it is `agent`, merge once the checks are green."
traits:
  review:
    by:
    approvals:
---

# Review and merge

## Status

Proposed

## Context

May an agent approve or merge a green pull request? It acts under a person's
account, so GitHub records its merge under that person's name. The rule holds
**before** the act, or not at all. An agent with an identity of its own is the
exception ([ADR-0026, agent identity](ADR-0026-agent-identity.md)).

GitHub refuses an author's own approval. So in a repository kept by one
person, that person's merge is the review.

## Decision

| `review.by` | Where a person's review happens |
| --- | --- |
| `maintainer` | the merge of the one person who keeps the repository |
| `peer` | another account's approval of the latest push |
| `agent` | nowhere, for a repository nobody depends on; say why here |

**The instructions above are rules 1 to 3**: no approval ever, and no merge with
a maintainer, even when asked. With a peer, a merge only once GitHub accepts
it. Also:

4. **With `agent`, the agent merges once the checks are green.**
5. **A bot a workflow runs under another ADR's ruling is not an agent
   session**, such as the automerge of
   [ADR-0018, dependencies](ADR-0018-dependencies.md).
6. **A review the agent runs is advice.** It never stands in for a person's
   merge or approval.

**On GitHub, a ruleset on the default branch backs the rules.**

| Value | Ruleset |
| --- | --- |
| `maintainer`, `agent` | a pull request, zero approvals |
| `peer` | `review.approvals` approvals, stale ones dismissed, the most recent push approved |

**Each host in `agent.hosts` ([ADR-0017, agent tooling](ADR-0017-agent-tooling.md))
denies what the agent may not do**, in its committed settings. How to set both:
[on GitHub](https://github.com/trivoallan/ontrack-engineering/blob/main/docs/how-to/keep-an-agent-from-merging.md),
[on GitLab](https://github.com/trivoallan/ontrack-engineering/blob/main/docs/how-to/keep-an-agent-from-merging-on-gitlab.md).

Everything below disappears when you rule, from this sentence up to the
Consequences heading, which stays. To rule, follow the steps in
[ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md).

**What ontrack-engineering recommends, and why.**

| Key | Recommended value | Reason |
| --- | --- | --- |
| `review.by` | `maintainer` | a person reads every change before it lands. Rule `peer` once another account can approve |
| `review.approvals` | `0` with `maintainer`, `1` with `peer` | what the ruleset requires, written where an agent and the check can read it |

**The `check:` line stays.** Once this ADR is `accepted`, `ontrack check`
verifies that the keys agree and that each host denies the commands. In GitHub
Actions only, it reads the ruleset, never its bypass list.

## Consequences

### Positive

- An agent at a green pull request knows what to do, and no approval in
  a person's name comes from it.

### Negative

- With `maintainer`, every change waits for the maintainer.
- The denies guard against a mistake, not a workaround.

### Neutral

- The ruleset lives on the forge; the check reads it in CI, not its
  bypass list.

## Alternatives Considered

### One required approval for a single maintainer

GitHub refuses the author's own approval, so every merge is bypassed.

## References

- Original to ontrack-engineering.
- Claude Code [permissions](https://code.claude.com/docs/en/permissions); opencode [permissions](https://opencode.ai/docs/permissions/); GitHub [rulesets](https://docs.github.com/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets).

| Key | Allowed values |
| --- | --- |
| `review.by` | `maintainer`, `peer`, `agent` |
| `review.approvals` | `0` with `maintainer` and `agent`; `1` or more with `peer` |

The number of approvals changes nothing the agent does.

**The bypass list stays empty**, with two exceptions. One is Dependabot, under
peer. The other is the admin role, for pull requests only, when the agent has
its own identity (ADR-0026, agent identity).

**What a maintainer's review leaves**, by the gate of
[ADR-0011, forge and CI](ADR-0011-forge-and-ci.md):

| `forge.gate` | What holds a change back |
| --- | --- |
| `none` | the maintainer's reading alone |
| `blocking` | the pipeline and that reading |
| `informative` | the maintainer alone decides on a red |

`CODEOWNERS` routes reviews and is outside this ADR.

**Revisions.** What changed in the convention at each revision, and what
a repository that already ruled must rule on again.

- Revision 2: `review.merge_by` is replaced by `review.by` and `review.approvals`, which also take over ADR-0011's `forge.review`. The agent never approves; with peer it may merge once GitHub accepts it. Rule on both keys again and delete `review.merge_by`: `forge.review: author` with `merge_by: person` becomes maintainer with `approvals: 0`; `forge.review: peer` becomes peer with the approvals your ruleset requires, at least `1`; `merge_by: agent` becomes agent with `approvals: 0`. Add the `Bash(gh pr review:*)` deny.
- Revision 3: the denies are required on each host of ADR-0017's `agent.hosts`, and the how-to page shows the opencode rules. The keys are unchanged: nothing to rule on again; a repository whose `agent.hosts` holds opencode adds the denies to `opencode.json`.
- Revision 4: what `review.by` means with ADR-0011's `forge.vendor: gitlab`, and the glab denies. The keys are unchanged: a repository on GitHub has nothing to rule on. A repository that ruled this ADR rejected because its forge is GitLab may rule it again, once ADR-0011 rules `forge.vendor: gitlab`.
