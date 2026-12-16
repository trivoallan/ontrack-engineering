## ADDED Requirements

### Requirement: ADR-0033 reviews check
`ontrack-engineering-check ADR-0033` SHALL pass when `reviews` is `[]`, and fail when an entry lacks a key, holds an unknown `at`, an empty `paths`, a `kind` that is not kebab-case or appears twice. When an accepted ADR-0017 holds `claude-code` in `agent.hosts`, it SHALL fail when `.claude/settings.json` does not enable an entry's `plugin` that is not `none`. For each `pr` entry, on a branch that is neither the default branch nor a release or dependency tool branch, it SHALL read the diff against the base, and when it touches the entry's `paths`, require `docs/reviews/<branch, / written ->/<kind>.md`. For each `release` entry, it SHALL read the version from `package.json`, else `pyproject.toml`, and the commits since the tag before `v<version>`, up to that tag or `HEAD`; when one touches the `paths`, it SHALL require `docs/releases/v<version>/<kind>.md`. A required report SHALL fail when it is missing, has no `## Findings` section, names no `covers:` commit or one that is not an ancestor, or when a later commit touches the `paths`. It SHALL exit 78 when nothing failed but no version could be read.

#### Scenario: Nothing imposed
- **WHEN** `reviews` is `[]`
- **THEN** the check passes

#### Scenario: Missing report
- **WHEN** a `security` entry is at `pr` and branch `feat/x` changes a file under its `paths` without `docs/reviews/feat-x/security.md`
- **THEN** the check exits non-zero and names the report

#### Scenario: Stale report
- **WHEN** a commit after the report's `covers:` touches the entry's `paths`
- **THEN** the check exits non-zero and says to review again

#### Scenario: Tool branch
- **WHEN** the branch is `dependabot/npm/x`
- **THEN** no `pr` report is due
