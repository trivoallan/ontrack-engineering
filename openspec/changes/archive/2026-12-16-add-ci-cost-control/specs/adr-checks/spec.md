## ADDED Requirements

### Requirement: ADR-0032 CI cost control check
`ontrack-engineering-check ADR-0032` SHALL pass when `pipeline.budget.amount` is `none`, and fail when exactly one of the two keys is `none`, or when the amount is 0 and `on_exhaustion` is `cap`. Otherwise it SHALL read each committed `.github/dependabot.yml` entry, and fail when its interval is more frequent than weekly, its `rebase-strategy` is not `disabled`, or it has no `groups:`. It SHALL read each committed Renovate JSON configuration, and fail when it has no `schedule`, its `rebaseWhen` is not `conflicted`, or it groups nothing. In GitHub Actions, for each job of a workflow on `pull_request` that runs on neither `ubuntu-slim` nor a self-hosted runner and does not call a reusable workflow, it SHALL fail when a scan job skips on drafts or the release branch. With ADR-0011 `forge.integration: queue`, it SHALL fail when another such job runs on pull requests. Otherwise, a job that runs on pull requests SHALL skip on ADR-0012's release branch prefix and on drafts, and its workflow SHALL name `ready_for_review` among the pull request types. It SHALL exit 78 when nothing failed but a Renovate JSON5 file, a GitLab pipeline or, without a queue, the release tool was left unread.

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
