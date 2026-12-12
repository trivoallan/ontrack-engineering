---
adr: ADR-0001
slug: track-freshness
title: Track freshness
summary: >-
  This repository imports its own releases from npm, at most one minor
  behind the latest, and no newer release waits more than three days. A
  pull request opens on each release to import it.
status: accepted
revision: 1
date: 2026-12-12
authors: [Tristan Rivoallan]
supersedes: []
check: node checks/track-freshness.ts
instructions:
  - "When the freshness check fails, import the release it names in its own `chore:` pull request, then run `npx ontrack plan` and rule what it asks."
---

# Track freshness

## Status

Accepted

## Context

This repository rules itself with its own catalogue, imported from npm
under the `trivoallan` alias. Dogfooding means living the upgrade as a
consumer does, so there is no import from the local `adr/` folder.

The import fell behind (#270):

- It imported 0.12.0 while 0.14.0 was out, and ontrack already imported
  0.14.0.
- CI runs the checks of the checkout against rulings taken on an older
  text, so a pull request can wait for another one to land first.
- Releases come several times a day for now. An import that waits for the
  weekly Dependabot run is always late.

ADR-0020 revision 2 lets this repository install its own release the day
it ships, because the provenance proves which repository built it.

## Decision

1. **The import lags by one minor at most.** The version
   `package-lock.json` installs is at most one minor behind the latest
   release on npm. A new major counts as too far.
2. **No newer release waits more than three days**, the length of the
   cooldown that no longer applies to it.
3. **Each release opens its import.** After `npm publish`, the release
   workflow opens a `chore:` pull request that imports the new version.
4. **`checks/track-freshness.ts` checks rules 1 and 2** in the pull request
   gate. It reads the release dates with `npm view`. It is not shipped.

The rule is this repository's, not the track's. No other consumer is
bound by it.

## Consequences

### Positive

- The lag is visible: the gate names the release to import.
- Rulings and checks come from versions at most one minor apart.

### Negative

- Every pull request fails while an import waits past three days, until
  the import merges.
- The gate needs the npm registry.

### Neutral

- Dependabot still proposes the bump weekly. The import pull request
  usually gets there first.

## Alternatives Considered

### A trait of the track for every consumer

Other consumers do not release several times a day. A rule for them can
come later, from what this one teaches.

### Importing from the local `adr/` folder

No lag at all, and no upgrade lived as a consumer lives it.

## References

- #270: the issue this ADR settles.
- [ADR-0020, adding a dependency](../trivoallan/ADR-0020-adding-dependencies.md): the cooldown, and its first-party exception from revision 2.
- [ADR-0021, build provenance](../trivoallan/ADR-0021-build-provenance.md): the attestation the exception reads.
