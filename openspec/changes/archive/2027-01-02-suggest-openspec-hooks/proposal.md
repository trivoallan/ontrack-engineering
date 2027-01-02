---
summary: >-
  ADR-0016 gives two optional OpenSpec hooks to copy into openspec/config.yaml. They remind the agent to archive a finished change, and to run ontrack check first. No key, check or revision changes.
---

Issue served: trivoallan/ontrack-engineering#290

## Why

ADR-0016 (changes) asks to archive a change in the pull request that checks its
last task. An agent that forgets learns it only when the check fails. Nothing
asks it to run `ontrack check` before it archives.

## What Changes

- The how-to-rule part of ADR-0016 gives a `lifecycle` block with two hooks, to
  add to `openspec/config.yaml`.
- Its Decision says what the hooks do, that they are optional, and that they
  need OpenSpec 2.3.0 or later.
- This repository's `openspec/config.yaml` holds the same block.

The track ships no preset. A preset replaces the repository's schema with its
own, so a repository that holds `spec-driven-with-adr` could not link one.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-catalog`: ADR-0016 suggests two OpenSpec hooks.

## Impact

ADR-0016 and `openspec/config.yaml`. ADR-0016 keeps its `revision`: no key and
no recommended value changes.
