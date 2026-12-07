# Proposal

## Why

ADR-0028 revision 2 budgets ADRs, change files and pull request bodies, but
not the documentation an agent writes under `docs.root`, which is the bulk of
what an adopter reads after the ADRs. The user asked for a budget on every
document an agent writes.

## What Changes

- ADR-0028 gains `writing.reading_time.docs`, recommended `5` minutes:
  every Markdown page under ADR-0008's `docs.root`, except `docs/adr/`.
- The check wires a `Docs.yml` rule and a `.vale.ini` section built from
  `docs.root`, and a section turning the rule off for `docs/adr/*/*.md`.
- Revision 2 is not released yet, so the key joins it; `revision` stays 2.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adr-catalog`: ADR-0028 asks a fourth budget, `docs`.
- `adr-checks`: the ADR-0028 check verifies the `docs` rule and sections.

## Impact

`adr/ADR-0028-writing.md`, `checks/ontrack-engineering-check.ts` and its
tests. Pages here: the how-to and evidence pages read in under 1.2 minutes.
