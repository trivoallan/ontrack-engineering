# Spec Delta

## MODIFIED Requirements

### Requirement: Ruling lifecycle
A convention SHALL be ruled `accepted` or `rejected`. A `rejected` ADR
SHALL have no `traits:` block and SHALL say what stands in for the decision.
Once a repository has ruled an ADR `accepted` or `rejected`, the body of
that repository's copy SHALL NOT change; only `status`, the `check:` line,
and a reference to a file that moved, rewritten to its new path, may change, and reopening the decision SHALL take a new ADR that lists it in
`supersedes:`. This freeze applies to a repository's ruling. ontrack-engineering
SHALL change the ADRs it ships, ADR-0001 included, only through `revision`.

#### Scenario: Rejected without traits
- **WHEN** a consuming repository rules an ADR `rejected`
- **THEN** the file has no `traits:` block and its Decision section names what stands in for the decision

#### Scenario: Superseded, not rewritten
- **WHEN** an accepted decision is reopened
- **THEN** a new ADR lists the old one in `supersedes:` and the old file's body is unchanged

#### Scenario: ontrack-engineering revises a shipped accepted ADR
- **WHEN** ontrack-engineering changes what ADR-0001 says
- **THEN** ADR-0001's `revision` goes up by one and no superseding ADR is written

#### Scenario: Check line copied into a ruled ADR
- **WHEN** a repository that ruled ADR-0006 before ontrack-engineering added its `check:` line runs `ontrack apply`
- **THEN** `apply` reports ADR-0006 `synced`, its copy gains the `check:` line, nothing else in the file changes, and the ADR stays ruled

#### Scenario: Reference follows a renamed namespace
- **WHEN** a repository renames the namespace a ruled ADR's `supersedes:` entry points into
- **THEN** the entry is rewritten to the new path, nothing else in the ADR changes, and the superseded ADR stays superseded
