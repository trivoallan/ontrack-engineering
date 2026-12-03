## MODIFIED Requirements

### Requirement: ADR-0009 check
`governance-check ADR-0009` SHALL check one branch name. The name SHALL be
the value of `--branch <name>` when given, else the first that is set and not
empty of `GITHUB_HEAD_REF`, `CI_MERGE_REQUEST_SOURCE_BRANCH_NAME` and
`CI_COMMIT_BRANCH`, else the repository's current branch. When there is no
name, or the name is the default branch (the branch `origin/HEAD` points to,
or `main` or `master` when `origin/HEAD` is not set), the check SHALL print
that there is nothing to check and exit `0`. When the name starts with the prefix of a tool the repository's ADRs
rule, the check SHALL print that it is a tool branch with nothing to check and exit `0`.
A tool is ruled when ADR-0012 `delivery.release_tool` or ADR-0018
`dependencies.updater` names it, in a copy read as a ruling, and its prefix is `release-please--` for
`release-please`, `releaser-pleaser--` for `releaser-pleaser`, `dependabot/`
for `dependabot` and `renovate/` for `renovate`. An ADR that is missing,
not accepted, superseded, whose key is empty, or that names another tool, SHALL exempt nothing, and the
failure SHALL say why the branch is not exempt. Otherwise the
name SHALL be `<prefix>/<description>`, where `<prefix>` is one of
`branching.prefixes` and `<description>` is lower-case words of letters and
digits joined by single hyphens; the check SHALL exit `0` when it is, and
non-zero otherwise, naming the allowed prefixes and the form. When
`branching.prefixes` is absent, empty, or not a list, the check SHALL exit
non-zero and say it is not set.

The check SHALL also read the repository's merge settings, and SHALL run both
parts so that one run reports every problem. On GitLab (ADR-0011
`forge.vendor: gitlab`) it SHALL read the project's settings only in GitLab
CI and when `GITLAB_TOKEN` is set, printing that they are not read otherwise
and not failing. It SHALL read `merge_method`, `squash_option` and
`remove_source_branch_after_merge` from `$CI_API_V4_URL/projects/$CI_PROJECT_ID`
with `curl`, the token passed on stdin and never on the command line, and
SHALL fail, naming each mismatch, when `squash_option` is not `always` for
`squash` or not `never` otherwise, when `merge_method` is not `merge` for
`merge-commit` or not `ff` for `rebase`, or when `branching.model` is
`github-flow` and merged branches are not deleted. When the API fails or
does not return the three fields, it SHALL fail and say so. On GitHub,
outside GitHub Actions it SHALL print
`ADR-0009: merge settings not read outside GitHub Actions`; in both cases this
part SHALL NOT fail and SHALL NOT call `gh`. In GitHub Actions it SHALL read
`mergeCommitAllowed`, `squashMergeAllowed`, `rebaseMergeAllowed` and
`deleteBranchOnMerge` of `GITHUB_REPOSITORY` through `gh api graphql`, and
SHALL fail, naming each mismatch, when the method `branching.merge` names
(`squash`, `merge-commit`, `rebase`) is not allowed, when another is allowed,
or when `branching.model` is `github-flow` and merged branches are not
deleted. When `gh` is missing or fails, or `GITHUB_REPOSITORY` is not set, it
SHALL fail and say the merge settings cannot be read.

#### Scenario: Conforming branch
- **WHEN** `branching.prefixes` is `[feat, fix, docs]` and the branch is `feat/schema-port`
- **THEN** the check exits `0`

#### Scenario: Prefix outside the list
- **WHEN** `branching.prefixes` is `[feat, fix, docs]` and the branch is `chore/bump`
- **THEN** the check exits non-zero and its output names `feat, fix, docs`

#### Scenario: Description not in kebab case
- **WHEN** the branch is `feat/Schema_Port`
- **THEN** the check exits non-zero

#### Scenario: Pull request in CI
- **WHEN** the checkout is detached and `GITHUB_HEAD_REF` is `fix/dead-link`
- **THEN** the check reads `fix/dead-link`

#### Scenario: Explicit branch
- **WHEN** the check runs with `--branch docs/readme`
- **THEN** it checks `docs/readme`, whatever the current branch

#### Scenario: Default branch
- **WHEN** `origin/HEAD` points to `origin/main` and the current branch is `main`
- **THEN** the check prints `ADR-0009: main is the default branch, nothing to check` and exits `0` outside GitHub Actions

#### Scenario: Tool branch exempt when its tool is ruled
- **WHEN** ADR-0012 is accepted with `delivery.release_tool: release-please` and the branch is `release-please--branches--main`
- **THEN** the check prints that it is a tool branch with nothing to check and exits `0`

#### Scenario: Release tool branch
- **WHEN** ADR-0012 is accepted with `delivery.release_tool: release-please` and `GITHUB_HEAD_REF` is `release-please--branches--main--components--ontrack-governance`
- **THEN** the check prints that it is a tool branch with nothing to check and exits `0`

#### Scenario: Update tool branch
- **WHEN** ADR-0018 is accepted with `dependencies.updater: dependabot` and the branch is `dependabot/npm_and_yarn/zod-4.1.0`
- **THEN** the check exits `0`

#### Scenario: Tool branch refused without its ADR
- **WHEN** the repository has no ADR-0018 and the branch is `dependabot/npm_and_yarn/zod-4.1.0`
- **THEN** the check exits non-zero and says no ADR-0018 rules `dependencies.updater`

#### Scenario: Tool branch refused when another tool is ruled
- **WHEN** ADR-0018 is accepted with `dependencies.updater: renovate` and the branch is `dependabot/npm_and_yarn/zod-4.1.0`
- **THEN** the check exits non-zero and says `dependencies.updater` is not `dependabot`

#### Scenario: Tool branch refused when its ADR is superseded
- **WHEN** ADR-0018 says `dependencies.updater: dependabot`, an accepted local ADR supersedes it, and the branch is `dependabot/npm_and_yarn/zod-4.1.0`
- **THEN** the check exits non-zero and names the ADR that supersedes ADR-0018

#### Scenario: Tool prefix needs its separator
- **WHEN** `branching.prefixes` is `[feat]` and the branch is `dependabot-tweaks`
- **THEN** the check exits non-zero

#### Scenario: Prefixes not set
- **WHEN** `branching.prefixes` has no value
- **THEN** the check exits non-zero and standard error says `branching.prefixes` is not set

#### Scenario: Merge request pipeline in GitLab
- **WHEN** the checkout is detached and `CI_MERGE_REQUEST_SOURCE_BRANCH_NAME` is `oops`
- **THEN** the check reads `oops` and exits non-zero

#### Scenario: Branch pipeline in GitLab
- **WHEN** the checkout is detached and `CI_COMMIT_BRANCH` is `fix/dead-link`
- **THEN** the check reads `fix/dead-link` and exits `0`

#### Scenario: Merge settings match
- **WHEN** in GitHub Actions `branching.merge` is `squash`, `branching.model` is `github-flow`, and the repository allows only squash merges and deletes merged branches
- **THEN** the merge-settings part passes

#### Scenario: Merge settings drift
- **WHEN** in GitHub Actions `branching.merge` is `squash` and the repository also allows merge commits and keeps merged branches
- **THEN** the check exits non-zero and says `merge-commit is allowed` and that merged branches are not deleted

#### Scenario: Merge settings unreadable
- **WHEN** in GitHub Actions `gh api graphql` fails
- **THEN** the check exits non-zero and says the merge settings cannot be read

#### Scenario: Merge settings outside GitHub Actions
- **WHEN** the check runs outside GitHub Actions
- **THEN** it prints `ADR-0009: merge settings not read outside GitHub Actions` and does not call `gh`

#### Scenario: GitLab merge settings match
- **WHEN** in GitLab CI with `GITLAB_TOKEN` set, `branching.merge` is `squash`, `branching.model` is `github-flow`, and the project has `squash_option: always` and deletes merged branches
- **THEN** the merge-settings part passes, and the token is not on `curl`'s command line

#### Scenario: GitLab merge settings drift
- **WHEN** in GitLab CI `branching.merge` is `squash` and the project has `squash_option: default_on`
- **THEN** the check exits non-zero and says `squash_option is default_on, not always`

#### Scenario: GitLab without a token
- **WHEN** in GitLab CI `GITLAB_TOKEN` is not set
- **THEN** the check prints that the merge settings are not read and does not fail
