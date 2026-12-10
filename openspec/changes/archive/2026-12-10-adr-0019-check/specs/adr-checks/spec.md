## ADDED Requirements

### Requirement: ADR-0019 check
`ontrack-engineering-check ADR-0019` SHALL read `vulnerabilities.scanner`,
and SHALL fail when it is not set. With a value other than `grype`, it SHALL
say there is nothing to check and pass. With ADR-0011 `forge.vendor:
gitlab`, it SHALL say the pipeline is not read on GitLab and pass. With
`grype`, it SHALL read the tracked workflows and SHALL fail:
- when no workflow runs Grype: none uses `anchore/scan-action` and none
  runs `grype` on a command line;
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
