# Proposal

Issue served: trivoallan/ontrack-engineering#144, point 1.

## Why

trivoallan/ontrack's local ADR-0032 (trivoallan/ontrack#302) sets a track's
default namespace to its package name without the scope, so this package
installs as `ontrack-engineering`. `package.json` still declares
`trivoallan`, and the README still installs the track under that alias and
links to ontrack's `docs/adr/trivoallan/`, which no longer exists.

## What Changes

- `package.json`: `ontrack.namespace` becomes `ontrack-engineering`.
- README: the install command uses the alias `ontrack-engineering`, says it
  is the declared namespace and names the import folder; "See it in use"
  links to ontrack's `docs/adr/ontrack-engineering/`.
- This repository keeps its own alias `trivoallan` and its copies in
  `docs/adr/trivoallan/`: renaming them is a separate change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `readme`: the install command and ontrack's import folder.

## Impact

- `package.json`, `README.md`.
