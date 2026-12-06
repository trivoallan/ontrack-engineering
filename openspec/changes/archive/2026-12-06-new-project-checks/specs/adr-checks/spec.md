## MODIFIED Requirements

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

### Requirement: ADR-0015 check
When `secrets.guard` is `gitleaks`, `governance-check ADR-0015` SHALL run
`gitleaks git` on the commits between `origin/HEAD` and `HEAD`, or between
`<ref>` and `HEAD` with `--from <ref>`, with secrets redacted from its
report, and SHALL exit `0` when gitleaks finds no leak and non-zero
otherwise. When `secrets.guard` is `none` or another value, it SHALL print
that there is nothing to check and exit `0`. When `secrets.guard` is absent
or empty, it SHALL exit non-zero and say it is not set. `secrets.storage`
SHALL NOT be checked.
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
