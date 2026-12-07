## Why

In a `.vale.ini` section, Vale's `*` crosses folders. The section the
ADR-0028 check asks for the `change` budget, `[openspec/changes/*/*.md]`,
therefore covers the archive and the spec deltas, which ADR-0028 leaves out.
Imported into this repository, it raised 126 warnings, all on files outside
the budget.

## What Changes

- The `change` budget asks for `[openspec/changes/*/{proposal,design,tasks}.md]`
  enabling `ReadingTime.Change`, then `[openspec/changes/archive/**/*.md]`
  setting it to `NO`, as `docs` already keeps the ADRs out.
- ADR-0028's `.vale.ini` example shows both sections. No key or
  recommendation moves: the revision stays 2.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-checks`: the sections the ADR-0028 reading-time check asks for `change`.

## Impact

`checks/ontrack-engineering-check.ts`, its tests, and
`adr/ADR-0028-writing.md`. A repository that wired the old section gets a
failing check that prints the two sections to write.
