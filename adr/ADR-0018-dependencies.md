---
adr: ADR-0018
slug: dependencies
title: Dependencies
summary: >-
  Keep dependencies pinned and updated by a bot. Recommended: Dependabot,
  with a three-day cooldown, and automerge for patches that pass the
  checks.
status: proposed
revision: 2
date:
authors: []
supersedes: []
domain: Supply chain
requires: [ADR-0001, ADR-0009, ADR-0011]
check: npx --no-install ontrack-engineering-check ADR-0018
traits:
  dependencies:
    updater:
    automerge:
---

# Dependencies

## Status

Proposed

## Context

[ADR-0011, forge and CI](ADR-0011-forge-and-ci.md) pins every action by commit SHA. A pin does
not move, so it does not update either. Without a tool that proposes the new
SHA, it stays where it was written, security fixes included. The same holds for
every dependency a lockfile freezes.

Unruled, an agent that meets a bot's pull request does not know whether it may
merge it. It leaves it open, or merges what nobody checked.

**Not concerned:** security alerts that propose no update
([ADR-0019, vulnerabilities](ADR-0019-vulnerabilities.md)), and adding a new dependency
([ADR-0020, adding dependencies](ADR-0020-adding-dependencies.md)).

## Decision

**What ontrack-engineering fixes, whatever you rule:**

1. **No automerge without `forge.gate: blocking`** (ADR-0011). That
   combination is forbidden.
2. **A cooldown before any update is proposed**: at least three days after its
   release, written in the configuration.
3. **Updates to GitHub Actions are never merged automatically**, whatever the
   level. A person merges them.
4. **Major updates are always reviewed by a person.**
5. **The ecosystems watched follow from tracked files**, not from the agent's
   judgement. An ecosystem no file justifies is not configured.

**What ontrack-engineering recommends, and why.** The first key decides what
proposes an update, the second which proposals merge without a person.

| Key | Recommended value | Reason |
| --- | --- | --- |
| `dependencies.updater` | `dependabot` | GitHub is the forge (ADR-0011), so it is built in: no third-party app holds write access to the repository |
| `dependencies.automerge` | `patch` | a patch that passes the required checks does not deserve a reader; a minor sometimes does, a major always |

**Dependabot does not merge by itself.** Automerge is a workflow you write, and
that workflow obeys ADR-0011 like any other. The steps are in
[Update dependencies with Dependabot](https://github.com/trivoallan/ontrack-engineering/blob/main/docs/how-to/update-dependencies-with-dependabot.md).

Everything below disappears when you rule, from this sentence up to the
Consequences heading, which stays. To rule, follow the steps in
[ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md).

**The `check:` line stays.** Once this ADR is `accepted`, `ontrack check` looks
for the files your ruling implies. With `dependabot` and automerge `patch` or
`minor`, **in GitHub Actions**, it also reads that "Allow auto-merge" is on in
the repository settings. Give the step the job's token
(`GH_TOKEN: ${{ github.token }}`); read access is enough. Outside GitHub
Actions, the setting is not read.

## Consequences

### Positive

- An agent knows which bot pull requests it may leave to merge on their
  own, and which wait for a person.
- SHA pins and lockfiles move forward without anyone remembering to do it.
- Automerge cannot outrun the pipeline: it exists only where a red check
  blocks the merge.

### Negative

- The automerge workflow is code with write permissions, to keep under
  ADR-0011's rules like any other.
- Action updates and majors remain manual merges, and they pile up if
  nobody reads them.
- A patch that passes the checks can still be wrong; the cooldown narrows
  the window, it does not close it.
- Dependabot does not pin a tag to a SHA: rule 3 of ADR-0011 stays a review
  check.

### Neutral

- Security alerts and the repository's Dependabot settings live on
  GitHub, outside the repository and outside this ADR.

## Alternatives Considered

### `dependabot`

Recommended. Built in, no app to trust, configured in one file. It merges
nothing by itself, which costs a workflow.

### `renovate`

It brings:

- native automerge per rule (`packageRules` with `matchUpdateTypes`);
- `minimumReleaseAge`;
- a preset that pins actions to SHAs (`helpers:pinGitHubActionDigests`);
- regex managers for versions in a Dockerfile or a Makefile;
- a dashboard issue listing every pending update.

The cost: a third-party GitHub App with write access, or a
self-hosted runner to maintain. Its multi-forge reach buys nothing here,
since ADR-0011 fixes GitHub. A legitimate value when pinning or custom
managers matter more than the app.

### `updater: none`

Updates by hand, when someone thinks of it. Tenable for a repository with
no dependency and no workflow; elsewhere, pins go stale silently.

### `automerge: minor`

Fewer pull requests to read. A minor can change behaviour within semver's
promise, and a test suite seldom covers all of it.

### `automerge: none`

Every update read by a person. The safest, and the one whose pull requests
pile up first.

## References

- Suggested skills: `github-project` from `github-project@netresearch-claude-code-marketplace`, for auto-merge of Dependabot pull requests and the repository settings it needs.
- Original to ontrack-engineering.
- [ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md): how ontrack-engineering ADRs are ruled on.
- [ADR-0011, forge and CI](ADR-0011-forge-and-ci.md): `forge.gate`, and the rules every workflow obeys, the automerge one included.
- [ADR-0009, branching](ADR-0009-branching.md): the merge method `gh pr merge` uses.
- GitHub documentation: [Dependabot options reference](https://docs.github.com/en/code-security/dependabot/working-with-dependabot/dependabot-options-reference) and [automating Dependabot with GitHub Actions](https://docs.github.com/en/code-security/dependabot/working-with-dependabot/automating-dependabot-with-github-actions); Renovate [configuration options](https://docs.renovatebot.com/configuration-options/) and [helper presets](https://docs.renovatebot.com/presets-helpers/), read on 2026-11-14.

**The keys.**

| Key | What it holds | Allowed values |
| --- | --- | --- |
| `dependencies.updater` | what proposes dependency updates | `dependabot`, `renovate`, `none` |
| `dependencies.automerge` | the largest update that merges without a person, actions and majors excepted | `none`, `patch`, `minor` |

**More on the rules.**

- **Rule 1.** With `informative` or `none`, a required check does not exist, and
  automerge merges code no test stood in front of.
- **Rule 2.** It is the only defence an automerged update has against a
  compromised release. Waiting lets others find out first. It proves nothing
  about the code. A patch can be broken in a way no test covers, or published
  by someone who took over the package.
- **Rule 3.** A new SHA runs with the pipeline's rights, and its version number
  says nothing about what changed.
- **Rule 5.** A `package.json` adds `npm`. A `.github/workflows/` directory adds
  `github-actions`. A `pyproject.toml` adds `pip`.

**Automerge is the exception [ADR-0022, review and merge](ADR-0022-review-and-merge.md) allows**
to its rule that a person reviews. A workflow the repository ruled merges the
update, not an agent. With `review.by: peer`, the ruleset requires an approval.
So Dependabot is the one actor in its bypass list, and its automerge passes the
approval rule. No other actor goes there, except the repository admin role
under [ADR-0026, agent identity](ADR-0026-agent-identity.md)'s `agent.identity: own`.

**What the check reads.** That the files the keys imply are committed, not what
those files say.

| Ruling | What it looks for |
| --- | --- |
| `updater: dependabot` | `.github/dependabot.yml`, or `.yaml` |
| `updater: renovate` | `renovate.json`, `renovate.jsonc` or `renovate.json5`, at the root, under `.github/` or under `.gitlab/`. Or a `.renovaterc`, `.renovaterc.json`, `.renovaterc.jsonc` or `.renovaterc.json5` at the root |
| `automerge: patch` or `minor`, with `dependabot` | a workflow that uses `dependabot/fetch-metadata`, and, in GitHub Actions, that "Allow auto-merge" is on |
| `automerge`, with `renovate` | nothing: it lives in Renovate's configuration |
| `none`, or any other value | nothing. A `.github/dependabot.yml` left behind is not reported |

With `forge.vendor: gitlab`, `dependabot` is not measured: the check says so,
and passes without reading anything for it.

**What the check does not see.** It refuses an empty or unknown value. It
reads neither `.github/dependabot.yml` nor `renovate.json`, nor ADR-0011:
`automerge: patch` with `forge.gate: informative` passes it, and review
catches it.

**An empty key is not a value**: both are required. The value is
written in this file and nowhere else; whoever needs it links here. See
ADR-0001 for the check command.

**Revisions.** What changed in the convention at each revision, and what
a repository that already ruled must rule on again.

- Revision 2: with `dependabot` and `dependencies.automerge` `patch` or `minor`, the check reads in GitHub Actions that "Allow auto-merge" is on. The keys are unchanged: nothing to rule on again. Give the ADR-0018 step `GH_TOKEN`, and turn the setting on if the check fails.
