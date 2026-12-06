# Proposal

Issue served: trivoallan/ontrack-engineering#210.

## Why

ADR-0018 requires "Allow auto-merge" for `gh pr merge --auto`, yet nothing
reads it. The setting changes in the forge's interface, with no pull
request; when it is off, Dependabot's patches wait for a person.

## What Changes

- With `dependabot` and `dependencies.automerge` `patch` or `minor`, in
  GitHub Actions, the ADR-0018 check reads `autoMergeAllowed` through
  `gh api graphql` and fails when it is off.
- ADR-0018 moves to revision 2; the keys are unchanged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adr-checks`: the ADR-0018 check reads "Allow auto-merge".
- `adr-catalog`: ADR-0018's how-to-rule block says so.

## Impact

- `checks/ontrack-engineering-check.ts`, its tests.
- `adr/ADR-0018-dependencies.md`.
