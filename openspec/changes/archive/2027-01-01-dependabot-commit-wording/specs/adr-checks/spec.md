## ADDED Requirements

### Requirement: ADR-0006 check on a Dependabot branch
When the branch name, read as the ADR-0009 check reads it, starts with `dependabot/` and an ADR in force rules `dependencies.updater: dependabot`, the ADR-0006 check SHALL lint the type and the scope of the commits, SHALL NOT apply the `subject-case`, `header-max-length`, `body-max-line-length` and `footer-max-line-length` rules, and SHALL print why. On any other branch, or when Dependabot is not ruled, it SHALL apply every rule.

#### Scenario: A title that starts with a capital
- **WHEN** ADR-0018 rules `dependencies.updater: dependabot`, the branch is `dependabot/github_actions/x` and its commit is `chore: Bump x from 1 to 2`
- **THEN** the check exits `0`

#### Scenario: A scope outside the list
- **WHEN** `commits.scopes` is `[api]` and a commit on that branch is `chore(deps): Bump x`
- **THEN** the check exits non-zero and its output names the scope rule

#### Scenario: Dependabot not ruled
- **WHEN** no ADR in force rules `dependencies.updater: dependabot` and a commit on `dependabot/x` is `chore: Bump x`
- **THEN** the check exits non-zero
