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

#### Scenario: Catalog matches the directory
- **WHEN** the `ADR-*.md` files in `adr/` are listed once all batches are done
- **THEN** they are exactly the thirty files in the table, with the slugs shown

#### Scenario: No other track is named
- **WHEN** `adr/` is searched for the name of the track these ADRs were first adapted from, or for one of its decision numbers
- **THEN** none is found

## ADDED Requirements

### Requirement: ADR-0030 rules pipeline optimization
ADR-0030 SHALL ship `proposed`, at revision 1, with `check: npx --no-install ontrack-engineering-check ADR-0030`, a `summary:`, and the keys `pipeline.timeout` and `pipeline.cache`. It SHALL recommend `30` and `untrusted-only`. Its Decision SHALL state four forge-neutral rules: skip jobs, never the pipeline a merge waits for, and never narrow a scan; no cache in a job that publishes, deploys, signs, reads a secret or holds a write permission; a timeout on every job; and a new push cancels the superseded run, never one on the default branch or a release. It SHALL give each rule's form on GitHub Actions and on GitLab CI, and link a how-to page with examples. Its three instructions SHALL name no forge's syntax.

#### Scenario: Keys
- **WHEN** ADR-0030's `traits:` block is read
- **THEN** it holds `pipeline.timeout` and `pipeline.cache`, both empty
