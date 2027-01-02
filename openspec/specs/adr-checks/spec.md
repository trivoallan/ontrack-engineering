# adr-checks Specification

## Purpose
Defines `ontrack-engineering-check`, the command a ontrack-engineering ADR's `check:` line calls,
so that `ontrack check` can tell a consuming repository when its work departs
from a decision it ruled.

## Requirements

### Requirement: The ontrack-engineering-check command
The package SHALL expose a command `ontrack-engineering-check` that takes one
argument, an ADR number such as `ADR-0006`. It SHALL run from the consuming
repository's root and read that repository's copy of the ADR, the single file
matching `docs/adr/*/<number>-*.md`. When no file or more than one file
matches, or when the package ships no check for that number, it SHALL exit
with a non-zero code and say why on standard error. It MUST NOT create,
modify or delete any file in the repository. Until a later change removes
it, the package SHALL also expose `governance-check` as a second name for the
same command, with the same arguments, output and exit code, so that a
`check:` line imported before the rename still runs. The other requirements
of this capability that name `governance-check` hold for both names.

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

#### Scenario: Old name still runs
- **WHEN** a repository's imported ADR-0009 holds `check: npx --no-install governance-check ADR-0009` and `ontrack check` runs it
- **THEN** the ADR-0009 check runs and exits as `ontrack-engineering-check ADR-0009` would

### Requirement: ADR-0006 check with commitlint
When ADR-0006's `commits.tool` is `commitlint`, `governance-check ADR-0006`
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
When ADR-0006's `commits.tool` is `hook` or `none`, `governance-check ADR-0006`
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
rows for it, `governance-check <number>` SHALL run the wiring check on the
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

### Requirement: Wiring check is presence only
A wiring row SHALL only require that something be present. No row SHALL
require a file to be absent. When a trait's value has no row (`none`,
`manual`, a URL where a path is expected, or a value ontrack-engineering did not
foresee), the check SHALL print `<number>: <trait> is <value>, nothing to
check` for that trait and SHALL NOT fail on it. When a trait the table names
is absent or empty in the ADR, the check SHALL exit non-zero and say that the
trait is not set.

#### Scenario: Value none
- **WHEN** ADR-0018 has `dependencies.updater: none` and the repository tracks `.github/dependabot.yml`
- **THEN** the output says `ADR-0018: dependencies.updater is none, nothing to check` and that trait does not fail

#### Scenario: Unforeseen value
- **WHEN** ADR-0018 has `dependencies.updater: foo`
- **THEN** the output says `ADR-0018: dependencies.updater is foo, nothing to check` and that trait does not fail

#### Scenario: Trait not set
- **WHEN** ADR-0018 has `updater:` with no value
- **THEN** the check exits non-zero and standard error says `dependencies.updater` is not set

### Requirement: Wiring rows
ontrack-engineering SHALL ship these rows. Workflows are the tracked files matching
`.github/workflows/*.yml` or `.github/workflows/*.yaml`.

| ADR | Trait = value | Kind | What must be tracked |
| --- | --- | --- | --- |
| ADR-0008 | `docs.tool = starlight` | contains | a `package.json`, in any folder, holds `@astrojs/starlight` |
| ADR-0008 | `docs.tool = docusaurus` | exists | `docusaurus.config.js`, `.mjs` or `.ts`, in any folder |
| ADR-0008 | `docs.tool = mkdocs` | exists | `mkdocs.yml`, in any folder |
| ADR-0008 | `docs.root = <path>` | path | a file under that path |
| ADR-0010 | `architecture.document = arc42` | exists | for each of `01` to `12`, a file `docs/architecture/arc42/<NN>-*.md` or `docs/architecture/arc42/<NN>-*.mdx` |
| ADR-0010 | `architecture.model = likec4` | exists | a file ending in `.c4` or `.likec4` |
| ADR-0011 | `forge.gate = blocking` or `informative` | exists | a workflow |
| ADR-0012 | `delivery.release_tool = release-please` | contains | a workflow holds `googleapis/release-please-action` |
| ADR-0012 | `delivery.target = container` | exists | a file named `Dockerfile` or `Containerfile` |
| ADR-0012 | `deployment.manifests = <relative path>` | path | a file under that path |
| ADR-0018 | `dependencies.updater = dependabot` | exists | `.github/dependabot.yml` or `.github/dependabot.yaml` |
| ADR-0018 | `dependencies.updater = renovate` | exists | `renovate.json`, `renovate.jsonc`, `renovate.json5`, `.github/renovate.json`, `.github/renovate.jsonc`, `.github/renovate.json5`, `.gitlab/renovate.json`, `.gitlab/renovate.jsonc`, `.gitlab/renovate.json5`, `.renovaterc`, `.renovaterc.json`, `.renovaterc.jsonc` or `.renovaterc.json5` |
| ADR-0018 | `dependencies.automerge = patch` or `minor`, when `dependencies.updater` is `dependabot` | contains | a workflow holds `dependabot/fetch-metadata` |
| ADR-0021 | `supply_chain.build_level = 1`, `2` or `3` | contains | a workflow holds `actions/attest-build-provenance`, `--provenance` or `pypa/gh-action-pypi-publish` |
| ADR-0024 | `code_scanning.tool = codeql` | contains | a workflow holds `github/codeql-action/analyze` |
| ADR-0024 | `code_scanning.tool = <any other value but none>` | contains all | one workflow holds the value, and `github/codeql-action/upload-sarif` or `actions/upload-artifact` (ADR-0024 rule 2: the SARIF goes to code scanning, or stays a job artifact where the plan does not allow the upload) |
| ADR-0027 | `infrastructure.source = <relative path>` | path | a file under that path |
| ADR-0027 | `infrastructure.tool = terraform` or `opentofu` | exists | a file named `.terraform.lock.hcl`, in any folder |
| ADR-0028 | `writing.glossary = <relative path>` | exists | that file |

The arc42 row looks under `docs/architecture/arc42/` whatever ADR-0008's
`docs.root` says: the architecture document does not move with the user
documentation. A
`deployment.manifests` value holding `://` is a URL and has no row. The
ADR-0011 rules are read by the requirement "ADR-0011 gate check". With `dependencies.updater: renovate`, `dependencies.automerge` has
no row. A `contains all` row passes only when a single file holds, for each
of its lists, one of that list's strings. `code_scanning.fail_on` has no row: with `codeql`, the requirement
"ADR-0024 code scanning ruleset" reads the ruleset; the workflow's flags
are not read. `infrastructure.state`
and `infrastructure.apply` have no row: the backend and whoever applies are
outside the repository's tracked files. `writing.glossary: none` and
`writing.loanwords` have no row: the first names no file, the second rules
what an agent writes, which no tracked file shows.

When ADR-0011 rules `forge.vendor: gitlab`, the requirement "Checks on a
GitLab forge" applies in place of what this one says of GitHub.

#### Scenario: arc42 under another root
- **WHEN** ADR-0008 has `docs.root: site/` and ADR-0010 has `architecture.document: arc42`
- **THEN** the ADR-0010 check looks for the twelve files under `docs/architecture/arc42/`, not `site/architecture/arc42/`

#### Scenario: Gate outside CI
- **WHEN** ADR-0011 has `forge.gate: blocking`, the repository tracks `.github/workflows/ci.yml`, and the check runs outside GitHub Actions
- **THEN** the check exits `0` and prints `ADR-0011: ruleset not read outside GitHub Actions`

#### Scenario: Manifests elsewhere
- **WHEN** ADR-0012 has `deployment.manifests: https://github.com/acme/deploy`
- **THEN** the output says `deployment.manifests` has nothing to check

#### Scenario: Provenance step present
- **WHEN** ADR-0021 has `supply_chain.build_level: 2` and a workflow runs `npm publish --provenance`
- **THEN** the check exits `0`

#### Scenario: Several traits in one ADR
- **WHEN** ADR-0012 has `delivery.release_tool: release-please` with no workflow holding it, and `delivery.target: none`
- **THEN** the check exits non-zero, and its output fails `delivery.release_tool` and says `delivery.target` has nothing to check

#### Scenario: arc42 sections in mdx
- **WHEN** ADR-0010 has `architecture.document: arc42` and the repository tracks the twelve sections under `docs/architecture/arc42/`, three of them as `.mdx`
- **THEN** the ADR-0010 check exits `0`

#### Scenario: Starlight site in a subfolder
- **WHEN** ADR-0008 has `docs.tool: starlight` and only `site/package.json` names `@astrojs/starlight`
- **THEN** the `docs.tool` row passes and names `site/package.json`

#### Scenario: CodeQL in advanced setup
- **WHEN** ADR-0024 has `code_scanning.tool: codeql` and a workflow uses `github/codeql-action/analyze@<sha>`
- **THEN** the check exits `0` and names that workflow

#### Scenario: CodeQL in default setup only
- **WHEN** ADR-0024 has `code_scanning.tool: codeql` and no workflow holds `github/codeql-action/analyze`
- **THEN** the check exits non-zero, even if default setup is on in the repository's settings

#### Scenario: Another tool uploads SARIF
- **WHEN** ADR-0024 has `code_scanning.tool: semgrep` and one workflow runs `semgrep ci --sarif` and `github/codeql-action/upload-sarif`
- **THEN** the check exits `0` and names that workflow

#### Scenario: Private repository keeps the SARIF
- **WHEN** ADR-0024 has `code_scanning.tool: semgrep` and one workflow runs `semgrep ci --sarif` and keeps the file with `actions/upload-artifact`
- **THEN** the check exits `0`

#### Scenario: Grype's upload does not count
- **WHEN** ADR-0024 has `code_scanning.tool: semgrep`, the only `upload-sarif` is in a workflow running Grype, and semgrep runs in another workflow
- **THEN** the check exits non-zero

#### Scenario: Provider lock file tracked
- **WHEN** ADR-0027 has `infrastructure.tool: opentofu` and the repository tracks `infrastructure/terraform/.terraform.lock.hcl`
- **THEN** the `infrastructure.tool` row passes and names that file

#### Scenario: Another provisioning tool
- **WHEN** ADR-0027 has `infrastructure.tool: pulumi`
- **THEN** the output says `infrastructure.tool` has nothing to check

#### Scenario: Glossary tracked
- **WHEN** ADR-0028 has `writing.glossary: docs/glossary.md` and the repository tracks that file
- **THEN** the `writing.glossary` row passes and names it

#### Scenario: Renovate configured under .gitlab
- **WHEN** ADR-0018 has `dependencies.updater: renovate` and `.gitlab/renovate.json` is the only Renovate file tracked
- **THEN** the `dependencies.updater` row passes and names that file

#### Scenario: No Renovate configuration
- **WHEN** ADR-0018 has `dependencies.updater: renovate` and no Renovate file is tracked
- **THEN** the check exits non-zero and names the accepted paths

### Requirement: Repository tools
A check that runs a tool other than commitlint SHALL look the tool up by its
kind.
- A **pinned tool** is a tool a trait names that sits outside the package
  manager: the value of `secrets.guard` (ADR-0015) and of `forge.audit`
  (ADR-0011), today `gitleaks` and `zizmor`. The check SHALL NOT look for a
  pinned tool in `node_modules/.bin`. When the repository's ADR-0025 is
  accepted, not superseded, and rules `tools.manager: mise`, the check SHALL
  run the binary that `mise which <tool>` prints, run from the repository's
  root, and SHALL NOT fall back to `PATH`; when mise is not installed or
  does not find the tool, the check SHALL exit non-zero, naming the tool,
  the trait that asks for it, and `mise install --locked`. Otherwise the
  check SHALL look for the tool on `PATH`.
- Any other tool (openspec, an npm package) SHALL be looked for in the
  repository's `node_modules/.bin` first, then on `PATH`.

When the tool is found nowhere, the check SHALL exit non-zero and standard
error SHALL name the tool and the trait that asks for it. The tool's own
report SHALL reach the check's output, and the check SHALL fail when the
tool exits non-zero.

#### Scenario: npm bin does not stand in for a pinned tool
- **WHEN** `secrets.guard` is `gitleaks`, no ADR-0025 is ruled, the repository has `node_modules/.bin/gitleaks`, and another `gitleaks` is on `PATH`
- **THEN** the check runs the `gitleaks` on `PATH`, never the one in `node_modules/.bin`

#### Scenario: Pinned tool resolved by mise
- **WHEN** ADR-0025 is accepted with `tools.manager: mise`, `secrets.guard` is `gitleaks`, `mise which gitleaks` prints a path, and another `gitleaks` is on `PATH`
- **THEN** the check runs the binary at the path mise printed

#### Scenario: Pinned tool missing from mise
- **WHEN** ADR-0025 is accepted with `tools.manager: mise`, `forge.audit` is `zizmor`, `mise which zizmor` fails, and `zizmor` is on `PATH`
- **THEN** the check exits non-zero, names `zizmor`, `forge.audit` and `mise install --locked`, and does not run the `zizmor` on `PATH`

#### Scenario: Manager not ruled
- **WHEN** ADR-0025 is `proposed`, or superseded, and `secrets.guard` is `gitleaks`
- **THEN** the check looks for `gitleaks` on `PATH`

#### Scenario: Tool installed in the repository
- **WHEN** `changes.framework` is `openspec` and the repository has `node_modules/.bin/openspec`
- **THEN** the check runs that binary

#### Scenario: Tool missing
- **WHEN** `secrets.guard` is `gitleaks`, no ADR-0025 is ruled, and no `gitleaks` is on `PATH`
- **THEN** the check exits non-zero and standard error says `gitleaks` is not installed

### Requirement: ADR-0009 check
`governance-check ADR-0009` SHALL check one branch name. The name SHALL be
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

### Requirement: ADR-0018 auto-merge setting
With ADR-0018 `dependencies.updater: dependabot` and `dependencies.automerge`
`patch` or `minor`, on GitHub, `ontrack-engineering-check ADR-0018` SHALL,
after its wiring rows, read `autoMergeAllowed` of `GITHUB_REPOSITORY`
through `gh api graphql` in GitHub Actions, and SHALL fail when it is
`false`, saying "Allow auto-merge" is off. When `gh` is missing or fails,
`GITHUB_REPOSITORY` is not set, or the field is not returned, it SHALL fail
and say "Allow auto-merge" cannot be read. Outside GitHub Actions it SHALL
print `ADR-0018: "Allow auto-merge" not read outside GitHub Actions` and
SHALL NOT fail. With `renovate`, with `none`, or with ADR-0011
`forge.vendor: gitlab`, it SHALL NOT read the setting.

#### Scenario: Auto-merge off
- **WHEN** ADR-0018 rules `dependabot` and `patch`, and in GitHub Actions the repository has `autoMergeAllowed: false`
- **THEN** the check exits non-zero and says "Allow auto-merge" is off

#### Scenario: Auto-merge on
- **WHEN** ADR-0018 rules `dependabot` and `minor`, the wiring rows pass, and `autoMergeAllowed` is `true`
- **THEN** the check exits `0`

#### Scenario: Not read locally
- **WHEN** the check runs outside GitHub Actions
- **THEN** it prints that "Allow auto-merge" is not read and does not call `gh`

#### Scenario: Renovate
- **WHEN** ADR-0018 rules `renovate` and `patch`
- **THEN** the setting is not read

### Requirement: ADR-0024 code scanning ruleset
With ADR-0024 `code_scanning.tool: codeql` and `code_scanning.fail_on`
`critical`, `high`, `medium` or `low`, on GitHub, `ontrack-engineering-check
ADR-0024` SHALL, after its wiring rows, read in GitHub Actions the rules that
apply to the default branch, as the ADR-0022 check does. It SHALL fail when
no `code_scanning` rule names the tool `CodeQL`, and when the strictest
`security_alerts_threshold` among those that do is not the one `fail_on`
maps to: `critical`, `high_or_higher`, `medium_or_higher`, `all`. Outside
GitHub Actions it SHALL print `ADR-0024: ruleset not read outside GitHub
Actions` and SHALL NOT fail. With another tool, with `fail_on: none`, or
with ADR-0011 `forge.vendor: gitlab`, it SHALL NOT read the rules.

#### Scenario: Threshold matches
- **WHEN** `fail_on` is `high` and a ruleset requires CodeQL results at `high_or_higher`
- **THEN** the check exits `0`

#### Scenario: No rule for CodeQL
- **WHEN** `fail_on` is `high` and no `code_scanning` rule names `CodeQL`
- **THEN** the check exits non-zero and says no ruleset requires code scanning results from CodeQL

#### Scenario: Threshold too loose
- **WHEN** `fail_on` is `medium` and the only CodeQL rule blocks at `critical`
- **THEN** the check exits non-zero and names `critical` and `medium_or_higher`

### Requirement: ADR-0015 check
When `secrets.guard` is `gitleaks` or `betterleaks`, `governance-check ADR-0015`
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
When `changes.framework` is `openspec`, `governance-check ADR-0016` SHALL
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

### Requirement: Shipped as JavaScript
The package SHALL ship `ontrack-engineering-check` as JavaScript that Node
22.18 or later runs from `node_modules` with no type stripping, loader or
build in the consuming repository. The installed package SHALL hold that
compiled script and no TypeScript source. It SHALL work installed from the
npm registry and installed from a git tag of the repository, with the same
behaviour as every other requirement of this capability.

#### Scenario: Installed from the npm registry
- **WHEN** the package as `npm pack` builds it is installed in a repository holding a ruled ADR-0006, and `npx --no-install ontrack-engineering-check ADR-0006` runs there
- **THEN** the check runs and reports on ADR-0006, and no `.ts` file is in the installed package

#### Scenario: Both names installed
- **WHEN** the package as `npm pack` builds it is installed
- **THEN** `node_modules/.bin/` holds `ontrack-engineering-check` and `governance-check`, both running the same script

#### Scenario: Installed from a git tag
- **WHEN** the package is installed with `npm i -D trivoallan@git+https://github.com/trivoallan/ontrack-engineering.git#<tag>` and `npx --no-install ontrack-engineering-check ADR-0006` runs
- **THEN** the check runs and reports on ADR-0006

### Requirement: Declared validation of arguments and traits
`governance-check` SHALL validate its command-line arguments, and the traits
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
- **WHEN** `governance-check ADR-0006 --from` runs
- **THEN** it exits non-zero and standard error names `--from`

#### Scenario: Unknown option
- **WHEN** `governance-check ADR-0006 --form develop` runs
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
`governance-check ADR-0022` SHALL read `review.by` and `review.approvals`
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
`governance-check ADR-0023` SHALL read `license.spdx` from ADR-0023.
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
`governance-check ADR-0011` SHALL evaluate `forge.gate` as its wiring row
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

### Requirement: Namespace in references to another ADR
When a check's message names an ADR of this package other than the one it
checks, it SHALL name it `<namespace>/<number>`, the namespace being the
alias the package is installed under. When the namespace is not known (the
check runs outside `node_modules`), it SHALL name it `<number>`.

#### Scenario: Installed under an alias
- **WHEN** ontrack-engineering is installed as `node_modules/trivoallan` and the ADR-0009 check refuses a `dependabot/` branch because ADR-0018 is missing
- **THEN** its message names `trivoallan/ADR-0018`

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

### Requirement: ADR-0001 check
`governance-check ADR-0001` SHALL first list the files placed directly in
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

### Requirement: ADR-0011 check refuses forge.review
`governance-check ADR-0011` SHALL fail when the repository's ADR-0011 still
holds `forge.review`, with or without a value. Its message SHALL name
ADR-0022's `review.by` as the key's new place. It SHALL still report
`forge.gate` and `forge.audit` in the same run.

#### Scenario: Leftover key
- **WHEN** a ruled ADR-0011 holds `forge.review: author`
- **THEN** the check exits non-zero and prints `ADR-0011: forge.review moved to ADR-0022 review.by; rule on it there and remove it here`

#### Scenario: Key removed
- **WHEN** a ruled ADR-0011 holds no `forge.review`
- **THEN** the check's exit code follows `forge.gate` and `forge.audit` alone

### Requirement: ADR-0008 check reads the channels
`ontrack-engineering-check ADR-0008` SHALL keep its `docs.tool` and `docs.root`
rows, and SHALL also read `docs.channels`. One run SHALL report every key
at fault.
- When `docs.tool` is `none` and `docs.channels` is absent, it SHALL print `ADR-0008: docs.tool is none, no channels to check`.
- When `docs.tool` is `none` and `docs.channels` is present, it SHALL fail and say to remove `docs.channels`.
- When `docs.tool` is not `none` and `docs.channels` is absent or an empty list, it SHALL fail and say that `docs.channels` is not set.
- When `docs.channels` is not a list, holds a value other than `release` or `main`, or holds a value twice, it SHALL fail and name the value.

When the channels are valid and `docs.tool` is not `none`, it SHALL look
for the tracked workflows that hold `actions/deploy-pages`:
- When there is none, it SHALL print that no workflow deploys GitHub Pages, so the triggers are not checked, and SHALL NOT fail.
- Otherwise it SHALL pass when one of those workflows has every trigger the channels need, and name it. With `release`, that is a push of tags. With `main`, it is a push to the default branch.
- When none of those workflows has them, it SHALL fail and name the missing trigger.

The default branch SHALL be the branch `origin/HEAD` points to, or `main`
when `origin/HEAD` is not set. A `push` trigger with neither a `branches`
nor a `tags` filter SHALL count for both channels. As on GitHub, a `push`
filtered by `tags` alone SHALL NOT count as a push to the default branch,
and one filtered by `branches` alone SHALL NOT count as a push of tags.
The check SHALL read the files only, and SHALL NOT call the network.

#### Scenario: Unfiltered push
- **WHEN** ADR-0008 has `docs.channels: [release, main]` and the workflow holding `actions/deploy-pages` runs `on: push`
- **THEN** the `docs.channels` line passes

#### Scenario: ontrack today
- **WHEN** ADR-0008 has `docs.tool: starlight` and `docs.channels: [release, main]`, and the only workflow holding `actions/deploy-pages` runs on `push: branches: [main]` and `pull_request`
- **THEN** the check exits non-zero and says the workflow is not triggered by a push of tags

#### Scenario: Both triggers
- **WHEN** ADR-0008 has `docs.channels: [release, main]`, and the workflow holding `actions/deploy-pages` runs on `push` with `branches: [main]` and `tags: ['v*']`
- **THEN** the `docs.channels` line passes and names that workflow

#### Scenario: Main only
- **WHEN** ADR-0008 has `docs.channels: [main]` and the workflow holding `actions/deploy-pages` runs on `push: branches: [main]`
- **THEN** the `docs.channels` line passes

#### Scenario: Another host deploys the site
- **WHEN** ADR-0008 has `docs.tool: starlight` and `docs.channels: [release, main]`, and no tracked workflow holds `actions/deploy-pages`
- **THEN** the output says no workflow deploys GitHub Pages and the triggers are not checked, and that line does not fail

#### Scenario: Channels without a site
- **WHEN** ADR-0008 has `docs.tool: none` and `docs.channels: [main]`
- **THEN** the check exits non-zero and says to remove `docs.channels`

#### Scenario: Site without channels
- **WHEN** ADR-0008 has `docs.tool: starlight` and no `docs.channels`
- **THEN** the check exits non-zero and says `docs.channels` is not set

#### Scenario: Unknown channel
- **WHEN** ADR-0008 has `docs.channels: [release, beta]`
- **THEN** the check exits non-zero and names `beta`

#### Scenario: Default branch not main
- **WHEN** `origin/HEAD` points to `trunk`, ADR-0008 has `docs.channels: [main]`, and the workflow holding `actions/deploy-pages` runs on `push: branches: [trunk]`
- **THEN** the `docs.channels` line passes

### Requirement: ADR-0017 check
`ontrack-engineering-check ADR-0017` SHALL read `agent.hosts` from ADR-0017, a list
whose values are `claude-code`, `opencode` and `copilot`.
- When ADR-0017 holds the revision 1 key `agent.host`, whatever its value, the check SHALL exit non-zero. Its message SHALL say that `agent.host` became `agent.hosts`, a list, in revision 2, and SHALL show the list to write: `[<value>]` for `claude-code`, `[]` for `none` or an empty value.
- When `agent.hosts` is absent, the check SHALL exit non-zero and say it is not set.
- When `agent.hosts` is not a list, or holds a value other than `claude-code`, `opencode` or `copilot`, the check SHALL exit non-zero and name the value.
- When `agent.hosts` is `[]`, the check SHALL print `ADR-0017: agent.hosts is empty, nothing to check` and exit `0`.
- For `claude-code` and for `copilot`, a tracked `.claude/settings.json` SHALL be required.
- For `opencode`, a tracked `opencode.json` or `.opencode/opencode.json` SHALL be required.
- The check SHALL report every host in one run, and SHALL exit `0` only when every declared host's file is tracked.

The check SHALL NOT read the files it requires. A plugin entry without a pin
passes it, and review catches it.

#### Scenario: Both hosts wired
- **WHEN** ADR-0017 has `agent.hosts: [claude-code, opencode]` and the repository tracks `.claude/settings.json` and `opencode.json`
- **THEN** the check exits `0` and names both files

#### Scenario: One host's file missing
- **WHEN** ADR-0017 has `agent.hosts: [claude-code, opencode]` and the repository tracks `.claude/settings.json` only
- **THEN** the check exits non-zero, names `opencode.json` and `.opencode/opencode.json` for `opencode`, and names `.claude/settings.json` as found for `claude-code`

#### Scenario: Revision 1 key
- **WHEN** ADR-0017 has `agent.host: claude-code` and no `agent.hosts`
- **THEN** the check exits non-zero and standard error says `agent.host` became `agent.hosts` in revision 2, and to write `agent.hosts: [claude-code]`

#### Scenario: Revision 1 none
- **WHEN** ADR-0017 has `agent.host: none`
- **THEN** the check exits non-zero and its message says to write `agent.hosts: []`

#### Scenario: No host
- **WHEN** ADR-0017 has `agent.hosts: []`
- **THEN** the check prints that `agent.hosts` is empty, nothing to check, and exits `0`

#### Scenario: Unknown host
- **WHEN** ADR-0017 has `agent.hosts: [cursor]`
- **THEN** the check exits non-zero and says `agent.hosts` has an unknown value: `cursor`

#### Scenario: Untracked opencode config
- **WHEN** ADR-0017 has `agent.hosts: [opencode]` and `opencode.json` exists but is not tracked
- **THEN** the check exits non-zero

### Requirement: ADR-0011 integration check
`ontrack-engineering-check ADR-0011` SHALL read `forge.integration` after
`forge.gate` and `forge.audit`, and SHALL report all three before it
exits. It SHALL exit non-zero when any of them fails.
- When `forge.integration` is absent or empty, it SHALL fail and say the key is not set.
- When it is `queue` or `up-to-date` and `forge.gate` is not `blocking`, it SHALL fail and say the value requires `forge.gate: blocking`.
- With `queue`, it SHALL fail when no tracked workflow under `.github/workflows/` runs on `merge_group`. It SHALL also fail when a tracked workflow that uses `github/codeql-action/upload-sarif` or `github/codeql-action/analyze` does not run on `merge_group`, and name that workflow.
- With `none`, it SHALL fail when no tracked workflow runs on `push` to the default branch, or on `push` with no branch filter. With `forge.gate: none`, there is no pipeline, and it SHALL print that there is nothing to check.
- With `up-to-date`, nothing in the repository is checked outside the ruleset.

Inside GitHub Actions, it SHALL read the default branch's rules through
`gh api`, in the same way the ADR-0022 check does:
- with `queue`, it SHALL fail when no `merge_queue` rule applies, when its `merge_method` does not match ADR-0009's `branching.merge` as ADR-0011 maps it, or when its `grouping_strategy` is not `ALLGREEN`. It SHALL also fail when a required status check is the name of a job, or of a job's `name:`, in a tracked workflow that does not run on `merge_group`, and name both;
- with `up-to-date`, it SHALL fail when no `required_status_checks` rule applies, or when none of them is strict;
- with `none`, it SHALL read no rule.

When ADR-0009 is not accepted, or does not rule `branching.merge`, the
check SHALL say that it did not compare the merge method, and SHALL NOT
fail on it. Outside GitHub Actions, it SHALL print
`ADR-0011: ruleset not read outside GitHub Actions`. When `gh` fails or returns rules
that are not JSON, it SHALL fail and say why.

When ADR-0011 rules `forge.vendor: gitlab`, the requirement "Checks on a
GitLab forge" applies in place of what this one says of GitHub.

#### Scenario: Key not set
- **WHEN** `forge.integration` is empty in an accepted ADR-0011
- **THEN** the check exits non-zero and says `forge.integration` is not set, and still reports `forge.gate` and `forge.audit`

#### Scenario: Queue without a gate
- **WHEN** `forge.gate` is `informative` and `forge.integration` is `queue`
- **THEN** the check exits non-zero and says `queue` requires `forge.gate: blocking`

#### Scenario: Queue with no merge_group workflow
- **WHEN** `forge.integration` is `queue` and no tracked workflow lists `merge_group` under `on:`
- **THEN** the check exits non-zero and says a queue would wait for checks that never run

#### Scenario: CodeQL left out of the queue
- **WHEN** `forge.integration` is `queue` and `codeql.yml` runs `github/codeql-action/analyze` on `pull_request` only
- **THEN** the check exits non-zero and names `codeql.yml`

#### Scenario: None with a push workflow
- **WHEN** `forge.integration` is `none` and a tracked workflow runs on `push` to `main`, the default branch
- **THEN** the check passes `forge.integration`

#### Scenario: None without a push workflow
- **WHEN** `forge.integration` is `none` and every tracked workflow runs on `pull_request` only
- **THEN** the check exits non-zero and says a broken default branch would go unseen

#### Scenario: None with no pipeline
- **WHEN** `forge.gate` is `none` and `forge.integration` is `none`
- **THEN** the check says there is no pipeline and nothing to check for `forge.integration`

#### Scenario: Queue ruleset complete in CI
- **WHEN** the check runs in GitHub Actions with `forge.integration: queue` and `branching.merge: squash`, and the rules hold a `merge_queue` rule with `SQUASH` and `ALLGREEN`, and every workflow that reports a required check runs on `merge_group`
- **THEN** the check passes `forge.integration`

#### Scenario: Queue merges another way in CI
- **WHEN** the check runs in GitHub Actions with `branching.merge: squash` and the `merge_queue` rule's `merge_method` is `MERGE`
- **THEN** the check exits non-zero and names both values

#### Scenario: HEADGREEN refused in CI
- **WHEN** the check runs in GitHub Actions and the `merge_queue` rule's `grouping_strategy` is `HEADGREEN`
- **THEN** the check exits non-zero and says a failing pull request could land

#### Scenario: Required check without merge_group in CI
- **WHEN** the check runs in GitHub Actions with `queue`, the rules require the `test` check, and the workflow holding job `test` runs on `pull_request` only
- **THEN** the check exits non-zero and names `test` and that workflow

#### Scenario: Up-to-date not strict in CI
- **WHEN** the check runs in GitHub Actions with `forge.integration: up-to-date` and the `required_status_checks` rule has `strict_required_status_checks_policy: false`
- **THEN** the check exits non-zero and says the branch need not be up to date

#### Scenario: Outside CI
- **WHEN** the check runs outside GitHub Actions with `forge.integration: up-to-date`
- **THEN** it prints `ADR-0011: ruleset not read outside GitHub Actions` and passes `forge.integration`

### Requirement: ADR-0027 check
`ontrack-engineering-check ADR-0027` SHALL apply its `infrastructure.source`
and `infrastructure.tool` rows, and SHALL also refuse a tracked state file.
One run SHALL report every fault.
- When `infrastructure.source` holds `://`, it SHALL fail and say that the value is a relative path, and that infrastructure declared in another repository is ruled there.
- When a tracked file, in any folder, is named `*.tfstate` or `*.tfstate.backup`, it SHALL fail, name each such file, and say that the state does not enter the repository (ADR-0027 rule 1) and that a state file already pushed holds secrets to revoke (ADR-0015).
- When no such file is tracked, it SHALL print that no state file is tracked.

The refusal SHALL apply whatever the four keys hold. It SHALL look at
tracked files only, and SHALL NOT read a file's content. The check MUST NOT
create, modify or delete any file in the repository.

#### Scenario: Ruled and wired
- **WHEN** ADR-0027 has `tool: terraform` and `source: infrastructure/terraform`, and the repository tracks `infrastructure/terraform/main.tf` and `infrastructure/terraform/.terraform.lock.hcl` and no state file
- **THEN** the check exits `0`, names a file for each of the two keys, and says no state file is tracked

#### Scenario: State file tracked
- **WHEN** the repository tracks `infrastructure/terraform/terraform.tfstate`
- **THEN** the check exits non-zero and names that file

#### Scenario: State backup tracked with another tool
- **WHEN** ADR-0027 has `infrastructure.tool: pulumi` and the repository tracks `old/terraform.tfstate.backup`
- **THEN** the check exits non-zero and names that file

#### Scenario: State file ignored and untracked
- **WHEN** `terraform.tfstate` exists in the working tree but is not tracked
- **THEN** the check does not fail on it

#### Scenario: Source is a URL
- **WHEN** ADR-0027 has `infrastructure.source: https://github.com/acme/infra`
- **THEN** the check exits non-zero and says the value is a relative path

#### Scenario: Several faults in one run
- **WHEN** `infrastructure.source` names a folder with no tracked file and a state file is tracked elsewhere
- **THEN** the check exits non-zero and its output holds both faults

### Requirement: Checks on a GitLab forge
The checks SHALL read `forge.vendor` from the repository's ADR-0011, in a
copy read as a ruling. An absent key, or no such copy, SHALL read as
`github`. When the key is present and is neither `github` nor `gitlab`,
the ADR-0011 check SHALL fail and name both values.

With `gitlab`:
- ADR-0011 `forge.gate: blocking` or `informative` SHALL require a tracked `.gitlab-ci.yml` at the root. With `blocking`, the check SHALL read "Pipelines must succeed" as the requirement "ADR-0011 gate check" says;
- ADR-0011 `forge.audit: zizmor` SHALL fail and say zizmor reads GitHub Actions workflows only;
- ADR-0011 `forge.integration: queue` SHALL fail and say merge trains are not in Community Edition;
- ADR-0011 `forge.integration: up-to-date` or `none` SHALL print that the merge settings and triggers are not read on GitLab, `up-to-date` still requiring `forge.gate: blocking`;
- the ADR-0022 deny part SHALL require `glab mr approve` and, with `maintainer`, `glab mr merge` and its alias `glab mr accept`, in place of the `gh` commands;
- the ADR-0022 ruleset part SHALL print that protected branches are not read on GitLab, and SHALL NOT call `gh`;
- a row that reads only files under `.github/` (ADR-0012, ADR-0018, ADR-0021, ADR-0024) SHALL print `<number>: <trait> is <value>, not measured on GitLab, not checked`, and SHALL NOT fail.

No line printed with `gitlab` SHALL say that a forge setting was found,
except the settings read through the GitLab API with `GITLAB_TOKEN` (ADR-0009's
merge settings, ADR-0011's "Pipelines must succeed", ADR-0014's labels).

#### Scenario: Vendor absent
- **WHEN** an accepted ADR-0011 has no `forge.vendor`
- **THEN** every check behaves as with `github`

#### Scenario: Unknown vendor
- **WHEN** ADR-0011 holds `forge.vendor: gitea`
- **THEN** the ADR-0011 check exits non-zero and names `github` and `gitlab`

#### Scenario: Gate on GitLab
- **WHEN** `forge.vendor` is `gitlab`, `forge.gate` is `blocking` and `.gitlab-ci.yml` is tracked
- **THEN** the gate passes and, outside GitLab CI, the output says the merge checks are not read

#### Scenario: No pipeline file on GitLab
- **WHEN** `forge.vendor` is `gitlab`, `forge.gate` is `blocking` and no `.gitlab-ci.yml` is tracked
- **THEN** the ADR-0011 check exits non-zero and names `.gitlab-ci.yml`

#### Scenario: Queue on GitLab
- **WHEN** `forge.vendor` is `gitlab` and `forge.integration` is `queue`
- **THEN** the ADR-0011 check exits non-zero

#### Scenario: zizmor on GitLab
- **WHEN** `forge.vendor` is `gitlab` and `forge.audit` is `zizmor`
- **THEN** the ADR-0011 check exits non-zero and does not run zizmor

#### Scenario: gh denies do not count on GitLab
- **WHEN** `forge.vendor` is `gitlab`, `review.by` is `maintainer`, and the settings deny only `gh pr review` and `gh pr merge`
- **THEN** the ADR-0022 check exits non-zero and names `glab mr approve`, `glab mr merge` and `glab mr accept`

#### Scenario: Alias left open
- **WHEN** `forge.vendor` is `gitlab`, `review.by` is `maintainer`, and the settings deny `glab mr approve` and `glab mr merge` only
- **THEN** the ADR-0022 check exits non-zero and names `glab mr accept`

#### Scenario: Unmeasured row
- **WHEN** `forge.vendor` is `gitlab` and ADR-0024 rules `code_scanning.tool: semgrep`
- **THEN** the output says `not measured on GitLab, not checked` and the check exits `0`

#### Scenario: Row that holds on any forge
- **WHEN** `forge.vendor` is `gitlab`, ADR-0018 rules `dependencies.updater: renovate` and no Renovate file is tracked
- **THEN** the ADR-0018 check exits non-zero

#### Scenario: ADR-0011 rejected
- **WHEN** ADR-0011 is `rejected`
- **THEN** the checks read the vendor as `github`, and in GitLab CI the ADR-0022 check prints `ruleset not read outside GitHub Actions`

### Requirement: ADR-0028 check
`ontrack-engineering-check ADR-0028` SHALL apply its `writing.glossary`
row and, unless the value is `none`, SHALL also verify the Vale wiring. One
run SHALL report every fault.
- It SHALL read the glossary and fail, naming the line, when the file holds no table; when the table has no language column, has a plain `avoid` column, or has an `avoid <language>` column with no `<language>` column; when a form listed under `avoid <language>` is also a value of the `<language>` column in any row, or is listed twice under the same `avoid <language>`; or when a row lists forms under `avoid <language>` and leaves its `<language>` cell empty.
- It SHALL compute the files the generator writes from that glossary and fail when one of them is not tracked or differs from it, saying to run `ontrack-engineering-glossary`, and when a file is tracked under a `.vale/styles/Glossary*/` directory that the generator would not write, saying to delete it.
- It SHALL fail when `.vale.ini` is not tracked or does not name the style of the documentation language: the `Glossary<Language>` style of ADR-0002's `localization.language.documentation`, or of `localization.language.default` when that key is empty, read as another ADR's ruling. When ADR-0002's ruling does not count, it SHALL say so and require `.vale.ini` to name at least one `Glossary<Language>` style the generator writes. It SHALL fail when the documentation language has no column in the glossary. When the generator writes no file for the documentation language's style, it SHALL say that language has nothing to check and not require `.vale.ini` to name that style; when it writes no file at all, it SHALL not require `.vale.ini` to name any.
- It SHALL fail when no workflow uses `vale-cli/vale-action` or `errata-ai/vale-action` with `fail_on_error: true` (the action passes on errors by default) or runs `vale` itself, directly or through a task: a step `mise run <task>` whose task in the tracked `mise.toml` has a `run` command starting with `vale`, or `npm|pnpm|yarn run <task>` whose `package.json` script starts with `vale`. When ADR-0011 rules `forge.vendor: gitlab`, it SHALL look for `vale` in `.gitlab-ci.yml` instead.
- It SHALL print that commit messages and pull request bodies are not checked.

The check SHALL NOT run Vale on the repository's prose: CI does. It MUST
NOT create, modify or delete any file in the repository.

#### Scenario: Ruled and wired
- **WHEN** ADR-0028 has `glossary: docs/glossary.md`, ADR-0002 rules `default: french`, and the repository tracks the glossary, the generated `GlossaryFrench` files, a `.vale.ini` naming `GlossaryFrench`, and a workflow using `vale-cli/vale-action` with `fail_on_error: true`
- **THEN** the check exits `0`, and says commit messages and pull request bodies are not checked

#### Scenario: Rule out of date
- **WHEN** an entry was added to the glossary and the generator was not run again
- **THEN** the check exits non-zero and says to run `ontrack-engineering-glossary`

#### Scenario: Stale style
- **WHEN** the glossary lost its `german` column and `.vale/styles/GlossaryGerman/Avoid.yml` is still tracked
- **THEN** the check exits non-zero and says to delete that file

#### Scenario: .vale.ini names another language
- **WHEN** ADR-0002 rules `documentation: french` and `.vale.ini` names only `GlossaryEnglish`
- **THEN** the check exits non-zero and names `GlossaryFrench`

#### Scenario: ADR-0002 not ruled
- **WHEN** ADR-0002 is `proposed` and `.vale.ini` names `GlossaryFrench`, which the generator writes
- **THEN** the check says ADR-0002 is not accepted and does not fail on `.vale.ini`

#### Scenario: Plain avoid column
- **WHEN** the glossary's table has an `avoid` column
- **THEN** the check exits non-zero, names the line, and says to name the language, as in `avoid french`

#### Scenario: Vale not in CI
- **WHEN** the glossary and the generated rules are tracked but no workflow runs Vale
- **THEN** the check exits non-zero

#### Scenario: Vale action that does not fail
- **WHEN** the only workflow running Vale uses `vale-cli/vale-action` without `fail_on_error: true`
- **THEN** the check exits non-zero

#### Scenario: Contradictory glossary
- **WHEN** one row has `gate` in its `french` column and another lists `gate` under `avoid french`
- **THEN** the check exits non-zero and names both lines

#### Scenario: Same form, two languages
- **WHEN** one row has `library` in its `english` column and another lists `library` under `avoid french`
- **THEN** the check does not fail on it: the form is avoided in French only

#### Scenario: No glossary
- **WHEN** ADR-0028 has `writing.glossary: none`
- **THEN** the check exits `0` and says `writing.glossary` has nothing to check

#### Scenario: Several faults in one run
- **WHEN** a rule is out of date and `.vale.ini` is not tracked
- **THEN** the check exits non-zero and its output holds both faults

#### Scenario: Documentation language with nothing to avoid
- **WHEN** ADR-0002 rules `default: english`, the glossary has an `english` column and no `avoid english` column, and `.vale.ini` names no Glossary style
- **THEN** the check says English has nothing to check and does not fail on `.vale.ini`

#### Scenario: Vale through a task
- **WHEN** the only workflow running Vale runs `mise run lint`, and `mise.toml` defines `[tasks.lint]` with `run = "vale $(git ls-files '*.md')"`
- **THEN** the check says that workflow runs Vale and does not fail on it

### Requirement: Glossary generator
The package SHALL ship `ontrack-engineering-glossary <glossary path>`,
which reads the glossary at the path given (the value ADR-0028 rules in
`writing.glossary`) and, for each language column, writes the files of a Vale style
`.vale/styles/Glossary<Language>/`, the language name with its first
letter in capitals:
- `Avoid.yml`, a Vale `substitution` rule, level `error`, case-insensitive, mapping each form of that language's `avoid <language>` column, escaped since Vale reads swap keys as regular expressions, to the row's value in that language's column, written only when that language has at least one form to avoid: Vale refuses a `substitution` rule with no swap;
- `Typography.yml`, when the package holds typography rules for that language: an `existence` rule, level `error`.

The package SHALL hold typography rules for French only, in one table that
maps a language to its rules, so that adding a language adds an entry and
no code. For French, the rule SHALL flag a straight double quote and the
English quotes `“` and `”` in prose; a letter directly followed by `;`,
`:`, `!` or `?` and then a space or the end of the line; and a `«` not
followed by a space or a `»` not preceded by one. A plain space and a
no-break space (U+00A0, U+202F) SHALL both count as a space. It SHALL NOT
flag a time (`10:30`), a ratio (`16:9`), a URL (`https://`), or anything
Vale treats as code.

Its output SHALL depend only on the glossary's content, so that running it
twice writes the same bytes. It SHALL refuse the glossary faults the
ADR-0028 check refuses, and write nothing then. It SHALL NOT delete files:
the check reports stale ones. It SHALL be shipped as JavaScript under the
same terms as `ontrack-engineering-check`.

#### Scenario: A term kept in English
- **WHEN** a row has `gate` in its `english` and `french` columns and `contrôle d'approbation` under `avoid french`
- **THEN** `GlossaryFrench/Avoid.yml` maps `contrôle d'approbation` to `gate`, and `GlossaryEnglish/Avoid.yml` does not mention it

#### Scenario: A term translated
- **WHEN** a row has `container` in `english`, `conteneur` in `french`, and `containeur` under `avoid french`
- **THEN** `GlossaryFrench/Avoid.yml` maps `containeur` to `conteneur`

#### Scenario: A calque
- **WHEN** a row has `address an issue` in `english`, `résoudre un problème` in `french`, and `adresser un problème` under `avoid french`
- **THEN** `GlossaryFrench/Avoid.yml` maps `adresser un problème` to `résoudre un problème`

#### Scenario: Typography for French only
- **WHEN** the glossary has `english` and `french` columns
- **THEN** the generator writes `GlossaryFrench/Typography.yml` and no `GlossaryEnglish/Typography.yml`

#### Scenario: French typography
- **WHEN** Vale lints, with `GlossaryFrench`, a French file holding `Attention: le "gate" bloque!`, `à 10:30`, `https://example.org` and `` `a:b` ``
- **THEN** it reports the colon after `Attention`, both straight quotes and the `!`, and nothing else

#### Scenario: Stable output
- **WHEN** the generator runs twice on the same glossary
- **THEN** both runs write the same bytes

#### Scenario: Faulty glossary
- **WHEN** the glossary has a plain `avoid` column
- **THEN** the generator exits non-zero and writes no file

#### Scenario: A language with nothing to avoid
- **WHEN** the glossary has `english`, `french` and `avoid french` columns and no `avoid english` column
- **THEN** the generator writes `GlossaryFrench/Avoid.yml` and `GlossaryFrench/Typography.yml`, and nothing under `GlossaryEnglish/`

### Requirement: ADR-0011 gate check
With `forge.gate: blocking`, `ontrack-engineering-check ADR-0011` SHALL read
the forge setting that makes a red pipeline prevent a merge. With
`informative` or `none` it SHALL read no setting for the gate.

On GitHub, in GitHub Actions, it SHALL read the rules that apply to the
default branch, as the integration check does, and SHALL fail when no
`required_status_checks` rule names at least one check, saying no ruleset
requires a status check on that branch. It SHALL print the checks required
otherwise. It SHALL read the rules once per run, for the gate and
`forge.integration` together. Outside GitHub Actions it SHALL print
`ADR-0011: ruleset not read outside GitHub Actions` once, and SHALL NOT fail.

On GitLab, in GitLab CI and with `GITLAB_TOKEN` set, it SHALL read
`only_allow_merge_if_pipeline_succeeds` from the project through the API, as
the ADR-0009 check reads the merge settings, and SHALL fail when it is not
`true`, saying "Pipelines must succeed" is off. Outside GitLab CI, or without
`GITLAB_TOKEN`, it SHALL print that the merge checks are not read and SHALL
NOT fail. When the API fails or does not return the field, it SHALL fail and
say so.

#### Scenario: No required check
- **WHEN** `forge.gate` is `blocking` and, in GitHub Actions, the default branch's rules hold no required status check
- **THEN** the check exits non-zero and says no ruleset requires a status check on the default branch

#### Scenario: Required checks named
- **WHEN** `forge.gate` is `blocking` and the rules require `test` and `lint`
- **THEN** the gate passes and the output names `test, lint`

#### Scenario: Informative gate
- **WHEN** `forge.gate` is `informative`
- **THEN** no rule and no setting is read for the gate

#### Scenario: Pipelines must succeed off
- **WHEN** `forge.vendor` is `gitlab`, `forge.gate` is `blocking`, and in GitLab CI the project has `only_allow_merge_if_pipeline_succeeds: false`
- **THEN** the check exits non-zero and says "Pipelines must succeed" is off

### Requirement: ADR-0028 reading-time check
`ontrack-engineering-check ADR-0028` SHALL read `writing.reading_time`.
It SHALL report every fault in one run, as the glossary part of the
check already does. For `adr`, `change`, `docs` and `track`, when the value is a number N:
- it SHALL fail when `.vale/styles/ReadingTime/<Type>.yml` (`Adr.yml`, `Change.yml`, `Docs.yml`, `Track.yml`) is not tracked, or differs from the rule the package writes for N: a Vale `script` rule, level `warning`, `scope: raw`, that counts the words of the file outside its frontmatter, fenced code, HTML comments and link targets, table cells included, and warns past N × 200 words with a message that gives the reading time and the budget; for `track`, the same rule counts only the lines under `## Context` and `## Decision`, up to the next `## ` heading, and its message names them;
- it SHALL fail when `.vale.ini` has no section for the files the budget covers that enables that rule: `[docs/adr/local/*.md]` for `adr`, `[openspec/changes/*/{proposal,design,tasks}.md]` for `change`, `[<docs.root>/**/*.{md,mdx}]` for `docs`, or `[<docs.root>/**/*.md]` when the documentation root tracks no `.mdx` file, `[<ontrack.adr>/*.md]` for `track`;
- for `docs`, when `docs/adr/` lies under the documentation root, it SHALL fail when `.vale.ini` has no `[docs/adr/*/*.md]` section setting `ReadingTime.Docs = NO`, which keeps the ADRs out of the documentation budget;
- for `change`, it SHALL fail when `.vale.ini` has no `[openspec/changes/archive/**/*.md]` section setting `ReadingTime.Change = NO`: Vale's `*` crosses folders, so the archive matches the `change` section;
- it SHALL fail when `.vale.ini` sets `MinAlertLevel` above `warning`, which would hide the rule;
- on each of these faults, it SHALL print the exact file content or `.vale.ini` lines to write.

With `none`, it SHALL say that the budget has nothing to check. For
`change`, when ADR-0016 does not rule `changes.framework: openspec`, it
SHALL say that `change` has no files to check, and not fail. For
`docs`, when ADR-0008 rules no `docs.root`, it SHALL say that `docs` has
no files to check, and not fail. For
`pull_request`, it SHALL say that pull request bodies are not checked. For
`track`, when `package.json` names no `ontrack.adr` folder, it SHALL say
that `track` has no files to check, and not fail. A `track` key that is
absent or empty SHALL take the value of `adr`, and the check SHALL say so.

An empty `writing.reading_time` key other than `track`, or a value that is neither a positive
integer nor `none`, SHALL fail and name the key. When `writing.glossary` is
`none` and a budget is a number, the check SHALL still verify that budget.
The check SHALL NOT run Vale, and MUST NOT create, modify or delete any
file.

#### Scenario: Budget wired
- **WHEN** ADR-0028 rules `adr: 3`, and the repository tracks `.vale/styles/ReadingTime/Adr.yml` as the package writes it for 3, and a `.vale.ini` with `MinAlertLevel = warning` and a `[docs/adr/local/*.md]` section enabling `ReadingTime.Adr`
- **THEN** the check does not fail on `adr`

#### Scenario: Rule missing
- **WHEN** ADR-0028 rules `adr: 3` and `.vale/styles/ReadingTime/Adr.yml` is not tracked
- **THEN** the check exits non-zero and prints the rule's content

#### Scenario: Budget changed, rule not
- **WHEN** ADR-0028 rules `adr: 4` and the tracked rule's condition is `> 3`
- **THEN** the check exits non-zero and prints the rule for 4

#### Scenario: Warnings hidden
- **WHEN** the rules are tracked and `.vale.ini` keeps `MinAlertLevel = error`
- **THEN** the check exits non-zero and says to set `MinAlertLevel = warning`

#### Scenario: No change framework
- **WHEN** ADR-0028 rules `change: 2` and ADR-0016 rules `changes.framework: none`
- **THEN** the check says `change` has no files to check and does not fail on it

#### Scenario: Empty key
- **WHEN** ADR-0028 is `accepted` with `writing.reading_time.adr` empty
- **THEN** the check exits non-zero and names `writing.reading_time.adr`

#### Scenario: No glossary, a budget
- **WHEN** ADR-0028 rules `glossary: none` and `adr: 3`
- **THEN** the check verifies the `adr` rule and its `.vale.ini` section

#### Scenario: Documentation budget wired
- **WHEN** ADR-0008 rules `docs.root: docs`, ADR-0028 rules `docs: 5`, `Docs.yml` is tracked as the package writes it for 5, and `.vale.ini` enables `ReadingTime.Docs` in `[docs/**/*.{md,mdx}]` and turns it off in `[docs/adr/*/*.md]`
- **THEN** the check does not fail on `docs`

#### Scenario: ADRs not left out
- **WHEN** ADR-0028 rules `docs: 5` with `docs.root: docs`, and `.vale.ini` has no `[docs/adr/*/*.md]` section
- **THEN** the check exits non-zero and prints the section that sets `ReadingTime.Docs = NO`

#### Scenario: No documentation root
- **WHEN** ADR-0028 rules `docs: 5` and ADR-0008 rules no `docs.root`
- **THEN** the check says `docs` has no files to check and does not fail on it

#### Scenario: Archive left in the change budget
- **WHEN** ADR-0028 rules `change: 2`, ADR-0016 rules `changes.framework: openspec`, and `.vale.ini` enables `ReadingTime.Change` with no `[openspec/changes/archive/**/*.md]` section setting it to `NO`
- **THEN** the check exits non-zero and prints that section

#### Scenario: MDX pages left out
- **WHEN** ADR-0028 rules `docs: 5` with `docs.root: docs`, the repository tracks `docs/tutorial.mdx`, and `.vale.ini` enables `ReadingTime.Docs` in `[docs/**/*.md]` only
- **THEN** the check exits non-zero and prints the `[docs/**/*.{md,mdx}]` section

#### Scenario: No MDX, old section
- **WHEN** ADR-0028 rules `docs: 5` with `docs.root: docs`, the repository tracks no `.mdx` file under `docs/`, and `.vale.ini` enables `ReadingTime.Docs` in `[docs/**/*.md]`
- **THEN** the check does not fail on `docs`

#### Scenario: Tables counted
- **WHEN** Vale runs the rule the package writes for 2 on a page whose only content is a table of 600 words
- **THEN** it warns `Reading time is 3.02 min, over the 2-minute budget.` or the time the page's words give

#### Scenario: Track takes the adr budget
- **WHEN** ADR-0028 rules `adr: 3` and leaves `track` empty, and `package.json` holds `"ontrack": { "adr": "adr" }`
- **THEN** the check expects `.vale/styles/ReadingTime/Track.yml` as the package writes it for 3 and an `[adr/*.md]` section enabling `ReadingTime.Track`

#### Scenario: Not a track
- **WHEN** ADR-0028 rules `adr: 3` and `package.json` names no `ontrack.adr` folder
- **THEN** the check says that `track` has no files to check, and does not fail on it

#### Scenario: Only the sections read to rule
- **WHEN** Vale runs the `track` rule for 2 on an ADR whose Context and Decision hold 300 words and whose Consequences hold 900
- **THEN** it does not warn

### Requirement: Forge settings unreadable for want of a token
When a check reads GitHub settings in GitHub Actions (ADR-0009 merge
settings, ADR-0018 "Allow auto-merge", the ruleset part of ADR-0011,
ADR-0022 and ADR-0024), and `gh api graphql` fails with
`Could not resolve to a Repository`, or `gh api repos/<owner>/<name>`
fails with `HTTP 404`, the check SHALL fail and print
`<ADR>: GH_TOKEN cannot read <owner>/<name>. Give this step GH_TOKEN: ${{ github.token }}; a GitHub App token needs this repository in its installation.`
in place of GitHub's message. Any other failure SHALL keep GitHub's
message.

#### Scenario: GraphQL cannot resolve the repository
- **WHEN** in GitHub Actions the ADR-0009 check calls `gh api graphql` and it fails with `Could not resolve to a Repository with the name 'o/r'`
- **THEN** the check exits non-zero and prints `ADR-0009: GH_TOKEN cannot read o/r. Give this step GH_TOKEN: ${{ github.token }}; a GitHub App token needs this repository in its installation.`

#### Scenario: REST does not find the repository
- **WHEN** in GitHub Actions the ADR-0022 check calls `gh api repos/o/r` and it fails with `HTTP 404`
- **THEN** the check exits non-zero and says `ADR-0022: GH_TOKEN cannot read o/r`

#### Scenario: Rules not found
- **WHEN** `gh api repos/o/r` answers and `gh api repos/o/r/rules/branches/main` fails with `HTTP 404`
- **THEN** the check exits non-zero with GitHub's message and does not name `GH_TOKEN`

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

### Requirement: ADR-0028 sentence-length check
`ontrack-engineering-check ADR-0028` SHALL read every `writing.sentence_length.<language>` key. When none is present, as in an ADR imported before revision 5, it SHALL say there is nothing to check until the repository rules it, and not fail. For each key:
- empty, it SHALL fail and name the key; neither a positive integer nor `none`, it SHALL fail and name the key and value; `none`, it SHALL say there is nothing to check;
- a number N, it SHALL fail when `.vale/styles/SentenceLength/<Language>.yml` is not tracked or differs from the rule the package writes for N: a Vale `occurrence` rule, level `warning`, `scope: sentence`, `max: N`, whose token counts a word as the reading-time rule does; it SHALL print that content;
- a number, it SHALL fail when no `.vale.ini` section sets `SentenceLength.<Language> = YES`, and print a section to add; it SHALL NOT require particular sections;
- it SHALL fail when `.vale.ini` sets `MinAlertLevel = error`, which hides the warnings.

The check SHALL NOT run Vale, and MUST NOT create, modify or delete any file.

#### Scenario: Language wired
- **WHEN** ADR-0028 rules `english: 25` and `french: none`, the repository tracks `SentenceLength/English.yml` as the package writes it for 25, and `.vale.ini` enables it in `[adr/*.md]` with `MinAlertLevel = warning`
- **THEN** the check does not fail on `sentence_length`

#### Scenario: Rule missing
- **WHEN** ADR-0028 rules `french: 25` and `SentenceLength/French.yml` is not tracked
- **THEN** the check exits non-zero and prints the rule's content

#### Scenario: Imported before revision 5
- **WHEN** ADR-0028's `traits:` block holds no `sentence_length` key
- **THEN** the check says there is nothing to check until the repository rules it, and does not fail on it

### Requirement: ADR-0028 summary check
`ontrack-engineering-check ADR-0028` SHALL read `writing.summary.adr`, `change` and `track`. When none is present, as in an ADR imported before revision 6, it SHALL say there is nothing to check and not fail. An empty `adr` or `change`, or a value neither a positive integer nor `none`, SHALL fail and name the key; an absent or empty `track` SHALL take the value of `adr`. For a number N, it SHALL read the `summary:` of each file in scope, folded or plain, and count its words as the Vale rules do:
- `adr`: each `docs/adr/local/*.md`; a file with no summary fails only while its `status` is `proposed`;
- `change`: each `openspec/changes/<name>/proposal.md`, the archive left out, when ADR-0016 rules `changes.framework: openspec`; otherwise it SHALL say there are no files to check;
- `track`: each `ADR-*.md` in the folder `package.json` names in `ontrack.adr`; with no such folder it SHALL say there are no files to check.

A file in scope with no summary SHALL fail and print a `summary:` to write; a summary over N words SHALL fail and give its count. The check MUST NOT create, modify or delete any file.

#### Scenario: Missing on a proposed ADR
- **WHEN** ADR-0028 rules `adr: 40` and `docs/adr/local/ADR-0001-x.md` is `proposed` with no `summary:`
- **THEN** the check exits non-zero and prints a `summary:` to add

#### Scenario: Frozen ADR
- **WHEN** the same ADR is `accepted` with no `summary:`
- **THEN** the check does not fail on it

#### Scenario: Over budget
- **WHEN** ADR-0028 rules `adr: 3` and a proposed local ADR's summary holds 4 words
- **THEN** the check exits non-zero and says the summary runs 4 words

### Requirement: ADR-0029 reading-load check
`ontrack-engineering-check ADR-0029` SHALL check `reading.budget` as the ADR-0028 reading-time check checks `writing.reading_time`, with the same rules, sections and messages under the `reading.budget` names. `issue` and `comment` SHALL be read like `pull_request`: a number or `none`, never checked against a file. It SHALL also fail when `.vale/styles/ReadingLoad/References.yml` is not tracked or differs from the rule the package writes, or when `reading.code_spans` is a number N and `.vale/styles/ReadingLoad/CodeSpans.yml` differs from the rule for N; and when no `.vale.ini` section enables either rule, or `MinAlertLevel` is `error`. It SHALL print what to write. An empty `reading.code_spans`, or a value neither a positive integer nor `none`, SHALL fail and name the key.

#### Scenario: Wired
- **WHEN** ADR-0029 rules `adr: 2` and `code_spans: 5`, and the repository tracks `ReadingTime/Adr.yml`, `ReadingLoad/References.yml` and `ReadingLoad/CodeSpans.yml` as the package writes them, enabled in a `.vale.ini` section
- **THEN** the check passes

#### Scenario: Density rule missing
- **WHEN** `ReadingLoad/References.yml` is not tracked
- **THEN** the check exits non-zero and prints the rule

### Requirement: ADR-0028 after revision 7
When an ADR-0028 ruling holds no `writing.reading_time` key, its check SHALL say the budgets are ADR-0029's and not fail on them. A ruling that holds them SHALL still be checked as before.

#### Scenario: Budgets moved
- **WHEN** ADR-0028's `traits:` block holds no `reading_time` key
- **THEN** the check says the reading budgets are ADR-0029's, and does not fail on them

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

### Requirement: ADR-0031 task runner check
`ontrack-engineering-check ADR-0031` SHALL list the repository's tasks from the runner `tasks.runner` names, and fail when one of `setup`, `test`, `lint`, `build` and `check` is missing. With `mise` it SHALL read `mise tasks ls --json`, leave out global tasks, fail when a task of the five has no description, and fail when mise is not installed or cannot list the tasks. With `just` it SHALL read `just --summary`, and exit 78 when just is not installed. With `make` it SHALL read the targets of the committed `GNUmakefile`, `makefile` or `Makefile`, and fail when none is committed. With `scripts` it SHALL read the `scripts` of the committed `package.json`, and exit 78 when none is committed. With `none` it SHALL pass.

#### Scenario: Missing task
- **WHEN** `tasks.runner` is `mise` and `mise.toml` has no `build` task
- **THEN** the check exits non-zero and names `build`

#### Scenario: No-op without a reason
- **WHEN** `tasks.runner` is `mise` and the `build` task has no description
- **THEN** the check exits non-zero and names `build`

#### Scenario: Runner not installed
- **WHEN** `tasks.runner` is `just` and just is not on the PATH
- **THEN** the check exits 78

### Requirement: ADR-0020 check
`ontrack-engineering-check ADR-0020` SHALL validate `admission.approver` (`person`, `agent`) and `admission.install_scripts` (`ignored`, `allowed`). It SHALL read the names a tracked `.npmrc` excludes from the cooldown, as `min-release-age-exclude[]=<name>` or `min-release-age-exclude=<name>` lines.
- With no exclusion, it SHALL pass, and say when `admission.first_party` is not ruled yet.
- With an exclusion and `admission.first_party` empty or absent, it SHALL fail and name the excluded packages.
- A `first_party` entry that is neither `https://github.com/<owner>/<repo>` nor `https://github.com/<owner>/*` SHALL fail, naming the value. `none` lists no repository.
- With an exclusion, it SHALL fail when no tracked workflow (`.github/workflows/*`, `.gitlab-ci.yml`) runs `npm audit signatures`.
- For each version `package-lock.json` installs under an excluded name, an alias's real `name` included, it SHALL read `<registry>/-/npm/v1/attestations/<name>@<version>` with `curl`, the registry being `npm_config_registry` or `https://registry.npmjs.org`. It SHALL fail when the version has no SLSA provenance, or when the provenance's `buildDefinition.externalParameters.workflow.repository` matches no `first_party` entry.
- An excluded name that nothing installs SHALL be reported, not failed.

The check MUST NOT create, modify or delete any file.

#### Scenario: Built by a listed repository
- **WHEN** ADR-0020 rules `first_party: [https://github.com/o/pkg]`, `.npmrc` excludes `@o/pkg`, a workflow runs `npm audit signatures`, and the registry's provenance for the installed `@o/pkg@1.2.0` names `https://github.com/o/pkg`
- **THEN** the check passes and says `@o/pkg@1.2.0` was built by `https://github.com/o/pkg`

#### Scenario: Built elsewhere
- **WHEN** the provenance of an excluded package names `https://github.com/evil/pkg`, which `first_party` does not list
- **THEN** the check exits non-zero and names the package, its version and that repository

#### Scenario: No provenance
- **WHEN** the registry has no attestation for an excluded package's installed version
- **THEN** the check exits non-zero and says the package has no provenance attestation

#### Scenario: Imported before revision 2
- **WHEN** ADR-0020's ruling holds no `first_party` and `.npmrc` excludes nothing
- **THEN** the check passes and says `admission.first_party` is not ruled yet

### Requirement: ADR-0032 CI cost control check
`ontrack-engineering-check ADR-0032` SHALL pass when `pipeline.budget.amount` is `none`, and fail when exactly one of the two keys is `none`, or when the amount is 0 and `on_exhaustion` is `cap`. Otherwise it SHALL read each committed `.github/dependabot.yml` entry, and fail when its interval is more frequent than weekly, its `rebase-strategy` is not `disabled`, or it has no `groups:`. It SHALL read each committed Renovate JSON configuration, at the paths ADR-0018's wiring row names, and fail when it has no `schedule`, its `rebaseWhen` is not `conflicted`, or it groups nothing. In GitHub Actions, for each job of a workflow on `pull_request` that runs on neither `ubuntu-slim` nor a self-hosted runner and does not call a reusable workflow, it SHALL fail when a scan job skips on drafts or the release branch. With ADR-0011 `forge.integration: queue`, it SHALL fail when another such job runs on pull requests. Otherwise, a job that runs on pull requests SHALL skip on ADR-0012's release branch prefix and on drafts, and its workflow SHALL name `ready_for_review` among the pull request types. It SHALL exit 78 when nothing failed but a Renovate JSON5 or JSONC file, a GitLab pipeline or, without a queue, the release tool was left unread.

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

#### Scenario: Renovate configuration in JSONC
- **WHEN** `.gitlab/renovate.jsonc` is the only bot configuration committed and nothing else fails
- **THEN** the check exits `78` and says the file is JSONC, not read

### Requirement: ADR-0033 reviews check
`ontrack-engineering-check ADR-0033` SHALL pass when `reviews` is `[]`, and fail when an entry lacks a key, holds an unknown `at`, an empty `paths`, a `kind` that is not kebab-case or appears twice. When an accepted ADR-0017 holds `claude-code` in `agent.hosts`, it SHALL fail when `.claude/settings.json` does not enable an entry's `plugin` that is not `none`. For each `pr` entry, on a branch that is neither the default branch nor a release or dependency tool branch, it SHALL read the diff against the base, and when it touches the entry's `paths`, require `docs/reviews/<branch, / written ->/<kind>.md`. For each `release` entry, it SHALL read the version from `package.json`, else `pyproject.toml`, and the commits since the tag before `v<version>`, up to that tag or `HEAD`; when one touches the `paths`, it SHALL require `docs/releases/v<version>/<kind>.md`. A required report SHALL fail when it is missing, has no `## Findings` section, names no `covers:` commit, names it by anything but its SHA, full or abbreviated to seven characters or more, or names one that is not an ancestor, or when a later commit touches the `paths`, the reports due with it aside. It SHALL exit 78 when nothing failed but no version could be read.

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

#### Scenario: The report lies under its own paths
- **WHEN** an entry's `paths` is `.` and the only commits after `covers:` add the reports that are due
- **THEN** no report is stale

#### Scenario: A ref in covers
- **WHEN** the report's `covers:` is `HEAD`, a tag or a branch name
- **THEN** the check exits non-zero and says to write the commit's SHA

### Requirement: The rulings come from ONTRACK_TRAITS
A check SHALL read every trait it acts on, its own ADR's and another ADR's,
from `ONTRACK_TRAITS`, the JSON object `ontrack check` passes to each
command (ontrack ADR-0037). It MUST NOT parse a traits block nor follow
`supersedes:` itself. One exception: the ADR-0001 check judges the repository's
copies of this package's ADRs, so it reads the values of the keys that accept
one value per path from each copy. A number, a boolean or null SHALL be read as text,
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

### Requirement: A failed read of the history fails the check
A check that reads the branch's history with git (its branch, its base, the
tags, the commits after a report) SHALL exit non-zero when a git command
fails, and SHALL name that command and print what git said. It MUST NOT take
the failure for an empty answer. A ref that does not exist, a detached
checkout and a repository without tags SHALL stay ordinary answers.

#### Scenario: No commit in common with the base
- **WHEN** ADR-0033 rules a `pr` review and the clone is too shallow to hold a commit the branch shares with its base
- **THEN** the check exits non-zero and says `git diff` failed, instead of saying that the branch touches no paths

#### Scenario: No tag yet
- **WHEN** ADR-0033 rules a `release` review and the repository has no tag
- **THEN** the check reads every commit up to `HEAD`

### Requirement: One verdict per check
A check SHALL report every point it read, every point it could not read, and every fault, and one place SHALL turn them into the exit code: `1` when a point is at fault, else `78` when a point it needs was not read, else `0`. Faults SHALL go to standard error, and the rest to standard output. In the ADR-0009, ADR-0011, ADR-0016 and ADR-0030 checks, a part that cannot go on SHALL be a fault and SHALL NOT hide those of the other parts. When the only faults are those a tool printed, the check SHALL exit with that tool's code, save `78`, which becomes `1`.

#### Scenario: The branch rules cannot be read
- **WHEN** `GITHUB_ACTIONS` is `true`, `GITHUB_REPOSITORY` is not set, a workflow has a `paths:` filter and one of its jobs has no `timeout-minutes`
- **THEN** the ADR-0030 check exits `1`, and standard error holds both the missing timeout and why the rules were not read

#### Scenario: A fault and a point not read
- **WHEN** a check finds a fault and a point it needs but cannot read
- **THEN** it exits `1`, not `78`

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

### Requirement: ADR-0001 check of the values per path
With `record-architecture-decisions.format: nygard`,
`ontrack-engineering-check ADR-0001` SHALL validate, in each ruled copy, the
keys that accept one value per path, whether they hold one value or a map. It
SHALL exit non-zero, naming the ADR, the key and the path when there is one, on
an empty value, a list, a value outside the key's closed set, a map that names
no path, a path not written as rule 10 asks, and a path that holds no tracked
file. An absent key SHALL pass. A path of a superseded copy SHALL NOT need a
tracked file. The check SHALL NOT judge whether the files under a path follow
its value.

#### Scenario: Two parts pass
- **WHEN** ADR-0003 rules `backend/: hexagonal` and `frontend/: layered`, and both directories hold a tracked file
- **THEN** the check exits `0`

#### Scenario: A directory is gone
- **WHEN** ADR-0003 rules `gone/: layered` and no tracked file is under `gone/`
- **THEN** the check exits non-zero and names `ADR-0003`, `architecture.pattern` and `gone/`

#### Scenario: Empty coverage target
- **WHEN** ADR-0007 is `accepted` and `tests.coverage_target` is empty
- **THEN** the check exits non-zero and says `tests.coverage_target` is not set

### Requirement: ADR-0012 check of a target per path
When `delivery.target` holds a map, the ADR-0012 check SHALL apply the row of
each entry's value to the files that entry covers: those whose longest listed
path it is, or, for `default`, those no path holds. It SHALL print one line per
entry, and exit non-zero when an entry is empty or its row fails.

#### Scenario: Image under its path
- **WHEN** `delivery.target` holds `backend/: container` and `frontend/: platform`, and `backend/Dockerfile` is tracked
- **THEN** the check names `backend/Dockerfile` and does not fail on `delivery.target`

#### Scenario: Image elsewhere
- **WHEN** `delivery.target` holds `backend/: container` and the only `Dockerfile` is at the root
- **THEN** the check exits non-zero and names `backend/`

### Requirement: ADR-0014 labels check
`ontrack-engineering-check ADR-0014` SHALL compare `tracking.signals` and `tracking.labels` with the
labels of `tracking.project`, and SHALL NOT write to the forge.

- With both lists `[]`, it SHALL pass. With a key absent, as in a ruling taken at revision 2, it SHALL pass and say what to rule on. An empty key SHALL fail.
- It SHALL fail, before reading the forge, on an entry without `name` or `means`, a `means` over 100 characters, or a name declared twice, in one list or across the two, whatever its case.
- With `tracking.tool` at `linear`, `jira` or `none`, it SHALL read nothing and exit `78`.
- With `github-issues`, it SHALL read the labels with `gh` in GitHub Actions, and match names whatever their case. With `gitlab-issues`, it SHALL read them with `curl` and `GITLAB_TOKEN` in GitLab CI, parent groups' labels included.
- It SHALL fail when a declared label is missing or its description differs from `means`, and print the `gh` or `glab` command that fixes it. For a GitLab label inherited from a parent group, it SHALL say to change it there instead.
- It SHALL exit `78`, and say why, when the labels cannot be read: outside the forge's CI, without the tool or the token, or when the API fails.
- It SHALL NOT report a label of the forge that is not declared.

#### Scenario: Labels match
- **WHEN** `tracking.signals` declares `ontrack`, `tracking.labels` is `[]`, and the repository holds it with `means` as its description
- **THEN** the check exits `0` and names no other label

#### Scenario: Missing label
- **WHEN** a declared label is not in the repository
- **THEN** the check exits `1`, prints a `gh label create` command with its name and description, and runs no such command

#### Scenario: Another description
- **WHEN** a declared label has no description on GitHub
- **THEN** the check exits `1` and prints a `gh label edit` command

#### Scenario: Imported before revision 3
- **WHEN** ADR-0014's ruling holds neither `tracking.signals` nor `tracking.labels`
- **THEN** the check exits `0` and says to rule each key

#### Scenario: One label in both lists
- **WHEN** `ontrack` is in `tracking.signals` and in `tracking.labels`
- **THEN** the check exits `1` and names the list that already holds it

#### Scenario: Forge not read
- **WHEN** the check runs outside GitHub Actions with `github-issues`, or `gh api` fails
- **THEN** it exits `78` and says the labels are not read

#### Scenario: Another tracker
- **WHEN** `tracking.tool` is `jira` and a label is declared
- **THEN** the check exits `78` and calls neither `gh` nor `curl`

### Requirement: ADR-0012 check of the cadence
`ontrack-engineering-check ADR-0012` SHALL read `delivery.cadence` and `delivery.train`.

- With both keys absent, as in a ruling taken before revision 6, it SHALL NOT fail on them. It SHALL say what to rule on.
- It SHALL fail when one key is empty, or absent while the other is there, and when the cadence is not `continuous`, `train`, `on-demand` or `none`.
- It SHALL fail on `train` with `delivery.train: none`, and on a rhythm with another cadence.
- It SHALL fail on the cadence `none` with a release tool, and on another cadence with `delivery.release_tool: none`.
- When a cadence other than `none` holds, it SHALL print it, with the train's rhythm, and say that it does not verify that releases follow it.

#### Scenario: A train with its rhythm
- **WHEN** ADR-0012 rules `delivery.cadence: train` and `delivery.train: every other Tuesday`
- **THEN** the check passes on both keys, and says it does not verify that releases follow the rhythm

#### Scenario: A train without a rhythm
- **WHEN** ADR-0012 rules `delivery.cadence: train` and `delivery.train: none`
- **THEN** the check exits `1` and names both keys

#### Scenario: Versions nobody makes
- **WHEN** ADR-0012 rules `delivery.cadence: continuous` and `delivery.release_tool: none`
- **THEN** the check exits `1` and names both keys

#### Scenario: Imported before revision 6
- **WHEN** ADR-0012's ruling holds neither `delivery.cadence` nor `delivery.train`
- **THEN** the check does not fail on them, and says to rule both

### Requirement: ADR-0034 work in progress check
`ontrack-engineering-check ADR-0034` SHALL read `wip.open_prs` and `wip.pr_size`, each a positive whole number or `none`. `none` SHALL turn the rule off. An empty key or another value SHALL fail, and one run SHALL report both keys.

- **The count.** It SHALL rank by number the open pull requests that are ready for review. It SHALL leave out drafts, those of an account of type `Bot`, and those whose branch starts with the prefix of `delivery.release_tool` (ADR-0012, delivery). The first `wip.open_prs` SHALL pass and the others fail. The message SHALL name those that hold the places, and say to run the job again once one is merged. A pull request left out SHALL never fail on the count.
- **The size.** It SHALL add the lines added and removed since the branch the pull request targets, or `--from`. It SHALL leave out the files `.gitattributes` marks `linguist-generated`. Above `wip.pr_size`, it SHALL fail unless the description holds a line `Oversized: <reason>` with a reason, outside an HTML comment and other than that placeholder. It SHALL size a fork's pull request whatever its branch is named.
- **The forge.** It SHALL read the pull requests and the description live, never from the event. In GitHub Actions, it SHALL use `gh`. In GitLab CI, it SHALL use `curl` and `GITLAB_TOKEN`, and the same rules apply to merge requests. Within the size and with `wip.open_prs: none`, it SHALL NOT call the forge.
- **Not read.** When the forge cannot be read, or outside a pull request, it SHALL exit `78` and say what it did not read.

#### Scenario: A fourth pull request
- **WHEN** `wip.open_prs` is `3` and four pull requests are ready
- **THEN** the three with the lowest numbers pass, and the fourth exits `1` and names them

#### Scenario: No place taken
- **WHEN** the limit is reached and the run is on a draft, a bot's pull request or the release one
- **THEN** the check does not fail on the count

#### Scenario: Over the size
- **WHEN** `wip.pr_size` is `400` and a pull request changes 401 lines
- **THEN** the check exits `1` without an `Oversized:` line or with an empty reason, and passes with a reason

#### Scenario: Generated file
- **WHEN** a pull request changes 900 lines of a file marked `linguist-generated` and 10 of another
- **THEN** the check reads 10 changed lines

#### Scenario: Forge not read
- **WHEN** the check runs outside the forge's CI with `wip.open_prs: 3`
- **THEN** it exits `78` and says the open pull requests are not read

#### Scenario: On GitLab
- **WHEN** ADR-0011 (forge and CI) rules `forge.vendor: gitlab` and the pipeline is a merge request's
- **THEN** the merge requests are ranked by their number in the project, and an author whose account GitLab marks as a bot takes no place

### Requirement: A reading-load rule may block
The ADR-0028 and ADR-0029 checks SHALL count a `ReadingTime` or `ReadingLoad`
rule as enabled in a `.vale.ini` section when the section sets it to `YES` or to
`error`. Any other value SHALL count as not enabled.

#### Scenario: Rule at error
- **WHEN** ADR-0029 rules `adr: 2`, and `.vale.ini` sets `ReadingTime.Adr`, `ReadingLoad.References` and `ReadingLoad.CodeSpans` to `error` in `[docs/adr/local/*.md]`
- **THEN** the check passes

#### Scenario: Rule turned off
- **WHEN** the same section sets the rules to `NO`
- **THEN** the check exits non-zero and prints what to write
