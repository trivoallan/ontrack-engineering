## MODIFIED Requirements

### Requirement: The scan runs on pull requests, weekly and on demand
The repository SHALL run a vulnerability scan with Grype, in a job named
`scan`, on every pull request targeting `main` whatever files it changes,
at least once a week on `main`, and when started by hand. The scan SHALL
read the dependencies the repository's lockfile records, devDependencies
included: Syft SHALL write the SBOM with them, and Grype SHALL scan that
SBOM.

#### Scenario: Pull request
- **WHEN** a pull request targeting `main` is opened or updated, including one that changes only documentation
- **THEN** a `scan` check runs on its head commit

#### Scenario: Weekly run
- **WHEN** a week passes with no pull request
- **THEN** the scan has run at least once on `main` during that week

#### Scenario: Development dependency scanned
- **WHEN** a package that only a devDependency brings has a critical vulnerability with a fixed version
- **THEN** the `scan` check fails and names it
