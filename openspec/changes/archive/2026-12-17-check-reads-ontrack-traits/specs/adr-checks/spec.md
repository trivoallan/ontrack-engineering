## ADDED Requirements

### Requirement: The rulings come from ONTRACK_TRAITS
A check SHALL read every trait it acts on, its own ADR's and another ADR's,
from `ONTRACK_TRAITS`, the JSON object `ontrack check` passes to each
command (ontrack ADR-0037). It MUST NOT parse a traits block nor follow
`supersedes:` itself. A number, a boolean or null SHALL be read as text,
null as empty; a nested map SHALL be read as dotted keys
(`language.default`). A value that is not a JSON object SHALL make the
check exit `1` and say to run it through `npx ontrack check`.

#### Scenario: The handed rulings win over the files
- **WHEN** ADR-0006's copy rules `commits.tool: commitlint` and `ONTRACK_TRAITS` is `{"commits":{"tool":"none"}}`
- **THEN** the check prints that `commits.tool` is `none`, with nothing to check, and exits `0`

#### Scenario: A number read as text
- **WHEN** `ONTRACK_TRAITS` holds `"review":{"by":"agent","approvals":0}`
- **THEN** the ADR-0022 check reads `review.approvals` as `0` and accepts it

#### Scenario: Not a JSON object
- **WHEN** `ONTRACK_TRAITS` is `[]`
- **THEN** the check exits `1` and says to run it through `npx ontrack check`

### Requirement: A run by hand asks ontrack for the rulings
When `ONTRACK_TRAITS` is not set (a mise task, a test), a check SHALL build
the same object with the `@trivoallan/ontrack` the repository installs,
else the one installed beside the package. When neither is installed, it
SHALL exit `1` and say to run it through `npx ontrack check`. An error
ontrack raises while reading the rulings SHALL make the check exit `1`
with ontrack's message.

#### Scenario: Run by hand without ontrack
- **WHEN** `ONTRACK_TRAITS` is not set and no `@trivoallan/ontrack` is installed
- **THEN** the check exits `1` and says to run it through `npx ontrack check`

#### Scenario: Run by hand, two ADRs decide one key
- **WHEN** `ONTRACK_TRAITS` is not set and two accepted ADRs, neither superseding the other, decide `dependencies.updater`
- **THEN** the check exits `1` with ontrack's message naming the trait

## MODIFIED Requirements

### Requirement: Another ADR read as a ruling
When a check reads a trait decided by an ADR other than the one it checks,
it SHALL take the value `ONTRACK_TRAITS` holds, whichever ADR in force
decides it: ontrack has already left out ADRs that are not `accepted` or
that an `accepted` ADR supersedes. When `ONTRACK_TRAITS` holds no value,
the check's message SHALL say whether the ADR it names is missing, not
accepted, or whether no ADR in force rules the key (it is superseded, or
leaves the key out).

#### Scenario: Proposed copy ignored
- **WHEN** ADR-0012 is `proposed` and already holds `delivery.release_tool: release-please`
- **THEN** a check reading `delivery.release_tool` treats it as not ruled and says ADR-0012 is not accepted

#### Scenario: Local ADR supersedes the package's
- **WHEN** `docs/adr/local/ADR-0003-updates.md` is `accepted` with `supersedes: [trivoallan/ADR-0018]` and rules `dependencies.updater: dependabot`, and the package's ADR-0018 rules `renovate`
- **THEN** a check reading `dependencies.updater` reads `dependabot`

#### Scenario: Superseding ADR not accepted
- **WHEN** the only ADR naming `trivoallan/ADR-0018` in `supersedes:` is `proposed`
- **THEN** `trivoallan/ADR-0018` still counts as a ruling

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
- **WHEN** ADR-0018 says `dependencies.updater: dependabot`, an accepted local ADR that rules no `dependencies.updater` supersedes it, and the branch is `dependabot/npm_and_yarn/zod-4.1.0`
- **THEN** the check exits non-zero and says no ADR in force rules `dependencies.updater`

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

### Requirement: ADR-0025 check
`governance-check ADR-0025` SHALL read `tools.manager` from ADR-0025. When it
is absent or empty, it SHALL exit non-zero and say it is not set. It SHALL
then go through each trait that names a pinned tool, `secrets.guard` in
ADR-0015 and `forge.audit` in ADR-0011, and print one line per trait:
- when no ADR in force rules the trait, that it names no tool here, with
  the reason: the ADR is missing, not accepted, or no ADR in force rules
  the key;
- when the value is `none`, that it names no tool;
- otherwise the tool, which is the value, and the ADR and trait naming it.

With `tools.manager: mise`, for each tool, it SHALL run `mise which <tool>`
from the repository's root and print the path it finds. When mise does not
find it, the check SHALL fail for a tool whose value ontrack-engineering knows
(`gitleaks`, `zizmor`), naming `mise.toml`, `mise.lock` and
`mise install --locked`; for any other value it SHALL print a note that the
tool's binary may have another name and that its pin is left to review,
without failing. When mise is not installed, it SHALL exit non-zero.

With `script` or `aqua`, it SHALL list the tools and print that their pins
are not verified. With `none`, it SHALL exit non-zero when at least one tool
is listed, saying that `none` is a valid value only when no accepted ADR names
such a tool, and exit `0` otherwise.

#### Scenario: Every tool pinned
- **WHEN** `tools.manager` is `mise`, ADR-0015 is accepted with `secrets.guard: gitleaks`, ADR-0011 is accepted with `forge.audit: zizmor`, and `mise which` finds both
- **THEN** the check prints both tools with their paths and exits `0`

#### Scenario: Known tool not pinned
- **WHEN** `tools.manager` is `mise`, `forge.audit` is `zizmor`, and `mise which zizmor` fails
- **THEN** the check exits non-zero and names `zizmor`, `trivoallan/ADR-0011 forge.audit` and `mise install --locked`

#### Scenario: Unforeseen tool not found
- **WHEN** `tools.manager` is `mise`, `secrets.guard` is `trufflehog`, and `mise which trufflehog` fails
- **THEN** the check prints a note about `trufflehog` and does not fail on it

#### Scenario: Superseded ADR
- **WHEN** an accepted local ADR that rules no `secrets.guard` supersedes `trivoallan/ADR-0015`
- **THEN** the check prints that no ADR in force rules `secrets.guard` and does not look for its tool

#### Scenario: Script lists without verifying
- **WHEN** `tools.manager` is `script` and `secrets.guard` is `gitleaks`
- **THEN** the check lists `gitleaks`, says its pin is not verified, and exits `0`

#### Scenario: None while a tool is named
- **WHEN** `tools.manager` is `none` and ADR-0015 is accepted with `secrets.guard: gitleaks`
- **THEN** the check exits non-zero and says `none` is a valid value only when no accepted ADR names such a tool

#### Scenario: Manager not set
- **WHEN** `tools.manager` has no value
- **THEN** the check exits non-zero and says `tools.manager` is not set
