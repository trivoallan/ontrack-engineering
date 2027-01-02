---
adr: ADR-0033
slug: reviews
title: Reviews
summary: >-
  Some reviews are due, not suggested: each entry of a list names a kind,
  its paths and its skill, and leaves a committed report that the check
  reads. Recommended: a security review in each pull request.
status: proposed
revision: 1
date:
authors: []
supersedes: []
domain: Agents
requires: [ADR-0001, ADR-0022]
check: npx --no-install ontrack-engineering-check ADR-0033
instructions:
  - "When a ready pull request touches the `paths` of a `reviews` entry, commit its report where ADR-0033 says, with the SHA of the last commit read in `covers:`. After a later commit on those paths, review only the commits since `covers:`, add that pass to the report and move `covers:`. While the pull request is a draft, run its check with `--draft`."
  - "Run each review from a fresh subagent that did not write the change, with the entry's `skill`. End the report with a `## Findings` section, which a person fills in unless `review.by` is `agent`."
  - "A security report never describes a vulnerability that is not public. It says there is none, or that one went to the forge's private channel."
traits:
  reviews:
---

# Reviews

## Status

Proposed

## Context

[ADR-0017, agent tooling](ADR-0017-agent-tooling.md) makes the
`Suggested skills` lines reading material: nothing runs them. A security
review happens only when someone asks.

`ontrack check` can only read a trace. And the session that wrote a change
shares its blind spots.

## Decision

**What ontrack-engineering fixes**, for each entry of `reviews`:

1. **A change to the entry's `paths` calls for a committed report.**
2. **The report names the commit it covers**, by SHA, in `covers:`. A
   later commit on the paths makes it stale: the next pass reads only
   the commits since.
3. **A fresh subagent runs the review**, with the entry's `skill`.
4. **The report ends with a findings section**, which a person fills in,
   unless [ADR-0022, review and merge](ADR-0022-review-and-merge.md) lets
   the agent merge.
5. **A security report never describes a vulnerability that is not
   public** ([ADR-0019, vulnerabilities](ADR-0019-vulnerabilities.md)).
6. **Release and dependency bot branches owe no pull request report.**
   ADR-0019's scan covers them.
7. **A draft owes no pull request report** until it is ready.
8. **Reports stay after the merge**, as the audit trail.

| `at` | Changes read | Report |
| --- | --- | --- |
| `pr` | the branch against its base | `docs/reviews/<branch>/<kind>.md`, `/` written `-` |
| `release` | since the previous tag | `docs/releases/v<version>/<kind>.md`, before the release merges |

Any `kind` fits. With Claude Code, enable its `plugin`. Examples, from
Anthropic's marketplace where it has one:

| `kind` | `skill` | `plugin` |
| --- | --- | --- |
| `security` | `claude-security` | `claude-security@claude-plugins-official` |
| `code` | `review-pr` | `pr-review-toolkit@claude-plugins-official` |
| `devex` | `none`: the report replays the adopter journey | `none` |
| `accessibility` | `accessibility-review` | `design@knowledge-work-plugins` |
| `architecture` | `architecture` | `engineering@knowledge-work-plugins` |

**What ontrack-engineering recommends, and why.**

| Key | Recommended value | Reason |
| --- | --- | --- |
| `reviews` | a `security` entry, `at: pr` | every repository has code an attacker reads, and a fix costs least before the merge |

```yaml
reviews:
  - kind: security
    at: pr
    paths: [src/, package-lock.json, .github/workflows/]
    skill: claude-security
    plugin: claude-security@claude-plugins-official
```

Add other kinds where they fit.

Everything below disappears when you rule, from this sentence up to the
Consequences heading, which stays. To rule, follow the steps in
[ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md).

**The `check:` line stays.** Once this ADR is `accepted`, `ontrack check`
reads the branch's diff for each `pr` entry, drafts apart. For each
`release` entry, it reads the commits since the previous tag, for the
version in `package.json` or `pyproject.toml`. It fails when a report is
missing, has no `covers:` commit of the branch, is stale, or has no
`## Findings` section. It also fails when a plugin is not enabled.
It exits 78 when no version can be read. It reads neither the subagent nor
who filled in the findings.

## Consequences

### Positive

- A security review happens in each pull request that touches the code,
  not when someone thinks of it.
- The report outlives the session, and anyone can audit it.
- One mechanism serves every kind, at the pull request or at the release.

### Negative

- Each such pull request spends a subagent's tokens and one more file.
- `docs/reviews/` grows by one directory per reviewed branch.
- A fix-up commit on the paths after the draft means a new pass, on its
  commits only.

### Neutral

- `reviews: []` costs nothing.
- A repository adds a kind of its own without a new ADR.
- The release check needs the tags: the job checks out the history.

## Alternatives Considered

### A CI job running the skill

The status is the proof, and no file is committed. Rejected: each run
spends CI credits ([ADR-0032, CI cost control](ADR-0032-ci-cost-control.md)),
and the review comes after the push.

### A comment or a label on the pull request

Nothing committed. Rejected: the check would read the forge's API, and the
trace leaves with the forge.

### An instruction only

Rejected: nothing tells a review that ran from one that did not.

### A fixed key per kind

`reviews.security.at`, `reviews.devex.at`, and so on. Rejected: each new
kind would need a revision, and every repository would rule every kind.

### One key per review in the ADR it serves

Rejected: a mechanism repeated in ADR-0012, ADR-0013 and ADR-0015 drifts.

## References

- Original to ontrack-engineering.
- [ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md): how ADRs are ruled on.
- [Impose reviews](https://github.com/trivoallan/ontrack-engineering/blob/main/docs/how-to/impose-reviews.md): the how-to, with a diagram of a review's path.
- [ADR-0012, delivery](ADR-0012-delivery.md): the release tool and the release notes.
- [ADR-0003, architecture](ADR-0003-architecture.md): the pattern an architecture review holds the change to.
- [ADR-0013, frontend](ADR-0013-frontend.md): where accessibility is ruled.
- [ADR-0015, secrets](ADR-0015-secrets.md): what a security review also looks for.
- Claude Code: [subagents](https://code.claude.com/docs/en/sub-agents), [plugin marketplaces](https://code.claude.com/docs/en/plugin-marketplaces).
- Read on 2026-12-16.

**The keys.** `reviews` is a list, `[]` for none. Each entry holds:

| Key | What it holds | Allowed values |
| --- | --- | --- |
| `kind` | the review's name, in its report's file name | kebab-case, once in the list |
| `at` | when the report is due | `pr` (in each pull request that touches the paths), `release` (once per version) |
| `paths` | the paths whose changes call for the review | a flow list of git pathspecs, such as `[src/, bin/]` |
| `skill` | the skill the subagent runs | a skill name, or `none` |
| `plugin` | the plugin the skill comes from | `<plugin>@<marketplace>`, or `none` |

**`rejected` means the repository imposes no review.** Every key is
required: an empty key is not a value. The value is written in this file
and nowhere else; whoever needs it links here. See ADR-0001 for the check
command.
