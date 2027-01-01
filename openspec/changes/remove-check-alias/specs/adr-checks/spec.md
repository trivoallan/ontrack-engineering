# Spec Delta

## REMOVED Requirements

### Requirement: The ontrack-engineering-check command
**Reason**: replaced by the same requirement without the `governance-check` alias.
**Migration**: re-import the ADRs, whose `check:` lines call `ontrack-engineering-check`.

### Requirement: Shipped as JavaScript
**Reason**: replaced by the same requirement without the "Both names installed" scenario.
**Migration**: none.

## ADDED Requirements

### Requirement: The check command, under one name
The package SHALL expose a command `ontrack-engineering-check` that takes one
argument, an ADR number such as `ADR-0006`. It SHALL run from the consuming
repository's root and read that repository's copy of the ADR, the single file
matching `docs/adr/*/<number>-*.md`. When no file or more than one file
matches, or when the package ships no check for that number, it SHALL exit
with a non-zero code and say why on standard error. It MUST NOT create,
modify or delete any file in the repository.

#### Scenario: ADR found
- **WHEN** `ontrack-engineering-check ADR-0006` runs in a repository holding `docs/adr/trivoallan/ADR-0006-commits.md`
- **THEN** it reads the traits of that file

#### Scenario: ADR missing
- **WHEN** `ontrack-engineering-check ADR-0006` runs in a repository with no file matching `docs/adr/*/ADR-0006-*.md`
- **THEN** it exits non-zero and standard error names the pattern it looked for

#### Scenario: No check for that ADR
- **WHEN** `ontrack-engineering-check ADR-0003` runs
- **THEN** it exits non-zero and standard error says this package ships no check for ADR-0003

#### Scenario: Repository left untouched
- **WHEN** `ontrack-engineering-check ADR-0006` has run, whatever its result
- **THEN** `git status --porcelain` in the repository prints the same as before

#### Scenario: Usage names the command
- **WHEN** `ontrack-engineering-check` runs with no argument
- **THEN** it exits non-zero and standard error starts with `usage: ontrack-engineering-check <ADR number>`

### Requirement: Shipped as one JavaScript script
The package SHALL ship `ontrack-engineering-check` as JavaScript that Node
22.18 or later runs from `node_modules` with no type stripping, loader or
build in the consuming repository. The installed package SHALL hold that
compiled script and no TypeScript source. It SHALL work installed from the
npm registry and installed from a git tag of the repository, with the same
behaviour as every other requirement of this capability.

#### Scenario: Installed from the npm registry
- **WHEN** the package as `npm pack` builds it is installed in a repository holding a ruled ADR-0006, and `npx --no-install ontrack-engineering-check ADR-0006` runs there
- **THEN** the check runs and reports on ADR-0006, and no `.ts` file is in the installed package

#### Scenario: Installed from a git tag
- **WHEN** the package is installed with `npm i -D trivoallan@git+https://github.com/trivoallan/ontrack-engineering.git#<tag>` and `npx --no-install ontrack-engineering-check ADR-0006` runs
- **THEN** the check runs and reports on ADR-0006

## MODIFIED Requirements

### Requirement: ADR-0006 check with commitlint
When ADR-0006's `commits.tool` is `commitlint`, `ontrack-engineering-check ADR-0006`
SHALL run the repository's installed commitlint on the commits between
`origin/HEAD` and `HEAD`, or between `<ref>` and `HEAD` when called with
`--from <ref>`. It SHALL apply the Conventional Commits rules and the decided
scopes: when `commits.scopes` lists words, a scope outside the list is
refused; when it is `[]`, any scope is refused. It SHALL exit `0` when every
commit passes and non-zero otherwise, with commitlint's report on its output.
When the base is `origin/HEAD` and the repository has neither an `origin`
remote nor a remote-tracking ref under `refs/remotes/origin/`, as a new
project has, it SHALL read every commit up to `HEAD` and print that no
`origin` remote exists yet. When the base is otherwise not a commit, it SHALL
exit non-zero, name the base, and say to fetch it, to set `origin/HEAD` with
`git remote set-head origin --auto`, or to pass `--from <ref>`.

#### Scenario: Conforming commits
- **WHEN** `commits.scopes` is `[api, docs]` and the branch's commits are `feat(api): add x` and `docs: fix typo`
- **THEN** the check exits `0`

#### Scenario: Scope outside the list
- **WHEN** `commits.scopes` is `[api, docs]` and a branch commit is `fix(backend): y`
- **THEN** the check exits non-zero and its output names the scope rule

#### Scenario: No scope allowed
- **WHEN** `commits.scopes` is `[]` and a branch commit is `feat(api): x`
- **THEN** the check exits non-zero

#### Scenario: Other base
- **WHEN** the check runs with `--from develop`
- **THEN** only the commits between `develop` and `HEAD` are linted

#### Scenario: commitlint not installed
- **WHEN** `commits.tool` is `commitlint` and the repository has no `@commitlint/cli` or no `@commitlint/config-conventional`
- **THEN** the check exits non-zero and standard error names the missing package

#### Scenario: New repository with no remote
- **WHEN** the repository has no `origin` remote and no `origin/HEAD`, and an early commit's message is not conventional
- **THEN** the check reads every commit and exits non-zero

### Requirement: ADR-0006 check without a tool to run
When ADR-0006's `commits.tool` is `hook` or `none`, `ontrack-engineering-check ADR-0006`
SHALL print one line saying that there is nothing to check and why, and exit
`0`. When `commits.tool` is absent or empty, it SHALL exit non-zero and say
that the ADR is not ruled.

#### Scenario: Tool is none
- **WHEN** `commits.tool` is `none`
- **THEN** the check prints `ADR-0006: commits.tool is none, nothing to check` and exits `0`

#### Scenario: Tool is hook
- **WHEN** `commits.tool` is `hook`
- **THEN** the check prints `ADR-0006: commits.tool is hook, nothing to check` and exits `0`

#### Scenario: Not ruled
- **WHEN** the repository's ADR-0006 has `tool:` with no value
- **THEN** the check exits non-zero and standard error says `commits.tool` is not set

### Requirement: Wiring check
When ontrack-engineering ships no dedicated check for an ADR but its wiring table has
rows for it, `ontrack-engineering-check <number>` SHALL run the wiring check on the
repository's copy of that ADR. For each trait the table names, it SHALL read
the trait's value and apply the row for that value. A row is one of three
kinds, and each looks only at files the repository tracks (as `git ls-files`
lists them):
- `exists`: a list of entries, each a set of alternative paths or patterns;
  the row passes when every entry matches at least one tracked file;
- `contains`: a pattern and a set of alternative strings; the row passes when
  a tracked file matching the pattern holds one of the strings;
- `path`: the trait's value is a path; the row passes when at least one
  tracked file lives under it.

It SHALL print one line per trait on standard output, naming the trait, its
value and, for a passing row, the file it found. A failing row SHALL name
what it looked for. The check SHALL exit `0` when no row fails and non-zero
otherwise. It MUST NOT create, modify or delete any file in the repository.

#### Scenario: Row passes
- **WHEN** ADR-0018 has `dependencies.updater: dependabot` and the repository tracks `.github/dependabot.yml`
- **THEN** the output names `.github/dependabot.yml` for `dependencies.updater` and, if no other row fails, the check exits `0`

#### Scenario: Row fails
- **WHEN** ADR-0018 has `dependencies.updater: dependabot` and the repository tracks no `.github/dependabot.yml` or `.github/dependabot.yaml`
- **THEN** the check exits non-zero and its output names both paths

#### Scenario: Untracked file does not count
- **WHEN** `.github/dependabot.yml` exists in the working tree but is not tracked
- **THEN** the `dependencies.updater: dependabot` row fails

#### Scenario: Every entry must match
- **WHEN** ADR-0010 has `architecture.document: arc42` and the repository tracks eleven of the twelve section files
- **THEN** the check exits non-zero and its output names the missing section

### Requirement: ADR-0009 check
`ontrack-engineering-check ADR-0009` SHALL check one branch name. The name SHALL be
the value of `--branch <name>` when given, else the first that is set and not
empty of `GITHUB_HEAD_REF`, `CI_MERGE_REQUEST_SOURCE_BRANCH_NAME` and
`CI_COMMIT_BRANCH`, else the repository's current branch. When there is no
name, or the name is the default branch (the branch `origin/HEAD` points to,
or `main` when `origin/HEAD` is not set), the check SHALL print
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
non-zero otherwise, naming the allowed prefixes and the form. When it refuses
a name without `/` while `origin/HEAD` is not set, it SHALL also say that `main`
is taken for the default branch, and give `git remote set-head origin --auto`. When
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

#### Scenario: Default branch under another name, without origin/HEAD
- **WHEN** `origin/HEAD` is not set and the current branch is `master`
- **THEN** the check exits non-zero and says to run `git remote set-head origin --auto` if `master` is the default branch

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

### Requirement: ADR-0015 check
When `secrets.guard` is `gitleaks` or `betterleaks`, `ontrack-engineering-check ADR-0015`
SHALL run that tool's `git` command on the commits between `origin/HEAD` and
`HEAD`, or between `<ref>` and `HEAD` with `--from <ref>`, with secrets
redacted from its report, and SHALL exit `0` when the tool finds no leak and
non-zero otherwise. Both tools take the same arguments. When `secrets.guard`
is `none` or another value, it SHALL print that there is nothing to check and
exit `0`. When `secrets.guard` is absent or empty, it SHALL exit non-zero and
say it is not set. `secrets.storage` SHALL NOT be checked.
When the base is `origin/HEAD` and the repository has neither an `origin`
remote nor a remote-tracking ref under `refs/remotes/origin/`, as a new
project has, it SHALL scan every commit up to `HEAD` and print that no
`origin` remote exists yet. When the base is otherwise not a commit, it SHALL
exit non-zero, name the base, and say to fetch it, to set `origin/HEAD` with
`git remote set-head origin --auto`, or to pass `--from <ref>`.

#### Scenario: No leak
- **WHEN** `secrets.guard` is `gitleaks` and the branch's commits hold no secret
- **THEN** the check exits `0`

#### Scenario: Leak in a branch commit
- **WHEN** `secrets.guard` is `gitleaks` and a commit after `origin/HEAD` adds a private key
- **THEN** the check exits non-zero and the key does not appear in its output

#### Scenario: Leak before the base
- **WHEN** the only secret is in a commit at or before `origin/HEAD`
- **THEN** the check exits `0`

#### Scenario: Guard none
- **WHEN** `secrets.guard` is `none`
- **THEN** the check prints `ADR-0015: secrets.guard is none, nothing to check` and exits `0`

#### Scenario: New repository scanned whole
- **WHEN** `secrets.guard` is `gitleaks` and the repository has no `origin` remote and no `origin/HEAD`
- **THEN** gitleaks scans every commit up to `HEAD`

#### Scenario: Guard betterleaks
- **WHEN** `secrets.guard` is `betterleaks`
- **THEN** the check runs `betterleaks git --log-opts=origin/HEAD..HEAD --redact --verbose --no-banner` and exits with its status

### Requirement: ADR-0016 check
When `changes.framework` is `openspec`, `ontrack-engineering-check ADR-0016` SHALL
check four things, report each, and exit non-zero when any fails:
1. `openspec/config.yaml` (or `openspec/config.yml` when it is absent) has a
   `schema:` equal to `changes.schema`; a missing file or a different value
   fails and names both values;
2. `openspec schema validate <changes.schema>` exits `0`; when it does not
   and `openspec/schemas/<changes.schema>/` does not exist, the check SHALL
   add that openspec does not ship that schema, and say to copy it there as
   ADR-0016 says or to rule `spec-driven`;
3. `openspec validate --all --no-interactive` exits `0`;
4. no directory directly under `openspec/changes/`, `archive/` excluded,
   holds a `tasks.md` with at least one task and every task checked; each
   such change is named with the instruction to archive it. A change whose
   `tasks.md` is absent or holds no task is named as not checked, and does
   not fail. This step reads the files only and runs no command.

When `changes.schema` is absent or empty, the check SHALL exit non-zero and
say it is not set; when it is `none`, it SHALL exit non-zero and say that
`none` goes with `changes.framework: none`. When `changes.framework` is
`none` or another value, it SHALL print that there is nothing to check and
exit `0`. When it is absent or empty, it SHALL exit non-zero and say it is
not set.

#### Scenario: Ruled schema in use and valid
- **WHEN** `changes.schema` is `spec-driven`, `openspec/config.yaml` has `schema: spec-driven`, both openspec commands exit `0`, and no change is complete
- **THEN** the check exits `0`

#### Scenario: Config names another schema
- **WHEN** `changes.schema` is `spec-driven-with-adr` and `openspec/config.yaml` has `schema: spec-driven`
- **THEN** the check exits non-zero and its output names both schemas

#### Scenario: Invalid change
- **WHEN** `openspec validate --all --no-interactive` exits non-zero
- **THEN** the check exits non-zero with openspec's report in its output

#### Scenario: Complete change not archived
- **WHEN** `openspec/changes/add-x/tasks.md` holds `- [x] 1.1 Do it` and no unchecked task
- **THEN** the check exits non-zero and its output names `add-x` and says to archive it

#### Scenario: Change with an open task
- **WHEN** `openspec/changes/add-x/tasks.md` holds `- [x] 1.1 Do it` and `- [ ] 1.2 Merge the release pull request`
- **THEN** the archive step passes

#### Scenario: Change without tasks
- **WHEN** `openspec/changes/add-x/` has no `tasks.md`
- **THEN** the archive step passes and its output names `add-x` as not checked

#### Scenario: Archived change
- **WHEN** `openspec/changes/archive/2026-01-01-add-x/tasks.md` has every task checked
- **THEN** the archive step passes

#### Scenario: Framework none
- **WHEN** `changes.framework` is `none`
- **THEN** the check prints `ADR-0016: changes.framework is none, nothing to check` and exits `0`

#### Scenario: Schema none with openspec
- **WHEN** `changes.framework` is `openspec` and `changes.schema` is `none`
- **THEN** the check exits non-zero

#### Scenario: Schema not shipped
- **WHEN** `changes.schema` is `spec-driven-with-adr`, `openspec schema validate` fails, and `openspec/schemas/spec-driven-with-adr/` does not exist
- **THEN** the check exits non-zero and says to copy the schema into `openspec/schemas/spec-driven-with-adr/` or to rule `spec-driven`

### Requirement: Declared validation of arguments and traits
`ontrack-engineering-check` SHALL validate its command-line arguments, and the traits
each check reads from the ADR, against a schema declared for that boundary,
before the check acts on them. A missing ADR number, an option it does not
know, or an option given without its value SHALL make it exit non-zero, with
standard error naming the argument at fault or giving the usage line. A
trait that is absent, empty, or not of the shape the check reads (a list
where one value is expected, or one value where a list is expected) SHALL
make the check exit non-zero, with standard error naming the ADR number and
`<group>.<key>`; such a value MUST NOT be read as a default or converted to
another shape. Values that the other requirements of this capability let
pass, including unforeseen values of a wiring key, SHALL still pass.

#### Scenario: Option without its value
- **WHEN** `ontrack-engineering-check ADR-0006 --from` runs
- **THEN** it exits non-zero and standard error names `--from`

#### Scenario: Unknown option
- **WHEN** `ontrack-engineering-check ADR-0006 --form develop` runs
- **THEN** it exits non-zero and standard error names `--form`

#### Scenario: A list where one value is expected
- **WHEN** ADR-0015 has `guard: [gitleaks]` under `traits.secrets`
- **THEN** the check exits non-zero and standard error names `ADR-0015` and `secrets.guard`

#### Scenario: One value where a list is expected
- **WHEN** ADR-0006 has `scopes: api` under `traits.commits` and `tool: commitlint`
- **THEN** the check exits non-zero and standard error says `commits.scopes` is not a list

#### Scenario: Unforeseen wiring value still passes
- **WHEN** ADR-0018 has `updater: something-else` and `automerge: none`
- **THEN** the check prints that there is nothing to check for `dependencies.updater` and exits `0`

### Requirement: ADR-0022 check
`ontrack-engineering-check ADR-0022` SHALL read `review.by` and `review.approvals`
from ADR-0022, and `agent.hosts` from the repository's copy of ADR-0017.
- When ADR-0022 still holds `review.merge_by`, it SHALL exit non-zero and say the key was replaced by `review.by`.
- When `review.by` or `review.approvals` is absent or empty, it SHALL exit non-zero and say which one is not set.
- When `review.approvals` is not a whole number of `0` or more, it SHALL exit non-zero and say so.
- With `maintainer` or `agent`, it SHALL exit non-zero unless `review.approvals` is `0`. With `peer`, it SHALL exit non-zero unless `review.approvals` is `1` or more. In both cases the message SHALL name both values.
- When `review.by` is `agent` and `review.approvals` is `0`, it SHALL print that there is nothing to check and exit `0`.

When `review.by` is `maintainer` or `peer`, it SHALL run two parts and
report both. It SHALL exit `0` only when neither fails.

**Deny part.** The commands to deny are `gh pr review`, and with
`maintainer` also `gh pr merge`.
- When ADR-0017 is missing, not accepted, or superseded, or `agent.hosts` is absent or `[]`, the deny part SHALL print that it has no deny to check and give the reason.
- When the accepted ADR-0017 still holds its revision 1 key `agent.host`, the deny part SHALL fail and say that `agent.host` became `agent.hosts` in ADR-0017 revision 2.
- Otherwise it SHALL check each host in `agent.hosts`, report each command on each host, and fail when one fails. A host value it does not know SHALL be reported as having no deny to check.

For `claude-code`, it SHALL read the tracked `.claude/settings.json`. That
file's `permissions.deny` array SHALL hold, for each command, an entry that
starts with `Bash(` followed by the command. It SHALL fail, naming the file,
when that file is not tracked, is not valid JSON, or lacks a required entry.
An entry under `permissions.allow` or `permissions.ask` SHALL NOT satisfy it,
and `.claude/settings.local.json` SHALL NOT be read.

For `copilot`, it SHALL read the tracked `.claude/settings.json`. That
file's `hooks.PreToolUse` array SHALL hold, for each command, an entry whose
`matcher` is absent, empty, `*`, or a pattern that matches `Bash`, and whose
`hooks` array holds an item with `type: "command"` and a `command` that
contains the command. It SHALL fail, naming the file, when that file is not
tracked, is not valid JSON, or lacks a required hook, and the failure SHALL
say that Copilot CLI ignores `permissions.deny`. A `permissions` entry SHALL
NOT satisfy it, `.claude/settings.local.json` SHALL NOT be read, and the
hook SHALL NOT be run.

For `opencode`, it SHALL read the tracked `opencode.json` and
`.opencode/opencode.json`, in that order, and join their `permissions`
arrays in that order:
- A rule SHALL apply when its `action`, read as a pattern, matches `shell`, and its `resource`, read as a pattern, matches the command. In a pattern, `*` matches any run of characters, `?` matches one character, and the pattern matches the whole value. A pattern ending in ` *` also matches the command without arguments.
- A command passes only when, for the command alone and for the command followed by ` 1`, the last rule that applies has `effect: deny`.
- No applicable rule, or a last applicable rule of `allow` or `ask`, SHALL fail. The failure SHALL name the rule that decides, or say that none applies.
- A tracked `opencode.jsonc` or `.opencode/opencode.jsonc` SHALL fail, and say that the check reads only `opencode.json`.
- A file holding the V1 key `permission` SHALL fail, and say to convert it to the V2 `permissions` array.
- A file that is not valid JSON or not a JSON object, or whose `permissions` is not an array, SHALL fail and name the file. When no opencode file is tracked, the failure SHALL name both paths.
- `policies` SHALL NOT be read.

**Ruleset part.**
- Outside GitHub Actions, it SHALL print `ADR-0022: ruleset not read outside GitHub Actions` and SHALL NOT fail.
- In GitHub Actions, it SHALL read through `gh api` the rules active on the repository's default branch, as GitHub reports them. It SHALL fail, naming what is missing, unless the merged `pull_request` rules require:
  - a pull request, with exactly `review.approvals` required approvals;
  - with `peer`, also stale reviews dismissed on push and approval of the most recent push.
- It SHALL fail and say so when `gh` is missing or the rules cannot be read.
- It SHALL NOT read the bypass list, and SHALL say in its output that the bypass list is not verified.

When ADR-0011 rules `forge.vendor: gitlab`, the requirement "Checks on a
GitLab forge" applies in place of what this one says of GitHub.

#### Scenario: Merge denied
- **WHEN** `review.by` is `maintainer`, `hosts` is `[claude-code]`, the tracked `.claude/settings.json` has `"deny": ["Bash(gh pr merge:*)", "Bash(gh pr review:*)"]` under `permissions`, and the check runs outside CI
- **THEN** the check names both entries, prints `ADR-0022: ruleset not read outside GitHub Actions`, and exits `0`

#### Scenario: Maintainer without the review deny
- **WHEN** `review.by` is `maintainer`, `hosts` is `[claude-code]`, and `permissions.deny` holds only `Bash(gh pr merge:*)`
- **THEN** the check exits non-zero and says `permissions.deny` has no `Bash(gh pr review` entry

#### Scenario: Peer needs no merge deny
- **WHEN** `review.by` is `peer`, `hosts` is `[claude-code]`, and `permissions.deny` holds only `Bash(gh pr review:*)`
- **THEN** the deny part passes

#### Scenario: Merge only asked
- **WHEN** `review.by` is `maintainer` and the `Bash(gh pr merge` entry sits under `permissions.ask` and not under `permissions.deny`
- **THEN** the check exits non-zero and says `permissions.deny` has no `Bash(gh pr merge` entry

#### Scenario: Review only asked
- **WHEN** the `Bash(gh pr review` entry sits under `permissions.ask` and not under `permissions.deny`
- **THEN** the check exits non-zero and says `permissions.deny` has no `Bash(gh pr review` entry

#### Scenario: No agent host
- **WHEN** `review.by` is `maintainer`, ADR-0017 rules `agent.hosts: []`, and the check runs outside CI
- **THEN** the check prints `ADR-0022: review.by is maintainer, but ADR-0017 agent.hosts is empty, no deny to check` and exits `0`

#### Scenario: Agent host not ruled yet
- **WHEN** `review.by` is `maintainer` and ADR-0017 is `proposed` with `agent.hosts: [claude-code]` already written
- **THEN** the deny part prints that ADR-0017 is not accepted, no deny to check

#### Scenario: Agent merges
- **WHEN** `review.by` is `agent` and `review.approvals` is `0`
- **THEN** the check prints `ADR-0022: review.by is agent, nothing to check` and exits `0`

#### Scenario: Leftover merge_by
- **WHEN** ADR-0022 holds `review.merge_by: person`
- **THEN** the check exits non-zero and says `review.merge_by` was replaced by `review.by`

#### Scenario: Settings not committed
- **WHEN** `review.by` is `maintainer`, `hosts` is `[claude-code]`, and `.claude/settings.json` exists but is not tracked
- **THEN** the check exits non-zero and names `.claude/settings.json`

#### Scenario: Peer ruleset complete in CI
- **WHEN** `review.by` is `peer`, `review.approvals` is `1`, the check runs in GitHub Actions, and the default branch's rules hold a `pull_request` rule requiring one approval, dismissing stale reviews and requiring approval of the last push
- **THEN** the ruleset part passes and the output says the bypass list is not verified

#### Scenario: Peer ruleset without last-push approval
- **WHEN** `review.by` is `peer`, the check runs in GitHub Actions, and the `pull_request` rule does not require approval of the most recent push
- **THEN** the check exits non-zero and names the missing setting

#### Scenario: No pull request rule in CI
- **WHEN** `review.by` is `maintainer`, the check runs in GitHub Actions, and the default branch has no active `pull_request` rule
- **THEN** the check exits non-zero and says no ruleset requires a pull request on the default branch

#### Scenario: Maintainer ruleset asks for an approval
- **WHEN** `review.by` is `maintainer`, the check runs in GitHub Actions, and the `pull_request` rule requires one approval
- **THEN** the check exits non-zero and says the maintainer cannot approve their own pull request

#### Scenario: Ruleset count differs from the ADR
- **WHEN** `review.by` is `peer`, `review.approvals` is `2`, the check runs in GitHub Actions, and the `pull_request` rule requires one approval
- **THEN** the check exits non-zero and says the ruleset requires 1 approval where `review.approvals` rules 2

#### Scenario: Peer with zero approvals
- **WHEN** `review.by` is `peer` and `review.approvals` is `0`
- **THEN** the check exits non-zero and says `peer` needs `review.approvals` of 1 or more

#### Scenario: Maintainer with approvals
- **WHEN** `review.by` is `maintainer` and `review.approvals` is `1`
- **THEN** the check exits non-zero and says `maintainer` needs `review.approvals: 0`

#### Scenario: Approvals not a number
- **WHEN** `review.approvals` is `two`
- **THEN** the check exits non-zero and says `review.approvals` is not a whole number

#### Scenario: Rules unreadable in CI
- **WHEN** the check runs in GitHub Actions and `gh api` fails
- **THEN** the check exits non-zero and shows `gh`'s error

#### Scenario: Revision 1 key in ADR-0017
- **WHEN** `review.by` is `maintainer` and the accepted ADR-0017 has `agent.host: claude-code`
- **THEN** the check exits non-zero and says `agent.host` became `agent.hosts` in ADR-0017 revision 2

#### Scenario: opencode denies review and merge
- **WHEN** `review.by` is `maintainer`, `hosts` is `[opencode]`, and the tracked `opencode.json` has the rules `{ "action": "shell", "resource": "gh pr merge *", "effect": "deny" }` and the same for `gh pr review *`
- **THEN** the deny part passes and names both rules

#### Scenario: opencode peer needs only the review deny
- **WHEN** `review.by` is `peer`, `hosts` is `[opencode]`, and `opencode.json` denies only `gh pr review *`
- **THEN** the deny part passes

#### Scenario: A later allow defeats the deny
- **WHEN** the same `opencode.json` adds `{ "action": "*", "resource": "*", "effect": "allow" }` after the deny rules
- **THEN** the check exits non-zero and names the `allow` rule as the one that decides

#### Scenario: A deny for one flag only
- **WHEN** `review.by` is `peer` and `opencode.json` denies only `gh pr review * --approve`
- **THEN** the check exits non-zero and says no rule denies `gh pr review`

#### Scenario: .opencode config overrides the root
- **WHEN** `opencode.json` denies both commands and the tracked `.opencode/opencode.json` allows `gh *`
- **THEN** the check exits non-zero

#### Scenario: V1 permission object
- **WHEN** the tracked `opencode.json` has `"permission": { "bash": { "gh pr review *": "deny" } }`
- **THEN** the check exits non-zero and says to convert `permission` to the V2 `permissions` array

#### Scenario: One host of two fails
- **WHEN** `hosts` is `[claude-code, opencode]`, `.claude/settings.json` denies both commands, and the tracked `opencode.json` has no `permissions`
- **THEN** the check exits non-zero, reports the `claude-code` entries as passing, and names `opencode.json` as failing

#### Scenario: Copilot hooks block review and merge
- **WHEN** `review.by` is `maintainer`, `hosts` is `[copilot]`, and the tracked `.claude/settings.json` has, under `hooks.PreToolUse`, a `Bash` entry whose command hooks contain `gh pr review` and `gh pr merge`
- **THEN** the deny part passes and names the `Bash` matcher for both commands

#### Scenario: Copilot with deny entries only
- **WHEN** `review.by` is `maintainer`, `hosts` is `[copilot]`, and `.claude/settings.json` holds both commands under `permissions.deny` and no hook
- **THEN** the check exits non-zero, says `hooks.PreToolUse` has no `gh pr review` hook on Bash, and says Copilot CLI ignores `permissions.deny`

#### Scenario: Copilot peer needs only the review hook
- **WHEN** `review.by` is `peer`, `hosts` is `[copilot]`, and the only hook contains `gh pr review`
- **THEN** the deny part passes

#### Scenario: Copilot hook on another tool
- **WHEN** `hosts` is `[copilot]` and the only hooks containing the commands sit under a `matcher` of `Edit`
- **THEN** the check exits non-zero

#### Scenario: Claude Code and Copilot together
- **WHEN** `review.by` is `maintainer`, `hosts` is `[claude-code, copilot]`, and `.claude/settings.json` holds both deny entries and both hooks
- **THEN** the deny part passes and reports the deny entries for `claude-code` and the hooks for `copilot`

### Requirement: ADR-0023 check
`ontrack-engineering-check ADR-0023` SHALL read `license.spdx` from ADR-0023.
- When it is absent or empty, the check SHALL exit non-zero and say it is not set.
- Otherwise it SHALL read the tracked root manifests: `package.json` (its `license` field) and `pyproject.toml` (its `[project] license`, as a string or as `{ text = "..." }`).
- It SHALL exit non-zero, naming the file and both values, when a tracked root manifest has no licence field or one that differs from the trait.
- When the value is not `UNLICENSED`, it SHALL also exit non-zero unless a tracked `LICENSE`, `LICENSE.md`, `LICENSE.txt` or `COPYING` exists at the root.
- When no root manifest is tracked, it SHALL check only the licence file and say no manifest was found.

The check SHALL NOT read the licence file's text, nor manifests outside the
root.

#### Scenario: Ruled and wired
- **WHEN** `license.spdx` is `MIT`, `package.json` has `"license": "MIT"` and `LICENSE` is tracked
- **THEN** the check exits `0` and names both files

#### Scenario: Manifest disagrees
- **WHEN** `license.spdx` is `MIT` and `package.json` has `"license": "ISC"`
- **THEN** the check exits non-zero and says `package.json` has `ISC` where ADR-0023 rules `MIT`

#### Scenario: No licence file
- **WHEN** `license.spdx` is `Apache-2.0`, `pyproject.toml` has `license = "Apache-2.0"` and no licence file is tracked
- **THEN** the check exits non-zero and names the file names it looked for

#### Scenario: Private repository
- **WHEN** `license.spdx` is `UNLICENSED`, `package.json` has `"license": "UNLICENSED"` and no licence file exists
- **THEN** the check exits `0`

### Requirement: ADR-0011 audit check
`ontrack-engineering-check ADR-0011` SHALL evaluate `forge.gate` as its wiring row
does, then read `forge.audit`.
- When `forge.audit` is absent or empty, it SHALL exit non-zero and say it is not set.
- When it is `none` or another value, it SHALL print that there is nothing to check for `forge.audit`.
- When it is `zizmor` and no workflow is tracked, it SHALL print that there is no workflow to audit.
- Otherwise it SHALL run `zizmor --offline` on the tracked workflows without loading any configuration, so zizmor's defaults, which require hash pinning for every action, apply in place of any `zizmor.yml` the repository holds. It SHALL print the zizmor version it ran, and SHALL fail when zizmor reports a finding that no inline ignore comment covers.
- When zizmor is not installed, it SHALL exit non-zero and say so, naming the trait.

The check SHALL exit non-zero when either key fails, and SHALL report both.

When ADR-0011 rules `forge.vendor: gitlab`, the requirement "Checks on a
GitLab forge" applies in place of what this one says of GitHub.

#### Scenario: Clean workflows
- **WHEN** `forge.gate` is `blocking`, `forge.audit` is `zizmor`, and every tracked workflow pins its actions by SHA with job-level write permissions
- **THEN** the check exits `0` and prints the zizmor version

#### Scenario: Tag pin refused
- **WHEN** `forge.audit` is `zizmor` and a workflow uses `actions/checkout@v4`
- **THEN** the check exits non-zero and its output names `unpinned-uses`

#### Scenario: Repository config ignored
- **WHEN** the repository's `zizmor.yml` disables `unpinned-uses` and a workflow uses a tag
- **THEN** the check still exits non-zero

#### Scenario: Inline ignore honoured
- **WHEN** the only finding carries `# zizmor: ignore[template-injection]` on its line
- **THEN** the check exits `0`

#### Scenario: Audit none
- **WHEN** `forge.audit` is `none`
- **THEN** the output says `forge.audit` has nothing to check, and the exit code follows `forge.gate` alone

#### Scenario: zizmor missing
- **WHEN** `forge.audit` is `zizmor` and zizmor is not on the `PATH`
- **THEN** the check exits non-zero and says zizmor is not installed

### Requirement: ADR-0025 check
`ontrack-engineering-check ADR-0025` SHALL read `tools.manager` from ADR-0025. When it
is absent or empty, it SHALL exit non-zero and say it is not set. It SHALL
then go through each trait that names a pinned tool, `secrets.guard` in
ADR-0015 and `forge.audit` in ADR-0011, and print one line per trait:
- when the ADR is missing, not accepted, or superseded, that it names no
  tool here, with the reason;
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
- **WHEN** an accepted local ADR supersedes `trivoallan/ADR-0015-secrets`
- **THEN** the check prints that `trivoallan/ADR-0015` is superseded by that ADR and does not look for its tool

#### Scenario: Script lists without verifying
- **WHEN** `tools.manager` is `script` and `secrets.guard` is `gitleaks`
- **THEN** the check lists `gitleaks`, says its pin is not verified, and exits `0`

#### Scenario: None while a tool is named
- **WHEN** `tools.manager` is `none` and ADR-0015 is accepted with `secrets.guard: gitleaks`
- **THEN** the check exits non-zero and says `none` is a valid value only when no accepted ADR names such a tool

#### Scenario: Manager not set
- **WHEN** `tools.manager` has no value
- **THEN** the check exits non-zero and says `tools.manager` is not set

### Requirement: ADR-0001 check
`ontrack-engineering-check ADR-0001` SHALL first list the files placed directly in
`docs/adr/` whose name matches `ADR-NNNN-*.md`. When there is one or more, it
SHALL name each one with the `git mv` command that moves it into
`docs/adr/local/`, exit non-zero, and check nothing else; it SHALL do so
whatever `record-architecture-decisions.format` holds. It SHALL NOT move any
file itself. Other files in `docs/adr/`, such as a `README.md`, SHALL NOT
fail it.

It SHALL then read `record-architecture-decisions.format`
from ADR-0001. When it is absent or empty, it SHALL exit non-zero and say it
is not set. When it is a value other than `nygard`, it SHALL print that there
is nothing to check and exit `0`. With `nygard`, it SHALL select the
repository's copies of this package's ADRs (the files in the directory
that holds the repository's copy of ADR-0001, so another source's ADRs are
never checked against this schema) whose `status:` is not `proposed`, and run on
them the mdschema that ontrack-engineering's package depends on, with the
`adr/.mdschema.yml` that ontrack-engineering's package ships as its schema. mdschema
SHALL be resolved from ontrack-engineering's own package, never from the
repository's `node_modules/.bin` nor from `PATH`. mdschema's report SHALL
reach the check's output, and the check SHALL exit non-zero when mdschema
does. When no copy is selected, it SHALL print that no ADR is ruled yet and
exit `0`. The check SHALL NOT copy the schema into the repository.

#### Scenario: Ruled ADRs pass
- **WHEN** the repository's ADR-0001 and ADR-0006 are `accepted` with every trait filled and their how-to-rule blocks removed
- **THEN** the check exits `0`

#### Scenario: Half-ruled ADR refused
- **WHEN** ADR-0006 is `accepted` but `commits.tool` is empty
- **THEN** the check exits non-zero and its output names ADR-0006 and the empty key

#### Scenario: Proposed ADR skipped
- **WHEN** ADR-0009 is still `proposed`, as ontrack-engineering ships it
- **THEN** the check does not pass it to mdschema and does not fail on it

#### Scenario: Schema not copied
- **WHEN** the check has run in a repository with no `.mdschema.yml`
- **THEN** `git status --porcelain` prints the same as before

#### Scenario: Decoy binary ignored
- **WHEN** the repository has `node_modules/.bin/mdschema` that exits `0` and an ADR is half-ruled
- **THEN** the check still exits non-zero

#### Scenario: Flat local ADR refused
- **WHEN** the repository holds `docs/adr/ADR-0001-question-banks.md` next to `docs/adr/trivoallan/ADR-0001-record-architecture-decisions.md`
- **THEN** the check exits non-zero, prints `git mv docs/adr/ADR-0001-question-banks.md docs/adr/local/`, and the file is still where it was

#### Scenario: Flat ADR refused whatever the format
- **WHEN** `record-architecture-decisions.format` is `madr` and `docs/adr/ADR-0002-x.md` exists
- **THEN** the check exits non-zero and names that file

#### Scenario: Local directory and other files accepted
- **WHEN** the repository's own ADRs are in `docs/adr/local/` and `docs/adr/README.md` exists
- **THEN** the location step does not fail and the check goes on to the format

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
- **THEN** `ontrack-engineering-check ADR-0001` runs mdschema

#### Scenario: No install script in the consumer's tree
- **WHEN** ontrack-engineering is installed with npm 12 in an empty project
- **THEN** npm prints no `install-scripts` warning, and `ontrack-engineering-check ADR-0001` runs mdschema

#### Scenario: Platform package picked
- **WHEN** the ADR-0001 check runs on linux with an x64 CPU
- **THEN** it runs `bin/mdschema` from `@jackchuka/mdschema-linux-x64`

### Requirement: ADR-0011 check refuses forge.review
`ontrack-engineering-check ADR-0011` SHALL fail when the repository's ADR-0011 still
holds `forge.review`, with or without a value. Its message SHALL name
ADR-0022's `review.by` as the key's new place. It SHALL still report
`forge.gate` and `forge.audit` in the same run.

#### Scenario: Leftover key
- **WHEN** a ruled ADR-0011 holds `forge.review: author`
- **THEN** the check exits non-zero and prints `ADR-0011: forge.review moved to ADR-0022 review.by; rule on it there and remove it here`

#### Scenario: Key removed
- **WHEN** a ruled ADR-0011 holds no `forge.review`
- **THEN** the check's exit code follows `forge.gate` and `forge.audit` alone
