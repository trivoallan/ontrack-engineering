## ADDED Requirements

### Requirement: ADR-0018 names the auto-merge setting
ADR-0018's how-to-rule block SHALL say that, with `dependabot` and
`dependencies.automerge` `patch` or `minor`, the check reads in GitHub
Actions that "Allow auto-merge" is on, that the step needs `GH_TOKEN`, and
that the setting is not read outside GitHub Actions. ADR-0018 SHALL be at
revision 2, with a Revisions entry saying nothing is to be ruled on again.

#### Scenario: Setting named
- **WHEN** ADR-0018's how-to-rule block is read
- **THEN** it names "Allow auto-merge", `GH_TOKEN`, and its `revision` is `2`
