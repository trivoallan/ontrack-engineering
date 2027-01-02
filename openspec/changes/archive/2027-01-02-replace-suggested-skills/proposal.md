---
summary: >-
  ADR-0017 tells an agent to leave alone a suggested skill the repository does not enable, and lets a local ADR replace or ignore one. No key, check or revision changes.
---

Issue served: trivoallan/ontrack-engineering#345

## Why

Several ADRs name skills in a `Suggested skills` line. ADR-0017 (agent tooling)
says what the line means only when `agent.hosts` is `[]`. Otherwise, nothing
says what an agent does with a skill the repository does not enable. Nothing
says either how the repository names another one: a ruled ADR is frozen.

## What Changes

- ADR-0017 holds two instructions, which ontrack copies into `AGENTS.md`. They
  apply whatever the hosts.
- Its Decision says when a skill is enabled, and where to replace one.
- A how-to page shows a local ADR that replaces one skill and ignores others.

No trait, `package.json` key or marketplace field lists replacements. No check
reads them, because the rules are prose.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-catalog`: ADR-0017 says what a suggested skill binds an agent to.

## Impact

ADR-0017 and `docs/how-to/`. ADR-0017 keeps its `revision`: no key and no
recommended value changes.
