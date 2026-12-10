## ADDED Requirements

### Requirement: Forge settings unreadable for want of a token
When a check reads GitHub settings in GitHub Actions (ADR-0009 merge
settings, ADR-0018 "Allow auto-merge", the ruleset part of ADR-0011,
ADR-0022 and ADR-0024), and `gh api graphql` fails with
`Could not resolve to a Repository`, or `gh api repos/<owner>/<name>`
fails with `HTTP 404`, the check SHALL fail and print
`<ADR>: GH_TOKEN cannot read <owner>/<name>. Give this step GH_TOKEN: ${{ github.token }}; a GitHub App token needs this repository in its installation.`
in place of GitHub's message. Any other failure SHALL keep GitHub's
message.

#### Scenario: GraphQL cannot resolve the repository
- **WHEN** in GitHub Actions the ADR-0009 check calls `gh api graphql` and it fails with `Could not resolve to a Repository with the name 'o/r'`
- **THEN** the check exits non-zero and prints `ADR-0009: GH_TOKEN cannot read o/r. Give this step GH_TOKEN: ${{ github.token }}; a GitHub App token needs this repository in its installation.`

#### Scenario: REST does not find the repository
- **WHEN** in GitHub Actions the ADR-0022 check calls `gh api repos/o/r` and it fails with `HTTP 404`
- **THEN** the check exits non-zero and says `ADR-0022: GH_TOKEN cannot read o/r`

#### Scenario: Rules not found
- **WHEN** `gh api repos/o/r` answers and `gh api repos/o/r/rules/branches/main` fails with `HTTP 404`
- **THEN** the check exits non-zero with GitHub's message and does not name `GH_TOKEN`
