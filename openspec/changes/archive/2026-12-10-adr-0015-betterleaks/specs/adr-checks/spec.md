## MODIFIED Requirements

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
