# Proposal

Issue served: trivoallan/ontrack-engineering#144, trivoallan/ontrack-engineering#114.

## Why

ontrack can rename a track's namespace, and installs this track as
`engineering`. The track still declares `trivoallan`, its README installs it
under that alias, and ADR-0001 names `docs/adr/trivoallan/` as if every
repository used it. After a rename, a ruled ADR's links and `supersedes:`
entries point at a folder that no longer exists, and rule 4 forbids fixing
them.

## What Changes

- `package.json` declares `"namespace": "engineering"`; the README installs
  the track under that alias and links to ontrack's `docs/adr/engineering/`.
- ADR-0001 revision 6: rule 2 names the folder after the alias; rule 4 lets
  a ruled ADR receive a reference rewritten to a moved file's new path, and
  nothing else.
- This repository keeps its own alias, `trivoallan`, and its copies in
  `docs/adr/trivoallan/`: ontrack 0.7 takes the folder from the alias, not
  from the declared namespace.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adr-catalog`: ADR-0001's rules 2 and 4, revision 6.
- `readme`: the install alias and the example folder.

## Impact

- `package.json`, `README.md`, `adr/ADR-0001-record-architecture-decisions.md`.
