# Spec Delta

## MODIFIED Requirements

### Requirement: Watched ecosystems
Dependabot SHALL propose version updates for the `npm` ecosystem at the
repository root and for the `github-actions` ecosystem, and for no other
ecosystem. Each SHALL wait at least three days after a release before
proposing it, written explicitly in the configuration. Each pull request
title SHALL be a Conventional Commit of type `chore` with no scope.

#### Scenario: Recent release held back
- **WHEN** a new patch of a devDependency was published two days ago
- **THEN** Dependabot opens no pull request for it yet

#### Scenario: Action pin moves
- **WHEN** `actions/checkout` publishes a release older than three days
- **THEN** Dependabot opens a pull request that replaces the SHA in the workflows that pin it

#### Scenario: Title accepted by ADR-0006
- **WHEN** Dependabot opens a pull request
- **THEN** its title starts with `chore: bump ` and has no scope

#### Scenario: Wiring check
- **WHEN** `ontrack-engineering-check ADR-0018` runs on `main`
- **THEN** it exits `0`
