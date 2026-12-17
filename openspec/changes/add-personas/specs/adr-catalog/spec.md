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
| ADR-0033 | reviews | proposed |
| ADR-0034 | personas | proposed |

#### Scenario: Catalog matches the directory
- **WHEN** the `ADR-*.md` files in `adr/` are listed once all batches are done
- **THEN** they are exactly the thirty-four files in the table, with the slugs shown

#### Scenario: No other track is named
- **WHEN** `adr/` is searched for the name of the track these ADRs were first adapted from, or for one of its decision numbers
- **THEN** none is found

## ADDED Requirements

### Requirement: ADR-0034 rules personas
ADR-0034 SHALL ship `proposed`, at revision 1, with `check: npx --no-install ontrack-engineering-check ADR-0034`, a `summary:`, and the keys `personas.file` and `personas.minimum`. It SHALL recommend `docs/personas.md` and `1`. Its Decision SHALL fix three rules: the project names its personas in `personas.file`, one `##` heading each, at least `personas.minimum`; a change names the persona it serves, and adds it first when none fits; what a persona holds is the project's.

#### Scenario: Keys
- **WHEN** ADR-0034's `traits:` block is read
- **THEN** it holds `personas.file` and `personas.minimum`, both empty
