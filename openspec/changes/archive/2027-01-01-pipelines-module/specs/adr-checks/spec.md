## ADDED Requirements

### Requirement: Pipeline files read as YAML
The ADR-0008, ADR-0011, ADR-0019, ADR-0030 and ADR-0032 checks SHALL read the committed GitHub Actions workflows, and ADR-0030 the root `.gitlab-ci.yml`, as YAML, so that a fault reads the same in every form YAML allows, aliases included. A file that is not valid YAML, or whose shape the forge would refuse, SHALL make the check fail, naming the file and the place, and SHALL NOT hide the faults that ADR-0011, ADR-0030 and ADR-0032 find elsewhere. A scan SHALL be a step that uses `anchore/scan-action`, `zizmorcore/zizmor-action`, `github/codeql-action/analyze` or `github/codeql-action/upload-sarif`, or a command that runs `grype`, `trivy`, `semgrep`, `codeql`, `zizmor`, `gitleaks` or `betterleaks`, by name, by path, through a package runner or as the image or the command of a `docker run`. Quoted text, comments, arithmetic and here-documents run nothing, save in a command substitution. In `.gitlab-ci.yml`, a job SHALL be read with what `extends:`, `default:`, `inherit:`, the global `cache:` and `!reference` give it; an `include:` SHALL NOT be read.

#### Scenario: A workflow that cannot be read
- **WHEN** a committed workflow holds `on: [push` and the ADR-0030 check runs
- **THEN** the check exits non-zero and names the workflow and the line

#### Scenario: A scan after another command
- **WHEN** a step runs `npm ci && ./bin/grype .` in a workflow with a `paths:` filter
- **THEN** the ADR-0030 check exits non-zero and says that scans are never narrowed

#### Scenario: A GitLab reference
- **WHEN** a job's `script:` is `!reference [.scan, script]` and `.scan` runs `grype`
- **THEN** the job is a scan

## MODIFIED Requirements

### Requirement: ADR-0019 check
`ontrack-engineering-check ADR-0019` SHALL read `vulnerabilities.scanner`,
and SHALL fail when it is not set. With a value other than `grype`, it SHALL
say there is nothing to check and pass. With ADR-0011 `forge.vendor:
gitlab`, it SHALL say the pipeline is not read on GitLab and pass. With
`grype`, it SHALL read the tracked workflows and SHALL fail:
- when no workflow runs Grype: no step uses
  `anchore/scan-action` or runs `grype`, and a comment is no scan;
- when no workflow that runs Grype has `pull_request` among its `on:`
  events, and likewise for `schedule`, naming the missing event;
- when a workflow that runs Grype does not set
  `SYFT_JAVASCRIPT_INCLUDE_DEV_DEPENDENCIES` to `true`, in an `env:` map or
  before a command, naming the workflow and the variable to set, unless a
  tracked `.syft.yaml`, `.syft.yml` or `.syft/config.yaml` sets
  `include-dev-dependencies: true` under `javascript:`.
It SHALL report every fault in one run, and SHALL NOT read which SBOM Grype
scans, `--only-fixed`, or ADR-0011's `forge.gate`.

#### Scenario: Scan wired
- **WHEN** ADR-0019 rules `grype`, and a workflow on `pull_request` and `schedule` runs `anchore/sbom-action` with `SYFT_JAVASCRIPT_INCLUDE_DEV_DEPENDENCIES: 'true'` then `anchore/scan-action`
- **THEN** the check exits `0`

#### Scenario: Development dependencies left out
- **WHEN** the same workflow does not set `SYFT_JAVASCRIPT_INCLUDE_DEV_DEPENDENCIES` and no Syft configuration includes them
- **THEN** the check exits non-zero, names the workflow, and says to set `SYFT_JAVASCRIPT_INCLUDE_DEV_DEPENDENCIES`

#### Scenario: Syft configuration
- **WHEN** the workflow does not set the variable and a tracked `.syft.yaml` sets `include-dev-dependencies: true` under `javascript:`
- **THEN** the check exits `0` and names `.syft.yaml`

#### Scenario: No schedule
- **WHEN** the only workflow that runs Grype is triggered by `pull_request` alone
- **THEN** the check exits non-zero and says no workflow that runs Grype is triggered by `schedule`

#### Scenario: Another scanner
- **WHEN** ADR-0019 rules `scanner: trivy`
- **THEN** the check says there is nothing to check and exits `0`

#### Scenario: Grype in a comment
- **WHEN** `vulnerabilities.scanner` is `grype` and the only mention of Grype in a workflow is a comment
- **THEN** the check exits non-zero and says that no workflow runs Grype

### Requirement: ADR-0030 pipeline check
`ontrack-engineering-check ADR-0030` SHALL read the committed GitHub Actions workflows. It SHALL fail when a job other than a reusable workflow call has no `timeout-minutes`, or a literal one over `pipeline.timeout`; when a workflow on `pull_request` has no `concurrency` group, a group keyed on neither `github.ref`, `github.head_ref` nor the pull request number, no cancellation, or `cancel-in-progress: true` while it also runs on `push` or `release`; when a job caches and holds a write permission, a secret other than `GITHUB_TOKEN`, an `environment:` or no permissions, or caches at all under `pipeline.cache: none`; and when a workflow with a `paths:` or `paths-ignore:` filter runs on `merge_group` or runs a scan. In GitHub Actions it SHALL fail when a required check of the default branch comes from a workflow with a paths filter. Outside GitHub Actions, with such a workflow and no failure, it SHALL exit 78. With `forge.vendor: gitlab` it SHALL read the root `.gitlab-ci.yml` instead, following `extends:`, and fail when `workflow: rules` holds `changes:`; when a job that runs a scan has `changes:` in its rules; when no `workflow: rules` entry for the default branch sets `auto_cancel: on_new_commit: none`; when no job is interruptible, or a job with an `environment:` or `release:` is; when a job has no `timeout:`, on itself or under `default:`, or one over `pipeline.timeout`; and when a job with an `environment:`, `release:`, `id_tokens:` or `secrets:` uses a cache, or any job does under `pipeline.cache: none`.

#### Scenario: Missing timeout
- **WHEN** a committed job has no `timeout-minutes`
- **THEN** the check exits non-zero and names the job

#### Scenario: Required check behind a paths filter
- **WHEN** in GitHub Actions the ruleset requires `test`, and `test` comes from a workflow with a `paths:` filter
- **THEN** the check exits non-zero and names the workflow and the check

#### Scenario: Ruleset not read
- **WHEN** outside GitHub Actions a workflow that neither runs on `merge_group` nor runs a scan has a `paths:` filter, and nothing else fails
- **THEN** the check exits 78

#### Scenario: GitLab pipeline narrowed whole
- **WHEN** ADR-0011 rules `forge.vendor: gitlab` and `.gitlab-ci.yml` holds `changes:` under `workflow: rules`
- **THEN** the check exits non-zero and says to narrow the jobs instead

#### Scenario: Flow style
- **WHEN** a workflow writes `on: { pull_request: {} }` and has no `concurrency`
- **THEN** the check exits non-zero, as it does for the same workflow in block style

### Requirement: Runtime dependencies
ontrack-engineering's package SHALL declare exactly two runtime dependencies,
each at an exact version: the library its own ADR-0005 rules as
`validation.boundary`, and `yaml`, which reads the pipeline files. It SHALL declare as `optionalDependencies`, each at the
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
- **THEN** `dependencies` holds exactly `yaml` and `zod`, without a range, and `optionalDependencies` holds exactly the six mdschema platform packages, at one version without a range

#### Scenario: Installs without install scripts
- **WHEN** ontrack-engineering is installed with `npm install --ignore-scripts`
- **THEN** `governance-check ADR-0001` runs mdschema

#### Scenario: No install script in the consumer's tree
- **WHEN** ontrack-engineering is installed with npm 12 in an empty project
- **THEN** npm prints no `install-scripts` warning, and `governance-check ADR-0001` runs mdschema

#### Scenario: Platform package picked
- **WHEN** the ADR-0001 check runs on linux with an x64 CPU
- **THEN** it runs `bin/mdschema` from `@jackchuka/mdschema-linux-x64`
