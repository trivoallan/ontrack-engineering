---
summary: >-
  Every ADR declares its domain, and the ADRs it presumes, so a repository can import the track by domain with ontrack 0.14.0. No ADR changes revision.
---

Issue served: trivoallan/ontrack-engineering#343

## Why

ontrack 0.14.0 imports a track on demand, by domain. It reads `domain:` and
`requires:` in the frontmatter of each ADR. This track declares neither, so a
repository can only select its ADRs one at a time.

## What Changes

- Each ADR carries `domain:`, the name of its row in the README's table.
- Five ADRs had no row. Reading load joins Decisions & docs. Pipeline
  optimization and CI cost control join Delivery. Task runner joins
  Workflow, and Reviews joins Agents.
- Every ADR but ADR-0001 requires ADR-0001, which holds the steps to rule it.
  Fifteen require others too, where their text needs another's ruling.
- `npm test` fails when the table and the ADRs disagree, or when a
  requirement names no ADR of the track.
- The README says how to import some domains, and from which ontrack version.

Out of scope: raising a `revision`, since no convention changes.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-format`: the two frontmatter keys.
- `readme`: the table follows the ADRs, and the install section names the
  import by domain.

## Impact

`adr/*.md` (frontmatter only), `adr/.mdschema.yml`, `README.md`,
`checks/readme.test.ts` and `checks/adr-revisions.test.ts`.
