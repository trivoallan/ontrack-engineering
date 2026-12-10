## ADDED Requirements

### Requirement: ADR-0019 ships its check
ADR-0019 SHALL ship with `check: npx --no-install ontrack-engineering-check ADR-0019`,
at revision 5, with a Revisions entry saying the keys are unchanged. Its
how-to-rule block SHALL say that, with `grype`, the check reads that a
workflow runs Grype on `pull_request` and on `schedule` and sets
`SYFT_JAVASCRIPT_INCLUDE_DEV_DEPENDENCIES`, or that a tracked `.syft.yaml`
includes the development dependencies, and that with another scanner or on
GitLab it passes. Its keys paragraph SHALL say the check reads the
workflows for rule 2 only.

#### Scenario: Check line
- **WHEN** ADR-0019 is read straight from ontrack-engineering
- **THEN** it holds `check: npx --no-install ontrack-engineering-check ADR-0019` and its `revision` is `5`
