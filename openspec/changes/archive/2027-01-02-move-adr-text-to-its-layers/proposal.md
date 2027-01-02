---
summary: >-
  A statement the specs ask of an ADR may live after its References, in the
  how-to page it links, or in its check's output. So Context and Decision fit
  in two minutes.
---

# Move ADR text to its layers

Issue served: trivoallan/ontrack-engineering#344 (shorten the track's ADRs)

## Why

Whoever adopts the track reads each ADR's Context and Decision to rule on it.
ADR-0029 (reading load) gives that part two minutes, and 25 of the 34 ADRs are
over. It says to move the surplus text, not to compress it.

But `adr-catalog` asks many statements of an ADR's Decision or of its
how-to-rule block by name. Each move would need its own spec change, although
no convention changes.

## What Changes

- `adr-format` gains two requirements. They say where a statement asked of an
  ADR may live, and what never leaves Context and Decision.
- ADR-0012 (delivery), ADR-0026 (agent identity) and ADR-0028 (writing) are
  the first three rewritten. The other ADRs follow, a few per pull request.

No key, recommended value, numbered rule, instruction or `revision:` changes.

## Capabilities

### Modified Capabilities
- `adr-format`: where an ADR's text lives, and what moving it may not change.

## Impact

- `adr/ADR-0012-delivery.md`, `adr/ADR-0026-agent-identity.md` and
  `adr/ADR-0028-writing.md`.
- Five pages under `docs/how-to/`. An adopter reads them by their address, as
  the package does not ship them.
- Repositories that import the track rule nothing again.
