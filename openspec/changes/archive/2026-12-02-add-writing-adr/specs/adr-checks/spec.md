# Spec Delta

## MODIFIED Requirements

### Requirement: Wiring rows
ontrack-engineering SHALL ship these rows. Workflows are the tracked files matching
`.github/workflows/*.yml` or `.github/workflows/*.yaml`.

| ADR | Trait = value | Kind | What must be tracked |
| --- | --- | --- | --- |
| ADR-0008 | `docs.tool = starlight` | contains | a `package.json`, in any folder, holds `@astrojs/starlight` |
| ADR-0008 | `docs.tool = docusaurus` | exists | `docusaurus.config.js`, `.mjs` or `.ts`, in any folder |
| ADR-0008 | `docs.tool = mkdocs` | exists | `mkdocs.yml`, in any folder |
| ADR-0008 | `docs.root = <path>` | path | a file under that path |
| ADR-0010 | `architecture.document = arc42` | exists | for each of `01` to `12`, a file `docs/architecture/arc42/<NN>-*.md` or `docs/architecture/arc42/<NN>-*.mdx` |
| ADR-0010 | `architecture.model = likec4` | exists | a file ending in `.c4` or `.likec4` |
| ADR-0011 | `forge.gate = blocking` or `informative` | exists | a workflow |
| ADR-0012 | `delivery.release_tool = release-please` | contains | a workflow holds `googleapis/release-please-action` |
| ADR-0012 | `delivery.target = container` | exists | a file named `Dockerfile` or `Containerfile` |
| ADR-0012 | `deployment.manifests = <relative path>` | path | a file under that path |
| ADR-0018 | `dependencies.updater = dependabot` | exists | `.github/dependabot.yml` or `.github/dependabot.yaml` |
| ADR-0018 | `dependencies.updater = renovate` | exists | `renovate.json`, `renovate.json5`, `.renovaterc`, `.renovaterc.json`, `.github/renovate.json` or `.github/renovate.json5` |
| ADR-0018 | `dependencies.automerge = patch` or `minor`, when `dependencies.updater` is `dependabot` | contains | a workflow holds `dependabot/fetch-metadata` |
| ADR-0021 | `supply_chain.build_level = 1`, `2` or `3` | contains | a workflow holds `actions/attest-build-provenance`, `--provenance` or `pypa/gh-action-pypi-publish` |
| ADR-0024 | `code_scanning.tool = codeql` | contains | a workflow holds `github/codeql-action/analyze` |
| ADR-0024 | `code_scanning.tool = <any other value but none>` | contains all | one workflow holds the value, and `github/codeql-action/upload-sarif` or `actions/upload-artifact` (ADR-0024 rule 2: the SARIF goes to code scanning, or stays a job artifact where the plan does not allow the upload) |
| ADR-0027 | `infrastructure.source = <relative path>` | path | a file under that path |
| ADR-0027 | `infrastructure.tool = terraform` or `opentofu` | exists | a file named `.terraform.lock.hcl`, in any folder |
| ADR-0028 | `writing.glossary = <relative path>` | exists | that file |

The arc42 row looks under `docs/architecture/arc42/` whatever ADR-0008's
`docs.root` says: the architecture document does not move with the user
documentation. A
`deployment.manifests` value holding `://` is a URL and has no row. The
ADR-0011 line SHALL say that the ruleset requiring the pipeline is not
verified. With `dependencies.updater: renovate`, `dependencies.automerge` has
no row. A `contains all` row passes only when a single file holds, for each
of its lists, one of that list's strings. `code_scanning.fail_on` has no row: the threshold lives in the
ruleset and the workflow, which the check does not read. `infrastructure.state`
and `infrastructure.apply` have no row: the backend and whoever applies are
outside the repository's tracked files. `writing.glossary: none` and
`writing.loanwords` have no row: the first names no file, the second rules
what an agent writes, which no tracked file shows.

When ADR-0011 rules `forge.vendor: gitlab`, the requirement "Checks on a
GitLab forge" applies in place of what this one says of GitHub.

#### Scenario: arc42 under another root
- **WHEN** ADR-0008 has `docs.root: site/` and ADR-0010 has `architecture.document: arc42`
- **THEN** the ADR-0010 check looks for the twelve files under `docs/architecture/arc42/`, not `site/architecture/arc42/`

#### Scenario: Gate states its ceiling
- **WHEN** ADR-0011 has `forge.gate: blocking` and the repository tracks `.github/workflows/ci.yml`
- **THEN** the check exits `0` and its line says the ruleset is not verified

#### Scenario: Manifests elsewhere
- **WHEN** ADR-0012 has `deployment.manifests: https://github.com/acme/deploy`
- **THEN** the output says `deployment.manifests` has nothing to check

#### Scenario: Provenance step present
- **WHEN** ADR-0021 has `supply_chain.build_level: 2` and a workflow runs `npm publish --provenance`
- **THEN** the check exits `0`

#### Scenario: Several traits in one ADR
- **WHEN** ADR-0012 has `delivery.release_tool: release-please` with no workflow holding it, and `delivery.target: none`
- **THEN** the check exits non-zero, and its output fails `delivery.release_tool` and says `delivery.target` has nothing to check

#### Scenario: arc42 sections in mdx
- **WHEN** ADR-0010 has `architecture.document: arc42` and the repository tracks the twelve sections under `docs/architecture/arc42/`, three of them as `.mdx`
- **THEN** the ADR-0010 check exits `0`

#### Scenario: Starlight site in a subfolder
- **WHEN** ADR-0008 has `docs.tool: starlight` and only `site/package.json` names `@astrojs/starlight`
- **THEN** the `docs.tool` row passes and names `site/package.json`

#### Scenario: CodeQL in advanced setup
- **WHEN** ADR-0024 has `code_scanning.tool: codeql` and a workflow uses `github/codeql-action/analyze@<sha>`
- **THEN** the check exits `0` and names that workflow

#### Scenario: CodeQL in default setup only
- **WHEN** ADR-0024 has `code_scanning.tool: codeql` and no workflow holds `github/codeql-action/analyze`
- **THEN** the check exits non-zero, even if default setup is on in the repository's settings

#### Scenario: Another tool uploads SARIF
- **WHEN** ADR-0024 has `code_scanning.tool: semgrep` and one workflow runs `semgrep ci --sarif` and `github/codeql-action/upload-sarif`
- **THEN** the check exits `0` and names that workflow

#### Scenario: Private repository keeps the SARIF
- **WHEN** ADR-0024 has `code_scanning.tool: semgrep` and one workflow runs `semgrep ci --sarif` and keeps the file with `actions/upload-artifact`
- **THEN** the check exits `0`

#### Scenario: Grype's upload does not count
- **WHEN** ADR-0024 has `code_scanning.tool: semgrep`, the only `upload-sarif` is in a workflow running Grype, and semgrep runs in another workflow
- **THEN** the check exits non-zero

#### Scenario: Provider lock file tracked
- **WHEN** ADR-0027 has `infrastructure.tool: opentofu` and the repository tracks `infrastructure/terraform/.terraform.lock.hcl`
- **THEN** the `infrastructure.tool` row passes and names that file

#### Scenario: Another provisioning tool
- **WHEN** ADR-0027 has `infrastructure.tool: pulumi`
- **THEN** the output says `infrastructure.tool` has nothing to check

#### Scenario: Glossary tracked
- **WHEN** ADR-0028 has `writing.glossary: docs/glossary.md` and the repository tracks that file
- **THEN** the `writing.glossary` row passes and names it

## ADDED Requirements

### Requirement: ADR-0028 check
`ontrack-engineering-check ADR-0028` SHALL apply its `writing.glossary`
row and, unless the value is `none`, SHALL also verify the Vale wiring. One
run SHALL report every fault.
- It SHALL read the glossary and fail, naming the line, when the file holds no table, when the table has no `avoid` column or no language column, when a term is both a column value of one row and listed under `avoid`, or when a term is listed under `avoid` twice.
- It SHALL compute the Vale rule the generator writes from that glossary and fail when `.vale/styles/Glossary/Avoid.yml` is not tracked or differs from it, saying to run `ontrack-engineering-glossary`.
- It SHALL fail when `.vale.ini` is not tracked or does not name the `Glossary` style.
- It SHALL fail when no workflow uses `vale-cli/vale-action` or `errata-ai/vale-action` with `fail_on_error: true` (the action passes on errors by default) or runs `vale` itself. When ADR-0011 rules `forge.vendor: gitlab`, it SHALL look for `vale` in `.gitlab-ci.yml` instead.
- It SHALL print that commit messages and pull request bodies are not checked.

The check SHALL NOT run Vale on the repository's prose: CI does. It MUST
NOT create, modify or delete any file in the repository.

#### Scenario: Ruled and wired
- **WHEN** ADR-0028 has `glossary: docs/glossary.md`, and the repository tracks the glossary, the generated rule, a `.vale.ini` naming `Glossary`, and a workflow using `vale-cli/vale-action` with `fail_on_error: true`
- **THEN** the check exits `0`, and says commit messages and pull request bodies are not checked

#### Scenario: Rule out of date
- **WHEN** an entry was added to the glossary and the generator was not run again
- **THEN** the check exits non-zero and says to run `ontrack-engineering-glossary`

#### Scenario: Vale not in CI
- **WHEN** the glossary and the generated rule are tracked but no workflow runs Vale
- **THEN** the check exits non-zero

#### Scenario: Vale action that does not fail
- **WHEN** the only workflow running Vale uses `vale-cli/vale-action` without `fail_on_error: true`
- **THEN** the check exits non-zero

#### Scenario: Contradictory glossary
- **WHEN** one row has `gate` in its `english` column and another lists `gate` under `avoid`
- **THEN** the check exits non-zero and names both lines

#### Scenario: No glossary
- **WHEN** ADR-0028 has `writing.glossary: none`
- **THEN** the check exits `0` and says `writing.glossary` has nothing to check

#### Scenario: Several faults in one run
- **WHEN** the rule is out of date and `.vale.ini` is not tracked
- **THEN** the check exits non-zero and its output holds both faults

### Requirement: Glossary generator
The package SHALL ship `ontrack-engineering-glossary <glossary path>`,
which reads the glossary at the path given (the value ADR-0028 rules in
`writing.glossary`) and writes
`.vale/styles/Glossary/Avoid.yml`: a Vale `substitution` rule, level
`error`, case-insensitive, mapping each term, escaped since Vale reads
swap keys as regular expressions, of an `avoid` cell to the
row's distinct language values joined with ` or `. Its output SHALL depend
only on the glossary's content, so that running it twice writes the same
bytes. It SHALL refuse the glossary faults the ADR-0028 check refuses, and
write nothing then. It SHALL be shipped as JavaScript under the same terms
as `ontrack-engineering-check`.

#### Scenario: A term kept in English
- **WHEN** a row has `gate` in its `english` and `french` columns and `porte, contrôle` under `avoid`
- **THEN** the rule maps `porte` and `contrôle` to `gate`

#### Scenario: A term translated
- **WHEN** a row has `container` in `english`, `conteneur` in `french`, and `containeur` under `avoid`
- **THEN** the rule maps `containeur` to `container or conteneur`

#### Scenario: Stable output
- **WHEN** the generator runs twice on the same glossary
- **THEN** both runs write the same bytes

#### Scenario: Faulty glossary
- **WHEN** the glossary has no `avoid` column
- **THEN** the generator exits non-zero and writes no file
