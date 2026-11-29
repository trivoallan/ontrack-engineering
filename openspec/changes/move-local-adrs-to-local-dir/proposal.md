# Proposal

## Why

ADR-0001 rule 2 puts a repository's own ADRs flat in `docs/adr/`, next to
the namespace directory that holds this package's copies. A repository that
follows it ends up with two `ADR-0001`s in one tree:
constructions-incongrues/family-fraud has `docs/adr/ADR-0001-question-banks.md`
and `docs/adr/engineering/ADR-0001-record-architecture-decisions.md`. When
someone says "ADR-0003", a person or an agent cannot tell which one is
meant. ontrack already names those flat files `local/<name>`, and this
package's check already skips a `docs/adr/local/` directory as the
repository's own. The path on disk should match the name ontrack gives them.
No inheritor but family-fraud has local ADRs yet, so the move is cheap now.

## What Changes

- ADR-0001 rule 2: a repository's own ADRs live in `docs/adr/local/`,
  numbered apart from any package's. Rule 9 says the same where it sends a
  departure to `docs/adr/`.
- ADR-0001 goes to `revision: 5`, with a `Revision 5:` entry: no key changed,
  move any `docs/adr/ADR-*.md` into `docs/adr/local/`.
- ADR-0016 rule 1 tells the OpenSpec schema to write ADRs in
  `docs/adr/local/`. ADR-0008 and ADR-0010 keep pointing at `docs/adr/` as
  the whole decision log (it still is), so only wording that means "your own
  ADRs" changes. Wording fixes only: no revision for ADR-0008, ADR-0010 or
  ADR-0016.
- `ontrack-engineering-check ADR-0001` fails when `docs/adr/` holds an ADR
  file directly (`ADR-NNNN-*.md`), names each one, and prints the `git mv`
  that moves it. It does so before reading the format, whatever the format.
- No new trait: ontrack and the check already read both places; there is
  nothing for a repository to choose. **BREAKING** for a repository with flat
  ADRs: its ADR-0001 check fails until it moves them.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adr-catalog`: the "ADR-0001 describes the ruling mechanics" requirement
  moves to revision 5 and states where a repository's own ADRs live.
- `adr-checks`: the "ADR-0001 check" requirement refuses flat ADR files in
  `docs/adr/`.

## Impact

- `adr/ADR-0001-record-architecture-decisions.md`, `adr/ADR-0016-changes.md`,
  and the local-ADR wording in `adr/ADR-0008-documentation.md` and
  `adr/ADR-0010-architecture-documentation.md`.
- `checks/ontrack-engineering-check.ts` (`adrs`) and its tests.
- This repository's ruled copy under `docs/adr/trivoallan/` picks up
  revision 5 through `ontrack apply`; it has no flat ADRs, so its check
  stays green.
- Inheritors: `ontrack plan` reports ADR-0001 `revised` 4 → 5. family-fraud
  must `git mv docs/adr/ADR-000*.md docs/adr/local/` and fix any relative
  links to those files. Its `supersedes:` references keep working, because
  ontrack names both places `local/<name>`.
