## Why

`writing.reading_time.adr` covers a repository's own ADRs. A repository
that publishes a track has a third kind: the track's ADRs, which
importing teams read to rule. No key gives them a budget, and measuring
the whole file does not work: Consequences, Alternatives Considered and
References are read once, as an archive (#256).

## What Changes

- A key `writing.reading_time.track`, in minutes or `none`. Left out or
  empty, it takes the value of `adr`, as ADR-0002's language overrides take
  `default`: no repository has to rule again.
- It applies when `package.json` names the track's ADR folder
  (`ontrack.adr`), through a `[<folder>/*.md]` section and a `Track.yml`
  rule.
- `Track.yml` is the same Vale `script` rule, counting only the lines under
  `## Context` and `## Decision`. No script is added to the package.
- ADR-0028 moves to revision 4. This repository wires the rule: with
  `adr: 2`, 24 of its 28 ADRs warn, from 2.3 to 8.6 minutes.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-checks`: the ADR-0028 reading-time check reads `track`.
- `adr-catalog`: ADR-0028 holds `writing.reading_time.track`, at revision 4.

## Impact

`checks/glossary.ts`, `checks/ontrack-engineering-check.ts`, their tests,
`adr/ADR-0028-writing.md`, `.vale.ini` and `.vale/styles/ReadingTime/`. A
track repository with a numeric `adr` budget gets a failing check until it
commits `Track.yml` and its section, or rules `track: none`.
