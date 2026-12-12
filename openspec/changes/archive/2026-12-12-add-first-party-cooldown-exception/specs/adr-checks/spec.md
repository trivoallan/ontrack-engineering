## ADDED Requirements

### Requirement: ADR-0020 check
`ontrack-engineering-check ADR-0020` SHALL validate `admission.approver` (`person`, `agent`) and `admission.install_scripts` (`ignored`, `allowed`). It SHALL read the names a tracked `.npmrc` excludes from the cooldown, as `min-release-age-exclude[]=<name>` or `min-release-age-exclude=<name>` lines.
- With no exclusion, it SHALL pass, and say when `admission.first_party` is not ruled yet.
- With an exclusion and `admission.first_party` empty or absent, it SHALL fail and name the excluded packages.
- A `first_party` entry that is neither `https://github.com/<owner>/<repo>` nor `https://github.com/<owner>/*` SHALL fail, naming the value. `none` lists no repository.
- With an exclusion, it SHALL fail when no tracked workflow (`.github/workflows/*`, `.gitlab-ci.yml`) runs `npm audit signatures`.
- For each version `package-lock.json` installs under an excluded name, an alias's real `name` included, it SHALL read `<registry>/-/npm/v1/attestations/<name>@<version>` with `curl`, the registry being `npm_config_registry` or `https://registry.npmjs.org`. It SHALL fail when the version has no SLSA provenance, or when the provenance's `buildDefinition.externalParameters.workflow.repository` matches no `first_party` entry.
- An excluded name that nothing installs SHALL be reported, not failed.

The check MUST NOT create, modify or delete any file.

#### Scenario: Built by a listed repository
- **WHEN** ADR-0020 rules `first_party: [https://github.com/o/pkg]`, `.npmrc` excludes `@o/pkg`, a workflow runs `npm audit signatures`, and the registry's provenance for the installed `@o/pkg@1.2.0` names `https://github.com/o/pkg`
- **THEN** the check passes and says `@o/pkg@1.2.0` was built by `https://github.com/o/pkg`

#### Scenario: Built elsewhere
- **WHEN** the provenance of an excluded package names `https://github.com/evil/pkg`, which `first_party` does not list
- **THEN** the check exits non-zero and names the package, its version and that repository

#### Scenario: No provenance
- **WHEN** the registry has no attestation for an excluded package's installed version
- **THEN** the check exits non-zero and says the package has no provenance attestation

#### Scenario: Imported before revision 2
- **WHEN** ADR-0020's ruling holds no `first_party` and `.npmrc` excludes nothing
- **THEN** the check passes and says `admission.first_party` is not ruled yet
