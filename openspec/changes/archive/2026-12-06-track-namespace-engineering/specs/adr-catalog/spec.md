## MODIFIED Requirements

### Requirement: ADR-0001 describes the ruling mechanics
ADR-0001 SHALL ship `accepted`, at `revision: 6`, with the trait
`record-architecture-decisions.format` set to `nygard` (the template of
`/pm-skills:develop-adr`), and with
`check: npx --no-install ontrack-engineering-check ADR-0001`. Its Decision
SHALL state that the freeze of a ruled body applies to a repository's
ruling, that ontrack-engineering revises the ADRs it ships through `revision`, and
that a `Suggested skills` line changes no `revision`. It SHALL also state that
an ADR may carry a `check:` line that `ontrack check` runs once the ADR is
`accepted`, that a `check:` line and the scripts it calls change no
`revision`, that those scripts follow ontrack-engineering's package version, and that
a `check:` line ontrack-engineering adds to an ADR a repository has already ruled
reaches that repository's copy through `ontrack plan`, which reports the ADR
`check`, and `ontrack apply`, which reports it `synced` and writes only that
line. Its rule 7 SHALL state that the schema ontrack-engineering ships is run by
ADR-0001's own check on every ruled copy, that it refuses a half-ruled ADR,
and that nothing is copied or installed by hand; it SHALL name no `npx`
command and no release binary. Its rule 2 SHALL state that ontrack imports the package's ADRs into
`docs/adr/<alias>/`, the alias the package is installed under, `engineering`
recommended, and that a repository's
own ADRs live in `docs/adr/local/`, numbered apart from any package's, that
ontrack names them `local/<name>`, and that ADR-0001's check refuses an ADR
file placed directly in `docs/adr/`; its rule 9 SHALL send a departure to
`docs/adr/local/`. Its Revisions list SHALL hold a `Revision 4:` entry saying
rule 7 changed and that there is nothing to rule on again, and a
`Revision 5:` entry saying that no key changed and that a repository moves
any ADR file in `docs/adr/` into `docs/adr/local/`. Its rule 4 SHALL let a
ruled ADR receive, besides its `status` and its `check:` line, a link target
or a `supersedes:` entry rewritten to the new path of a moved file, with no
other character changed, and its Revisions list SHALL hold a `Revision 6:`
entry saying no key changed.

#### Scenario: Consequences name no other track
- **WHEN** the Consequences of ADR-0001 are read
- **THEN** they name no other track and no source line

#### Scenario: Revised once for the new rules
- **WHEN** a repository that imported ADR-0001 at revision 4 runs `ontrack plan` after this change
- **THEN** ADR-0001 is reported `revised` from revision 4 to 5

#### Scenario: Check rules stated
- **WHEN** ADR-0001's Decision is read
- **THEN** it names `ontrack check`, the `check:` key, says that `check:` lines and their scripts change no `revision`, and says that `ontrack apply` writes a `check:` line added after a repository ruled the ADR

#### Scenario: Rule 7 runs through the check
- **WHEN** ADR-0001's rule 7 is read
- **THEN** it says `ontrack-engineering-check ADR-0001` runs the schema and refuses a half-ruled ADR, and names neither `npx @jackchuka/mdschema` nor a copy of `.mdschema.yml`

#### Scenario: Own ADRs have their own directory
- **WHEN** ADR-0001's rules 2 and 9 are read
- **THEN** they place the repository's own ADRs in `docs/adr/local/` and no longer say they live in `docs/adr/` itself

#### Scenario: Revision 5 tells what to move
- **WHEN** ADR-0001's Revisions list is read
- **THEN** its `Revision 5:` entry says no key changed and names the move into `docs/adr/local/`

#### Scenario: Folder named after the alias
- **WHEN** ADR-0001's rule 2 is read
- **THEN** it says the ADRs are imported into `docs/adr/<alias>/`, recommends `engineering`, and does not name `docs/adr/trivoallan/`

#### Scenario: References follow a moved file
- **WHEN** ADR-0001's rule 4 is read
- **THEN** it lets a ruled ADR receive a link target or a `supersedes:` entry rewritten to a moved file's new path, and nothing else beyond its `status` and `check:` line
