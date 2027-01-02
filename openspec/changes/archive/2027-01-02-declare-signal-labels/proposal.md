---
summary: >-
  ADR-0014 gains `tracking.labels`, the labels that something reads and acts on. A check compares them with the forge and prints the command that fixes a difference. An agent adds one only when a person named it.
---

Issue served: trivoallan/ontrack-engineering#330

## Why

A label can start an agent: ADR-0016 lets a repository declare one as the
request for a change. ADR-0014, which rules the tracker, never mentions
labels. Nothing says which ones act, nor who may add them, and their
descriptions on the forge drift.

## What Changes

- ADR-0014 moves to revision 3, with a third key, `tracking.labels`: a list
  of `name` and `means`, or `[]`. Recommended: the `ontrack` label alone.
- A fifth rule for agents: add a declared label only when a person named that
  label and that issue in the session.
- ADR-0014 ships a check, which reads the labels on GitHub and on GitLab and
  never writes.
- ADR-0016 points to the key where it speaks of a label that asks for a
  proposal. Its revision does not move.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-catalog`: the key, its recommended value and the fifth rule.
- `adr-checks`: an ADR-0014 check.

## Impact

`adr/ADR-0014-work-tracking.md`, `adr/ADR-0016-changes.md`,
`adr/.mdschema.yml`, `checks/ontrack-engineering-check.ts`, its tests and
`README.md`. A repository that ruled ADR-0014 rules the new key. Until then
the check passes. Creating the labels is out of scope (#218).
