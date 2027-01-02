---
adr: ADR-0026
slug: agent-identity
title: Agent identity
summary: >-
  Rule whether a coding agent acts under the maintainer's account or its
  own. Recommended: the maintainer's on GitHub, its own on GitLab.
status: proposed
revision: 2
date:
authors: []
supersedes: []
domain: Agents
requires: [ADR-0001, ADR-0015, ADR-0017, ADR-0022]
traits:
  agent:
    identity:
---

# Agent identity

## Status

Proposed

## Context

This ADR is for a repository kept by **one person** who works with a coding
agent. Unruled, the agent uses whatever credentials it finds on their
machine. The forge records its work under the maintainer's name.

On GitHub, an author cannot approve their own pull request. So the
maintainer cannot approve the agent's. Only a deny entry on the agent's
host holds it back from merging, and that is no security boundary.

## Decision

**What ontrack-engineering recommends, and why.**

| Key | Recommended value | Reason |
| --- | --- | --- |
| `agent.identity` | `maintainer` on GitHub | `own` costs a token kept apart, and an approval on every agent pull request |
| `agent.identity` | `own` on GitLab | Community Edition requires no approval: the role is the only thing that refuses the agent's merge |

On GitHub, `own` is the stronger value. Rule it, and say why, when the
history must tell the agent from the person. Rule it also when the
person's review must be an approval GitHub enforces.

**What `own` fixes on GitHub:**

1. **The agent acts under its own GitHub identity**, a GitHub App or a
   machine account. Its commits, pushes, pull requests and comments are
   recorded under it. It holds the write role, never admin.
2. **Its credentials are kept apart.** Its session reaches the agent's
   token, never the maintainer's `gh` session or SSH key. The token is
   stored as [ADR-0015, secrets](ADR-0015-secrets.md) says.
3. **[ADR-0022, review and merge](ADR-0022-review-and-merge.md) is ruled
   `peer`, with one approval.** The maintainer approves the agent's latest
   push, then the agent merges. It never approves, under any account.
4. **A `Co-Authored-By` trailer labels a commit, and is not an identity.**

The repository admin role joins the ruleset's bypass list, for the
maintainer's own pull requests. **It also lets them merge the agent's
unapproved.**

**What `own` fixes on GitLab**, in place of rules 1 to 3:

1. **The agent acts under a project access token with the Developer role**,
   never Maintainer.
2. **The maintainer's token, `glab` session and SSH key are out of its
   reach.** Otherwise the role protects nothing.
3. **The agent merges nothing.** A Maintainer's merge is the review:
   ADR-0022 is ruled `maintainer`, with no approval.

Set it up [on GitHub](https://github.com/trivoallan/ontrack-engineering/blob/main/docs/how-to/give-an-agent-its-own-identity.md)
or [on GitLab](https://github.com/trivoallan/ontrack-engineering/blob/main/docs/how-to/give-an-agent-its-own-identity-on-gitlab.md).

Everything below disappears when you rule, from this sentence up to the
Consequences heading, which stays. To rule, follow the steps in
[ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md).

With `own`, rule ADR-0022 in the same commit.

## Consequences

### Positive

- An agent knows which credentials it is meant to use.
- With `own`, the history tells the agent's work from the maintainer's.
- With `own`, the forge refuses the agent's merge, whatever the agent host
  allows. GitHub refuses it until the maintainer has approved its latest
  push. GitLab always refuses it, by its role.

### Negative

- `own` costs a second identity, a token kept apart, and an approval on
  every agent pull request.
- The bypass lets the maintainer merge the agent's work unapproved, as
  under `maintainer`.

### Neutral

- With `maintainer`, nothing changes: ADR-0022's `maintainer` ruling, its
  denies and its ruleset stay the whole rule.

## Alternatives Considered

### `maintainer`

The agent acts under the maintainer's name. No setup, and no way to tell
its work apart afterwards; the deny entries protect against a mistake, not
a workaround. The recommendation for one person, for the cost reason above.

### The agent approves the maintainer's pull requests

Instead of a bypass, the agent's identity gives the approval the
maintainer's own pull requests need. ADR-0022 forbids it: the agent never
approves, under any account, and an agent's approval would make its advice
the gate.

### Every change goes through the agent

No bypass: the maintainer never opens a pull request themselves. A rule
the maintainer breaks the first time they fix a typo.

### A `Co-Authored-By` trailer alone

Free, and already common. It labels commits, enforces nothing, and does
not reach merges, pushes or comments.

### `CODEOWNERS` with a required code owner review

Routes each path to its owner, and can require that owner's approval. While
the maintainer is the only account that approves, it names the same person
the approval already comes from. It belongs to a repository with several
maintainers, as ADR-0022 says.

## References

- Original to ontrack-engineering.
- [ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md): how ontrack-engineering ADRs are ruled on.
- [ADR-0015, secrets](ADR-0015-secrets.md): where the agent's token is stored.
- [ADR-0017, agent tooling](ADR-0017-agent-tooling.md): `agent.hosts`, which decides how the credentials are kept apart.
- [ADR-0018, dependencies](ADR-0018-dependencies.md): Dependabot, the other bypass actor under `peer`.
- [ADR-0022, review and merge](ADR-0022-review-and-merge.md): where the review happens, which `own` lets be an approval.
- GitHub: [approving a pull request](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/approving-a-pull-request-with-required-reviews), [creating rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository), [rules API](https://docs.github.com/en/rest/repos/rules), [installation tokens](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-an-installation-access-token-for-a-github-app), [commit signature verification](https://docs.github.com/en/authentication/managing-commit-signature-verification/about-commit-signature-verification), [terms of service](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service). Claude Code: [sandboxing](https://code.claude.com/docs/en/sandboxing), [settings](https://code.claude.com/docs/en/settings-reference). Read on 2026-11-15.

**The key.**

| Key | What it holds | Allowed values |
| --- | --- | --- |
| `agent.identity` | under whose forge identity the agent commits, pushes and opens pull requests | `maintainer`, `own` (then ADR-0022 `review.by: peer` on GitHub, `maintainer` on GitLab) |

**An empty key is not a value.** The value is written in this file and
nowhere else; whoever needs it links here. See ADR-0001 for the check
command.

**Nothing checks this ruling.** The identity and the token's isolation live
on the forge and on the maintainer's machine, not in a tracked file. In CI
on GitHub, ADR-0022's check reads the approvals the ruleset requires, not
its bypass list. On GitLab, neither the token's role nor the branch's
protection is verified.

**Revisions.** What changed in the convention at each revision, and what
a repository that already ruled must rule on again.

- Revision 2: with ADR-0011's `forge.vendor: gitlab`, the recommended value is `own` with ADR-0022 `review.by: maintainer`, and its rules are the three above. A repository on GitHub has nothing to rule on. A repository on GitLab that ruled `maintainer` rules again, or keeps it and says that nothing on the forge keeps the agent from merging.
