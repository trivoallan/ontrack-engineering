## Why

ontrack 0.12.0 hands every check `ONTRACK_TRAITS`, the merged traits of
the ADRs in force (ontrack ADR-0037). The checks still parse each traits
block with a partial YAML reader and walk `supersedes:` by hand. That
reader can disagree with ontrack: it accepted `supersedes:` entries that
ontrack does not resolve (a file name where the ADR has an `adr:` value),
and it read only the YAML shapes this package's ADRs happen to use.

## What Changes

- Every check reads the rulings from `ONTRACK_TRAITS`. The partial traits
  reader, the `reviews` list reader and the supersession walk go.
- YAML scalars arrive typed; the checks read numbers, booleans and null as
  text, so the schemas and messages stay as they are.
- Run by hand (the mise tasks, the tests), a check builds the same object
  with the installed `@trivoallan/ontrack`, so its answer is still
  ontrack's. Without ontrack and without the variable, it says to run it
  through `npx ontrack check`.
- A ruling that is not in force now says "no ADR in force rules
  `<group>.<key>`" instead of naming the superseding ADR.
- No ADR changes.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-checks`: where a check reads its rulings, and what it says when another ADR's ruling is not in force.

## Impact

`checks/ontrack-engineering-check.ts` and its tests. `@trivoallan/ontrack`
stays a development dependency: a consumer runs the checks through
`ontrack check`, which sets the variable.
