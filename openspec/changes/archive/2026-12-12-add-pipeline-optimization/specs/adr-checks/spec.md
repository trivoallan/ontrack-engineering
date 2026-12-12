## ADDED Requirements

### Requirement: ADR-0030 pipeline check
`ontrack-engineering-check ADR-0030` SHALL read the committed GitHub Actions workflows. It SHALL fail when a job other than a reusable workflow call has no `timeout-minutes`, or a literal one over `pipeline.timeout`; when a workflow on `pull_request` has no `concurrency` group, a group keyed on neither `github.ref`, `github.head_ref` nor the pull request number, no cancellation, or `cancel-in-progress: true` while it also runs on `push` or `release`; when a job caches and holds a write permission, a secret other than `GITHUB_TOKEN`, an `environment:` or no permissions, or caches at all under `pipeline.cache: none`; and when a workflow with a `paths:` or `paths-ignore:` filter runs on `merge_group` or runs a scan. In GitHub Actions it SHALL fail when a required check of the default branch comes from a workflow with a paths filter. Outside GitHub Actions, with such a workflow and no failure, it SHALL exit 78. With `forge.vendor: gitlab` it SHALL exit 78.

#### Scenario: Missing timeout
- **WHEN** a committed job has no `timeout-minutes`
- **THEN** the check exits non-zero and names the job

#### Scenario: Required check behind a paths filter
- **WHEN** in GitHub Actions the ruleset requires `test`, and `test` comes from a workflow with a `paths:` filter
- **THEN** the check exits non-zero and names the workflow and the check

#### Scenario: Ruleset not read
- **WHEN** outside GitHub Actions a workflow that neither runs on `merge_group` nor runs a scan has a `paths:` filter, and nothing else fails
- **THEN** the check exits 78
