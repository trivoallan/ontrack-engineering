---
summary: >-
  ADR-0001 names the import folder after the namespace, and lets a ruled ADR's links follow a moved file. A renamed namespace then breaks no link and revives no superseded ADR.
---

# Proposal

## Why

ontrack can rename a track's namespace (trivoallan/ontrack#206), and an
adopter picks the alias this package installs under. ADR-0001 still says
its ADRs land in `docs/adr/trivoallan/`, and rule 4 freezes a ruled ADR so
completely that a rename breaks its links and brings the ADRs it superseded
back in force (issue #144, points 2 and 4; point 3 was done in #146).

## What Changes

- ADR-0001 rule 2 names the import folder `docs/adr/<namespace>/`.
- ADR-0001 rule 4 lets a ruled ADR's references to other files, links and
  `supersedes:` entries, follow a moved file, with no other change.
- ADR-0001 goes to revision 6, with a `Revision 6:` entry: no key changed,
  nothing to rule on again.
- ADR-0016 says `docs/adr/<namespace>/` too, a wording fix with no revision.

The default namespace itself (#144, point 1) waits on trivoallan/ontrack#301.

## Capabilities

### Modified Capabilities

- `adr-catalog`: what ADR-0001's rules 2 and 4 and its Revisions list say.
- `adr-format`: a frozen ADR's references may follow a move.

## Impact

- Edited: `adr/ADR-0001-record-architecture-decisions.md`,
  `adr/ADR-0016-changes.md`.
- Adopters see ADR-0001 `revised` from 5 to 6 in `ontrack plan`.
- trivoallan/ontrack's local ADR-0025 records the same reference rewrite and
  can go once this ships.
