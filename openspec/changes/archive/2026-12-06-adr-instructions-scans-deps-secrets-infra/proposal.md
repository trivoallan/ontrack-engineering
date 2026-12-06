# Proposal

Issues served: trivoallan/ontrack-engineering#206, #207, #208, #209.

## Why

ADR-0015, ADR-0019, ADR-0020, ADR-0024 and ADR-0027 state in prose what an
agent must never do, but only the traits reach AGENTS.md. Each names a
mistake no check catches before it happens: silencing a red scan, which the
check rewards; installing a name from memory, or before asking; rewriting
history over a pushed secret; applying or destroying infrastructure.

## What Changes

- Each of the five ADRs gains `instructions:` that name keys, never values.
- ADR-0019 rule 4 and ADR-0024 rule 5: an ignore rule or exclusion goes to
  a person whatever ADR-0022's `review.by` says, in a pull request of its
  own, and `continue-on-error`, `|| true` and a skipping `if:` count as
  silencing. Both go to revision 2.
- ADR-0027 rule 2: the agent refuses to apply even when asked, saves the
  plan and gives the command, and uses `moved`, `import` and `removed`
  blocks. Revision 2.
- ADR-0015 and ADR-0020 keep their revision: ontrack syncs instructions
  without a new ruling.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adr-catalog`: five ADRs carry instructions for agents.

## Impact

- `adr/ADR-0015`, `ADR-0019`, `ADR-0020`, `ADR-0024`, `ADR-0027`.
