---
summary: >-
  Five trait keys accept one value per path, so a repository with several stacks rules each part truthfully. A single value stays valid. The ADR-0001 check validates both forms.
---

Issue served: trivoallan/ontrack-engineering#312

## Why

A trait holds one value for the whole repository. A Python backend beside a
TypeScript application cannot rule its language, its architecture or its
coverage without hiding one of the two. The other part goes in the ADR's
body, which an agent reading the traits never sees.

## What Changes

- ADR-0001 gains rule 10: a key may hold a map from paths to values, with an
  optional `default`. An instruction tells agents how to read it.
- Five keys accept that form: `architecture.pattern`, `languages.main.name`,
  `validation.boundary`, `tests.coverage_target` and `delivery.target`.
- The ADR-0001 check validates these keys, and refuses a path with no tracked
  file. mdschema cannot express "a value or a map".
- The ADR-0012 check looks for the `Dockerfile` under each path at
  `container`.
- An empty `tests.coverage_target` is now refused.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-format`: the form of a value per path, and what the schema leaves to the check.
- `adr-catalog`: which keys accept it.
- `adr-checks`: the ADR-0001 and ADR-0012 checks read it.

## Impact

Six ADRs gain a revision, and existing rulings are carried over. ADR-0011 and
ADR-0021 say that one path is enough for `delivery.target` to concern them.
ontrack does not change.
