# Proposal

Issue served: trivoallan/ontrack-engineering#201.

## Why

ontrack's AGENTS.md block shows an accepted ADR's traits and nothing of its
prose, so an agent reads `documentation: french` and translates English
sentence by sentence, and reads `glossary: docs/glossary.md` without
ADR-0028's rule 1. ontrack now copies an ADR's `instructions:` list under
its traits (trivoallan/ontrack#256). A blind measurement on
trivoallan/ontrack#252 found that one instruction halved the calques, and
that naming the trait key works as well as quoting its value.

## What Changes

- ADR-0002 gains one instruction: write each medium in the language its
  `localization.language` key rules, from the first draft, without
  translating from English.
- ADR-0028 gains two: rule 1 (the glossary's term, never a form avoided in
  the language being written), and what to do with a term the glossary
  lacks (`writing.loanwords`, an entry proposed in a pull request).
- A test holds every trait key an instruction names to the ADR's `traits:`
  block, which ontrack does not check.
- No `revision` changes: ontrack syncs instructions without a new ruling.
  They reach AGENTS.md with the first ontrack release after v0.7.0; an
  older ontrack ignores them.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adr-catalog`: ADR-0002 and ADR-0028 carry instructions for agents.

## Impact

- `adr/ADR-0002-localization.md`, `adr/ADR-0028-writing.md` (frontmatter).
- A new test in `checks/`.
