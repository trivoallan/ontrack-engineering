---
adr: ADR-0020
slug: adding-dependencies
title: Adding a dependency
summary: >-
  An agent adds a dependency only from a named source, at least three days
  old unless built by a repository you trust, declared in the pull request.
  Recommended: a person approves it, and install scripts are ignored.
status: proposed
revision: 2
date:
authors: []
supersedes: []
domain: Supply chain
requires: [ADR-0001]
check: npx --no-install ontrack-engineering-check ADR-0020
instructions:
  - "Take a package's name from its documentation or repository, never from memory, and check that the registry page points back to that repository; in Python, install the distribution name, never the import name."
  - "Add a version at least three days old, unless its provenance attestation names a repository listed in `admission.first_party`, and declare each addition in the pull request that brings it: name, version, source, why it is needed, and why the standard library or a few lines do not cover it."
  - "When `admission.approver` is `person`, ask before running any install command, not after; when `admission.install_scripts` is `ignored`, never enable a package's install scripts without naming the exception for approval."
traits:
  admission:
    approver:
    install_scripts:
    first_party:
---

# Adding a dependency

## Status

Proposed

## Context

Unruled, an agent that needs a library installs the first name that fits. That
name may come from its memory. It can be an abandoned project, a typosquat, or
one someone registered because agents invent it.

**The install runs before anyone reads the diff, and it runs code.** npm runs a
package's lifecycle scripts. A Python installer runs the build backend of a
source distribution. That code has the session's rights, environment included:
the active leak that [ADR-0015, secrets](ADR-0015-secrets.md) says no storage prevents.

**Not concerned:** updating a dependency
([ADR-0018, dependencies](ADR-0018-dependencies.md)).

## Decision

**What ontrack-engineering fixes, whatever you rule:**

1. **The name comes from a source, not from memory**: the package's own
   documentation or repository. The registry page points back to that
   repository. In Python, it is the distribution name, never the import name.
2. **The version added is at least three days old**, as ADR-0018 rule 2, written
   in the configuration. **One exception:** a package whose provenance
   attestation names a repository listed in `admission.first_party`. Its
   dependencies still wait.
3. **Every addition is declared** in its pull request: name, version and source.
   It says why it is needed, and why the standard library or a few lines of code
   do not cover it.
4. **Provenance is reported, not required.** The declaration says whether the
   package carries an attestation.
5. **The lockfile is committed, and CI installs from it** without resolving
   again.

A table below the References gives each tool's settings.

**What ontrack-engineering recommends, and why.**

| Key | Recommended value | Reason |
| --- | --- | --- |
| `admission.approver` | `person` | the agent asks **before** installing, because installing runs code. Asking costs one message; a wrong name can cost every secret the session reaches |
| `admission.install_scripts` | `ignored` | no package code runs at install time. Each exception is named, and admitted like a new package |
| `admission.first_party` | `none`, or the repositories you publish from | a release you built is not a stranger's. Listing someone else's repository trusts their build as your own |

With `person`, the agent asks with rule 3's declaration, as in
[Add a dependency](https://github.com/trivoallan/ontrack-engineering/blob/main/docs/how-to/add-a-dependency.md). With `ignored`,
[Keep install scripts off](https://github.com/trivoallan/ontrack-engineering/blob/main/docs/how-to/keep-install-scripts-off.md) gives each tool's
switch.

**Python has no exception.** Under `ignored`, a package with no wheel for your
platform is not admitted. Pick another, or rule `allowed` and name it in your
Consequences.

Everything below disappears when you rule, from this sentence up to the
Consequences heading, which stays. To rule, follow the steps in
[ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md).

## Consequences

### Positive

- An agent knows whether it may install a package now, or must ask first.
- A package installed by mistake runs nothing until something imports it.
- Every dependency in the manifest has a written reason and a source that
  review can follow.
- Additions and updates wait the same three days (ADR-0018).
- A repository that consumes its own releases gets them the day they
  ship, and the check names any exclusion no attestation backs.

### Negative

- `person` adds a round trip to every new package.
- `ignored` breaks packages that compile or download a binary at install
  time. npm and pnpm allow them by name; Python cannot, so such a package is
  not admitted.
- On npm, an install-script exception is decided only after a first
  install, with its scripts blocked.
- The name check relies on the agent reading a real source. Review checks
  it by following the source given in the declaration.
- A reported provenance is not a verified one, and in Python no installer
  verifies it.
- The check reads the attestations from the registry, so it needs the
  network when `.npmrc` excludes a package from the cooldown.

### Neutral

- Updates to existing dependencies remain ADR-0018's convention. What a
  repository publishes, and with which provenance, is not this ADR's
  convention.

## Alternatives Considered

### `approver: agent`

The agent installs on its own when the fixed rules hold. A legitimate
value with `install_scripts: ignored`, where a wrong name runs nothing
until imported. Without it, the first install of a squatted name runs that
name's code.

### Lifting the cooldown by hand for first-party packages

One `--min-release-age=0` on the command line. It leaves nothing in the
repository to review, and it lifts the window for every dependency the
command resolves, not only your own.

### `install_scripts: allowed`

Every package runs its install code: no exception to maintain, and npm's
behaviour before version 12. A wrong name, or a compromised version past
the cooldown, runs with the session's rights.

### A list of allowed or forbidden packages

ontrack-engineering cannot know your packages, and a denylist names only what is
already known to be bad. Both go stale; the fixed rules do not.

### Requiring provenance

Strong for what it covers, and it covers too little. Most packages on npm
and PyPI carry none, so the rule would be departed from at once.

### npm only, with "the equivalent" for Python

Shorter. The equivalent is where an agent guesses, and the import-name trap
has no npm counterpart to translate from.

### Python: allowing one source distribution by name

uv's `no-build-package` is a deny list, so applying `ignored` with it leaves
every new package unblocked. Pairing `no-build = true` with
`no-binary-package` relies on an interaction uv does not document. Neither
is recommended until a tool documents the exception.

## References

- Original to ontrack-engineering.
- [ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md): how ontrack-engineering ADRs are ruled on.
- [ADR-0004, languages](ADR-0004-languages.md): why npm and Python are the ecosystems tabulated.
- [ADR-0015, secrets](ADR-0015-secrets.md): the active leak that install code exploits.
- [ADR-0018, dependencies](ADR-0018-dependencies.md): updates, and the cooldown this ADR reuses.
- [ADR-0019, vulnerabilities](ADR-0019-vulnerabilities.md): scanning the dependencies once admitted.
- [ADR-0021, build provenance](ADR-0021-build-provenance.md): the provenance attestation the first-party exception reads.
- npm: [config](https://docs.npmjs.com/cli/v12/using-npm/config), [approve-scripts](https://docs.npmjs.com/cli/v12/commands/npm-approve-scripts), [audit signatures](https://docs.npmjs.com/cli/v11/commands/npm-audit), [`min-release-age-exclude`](https://github.com/npm/cli/blob/latest/workspaces/config/lib/definitions/definitions.js); pnpm: [build settings](https://pnpm.io/settings/build), [dependency resolution](https://pnpm.io/settings/dependency-resolution); uv: [settings](https://docs.astral.sh/uv/reference/settings/), [resolution](https://docs.astral.sh/uv/concepts/resolution/); pip: [install](https://pip.pypa.io/en/stable/cli/pip_install/), [secure installs](https://pip.pypa.io/en/stable/topics/secure-installs/); [pypi-attestations](https://github.com/pypi/pypi-attestations). Read on 2026-11-14; the cooldown exclusions read on 2026-12-12.

**The keys.**

| Key | What it holds | Allowed values |
| --- | --- | --- |
| `admission.approver` | who lets a new dependency in, **before it is installed** | `person`, `agent` |
| `admission.install_scripts` | whether package code runs at install time, outside named exceptions | `ignored`, `allowed` |
| `admission.first_party` | the repositories whose provenance lifts the cooldown, as `https://github.com/<owner>/<repo>` or `https://github.com/<owner>/*` | a list of repositories, or `none` |

**More on the context.**

- **Review comes too late.** A pull request shows the manifest after the install
  command ran. Review can still refuse the import; it cannot undo the install.
- **Two moments, two keys.** `approver` decides who lets a name in before it is
  installed. `install_scripts` decides what runs when it is, because asking
  first is a habit and habits fail.
- **The cooldown also delays your own releases.** A provenance attestation
  ([ADR-0021, build provenance](ADR-0021-build-provenance.md)) proves which repository built a
  version. That is what the cooldown waits to learn about a stranger's release.
- **Python has a trap npm does not.** `import yaml` comes from the distribution
  `PyYAML`, `import sklearn` from `scikit-learn`.

**More on the rules.**

- **Rule 2.** The exception names the package in the cooldown's exclusion list.
  CI verifies the attestation signatures (`npm audit signatures`), and the check
  reads which repository each one names.
- **Rule 3.** The cheapest dependency to admit is the one not added.
- **Rule 4.** Requiring an attestation would exclude most of npm and PyPI today.

**How each rule is written**, for the languages
[ADR-0004, languages](ADR-0004-languages.md) recommends. Another ecosystem applies the same
five rules with its own switches.

| Rule | npm | pnpm | Python, uv | Python, pip |
| --- | --- | --- | --- | --- |
| 2. cooldown | `min-release-age=3` in `.npmrc` | `minimumReleaseAge: 4320` in `pnpm-workspace.yaml` (minutes) | `exclude-newer = "3 days"` under `[tool.uv]` | `--uploaded-prior-to P3D` (pip 26.1), only with an index that serves upload times |
| 2. first-party exception | `min-release-age-exclude[]=<name>` in `.npmrc` | `minimumReleaseAgeExclude` in `pnpm-workspace.yaml` | `exclude-newer-package = { <name> = false }` under `[tool.uv]` | none |
| 4. provenance | `npm audit signatures` | none found | the PyPI project page; no installer verifies PEP 740 attestations, `pypi-attestations verify pypi` does | as uv |
| 5. lockfile in CI | `package-lock.json`, `npm ci` | `pnpm-lock.yaml`, `pnpm install --frozen-lockfile` | `uv.lock`, `uv sync --locked` | hashed `requirements.txt`, `pip install --require-hashes -r requirements.txt` |
| `install_scripts: ignored` | npm 12, by default | by default | `no-build = true` under `[tool.uv]` | `--only-binary :all:` |
| a named install exception | `allowScripts` in `package.json` | `allowBuilds` in `pnpm-workspace.yaml` | none | none |

With npm, a `before` date set in the same place wins over `min-release-age`.
`pylock.toml` (PEP 751) is left out: pip marks its support experimental.

**What the check does.** It refuses an empty or unknown value. For each
name `.npmrc` excludes with `min-release-age-exclude`, it reads the
provenance attestation of every version `package-lock.json` installs under
that name. It fails when one has none, or names a repository missing from
`first_party`. With an exclusion, a workflow must run `npm audit
signatures`.

**What the check does not see.** It reads neither the manifest's
`allowScripts` nor `pnpm-workspace.yaml` or `pyproject.toml`:
`install_scripts: ignored` with `ignore-scripts=true` passes it, and
review catches it.

**An empty key is not a value**: `approver` and `install_scripts` are
required, and `first_party` too once `.npmrc` excludes a package. The value is
written in this file and nowhere else; whoever needs it links here. See
ADR-0001 for the check command.

**Revisions.** What changed in the convention at each revision, and what
a repository that already ruled must rule on again.

- Revision 2: a new key, `admission.first_party`, and an exception to rule 2's cooldown for a package whose provenance names a listed repository. A `check:` line reads `.npmrc`'s exclusions against the attestations. Rule on `admission.first_party`; until you do, the check fails only if `.npmrc` excludes a package.
