# Proposal

Issue served: trivoallan/ontrack-engineering#223, trivoallan/ontrack-engineering#224.

## Why

The cold import replay (#82) hit two stalls a newcomer meets in their first
minutes. In a new repository with no remote, the ADR-0006 and ADR-0015
checks fail on a missing `origin/HEAD`, ADR-0006 with git's raw error only.
Accepting ADR-0016's recommended schema, `spec-driven-with-adr`, fails the
check, since OpenSpec does not ship it and nothing says how to get it.

## What Changes

- ADR-0006 and ADR-0015: with no `origin` remote and no remote-tracking ref,
  the checks read every commit; otherwise a missing base fails with the same
  hint in both, now naming `git remote set-head origin --auto`. Revision 2 of
  each; the keys are unchanged.
- ADR-0016 revision 4: the recommended schema is `spec-driven`;
  `spec-driven-with-adr` stays as the step to take once the repository writes
  its own ADRs. The check says how to get a schema openspec does not ship.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adr-checks`: the ADR-0006, ADR-0015 and ADR-0016 checks.
- `adr-catalog`: ADR-0016's recommended schema.

## Impact

- `checks/ontrack-engineering-check.ts`, its tests.
- `adr/ADR-0006-commits.md`, `adr/ADR-0015-secrets.md`, `adr/ADR-0016-changes.md`.
