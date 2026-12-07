# Proposal

## Why

Measured on agents (Opus 5.5, 5 runs per arm), the recommended 3-minute ADR
budget and 5-minute docs budget never bound: without any budget, ADRs ran
1.45 to 2.4 minutes and the longest docs page 1.25 to 2.1. With 2 minutes for
both, ADRs ran 1.0 to 1.45 and docs pages 0.7 to 1.5, and every run kept its
content (counting the ADR an agent wrote beside an explanation page).

## What Changes

- ADR-0028 recommends `adr: 2` and `docs: 2`; `change` and `pull_request` stay
  at 2 and 1. Revision 2 is unreleased, so `revision` stays 2.
- ADR-0011 and ADR-0022 keep their 600-word cap, stated apart from the
  `adr` budget, which covers an adopter's own ADRs.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adr-catalog`: new recommended values; the examples' cap is renamed.

## Impact

`adr/ADR-0028-writing.md` and a comment in `checks/reading-time.test.ts`.
