## ADDED Requirements

### Requirement: ADR-0011 gate check
With `forge.gate: blocking`, `ontrack-engineering-check ADR-0011` SHALL read
the forge setting that makes a red pipeline prevent a merge. With
`informative` or `none` it SHALL read no setting for the gate.

On GitHub, in GitHub Actions, it SHALL read the rules that apply to the
default branch, as the integration check does, and SHALL fail when no
`required_status_checks` rule names at least one check, saying no ruleset
requires a status check on that branch. It SHALL print the checks required
otherwise. It SHALL read the rules once per run, for the gate and
`forge.integration` together. Outside GitHub Actions it SHALL print
`ADR-0011: ruleset not read outside GitHub Actions` once, and SHALL NOT fail.

On GitLab, in GitLab CI and with `GITLAB_TOKEN` set, it SHALL read
`only_allow_merge_if_pipeline_succeeds` from the project through the API, as
the ADR-0009 check reads the merge settings, and SHALL fail when it is not
`true`, saying "Pipelines must succeed" is off. Outside GitLab CI, or without
`GITLAB_TOKEN`, it SHALL print that the merge checks are not read and SHALL
NOT fail. When the API fails or does not return the field, it SHALL fail and
say so.

#### Scenario: No required check
- **WHEN** `forge.gate` is `blocking` and, in GitHub Actions, the default branch's rules hold no required status check
- **THEN** the check exits non-zero and says no ruleset requires a status check on the default branch

#### Scenario: Required checks named
- **WHEN** `forge.gate` is `blocking` and the rules require `test` and `lint`
- **THEN** the gate passes and the output names `test, lint`

#### Scenario: Informative gate
- **WHEN** `forge.gate` is `informative`
- **THEN** no rule and no setting is read for the gate

#### Scenario: Pipelines must succeed off
- **WHEN** `forge.vendor` is `gitlab`, `forge.gate` is `blocking`, and in GitLab CI the project has `only_allow_merge_if_pipeline_succeeds: false`
- **THEN** the check exits non-zero and says "Pipelines must succeed" is off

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
ADR-0011 rules are read by the requirement "ADR-0011 gate check". With `dependencies.updater: renovate`, `dependencies.automerge` has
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

### Requirement: Checks on a GitLab forge
The checks SHALL read `forge.vendor` from the repository's ADR-0011, in a
copy read as a ruling. An absent key, or no such copy, SHALL read as
`github`. When the key is present and is neither `github` nor `gitlab`,
the ADR-0011 check SHALL fail and name both values.

With `gitlab`:
- ADR-0011 `forge.gate: blocking` or `informative` SHALL require a tracked `.gitlab-ci.yml` at the root. With `blocking`, the check SHALL read "Pipelines must succeed" as the requirement "ADR-0011 gate check" says;
- ADR-0011 `forge.audit: zizmor` SHALL fail and say zizmor reads GitHub Actions workflows only;
- ADR-0011 `forge.integration: queue` SHALL fail and say merge trains are not in Community Edition;
- ADR-0011 `forge.integration: up-to-date` or `none` SHALL print that the merge settings and triggers are not read on GitLab, `up-to-date` still requiring `forge.gate: blocking`;
- the ADR-0022 deny part SHALL require `glab mr approve` and, with `maintainer`, `glab mr merge` and its alias `glab mr accept`, in place of the `gh` commands;
- the ADR-0022 ruleset part SHALL print that protected branches are not read on GitLab, and SHALL NOT call `gh`;
- a row that reads only files under `.github/` (ADR-0012, ADR-0018, ADR-0021, ADR-0024) SHALL print `<number>: <trait> is <value>, not measured on GitLab, not checked`, and SHALL NOT fail.

No line printed with `gitlab` SHALL say that a forge setting was found,
except the settings read through the GitLab API with `GITLAB_TOKEN` (ADR-0009's
merge settings, ADR-0011's "Pipelines must succeed").

#### Scenario: Vendor absent
- **WHEN** an accepted ADR-0011 has no `forge.vendor`
- **THEN** every check behaves as with `github`

#### Scenario: Unknown vendor
- **WHEN** ADR-0011 holds `forge.vendor: gitea`
- **THEN** the ADR-0011 check exits non-zero and names `github` and `gitlab`

#### Scenario: Gate on GitLab
- **WHEN** `forge.vendor` is `gitlab`, `forge.gate` is `blocking` and `.gitlab-ci.yml` is tracked
- **THEN** the gate passes and, outside GitLab CI, the output says the merge checks are not read

#### Scenario: No pipeline file on GitLab
- **WHEN** `forge.vendor` is `gitlab`, `forge.gate` is `blocking` and no `.gitlab-ci.yml` is tracked
- **THEN** the ADR-0011 check exits non-zero and names `.gitlab-ci.yml`

#### Scenario: Queue on GitLab
- **WHEN** `forge.vendor` is `gitlab` and `forge.integration` is `queue`
- **THEN** the ADR-0011 check exits non-zero

#### Scenario: zizmor on GitLab
- **WHEN** `forge.vendor` is `gitlab` and `forge.audit` is `zizmor`
- **THEN** the ADR-0011 check exits non-zero and does not run zizmor

#### Scenario: gh denies do not count on GitLab
- **WHEN** `forge.vendor` is `gitlab`, `review.by` is `maintainer`, and the settings deny only `gh pr review` and `gh pr merge`
- **THEN** the ADR-0022 check exits non-zero and names `glab mr approve`, `glab mr merge` and `glab mr accept`

#### Scenario: Alias left open
- **WHEN** `forge.vendor` is `gitlab`, `review.by` is `maintainer`, and the settings deny `glab mr approve` and `glab mr merge` only
- **THEN** the ADR-0022 check exits non-zero and names `glab mr accept`

#### Scenario: Unmeasured row
- **WHEN** `forge.vendor` is `gitlab` and ADR-0024 rules `code_scanning.tool: semgrep`
- **THEN** the output says `not measured on GitLab, not checked` and the check exits `0`

#### Scenario: Row that holds on any forge
- **WHEN** `forge.vendor` is `gitlab`, ADR-0018 rules `dependencies.updater: renovate` and no Renovate file is tracked
- **THEN** the ADR-0018 check exits non-zero

#### Scenario: ADR-0011 rejected
- **WHEN** ADR-0011 is `rejected`
- **THEN** the checks read the vendor as `github`, and in GitLab CI the ADR-0022 check prints `ruleset not read outside GitHub Actions`
