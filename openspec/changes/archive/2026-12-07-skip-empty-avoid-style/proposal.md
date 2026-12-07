# Proposal

## Why

Ruling ADR-0028 in this repository, which writes only English, showed that
`ontrack-engineering-glossary` writes `swap: {}` for a language with no form
to avoid. Vale 3.30 refuses that style ("'substitution' needs 'swap'") and
stops with exit 2, so any adopter whose documentation language has no
`avoid` column cannot run Vale.

## What Changes

- The generator writes `Avoid.yml` only for a language with forms to avoid.
- The ADR-0028 check no longer requires `.vale.ini` to name a style the
  generator writes no file for, and says the language has nothing to check.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adr-checks`: the glossary generator and the ADR-0028 check.

## Impact

`checks/glossary.ts`, `checks/ontrack-engineering-check.ts`, their tests, and one sentence of ADR-0028 (no revision: the convention is unchanged).
A repository that tracks an empty `Avoid.yml` is told to delete it.
