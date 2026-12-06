## RENAMED Requirements

- FROM: `### Requirement: Two runtime dependencies`
- TO: `### Requirement: Runtime dependencies`

## MODIFIED Requirements

### Requirement: Runtime dependencies
ontrack-engineering's package SHALL declare exactly one runtime dependency, at
an exact version: the library its own ADR-0005 rules as
`validation.boundary`. It SHALL declare as `optionalDependencies`, each at the
same exact version, the six platform packages of mdschema's binary
(`@jackchuka/mdschema-darwin-arm64`, `-darwin-x64`, `-linux-arm64`,
`-linux-x64`, `-windows-arm64`, `-windows-x64`), which the ADR-0001 check
runs, and not the `@jackchuka/mdschema` wrapper, whose `postinstall` npm 12
reports as blocked in every project that installs the track. The ADR-0001
check SHALL run the binary of the package for the running platform and
architecture, and SHALL exit non-zero, naming them, when that package is not
installed. Everything else the checks use SHALL come from Node's standard
library or from the consuming repository (commitlint, gitleaks, zizmor,
openspec, as the other requirements say).

#### Scenario: Dependencies of the package
- **WHEN** ontrack-engineering's `package.json` is read after this change
- **THEN** `dependencies` holds exactly `zod`, without a range, and `optionalDependencies` holds exactly the six mdschema platform packages, at one version without a range

#### Scenario: Installs without install scripts
- **WHEN** ontrack-engineering is installed with `npm install --ignore-scripts`
- **THEN** `governance-check ADR-0001` runs mdschema

#### Scenario: No install script in the consumer's tree
- **WHEN** ontrack-engineering is installed with npm 12 in an empty project
- **THEN** npm prints no `install-scripts` warning, and `governance-check ADR-0001` runs mdschema

#### Scenario: Platform package picked
- **WHEN** the ADR-0001 check runs on linux with an x64 CPU
- **THEN** it runs `bin/mdschema` from `@jackchuka/mdschema-linux-x64`
