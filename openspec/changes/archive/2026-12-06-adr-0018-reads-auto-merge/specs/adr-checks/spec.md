## ADDED Requirements

### Requirement: ADR-0018 auto-merge setting
With ADR-0018 `dependencies.updater: dependabot` and `dependencies.automerge`
`patch` or `minor`, on GitHub, `ontrack-engineering-check ADR-0018` SHALL,
after its wiring rows, read `autoMergeAllowed` of `GITHUB_REPOSITORY`
through `gh api graphql` in GitHub Actions, and SHALL fail when it is
`false`, saying "Allow auto-merge" is off. When `gh` is missing or fails,
`GITHUB_REPOSITORY` is not set, or the field is not returned, it SHALL fail
and say "Allow auto-merge" cannot be read. Outside GitHub Actions it SHALL
print `ADR-0018: "Allow auto-merge" not read outside GitHub Actions` and
SHALL NOT fail. With `renovate`, with `none`, or with ADR-0011
`forge.vendor: gitlab`, it SHALL NOT read the setting.

#### Scenario: Auto-merge off
- **WHEN** ADR-0018 rules `dependabot` and `patch`, and in GitHub Actions the repository has `autoMergeAllowed: false`
- **THEN** the check exits non-zero and says "Allow auto-merge" is off

#### Scenario: Auto-merge on
- **WHEN** ADR-0018 rules `dependabot` and `minor`, the wiring rows pass, and `autoMergeAllowed` is `true`
- **THEN** the check exits `0`

#### Scenario: Not read locally
- **WHEN** the check runs outside GitHub Actions
- **THEN** it prints that "Allow auto-merge" is not read and does not call `gh`

#### Scenario: Renovate
- **WHEN** ADR-0018 rules `renovate` and `patch`
- **THEN** the setting is not read
