## MODIFIED Requirements

### Requirement: Installation defers to ontrack's documentation
The README SHALL give only ontrack-engineering's own install command,
`npm i -D ontrack-engineering@npm:@trivoallan/ontrack-engineering`, under the
alias `ontrack-engineering` the package declares as its namespace, and SHALL
point to `npm audit signatures` for checking how the package was built. It
SHALL link to ontrack's documentation for installing ontrack and for its
lifecycle (`plan`, `apply`, `revision`, `check`), and SHALL NOT restate
that lifecycle or ontrack's own install command.

#### Scenario: A visitor installs
- **WHEN** a visitor follows the install section
- **THEN** they find ontrack-engineering's command, `npm audit signatures`, and a link to ontrack's documentation, and no ontrack install command

#### Scenario: Alias matches the declared namespace
- **WHEN** the README's install command is compared with `package.json`
- **THEN** its alias is the `ontrack.namespace` the package declares, `ontrack-engineering`

### Requirement: README shows the source in use
The README SHALL point to ontrack as a repository that imports this source.
It SHALL link to its `docs/adr/ontrack-engineering/` directory, to its
`AGENTS.md`, and to its `docs/architecture/` directory.

#### Scenario: A visitor wants a real example
- **WHEN** a visitor looks for a repository that uses ontrack-engineering
- **THEN** the README links to ontrack's imported ADRs, its `AGENTS.md` and its architecture documentation
