---
adr: ADR-0015
slug: secrets
title: Secrets
summary: >-
  Keep secrets out of the repository and out of agents' reach.
  Recommended: a secret manager for storage, and gitleaks refusing a
  commit that holds a secret.
status: proposed
revision: 3
date:
authors: []
supersedes: []
domain: Supply chain
requires: [ADR-0001]
check: npx --no-install ontrack-engineering-check ADR-0015
instructions:
  - "Never write a secret's value into a file or a commit; read it through the mechanism `secrets.storage` names."
  - "When a secret has been pushed, do not rewrite history to remove it, no `git filter-repo`, no rebase, no force-push: say it must be revoked at its provider and a new one issued, and leave the history as it is."
traits:
  secrets:
    storage:
    guard:
---

# Secrets

## Status

Proposed

## Context

Unruled, an agent that needs an API key puts it where it is easiest to reach: a
`.env` file, a test fixture, a configuration default.

**A secret is any value that grants access on its own**: API key, token,
password, private key, connection string with credentials. Its name is not a
secret; its value is.

**The agent is itself a leak channel.** A gitignored `.env` of clear values never
reaches the repository. But an agent that reads it puts the values into the
session's transcripts and the model's context. A file that holds only
**references**, the way to fetch the values, can be read without leaking.

**Not concerned:** your CI's secrets
([ADR-0011, forge and CI](ADR-0011-forge-and-ci.md)), a provisioning tool's state file
([ADR-0027, infrastructure](ADR-0027-infrastructure.md)).

## Decision

**What ontrack-engineering fixes, and is not up for ruling:**

1. **No secret value enters the repository**, in any file and any commit,
   history included.
2. **A leaked secret is revoked, not rewritten out of history.** Once pushed, it
   has been fetched, forked or cached. Revoke it at its provider, issue a new
   one, and leave the history as it is.

**What ontrack-engineering recommends, and why.** The guard is there because
storage is a habit, and habits fail.

| Key | Recommended value | Reason |
| --- | --- | --- |
| `secrets.storage` | *a secret manager, anything but `env-file`*: the one your organization already provides, or `keychain` for a solo macOS repository | the files on disk hold references, so an agent reads them without leaking; the keychain is already installed, free, and needs no account |
| `secrets.guard` | `gitleaks` | it scans the staged changes before each commit, and refuses the commit when it finds a secret |

[Keep secrets out of files](https://github.com/trivoallan/ontrack-engineering/blob/main/docs/how-to/keep-secrets-out-of-files.md)
shows both, and other secret managers.

**A local hook can be skipped** with `--no-verify`, and agents do reach for it. Only a refusal on the server cannot be skipped, such as
GitHub's push protection.

Everything below disappears when you rule, from this sentence up to the
Consequences heading, which stays. To rule, follow the steps in
[ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md).

**The `check:` line stays.** Once this ADR is `accepted`, `ontrack check` runs
your guard, `gitleaks` or `betterleaks`, on the branch's commits. In CI, that
catches a commit made with `--no-verify`. Install the tool where the check runs.
With `none` or another tool, it passes. It does not check `secrets.storage`.

If your CI checkout has no `origin/HEAD`, append the base:
`check: npx --no-install ontrack-engineering-check ADR-0015 --from origin/main`.

## Consequences

### Positive

- An agent can read every file in the repository without a secret value
  entering its context.
- A commit carrying a secret is refused before it exists, on every machine
  where the hook is installed.
- A leak has one written answer, revocation, instead of a history rewrite
  improvised under pressure.

### Negative

- Moving from a `.env` of clear values to references costs one pass per
  repository, one secret at a time.
- `keychain` works on macOS only, and does not follow you to another machine
  or a container; a second platform means another storage.
- The hook has to be installed on every clone, and `--no-verify` skips it.
- References do not stop the active leak: a process that inherits the
  environment sees the values.

### Neutral

- CI secrets follow ADR-0011; a server-side refusal on push is outside this
  ADR and outside any ontrack-engineering ADR so far.

## Alternatives Considered

### References resolved by a secret manager

Files hold the way to fetch a value, not the value. Recommended; the tool
depends on what your organization provides, on your platform, and on
whether secrets are shared: `keychain`, `1password` and `sops` are examples.

### A `.env` file of clear values, gitignored (`env-file`)

No tool, and the convention most repositories already follow. It keeps
values out of git, but not out of an agent's context. A legitimate value
when you accept that cost: write `env-file`, and name the cost in your
Consequences.

### A committed `.env.example`

Variable names without values, so a reader knows what to set. Not required
here: with references, the `.envrc` already lists the names, and without
them, the example adds a second file to keep in step.

### Rewriting history after a leak

Makes the secret disappear from your copy, and only from it. Rejected in
favour of revocation, which works whoever already fetched the commit.

### Denying the agent access to `.env`

An agent permission rule that refuses to read the file. Not recommended:
a shell command reads it anyway, and ontrack-engineering does not configure one
agent's tooling.

### No guard

Review is the only check. A secret is then caught after it was pushed,
which is when revocation becomes mandatory.

## References

- Suggested skills: `claude-security` from `claude-security@claude-plugins-official`, to scan the repository or a diff.
- Original to ontrack-engineering.
- [ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md): how ontrack-engineering ADRs are ruled on.
- [ADR-0011, forge and CI](ADR-0011-forge-and-ci.md): where CI secrets live, and the rules that keep them out of logs and forks.
- [ADR-0005, validation](ADR-0005-validation.md): environment variables are a boundary; their shape is validated there, their values are kept here.
- [gitleaks](https://github.com/gitleaks/gitleaks), [direnv](https://direnv.net/), [sops](https://github.com/getsops/sops).

**The keys.**

| Key | What it holds | Allowed values |
| --- | --- | --- |
| `secrets.storage` | where secret values live **while you work** | the name of your secret manager, such as `keychain`, `1password` or `sops`; `env-file`; or `none` (see below) |
| `secrets.guard` | what refuses a commit carrying a secret, **before it is made** | a tool name such as `gitleaks`, or `none` |

**What references protect, and what they do not.** They stop the **passive**
leak: a file read to understand an error. They do not stop the **active** one: a
process that inherits the environment, such as an agent running `printenv`, sees
the resolved values. No storage hides a secret from a process it was handed to.

**Why two keys.** `storage` decides where the value lives while you work. `guard`
decides what refuses a commit that carries one anyway. A gitignore covers a
`.env` file, if someone wrote it. It covers neither a fixture nor a default.

**More on rule 2.** `git filter-repo` removes the secret from your copy only. The
instinct to "clean up the commit", an agent's first of all, is the one to resist.

**No ontrack-engineering ADR asks for a refusal on the server yet.** GitHub's
push protection depends on your plan. So the hook
is often the only thing standing between a secret and a push.

**What the check runs.** The tool's `git` command, the same for `gitleaks` and
`betterleaks`.

- It scans the commits between `origin/HEAD` and `HEAD`, redacts secrets from
  its report, and fails on any finding. In a new repository with no `origin`
  remote yet, it scans every commit.
- It fails when its base is not a commit it can read, since it would scan
  nothing. A checkout that holds only the branch under test, as GitLab CI's does,
  has no `origin/main` either. Fetch it first, with
  `git fetch origin main:refs/remotes/origin/main`.
- It takes the tool mise pins when [ADR-0025, tools](ADR-0025-tools.md) rules
  `tools.manager: mise`, and the one on the `PATH` otherwise. It never takes it
  from `node_modules/.bin`: the tool is not an npm package.

**`storage: none` means this repository handles no secret at all**, not
that you have not decided where they go. A repository that reads an API key
writes where that key lives.

**`guard: none` is a value, and a weak one**: the guard exists for the
accident, which happens just as well in a repository that "has no secrets".

**`rejected` is hard to justify here.** The two fixed rules apply whatever
you rule. A repository with no secret and no guard writes `none` twice, so
an agent knows it was decided.

**Neither key is checked against a list.** The schema checks that you
gave a value, never that the value is right. Both keys are required: an empty
key is not a value. The value is written in this file and nowhere else;
whoever needs it links here. See ADR-0001 for the check command.

**Revisions.** What changed in the convention at each revision, and what
a repository that already ruled must rule on again.

- Revision 2: in a new repository with no `origin` remote, the check reads every commit instead of failing on a missing `origin/HEAD`. The keys are unchanged: nothing to rule on again.
- Revision 3: the check runs `betterleaks` when `secrets.guard` names it, as it runs `gitleaks`. The keys are unchanged: nothing to rule on again.
