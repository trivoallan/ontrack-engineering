---
summary: >-
  ADR-0012 gains `delivery.cadence`, when a version goes out, and `delivery.train`, a train's rhythm. Neither has a recommended value, so the agent asks. The check verifies that the keys agree, not that releases follow them.
---

Issue served: trivoallan/ontrack-engineering#302

## Why

ADR-0012 rules which tool makes a version and which notes come with it, never
when a version goes out. An agent cannot tell a person when a merged change
will reach users.

## What Changes

- ADR-0012 moves to revision 6, with two required keys. `delivery.cadence` is
  `continuous`, `train`, `on-demand` or `none`. `delivery.train` is the
  rhythm in words, or `none`. ADR-0012 says when each cadence fits and
  recommends none.
- A new instruction: the agent says when a merged change will ship, and never
  merges a release pull request to respect a date.
- The ADR-0012 check reads both keys, against each other and against
  `delivery.release_tool`.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-catalog`: the two keys and the instruction.
- `adr-checks`: an ADR-0012 check of the cadence.

## Impact

`adr/ADR-0012-delivery.md`, `adr/ADR-0027-infrastructure.md` (its count of
ADR-0012's keys), `adr/.mdschema.yml`, `checks/ontrack-engineering-check.ts`
and its tests. A repository that ruled ADR-0012 rules the two new keys. Until
then the check passes. Comparing the rhythm with past releases, and a reminder
on the day of the train (#303), are out of scope.
