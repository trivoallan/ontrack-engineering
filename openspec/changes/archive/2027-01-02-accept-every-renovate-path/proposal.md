---
summary: >-
  The ADR-0018 and ADR-0032 checks accept every path where Renovate reads its configuration, from one shared list. A repository configured under `.gitlab/` no longer fails.
---

Issue served: trivoallan/ontrack-engineering#332

## Why

The ADR-0018 (dependencies) check refuses a repository whose only Renovate
configuration is `.gitlab/renovate.json`, which the ADR-0032 (CI cost control)
check reads. Each check holds its
own list of paths, and neither knows the `.jsonc` names.

## What Changes

- Both checks use one list of 13 paths, taken from Renovate's source.
- The ADR-0032 check reports a `.jsonc` configuration as not read, as it does
  for JSON5.
- ADR-0018 names the same paths. Its `revision` stays: no key or recommended
  value changes.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-checks`: the Renovate row of ADR-0018, and what ADR-0032 leaves unread.

## Impact

A repository that passes today still passes ADR-0018. With ADR-0032 and a
billed CI, a `.jsonc` configuration now exits 78 where it was ignored.
The `renovate` key of `package.json` stays out of scope.
