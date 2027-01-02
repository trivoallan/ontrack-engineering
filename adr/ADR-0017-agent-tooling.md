---
adr: ADR-0017
slug: agent-tooling
title: Agent tooling
summary: >-
  Pin every agent skill and plugin to a commit, from a marketplace in the
  repository. Recommended: Claude Code as the agent host.
status: proposed
revision: 4
date:
authors: []
supersedes: []
domain: Agents
requires: [ADR-0001]
check: npx --no-install ontrack-engineering-check ADR-0017
instructions:
  - "Unless this repository's committed settings or skills directories enable it, a skill that a `Suggested skills` line names is only reading material: neither install nor invoke it."
  - "When a local ADR replaces or ignores a skill that another ADR suggests, follow the local ADR, not the `Suggested skills` line."
traits:
  agent:
    hosts:
---

# Agent tooling

## Status

Proposed

## Context

An ADR tells an agent *what* was decided, not *how* to carry it out. Skills
package that know-how, and the track's ADRs suggest some. They also let in content
nobody reviewed. A skill fetched on each run can change between two sessions.
A committed one can pre-approve tools.

Unruled, an agent installs skills as the last guide it read suggested.

## Decision

**What ontrack-engineering recommends, and why.**

| Key | Recommended value | Reason |
| --- | --- | --- |
| `agent.hosts` | `[claude-code]` | the host the track is written for, whose project settings declare and pin skills |

List every host your contributors use; the rules of each apply. `[]` declares
no agent tooling.

**With `claude-code`:**

1. **Plugins come first, through the repository's own marketplace**, under a
   name of its own.
2. **Every entry is pinned to a commit**, by its full `sha`. Updating a plugin
   is a pull request.
3. **Vendoring is the last resort**, for a skill no marketplace publishes. It
   goes in `.claude/skills/<name>/`: fetched at a
   tag, checked against a hash, committed, and reviewed like code.
4. **Forbidden:** an entry with no `sha`, a third-party marketplace enabled
   directly, a skill declared in `package.json` or run through `npx -y`.
5. **Skills an OpenSpec schema lists** are installed only on explicit request
   in the session.
6. **Skills a pinned tool generates** are committed, never edited by hand.

**With `opencode`:**

1. **Its configuration is committed**, as `opencode.json`.
2. **Every plugin is pinned** to an exact version or a full commit hash.
3. **A local plugin** is committed, and reviewed like code.
4. **Vendoring** follows rule 3 of `claude-code`.
5. **Skills a schema lists** follow its rule 5.
6. **Generated skills** follow its rule 6.

**With `copilot`**, rules 1 to 5 of `claude-code` apply: Copilot CLI reads the
same files. And:

1. **Each contributor trusts the folder** in Copilot.
2. **`.github/copilot/settings.json` holds no plugin list.** It would win over
   Claude Code's.
3. **Copilot CLI does not read `permissions`.** A rule that must hold for it is
   a `PreToolUse` hook.

How to, [with Claude Code or Copilot CLI](https://github.com/trivoallan/ontrack-engineering/blob/main/docs/how-to/declare-claude-code-plugins.md)
or [with opencode](https://github.com/trivoallan/ontrack-engineering/blob/main/docs/how-to/declare-opencode-plugins.md).
Your own ADR declares a departure, with its reason.

Everything below disappears when you rule, from this sentence up to the
Consequences heading, which stays. To rule, follow the steps in
[ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md).

**The `check:` line stays.** Once this ADR is `accepted`, it checks only that
each host's settings are committed.

## Consequences

### Positive

- Every contributor and every agent gets the same skills, at the same
  commit, from a list kept in the repository. That holds even when the
  upstream marketplace pins nothing.
- Updating a skill is a reviewed pull request that changes a SHA, never a
  silent change between two sessions.
- A vendored skill is read in review before it can pre-approve a tool.

### Negative

- `enabledPlugins` installs nothing: a contributor who skips
  `claude plugin install` works without the skills and may not notice.
- Pinned SHAs go stale; someone has to bump them, by hand or with a tool.
- The repository maintains a marketplace file of its own, one entry per
  plugin.
- The policy covers Claude Code, opencode and Copilot CLI only. Another
  host, Copilot's cloud coding agent included, is a revision of this ADR.
- A repository with Claude Code and opencode maintains two sets of
  settings, and the same plugin may not exist for both. Copilot CLI shares
  Claude Code's.

### Neutral

- Restricting which marketplaces may be used at all
  (`strictKnownMarketplaces`) is a managed setting, set by an administrator,
  outside any repository and outside this ADR.

## Alternatives Considered

### The repository's own marketplace, vendoring as a last resort

Recommended, for the reasons above.

### Upstream marketplaces, pinned by `ref`

Less to maintain: declare each upstream marketplace with a commit SHA as
its `ref`. But an upstream entry that points at another repository without a
`sha` still follows that repository's head. The consuming repository cannot
fix someone else's marketplace file.

### One ADR per agent host

Keeps each host's rules apart, but `AGENTS.md` and `.claude/skills/` are
shared by both, and ADR-0022 would have to read one ADR per host to find
the deny.

### Vendor every skill

Everything under review and available offline, but each update is a manual
copy, and the repository carries the content of every skill it uses.

### A trait per ADR listing its skills

Puts the skill next to the decision, but copies what
`.claude/settings.json` already holds, and couples every ADR's ruling to
plugin names that change.

### No policy

Each contributor installs what they like. Nothing to maintain, and no two
sessions are guaranteed the same tools.

## References

- Suggested skills: `plugin-structure` and `skill-development` from `plugin-dev@claude-plugins-official`; `check` from `skill-quality@melodic-software`, before vendoring a skill.
- Original
  to ontrack-engineering.
- [ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md): how ontrack-engineering ADRs are ruled on, and why `Suggested skills` lines change no `revision`.
- [ADR-0016, changes](ADR-0016-changes.md): skills listed by an OpenSpec schema.
- Claude Code documentation: [plugins for a team](https://code.claude.com/docs/en/plugins/org.md), [marketplace reference](https://code.claude.com/docs/en/plugins/marketplace-reference.md) and [skills](https://code.claude.com/docs/en/skills.md), read on 2026-11-14.
- opencode documentation: [config](https://opencode.ai/docs/config/), [plugins](https://opencode.ai/docs/plugins/), [skills](https://opencode.ai/docs/skills/) and [instructions](https://opencode.ai/docs/instructions/), read on 2026-11-15.
- GitHub Copilot CLI documentation: [plugins](https://docs.github.com/en/copilot/concepts/agents/copilot-cli/about-cli-plugins), [plugin reference](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-plugin-reference) and [configuration directory](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-config-dir-reference), read on 2026-11-15, and tests with Copilot CLI 1.0.112 the same day.

**The key.**

| Key | What it holds | Allowed values |
| --- | --- | --- |
| `agent.hosts` | the agents whose project settings this repository uses | a list of `claude-code`, `opencode`, `copilot`; `[]` for none |

**More on the rules.**

- **The list of plugins** lives in each host's own files, not in a trait that
  would drift.
- **All three hosts read AGENTS.md**, where ontrack writes the rules you
  accepted. opencode does not read CLAUDE.md.
- **A third-party marketplace** may hold unpinned entries. Pinning its `ref`
  does not stop such an entry from following its repository's head.
- **A skill declared in package.json** would reach every repository that
  installs the package. One run through npx resolves a different version on
  every run.
- **Vendored skills** keep one copy, as opencode and Copilot CLI read Claude
  Code's folder too. The review covers a skill's `allowed-tools`.
- **Skills a schema lists** are rule 3 of
  [ADR-0016, changes](ADR-0016-changes.md).
- **Copilot** means the CLI, read at version 1.0.112 on 2026-11-15. Copilot's
  cloud coding agent and Copilot in VS Code are not covered.

**Suggested skills, whatever the hosts.** A repository enables a skill through
a plugin its host's settings turn on, or by committing it in a skills
directory the host reads. To replace or ignore a suggested skill, write a
local ADR with its own instructions. Do not edit the line: a ruled ADR is
frozen. Example:
[replace a suggested skill](https://github.com/trivoallan/ontrack-engineering/blob/main/docs/how-to/replace-a-suggested-skill.md).

**What the check reads.** Each host's settings file must be committed:

| Host | File |
| --- | --- |
| `claude-code`, `copilot` | `.claude/settings.json` |
| `opencode` | `opencode.json` or `.opencode/opencode.json` |

It refuses an empty key, a value that is not a list, an unknown host, and the
revision 1 key `agent.host`. An empty list has nothing to check.

**What the check does not see.** It reads neither the settings files nor the
marketplace file. An entry with no commit or no exact version passes it, and
review catches it.

**An empty key is not a value**: this one is required. The value is
written in this file and nowhere else; whoever needs it links here. See
ADR-0001 for the check command.

**Revisions.** What changed in the convention at each revision, and what
a repository that already ruled must rule on again.

- Revision 2: `agent.host` (one value) became `agent.hosts`, a list of `claude-code` and `opencode`, with rules for `opencode`. Rule again: write your former value as a one-item list (`agent.hosts: [claude-code]`), or `agent.hosts: []` for `none`; add `opencode` if contributors use it.
- Revision 3: `copilot` (GitHub Copilot CLI) joins `agent.hosts`, with its rules. Nothing to rule on again unless contributors use Copilot CLI: then add `copilot`, and the `PreToolUse` hooks ADR-0022 shows.
- Revision 4: rule 6 for skills a pinned tool generates, written for OpenSpec 2.x. One copy sits in `.agents/skills/`, linked from `.claude/skills/`, in project scope. Nothing to rule on again: run `openspec update` once the OpenSpec pin reaches 2.x.
