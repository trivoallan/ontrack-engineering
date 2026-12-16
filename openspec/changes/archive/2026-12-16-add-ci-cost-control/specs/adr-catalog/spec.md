## MODIFIED Requirements

### Requirement: Shipped ADRs
ontrack-engineering SHALL ship exactly these ADRs:

| ADR | slug | status as shipped |
|---|---|---|
| ADR-0001 | record-architecture-decisions | accepted |
| ADR-0002 | localization | proposed |
| ADR-0003 | architecture | proposed |
| ADR-0004 | languages | proposed |
| ADR-0005 | validation | proposed |
| ADR-0006 | commits | proposed |
| ADR-0007 | tests | proposed |
| ADR-0008 | documentation | proposed |
| ADR-0009 | branching | proposed |
| ADR-0010 | architecture-documentation | proposed |
| ADR-0011 | forge-and-ci | proposed |
| ADR-0012 | delivery | proposed |
| ADR-0013 | frontend | proposed |
| ADR-0014 | work-tracking | proposed |
| ADR-0015 | secrets | proposed |
| ADR-0016 | changes | proposed |
| ADR-0017 | agent-tooling | proposed |
| ADR-0018 | dependencies | proposed |
| ADR-0019 | vulnerabilities | proposed |
| ADR-0020 | adding-dependencies | proposed |
| ADR-0021 | build-provenance | proposed |
| ADR-0022 | review-and-merge | proposed |
| ADR-0023 | license | proposed |
| ADR-0024 | code-scanning | proposed |
| ADR-0025 | tools | proposed |
| ADR-0026 | agent-identity | proposed |
| ADR-0027 | infrastructure | proposed |
| ADR-0028 | writing | proposed |
| ADR-0029 | reading-load | proposed |
| ADR-0030 | pipeline-optimization | proposed |
| ADR-0031 | task-runner | proposed |
| ADR-0032 | ci-cost-control | proposed |

#### Scenario: Catalog matches the directory
- **WHEN** the `ADR-*.md` files in `adr/` are listed once all batches are done
- **THEN** they are exactly the thirty-two files in the table, with the slugs shown

#### Scenario: No other track is named
- **WHEN** `adr/` is searched for the name of the track these ADRs were first adapted from, or for one of its decision numbers
- **THEN** none is found

## ADDED Requirements

### Requirement: ADR-0032 rules CI cost control
ADR-0032 SHALL ship `proposed`, at revision 1, with `check: npx --no-install ontrack-engineering-check ADR-0032`, a `summary:`, and the keys `pipeline.budget.amount` (a number, 0 or more, or `none`) and `pipeline.budget.on_exhaustion` (`block`, `cap`, `self-hosted` or `none`). It SHALL recommend `cap` for `pipeline.budget.on_exhaustion`. Its Decision SHALL apply only when `pipeline.budget.amount` is not `none`, and fix six rules: the release pull request skips tests and image builds, scans still running; dependency bots open one grouped pull request per ecosystem, weekly, rebased only on conflict, security updates staying immediate; quick controls share one light job on the cheapest runner; a draft runs only the light job until marked ready; with a merge queue, a pull request runs only the light job; an agent runs the `check` task green before pushing.

#### Scenario: Keys
- **WHEN** ADR-0032's `traits:` block is read
- **THEN** it holds `pipeline.budget.amount` and `pipeline.budget.on_exhaustion`, both empty
