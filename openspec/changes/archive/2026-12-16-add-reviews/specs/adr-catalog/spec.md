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

#### Scenario: Catalog matches the directory
- **WHEN** the `ADR-*.md` files in `adr/` are listed once all batches are done
- **THEN** they are exactly the thirty-three files in the table, with the slugs shown

#### Scenario: No other track is named
- **WHEN** `adr/` is searched for the name of the track these ADRs were first adapted from, or for one of its decision numbers
- **THEN** none is found

## ADDED Requirements

### Requirement: ADR-0033 rules imposed reviews
ADR-0033 SHALL ship `proposed`, at revision 1, with `check: npx --no-install ontrack-engineering-check ADR-0033`, a `summary:`, and the key `reviews`: a list, `[]` for none, whose entries hold `kind` (kebab-case, once in the list), `at` (`pr` or `release`), `paths` (a flow list of git pathspecs), `skill` and `plugin` (`<plugin>@<marketplace>` or `none`). It SHALL recommend one `security` entry at `pr`, and list `code`, `devex`, `accessibility` and `architecture` entries as examples with their skills, preferring skills from Anthropic's marketplace, `claude-plugins-official`. Its Decision SHALL fix six rules: each review leaves a committed report, under `docs/reviews/<branch>/<kind>.md` with `at: pr` and `docs/releases/v<version>/<kind>.md` with `at: release`; the report names the commit it covers in `covers:`; the review runs from a fresh subagent with the entry's skill, from Anthropic's marketplace where it has one; the report ends with a `## Findings` section that a person fills in unless ADR-0022 rules `review.by: agent`; a security report never describes a vulnerability that is not public; branches of the release tool and the dependency bot owe no `pr` report.

#### Scenario: Keys
- **WHEN** ADR-0033's `traits:` block is read
- **THEN** it holds `reviews`, empty
