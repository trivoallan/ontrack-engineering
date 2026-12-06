# Spec Delta

## MODIFIED Requirements

### Requirement: Pull request pipeline
The repository SHALL have a workflow that runs on every pull request, from a
branch of the repository or from a fork, and reports one check named `test`.
The `test` check SHALL install the dependencies from `package-lock.json`
without resolving them again, run `npm test`, run this pull request's own
ADR-0006 check on the commits between the base branch and the pull
request's head, and run this pull request's own ADR-0009 and ADR-0016
checks. The check SHALL fail when any of them fails. The workflow SHALL
declare read-only `contents` permission, use no secret, and pin every
action by commit SHA with its tag in a comment.

#### Scenario: Green pull request
- **WHEN** a pull request's tests pass and its commits are Conventional Commits with a scope from `commits.scopes` or none
- **THEN** the `test` check succeeds

#### Scenario: Failing test
- **WHEN** a pull request breaks a test in `checks/*.test.mjs`
- **THEN** the `test` check fails

#### Scenario: Off-format commit
- **WHEN** a pull request holds a commit `fix(backend): y` and `backend` is not in `commits.scopes`
- **THEN** the `test` check fails and its log shows commitlint's `scope-enum` error

#### Scenario: Lockfile out of date
- **WHEN** a pull request changes `package.json` dependencies without updating `package-lock.json`
- **THEN** the `test` check fails at the install step

#### Scenario: Check under review is the one run
- **WHEN** a pull request changes `checks/ontrack-engineering-check.ts`
- **THEN** the ADR-0006 step runs the changed script, not the copy installed under `node_modules`

#### Scenario: Complete change left unarchived
- **WHEN** a pull request leaves a change in `openspec/changes/` with every task checked
- **THEN** the `test` check fails at the ADR-0016 step
