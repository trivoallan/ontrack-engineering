---
summary: >-
  Move OpenSpec from 1.13.1 to 2.3.0. Its skills stay in this repository,
  one copy in .agents/skills linked from .claude/skills, and the /opsx
  command files go away. ADR-0017 moves to revision 4.
---

## Why

OpenSpec 2.0 installs skills only, in one shared folder, and 2.1 asks whether a project keeps its own skills or moves to a global install. This repository pins 1.13.1, so it misses both, and the Dependabot pull request (#162) went stale. Global skills would leave cloud sessions and reviewers without them, against ADR-0017.

## What Changes

- `@fission-ai/openspec` moves from 1.13.1 to 2.3.0. 2.4.0 is younger than the three-day cooldown of ADR-0020.
- `openspec update` writes the skills once under `.agents/skills/`, links them from `.claude/skills/`, adds the `openspec` router skill, and deletes the twelve `.claude/commands/opsx/` files. `/opsx:propose` becomes `/openspec-propose`.
- `openspec/config.yaml` records `skillsScope: project`, so nobody is asked again.
- ADR-0017 moves to revision 4: a rule 6 for skills a pinned tool generates. Nothing to rule on again.
- The `repo-tooling` requirement on committed OpenSpec skills follows the new layout.

## Capabilities

### New Capabilities

### Modified Capabilities
- `repo-tooling`: the committed OpenSpec skills live in `.agents/skills/`, linked from `.claude/skills/`, with no command file.

## Impact

`package.json`, `package-lock.json`, `.agents/skills/`, `.claude/skills/`, `.claude/commands/opsx/` (removed), `openspec/config.yaml`, `adr/ADR-0017-agent-tooling.md`. `openspec validate --all` still passes; it warns on eleven requirements longer than 500 characters. `openspec show --diff`, which CI uses for the pull request summary, prints the same output.
