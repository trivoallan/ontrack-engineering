## ADDED Requirements

### Requirement: Own release freshness
The pull request gate SHALL fail when the version of `@trivoallan/ontrack-engineering` that `package-lock.json` installs at the root is more than one minor behind the latest release on npm, a new major counting as too far, or when a newer release was published more than three days earlier. The failure SHALL name the release to import and the command that imports it.

#### Scenario: One minor behind, released today
- **WHEN** the repository imports 0.12.0 and 0.13.0 was published a day ago
- **THEN** the gate passes and says 0.13.0 is out

#### Scenario: Two minors behind
- **WHEN** the repository imports 0.12.0 and 0.14.0 is out
- **THEN** the gate fails, names 0.14.0, and prints `npm install -D trivoallan@npm:@trivoallan/ontrack-engineering@0.14.0`

#### Scenario: A patch left waiting
- **WHEN** the repository imports 0.12.0 and 0.12.1 was published four days ago
- **THEN** the gate fails and says 0.12.1 has waited more than three days

### Requirement: Own release imported on release
After the release workflow publishes a version, it SHALL open a pull request from a `chore/import-<version>` branch that imports that version under the `trivoallan` alias, with the ADR copies `ontrack apply` writes, using a token whose pull requests run CI.

#### Scenario: Release published
- **WHEN** merging the release pull request publishes 0.15.0
- **THEN** a pull request `chore: import ontrack-engineering 0.15.0` opens from `chore/import-0-15-0`
