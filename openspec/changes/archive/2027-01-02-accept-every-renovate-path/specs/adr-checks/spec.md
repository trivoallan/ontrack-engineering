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
| ADR-0018 | `dependencies.updater = renovate` | exists | `renovate.json`, `renovate.jsonc`, `renovate.json5`, `.github/renovate.json`, `.github/renovate.jsonc`, `.github/renovate.json5`, `.gitlab/renovate.json`, `.gitlab/renovate.jsonc`, `.gitlab/renovate.json5`, `.renovaterc`, `.renovaterc.json`, `.renovaterc.jsonc` or `.renovaterc.json5` |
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
ADR-0011 rules are read by the requirement "ADR-0011 gate check". With `dependencies.updater: renovate`, `dependencies.automerge` has
no row. A `contains all` row passes only when a single file holds, for each
of its lists, one of that list's strings. `code_scanning.fail_on` has no row: with `codeql`, the requirement
"ADR-0024 code scanning ruleset" reads the ruleset; the workflow's flags
are not read. `infrastructure.state`
and `infrastructure.apply` have no row: the backend and whoever applies are
outside the repository's tracked files. `writing.glossary: none` and
`writing.loanwords` have no row: the first names no file, the second rules
what an agent writes, which no tracked file shows.

When ADR-0011 rules `forge.vendor: gitlab`, the requirement "Checks on a
GitLab forge" applies in place of what this one says of GitHub.

#### Scenario: arc42 under another root
- **WHEN** ADR-0008 has `docs.root: site/` and ADR-0010 has `architecture.document: arc42`
- **THEN** the ADR-0010 check looks for the twelve files under `docs/architecture/arc42/`, not `site/architecture/arc42/`

#### Scenario: Gate outside CI
- **WHEN** ADR-0011 has `forge.gate: blocking`, the repository tracks `.github/workflows/ci.yml`, and the check runs outside GitHub Actions
- **THEN** the check exits `0` and prints `ADR-0011: ruleset not read outside GitHub Actions`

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

#### Scenario: Renovate configured under .gitlab
- **WHEN** ADR-0018 has `dependencies.updater: renovate` and `.gitlab/renovate.json` is the only Renovate file tracked
- **THEN** the `dependencies.updater` row passes and names that file

#### Scenario: No Renovate configuration
- **WHEN** ADR-0018 has `dependencies.updater: renovate` and no Renovate file is tracked
- **THEN** the check exits non-zero and names the accepted paths

### Requirement: ADR-0032 CI cost control check
`ontrack-engineering-check ADR-0032` SHALL pass when `pipeline.budget.amount` is `none`, and fail when exactly one of the two keys is `none`, or when the amount is 0 and `on_exhaustion` is `cap`. Otherwise it SHALL read each committed `.github/dependabot.yml` entry, and fail when its interval is more frequent than weekly, its `rebase-strategy` is not `disabled`, or it has no `groups:`. It SHALL read each committed Renovate JSON configuration, at the paths ADR-0018's wiring row names, and fail when it has no `schedule`, its `rebaseWhen` is not `conflicted`, or it groups nothing. In GitHub Actions, for each job of a workflow on `pull_request` that runs on neither `ubuntu-slim` nor a self-hosted runner and does not call a reusable workflow, it SHALL fail when a scan job skips on drafts or the release branch. With ADR-0011 `forge.integration: queue`, it SHALL fail when another such job runs on pull requests. Otherwise, a job that runs on pull requests SHALL skip on ADR-0012's release branch prefix and on drafts, and its workflow SHALL name `ready_for_review` among the pull request types. It SHALL exit 78 when nothing failed but a Renovate JSON5 or JSONC file, a GitLab pipeline or, without a queue, the release tool was left unread.

#### Scenario: Not billed
- **WHEN** `pipeline.budget.amount` is `none`
- **THEN** the check passes

#### Scenario: Heavy job on drafts
- **WHEN** a pull request job on `ubuntu-latest` has no condition on `github.event.pull_request.draft`
- **THEN** the check exits non-zero and names the job

#### Scenario: Draft marked ready
- **WHEN** a job skips on drafts and its workflow's `pull_request` types lack `ready_for_review`
- **THEN** the check exits non-zero

#### Scenario: Bot rebasing on every merge
- **WHEN** a Dependabot entry has no `rebase-strategy: disabled`
- **THEN** the check exits non-zero and names the entry

#### Scenario: Renovate configuration in JSONC
- **WHEN** `.gitlab/renovate.jsonc` is the only bot configuration committed and nothing else fails
- **THEN** the check exits `78` and says the file is JSONC, not read
