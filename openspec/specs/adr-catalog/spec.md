# adr-catalog Specification

## Purpose
Lists the conventions ontrack-engineering ships to consuming repositories and
the traits each one asks for.

## Requirements

### Requirement: Shipped ADRs
ontrack-engineering SHALL ship exactly these ADRs:

| ADR | slug | status as shipped |
|---|---|---|
| ADR-0001 | record-architecture-decisions | accepted |
| ADR-0002 | localization | proposed |
| ADR-0003 | architecture | proposed |
| ADR-0004 | languages | proposed |
| ADR-0005 | validation | proposed |
| ADR-0006 | commits | proposed |
| ADR-0007 | tests | proposed |
| ADR-0008 | documentation | proposed |
| ADR-0009 | branching | proposed |
| ADR-0010 | architecture-documentation | proposed |
| ADR-0011 | forge-and-ci | proposed |
| ADR-0012 | delivery | proposed |
| ADR-0013 | frontend | proposed |
| ADR-0014 | work-tracking | proposed |
| ADR-0015 | secrets | proposed |
| ADR-0016 | changes | proposed |
| ADR-0017 | agent-tooling | proposed |
| ADR-0018 | dependencies | proposed |
| ADR-0019 | vulnerabilities | proposed |
| ADR-0020 | adding-dependencies | proposed |
| ADR-0021 | build-provenance | proposed |
| ADR-0022 | review-and-merge | proposed |
| ADR-0023 | license | proposed |
| ADR-0024 | code-scanning | proposed |
| ADR-0025 | tools | proposed |
| ADR-0026 | agent-identity | proposed |
| ADR-0027 | infrastructure | proposed |
| ADR-0028 | writing | proposed |
| ADR-0029 | reading-load | proposed |
| ADR-0030 | pipeline-optimization | proposed |
| ADR-0031 | task-runner | proposed |
| ADR-0032 | ci-cost-control | proposed |
| ADR-0033 | reviews | proposed |
| ADR-0034 | work-in-progress | proposed |

#### Scenario: Catalog matches the directory
- **WHEN** the `ADR-*.md` files in `adr/` are listed once all batches are done
- **THEN** they are exactly the thirty-four files in the table, with the slugs shown

#### Scenario: No other track is named
- **WHEN** `adr/` is searched for the name of the track these ADRs were first adapted from, or for one of its decision numbers
- **THEN** none is found

### Requirement: ADR-0001 describes the ruling mechanics
ADR-0001 SHALL ship `accepted`, at `revision: 5`, with the trait
`record-architecture-decisions.format` set to `nygard` (the template of
`/pm-skills:develop-adr`), and with
`check: npx --no-install ontrack-engineering-check ADR-0001`. Its Decision
SHALL state that the freeze of a ruled body applies to a repository's
ruling, that ontrack-engineering revises the ADRs it ships through `revision`, and
that a `Suggested skills` line changes no `revision`. It SHALL also state that
an ADR may carry a `check:` line that `ontrack check` runs once the ADR is
`accepted`, that a `check:` line and the scripts it calls change no
`revision`, that those scripts follow ontrack-engineering's package version, and that
a `check:` line ontrack-engineering adds to an ADR a repository has already ruled
reaches that repository's copy through `ontrack plan`, which reports the ADR
`check`, and `ontrack apply`, which reports it `synced` and writes only that
line. Its rule 7 SHALL state that the schema ontrack-engineering ships is run by
ADR-0001's own check on every ruled copy, that it refuses a half-ruled ADR,
and that nothing is copied or installed by hand; it SHALL name no `npx`
command and no release binary. Its rule 2 SHALL state that a repository's
own ADRs live in `docs/adr/local/`, numbered apart from any package's, that
ontrack names them `local/<name>`, and that ADR-0001's check refuses an ADR
file placed directly in `docs/adr/`; its rule 9 SHALL send a departure to
`docs/adr/local/`. Its Revisions list SHALL hold a `Revision 4:` entry saying
rule 7 changed and that there is nothing to rule on again, and a
`Revision 5:` entry saying that no key changed and that a repository moves
any ADR file in `docs/adr/` into `docs/adr/local/`.

#### Scenario: Consequences name no other track
- **WHEN** the Consequences of ADR-0001 are read
- **THEN** they name no other track and no source line

#### Scenario: Revised once for the new rules
- **WHEN** a repository that imported ADR-0001 at revision 4 runs `ontrack plan` after this change
- **THEN** ADR-0001 is reported `revised` from revision 4 to 5

#### Scenario: Check rules stated
- **WHEN** ADR-0001's Decision is read
- **THEN** it names `ontrack check`, the `check:` key, says that `check:` lines and their scripts change no `revision`, and says that `ontrack apply` writes a `check:` line added after a repository ruled the ADR

#### Scenario: Rule 7 runs through the check
- **WHEN** ADR-0001's rule 7 is read
- **THEN** it says `ontrack-engineering-check ADR-0001` runs the schema and refuses a half-ruled ADR, and names neither `npx @jackchuka/mdschema` nor a copy of `.mdschema.yml`

#### Scenario: Own ADRs have their own directory
- **WHEN** ADR-0001's rules 2 and 9 are read
- **THEN** they place the repository's own ADRs in `docs/adr/local/` and no longer say they live in `docs/adr/` itself

#### Scenario: Revision 5 tells what to move
- **WHEN** ADR-0001's Revisions list is read
- **THEN** its `Revision 5:` entry says no key changed and names the move into `docs/adr/local/`

### Requirement: Traits carried over unchanged
ADR-0002, ADR-0005, ADR-0006, ADR-0007 and ADR-0009 SHALL ask
these traits, with enum values in English:

| ADR | traits |
|---|---|
| ADR-0002 | `localization.language.default`, `documentation`, `commits`, `code`, `comments` |
| ADR-0005 | `validation.boundary`, `validation.data_files` |
| ADR-0006 | `commits.scopes`, `commits.tool` |
| ADR-0007 | `tests.coverage_target` |
| ADR-0009 | `branching.model`, `branching.merge`, `branching.prefixes` |

#### Scenario: Keys of the commits convention
- **WHEN** the `traits:` block of ADR-0006 is read
- **THEN** it has the keys `commits.scopes` and `commits.tool`

#### Scenario: Enum values in English
- **WHEN** the enum of `localization.language.default` in ADR-0002 is read
- **THEN** its values are `french` and `english`

### Requirement: Adapted traits
The remaining ADRs among ADR-0003 to ADR-0014 SHALL ask their traits as follows:
- ADR-0003 SHALL ask `architecture.pattern` only, recommending `hexagonal`.
- ADR-0010 SHALL ask `architecture.document` (`arc42`, `elsewhere`, `none`),
  recommending `arc42` as a `docs/architecture/arc42/` directory with one
  file per section, and `architecture.model` (a named architecture-as-code
  tool or `none`), recommending `likec4` in `docs/architecture/model/`, and
  `architecture.diagrams` (`mermaid`, `plantuml`, `none`) for diagrams the
  model does not cover, recommending `mermaid`. It SHALL NOT point to a template, since ontrack-engineering ships none.
- ADR-0004 SHALL ask `languages.main.name`, recommending Python or
  TypeScript, without reasoning that relies on a team's existing skills.
- ADR-0008 SHALL ask `docs.tool`, `docs.root` and `docs.audience`,
  recommending `starlight` (with its `docs` collection pointed at `docs/`)
  and `public`, with a `docs.tool` enum of `starlight`, `docusaurus`,
  `mkdocs` and `none`, and an
  `audience` enum of `single-user`, `team` and `public`.
- ADR-0011 SHALL ask `forge.gate`, from revision 2 `forge.audit`, and from
  revision 6 `forge.vendor` (`github`, `gitlab`), an absent `forge.vendor`
  reading as `github`.
- ADR-0012 SHALL ask `delivery.target` (`container`, `platform`, `package`,
  `none`), plus `delivery.environments`,
  `delivery.release_tool` (recommended `release-please`), `delivery.registry`
  and `deployment.manifests`.
- ADR-0013 SHALL ask `frontend.framework` as a free string, recommending
  `astro`, with no WCS theme trait.
- ADR-0014 SHALL ask `tracking.tool` (`github-issues`,
  `gitlab-issues`, `linear`, `jira`, `none`), recommending `github-issues`
  on GitHub and `gitlab-issues` on GitLab, `tracking.project`, not a Jira
  project key, `tracking.signals` and `tracking.labels`, and SHALL place its `Issue served` line in the first
  artefact of a change as ADR-0016 defines it.
- ADR-0016 SHALL ask `changes.framework` (`openspec`, `none`), recommending
  `openspec`, and `changes.schema` (a name `openspec schema validate`
  accepts, or `none`), recommending `spec-driven`, which OpenSpec ships, and
  naming `spec-driven-with-adr`, copied and adjusted so that its ADRs follow
  ADR-0001, as the step to take once the repository writes its own ADRs.

#### Scenario: Architecture split in two
- **WHEN** the `traits:` blocks of ADR-0003 and ADR-0010 are read
- **THEN** ADR-0003 has only `architecture.pattern` and ADR-0010 has `architecture.document`, `architecture.model` and `architecture.diagrams`

#### Scenario: No enterprise vocabulary
- **WHEN** the shipped ADRs are searched for `aresis`, `wcs`, `caas` or `paas` as trait keys or enum values
- **THEN** none is found

#### Scenario: GitHub assumed
- **WHEN** the `traits:` block of ADR-0011 is read as shipped
- **THEN** it contains `forge.vendor`, `forge.gate`, `forge.audit` and `forge.integration`, all empty

#### Scenario: GitLab issues accepted
- **WHEN** a ruled ADR-0014 holds `tracking.tool: gitlab-issues` and `tracking.project: group/subgroup/project`
- **THEN** the schema accepts it, and ADR-0014 gives `group/subgroup/project#123` as the form of a reference

#### Scenario: Recommended schema accepted in one step
- **WHEN** a repository accepts ADR-0016 with the recommended values and writes `schema: spec-driven` in `openspec/config.yaml`
- **THEN** the ADR-0016 check passes without copying any schema

### Requirement: ADR-0017 asks which agent host the repository uses
ADR-0017 SHALL ask `agent.hosts`, a list whose values are `claude-code`,
`opencode` and `copilot`, recommending `[claude-code]`. `[]` SHALL say that the repository
declares no agent tooling. ADR-0017 SHALL be at `revision: 3`. Its Revisions
list SHALL say that `agent.host` became `agent.hosts`, and that a repository
rules again by writing its former value as a one-item list, or `[]` for `none`;
and that revision 3 adds `copilot`, with nothing to rule on again for a
repository whose contributors do not use Copilot CLI.

Its Decision SHALL fix, for every repository whose list holds `claude-code`:
- skills arrive as plugins from the repository's own marketplace,
  `marketplace/.claude-plugin/marketplace.json`, named distinctly from any
  upstream marketplace, declared in `.claude/settings.json` through
  `extraKnownMarketplaces` (a `directory` source) and `enabledPlugins`;
- every entry of that marketplace pins its plugin to a full commit SHA in
  `sha`, and no third-party marketplace is enabled directly;
- a skill no marketplace publishes is copied into `.claude/skills/<name>/`
  at a tag, checked against a hash, and reviewed in the pull request,
  including its `allowed-tools`;
- an unpinned source, a `package.json` key and `npx -y` are forbidden;
- skills listed by an OpenSpec schema are installed only on explicit
  request, as ADR-0016 rule 3 says.

Its Decision SHALL fix, for every repository whose list holds `opencode`:
- the project configuration is committed as `opencode.json` at the root,
  and `.opencode/opencode.json` only when the repository needs one;
- every npm entry under `plugins` names an exact version
  (`<package>@<x.y.z>`), and every Git entry a full commit hash; a range, a
  tag or a bare name is forbidden;
- a local plugin under `.opencode/plugins/` is committed and reviewed like
  code;
- a vendored skill goes under `.claude/skills/<name>/` under the same rule
  as for `claude-code`, which opencode also reads, so a repository with
  both hosts keeps one copy;
- skills listed by an OpenSpec schema are installed only on explicit
  request, as ADR-0016 rule 3 says.

Its Decision SHALL fix, for every repository whose list holds `copilot`,
which means GitHub Copilot CLI:
- the Claude Code rules on the marketplace, `.claude/settings.json`, pinning,
  vendoring and forbidden sources apply, because Copilot CLI reads
  `extraKnownMarketplaces`, `enabledPlugins` and `hooks` from
  `.claude/settings.json`, the marketplace it points at, and
  `.claude/skills/`;
- each contributor trusts the folder in Copilot, after which Copilot CLI
  installs every enabled plugin at the commit its entry pins, with no
  install step;
- a committed `.github/copilot/settings.json` holds neither `enabledPlugins`
  nor `extraKnownMarketplaces`, since it takes precedence over
  `.claude/settings.json`;
- Copilot CLI does not read `permissions`, so a rule that must hold for it
  is a hook.
It SHALL name the Copilot CLI version and date these statements were read
from, and SHALL name Copilot's cloud coding agent and Copilot in VS Code as
not covered by `copilot`.

ADR-0017 SHALL say that opencode reads `AGENTS.md` and not `CLAUDE.md`, so
the rules ontrack writes reach both hosts. The list of plugins SHALL live in
each host's own files, not in a trait.

ADR-0017 SHALL ship with `check: npx --no-install ontrack-engineering-check ADR-0017`.
Its how-to-rule block SHALL say:
- that the line runs once the ADR is `accepted`;
- which file each host requires (`.claude/settings.json` for `claude-code` and
  for `copilot`; `opencode.json` or `.opencode/opencode.json`), and that the
  check reads none of them;
- that `[]` has nothing to check;
- that an unknown host and the revision 1 key `agent.host` fail.

#### Scenario: One trait
- **WHEN** the `traits:` block of ADR-0017 is read
- **THEN** it holds only `agent.hosts`, and no `agent.host`

#### Scenario: Pinned entries
- **WHEN** a repository has ruled ADR-0017 `accepted` with `claude-code` in `agent.hosts`
- **THEN** every plugin entry in its `marketplace/.claude-plugin/marketplace.json` has a `sha` of 40 lowercase hexadecimal characters, and every marketplace in `extraKnownMarketplaces` is a `directory` source inside the repository

#### Scenario: Pinned opencode plugins
- **WHEN** a repository has ruled ADR-0017 `accepted` with `opencode` in `agent.hosts`
- **THEN** every string or `package` entry under `plugins` in its `opencode.json` is a local path, a `<package>@<x.y.z>` exact version, or a Git specification ending in a 40-character commit hash

#### Scenario: Ruling again at revision 2
- **WHEN** a repository that ruled `agent.host: claude-code` reads ADR-0017's Revisions list
- **THEN** it learns to write `agent.hosts: [claude-code]`

#### Scenario: Contributor using Copilot CLI
- **WHEN** a repository rules `agent.hosts: [claude-code, copilot]` and a contributor works with Copilot CLI
- **THEN** ADR-0017 tells them to trust the folder in Copilot, says the enabled plugins then install at their pinned commits with nothing else to run, and says `permissions` in `.claude/settings.json` does not bind their sessions

#### Scenario: Copilot settings file
- **WHEN** a repository whose `agent.hosts` holds `copilot` commits a `.github/copilot/settings.json`
- **THEN** ADR-0017 forbids `enabledPlugins` and `extraKnownMarketplaces` in it

#### Scenario: Ruling again at revision 3
- **WHEN** a repository that ruled `agent.hosts: [claude-code]` reads ADR-0017's Revisions list after revision 3
- **THEN** it learns that nothing is to rule on again unless its contributors use Copilot CLI, in which case it adds `copilot`

### Requirement: ADR-0018 asks what keeps dependencies current
ADR-0018 SHALL ask `dependencies.updater` (`dependabot`, `renovate`,
`none`), recommending `dependabot`, and `dependencies.automerge` (`none`,
`patch`, `minor`), recommending `patch`. Its Decision SHALL fix, whatever
the repository rules:
- automerge other than `none` requires `forge.gate: blocking` (ADR-0011);
- no update is proposed before a cooldown of at least three days after its
  release;
- updates to GitHub Actions are never merged automatically;
- major updates are always reviewed by a person;
- the ecosystems watched follow from tracked files, and an ecosystem no
  file justifies is not configured.
It SHALL state that Dependabot does not merge by itself, and that the
workflow that merges its pull requests obeys ADR-0011's rules.

#### Scenario: Two traits
- **WHEN** the `traits:` block of ADR-0018 is read
- **THEN** it holds exactly `dependencies.updater` and `dependencies.automerge`

#### Scenario: Automerge without a blocking gate
- **WHEN** a repository rules `dependencies.automerge: patch` while its ADR-0011 rules `forge.gate: informative`
- **THEN** ADR-0018's Decision names that combination as forbidden

#### Scenario: Actions excluded from automerge
- **WHEN** a repository that ruled `dependencies.automerge: patch` receives a patch update of a SHA-pinned action
- **THEN** ADR-0018's Decision requires a person to merge it

#### Scenario: Original to ontrack-engineering
- **WHEN** ADR-0018's References are read
- **THEN** they state that the ADR is original to ontrack-engineering

### Requirement: ADR-0006 ships its check
ADR-0006 SHALL ship with a `check:` line calling `ontrack-engineering-check ADR-0006`,
at `revision: 1`. Its how-to-rule block SHALL say that the line runs once the
ADR is `accepted`, what it does for each `commits.tool` value, that
`commitlint` requires `@commitlint/cli` and `@commitlint/config-conventional`
in the repository, and that `--from <ref>` may be appended when the base is not
`origin/HEAD`.

#### Scenario: Check line without a revision bump
- **WHEN** ADR-0006 is read straight from ontrack-engineering after this change
- **THEN** it holds the `check:` line and its `revision` is `1`

#### Scenario: How-to-rule explains the check
- **WHEN** ADR-0006's how-to-rule block is read
- **THEN** it names what the check does for `commitlint`, `hook` and `none`

### Requirement: ADR-0019 asks what a release contains and what blocks on its vulnerabilities
ADR-0019 SHALL ask `vulnerabilities.sbom` (`cyclonedx`, `spdx`, `none`),
recommending `cyclonedx`, `vulnerabilities.scanner` (a tool name or
`none`), recommending `grype`, and `vulnerabilities.fail_on` (`critical`,
`high`, `medium`, `low`, `none`), recommending `critical`. Its Decision
SHALL fix, whatever the repository rules:
- `fail_on` other than `none` requires `forge.gate: blocking` (ADR-0011);
- the scan runs on every pull request and on a schedule, at least weekly,
  and reads the development dependencies;
- only a vulnerability with a fixed version fails the check;
- an agent never silences a finding by an ignore rule, a lower threshold or
  a removed job; an ignore rule it proposes is approved or merged by a
  person, as ADR-0022's `review.by` says;
- every ignore rule names one vulnerability and gives a reason;
- the SBOM is built by the release job from what is released and published
  with the release;
- a vulnerability not yet public, in a dependency or in the repository's
  own code, is written only in the forge's private channel until its
  advisory is published; an agent sorts a finding by whether it names the
  lower-trust principal, its input, the control, the boundary crossed and
  the result, and asks a person when it names only part of them; and the
  repository has a `SECURITY.md` and private reporting.
ADR-0011's stage table SHALL list a `scan` stage conditioned on
`vulnerabilities.scanner`, without a change to ADR-0011's `revision`.
ADR-0019's `revision` SHALL NOT change for the reference to `review.by`.

#### Scenario: Three traits
- **WHEN** the `traits:` block of ADR-0019 is read
- **THEN** it holds exactly `vulnerabilities.sbom`, `vulnerabilities.scanner` and `vulnerabilities.fail_on`

#### Scenario: Blocking scan without a blocking gate
- **WHEN** a repository rules `vulnerabilities.fail_on: critical` while its ADR-0011 rules `forge.gate: informative`
- **THEN** ADR-0019's Decision names that combination as forbidden

#### Scenario: Agent meets a red scan
- **WHEN** an agent's change fails the scan on a vulnerability with no fixed version
- **THEN** ADR-0019's Decision lets it only propose an ignore rule with a reason, for a person to approve or merge as ADR-0022's `review.by` says

#### Scenario: Scan stage exists
- **WHEN** ADR-0011's stage table is read
- **THEN** it has a `scan` row conditioned on `vulnerabilities.scanner` and its `revision` is `1`

#### Scenario: Original to ontrack-engineering
- **WHEN** ADR-0019's References are read
- **THEN** they state that the ADR is original to ontrack-engineering

#### Scenario: Development dependencies in the example
- **WHEN** ADR-0019's pipeline example is read
- **THEN** Syft writes the SBOM with `SYFT_JAVASCRIPT_INCLUDE_DEV_DEPENDENCIES` set to `true`, and Grype scans that SBOM

#### Scenario: Agent fixes an unpublished vulnerability
- **WHEN** an agent finds a vulnerability with no published advisory
- **THEN** ADR-0019's Decision forbids describing it in an issue, a change artefact, a pull request, a commit message or a release note, and names a draft security advisory on GitHub and a confidential issue on GitLab as where it goes

#### Scenario: Agent names part of a finding
- **WHEN** an agent names the input and the control but no lower-trust principal that reaches them
- **THEN** ADR-0019's Decision has it write nothing public and ask a person

#### Scenario: Hardening note
- **WHEN** an agent names neither a lower-trust principal nor a boundary crossed
- **THEN** ADR-0019's Decision calls it a hardening note, which may be written in public

### Requirement: ADR-0020 asks who lets a new dependency in
ADR-0020 SHALL be at revision 2 and ask `admission.approver` (`person`,
`agent`), recommending `person`, `admission.install_scripts` (`ignored`,
`allowed`), recommending `ignored`, and `admission.first_party` (a list of
`https://github.com/<owner>/<repo>` or `https://github.com/<owner>/*`, or
`none`), recommending `none` or the repositories the repository publishes
from. It SHALL carry a `check:` line. Its Decision SHALL fix, whatever the repository
rules:
- the name of a new dependency comes from the package's own documentation
  or repository, and the registry entry matches that source;
- the version added was published at least three days earlier, as ADR-0018
  rule 2, except a package whose provenance attestation names a repository
  listed in `admission.first_party`, excluded from the cooldown by name,
  its dependencies still waiting, its signatures verified in CI with
  `npm audit signatures`;
- the pull request that adds a dependency declares its name, its version,
  why it is needed, and why the standard library or a few lines of code do
  not cover it;
- that declaration states whether the package carries registry signatures
  or a provenance attestation, without requiring either;
- the lockfile is committed and CI installs from it.
It SHALL state that with `admission.approver: person` the agent asks before
installing, not at review, because installing already runs the package's
install code unless `admission.install_scripts` is `ignored`.
For each fixed rule and for `admission.install_scripts`, it SHALL give the
mechanism for npm and for Python. For Python it SHALL name uv's mechanism,
and pip's where it differs, and it SHALL state that a wheel runs no install
code while a source distribution does, and that neither uv nor pip offers
a documented exception for one package, so under `ignored` a Python
package with no wheel for the platform is not admitted. It SHALL state that in Python the
name installed is the distribution name, never the import name.

#### Scenario: Two traits
- **WHEN** the `traits:` block of ADR-0020 is read
- **THEN** it holds exactly `admission.approver`, `admission.install_scripts` and `admission.first_party`

#### Scenario: Asking before installing
- **WHEN** an agent in a repository that ruled `admission.approver: person` needs a package not in its manifest
- **THEN** ADR-0020's Decision requires it to ask a person before running the install command

#### Scenario: Undeclared addition
- **WHEN** a pull request adds an entry to a dependency manifest without naming it, its version, its reason and why the standard library does not cover it
- **THEN** ADR-0020's Decision names that pull request as breaking a fixed rule

#### Scenario: Import name is not the distribution name
- **WHEN** a Python module does `import yaml` and the package is missing
- **THEN** ADR-0020's Decision requires the agent to install the distribution its documentation names, `PyYAML`, and not a package called `yaml`

#### Scenario: Install code off in a Python repository
- **WHEN** a Python repository rules `admission.install_scripts: ignored`
- **THEN** ADR-0020 shows how uv and pip refuse source distributions, and states that a package with no wheel for the platform is not admitted: the person picks another package, or the repository rules `allowed` and names the cost

#### Scenario: Provenance not required
- **WHEN** a package without a provenance attestation is admitted with its declaration
- **THEN** ADR-0020's Decision allows it

#### Scenario: Original to ontrack-engineering
- **WHEN** ADR-0020's References are read
- **THEN** they state that the ADR is original to ontrack-engineering

#### Scenario: First-party release
- **WHEN** a repository that lists `https://github.com/o/pkg` in `admission.first_party` installs `@o/pkg` the day it is published, and its provenance names that repository
- **THEN** ADR-0020's Decision allows it, with `@o/pkg` named in `.npmrc`'s `min-release-age-exclude`, and shows the pnpm and uv equivalents

### Requirement: ADR-0021 asks what proves where an artifact was built
ADR-0021 SHALL ask `supply_chain.build_level` (`0`, `1`, `2`, `3`), the SLSA
v1.x Build track level of the repository's published artifacts,
recommending `2`: a provenance signed by the hosted build platform
(`actions/attest-build-provenance`, `npm publish --provenance`, or PyPI
Trusted Publishing with PEP 740 attestations). Its Decision SHALL fix,
whatever the repository rules:
- the key applies when ADR-0012's `delivery.target` is `package` or
  `container`, whatever `delivery.release_tool` says; otherwise the ADR is
  ruled `rejected`;
- a provenance is worth only its verification, and the ADR names the
  consumer-side commands (`npm audit signatures`, `gh attestation verify`,
  and `pypi-attestations verify pypi` as a manual step for Python, which no
  installer verifies) and ADR-0020's admission rule;
- the recommendation states level `2`'s precondition on a private
  repository (npm provenance needs a public source repository, GitHub
  attestations need GitHub Enterprise Cloud);
- the provenance is produced by the publishing workflow, under ADR-0011's
  rules, never on a workstation.
Its Alternatives Considered SHALL state the cost of level `3`.

#### Scenario: One trait
- **WHEN** the `traits:` block of ADR-0021 is read
- **THEN** it holds exactly `supply_chain.build_level`

#### Scenario: A repository that publishes nothing
- **WHEN** a repository's ADR-0012 rules `delivery.target: none`
- **THEN** ADR-0021's Decision tells it to rule ADR-0021 `rejected`

#### Scenario: A repository that publishes by hand
- **WHEN** a repository's ADR-0012 rules `delivery.target: package` and `delivery.release_tool: manual`
- **THEN** ADR-0021's Decision says the key applies to it

#### Scenario: Verification is named
- **WHEN** ADR-0021's Decision is read
- **THEN** it names `npm audit signatures`, `gh attestation verify`, `pypi-attestations verify pypi` and ADR-0020

#### Scenario: Private repository precondition
- **WHEN** ADR-0021's recommendation and Negative consequences are read
- **THEN** they state that npm provenance needs a public source repository and GitHub attestations on a private repository need GitHub Enterprise Cloud

#### Scenario: Level 3 has a cost
- **WHEN** ADR-0021's Alternatives Considered are read
- **THEN** level `3` is listed with an isolated builder and the cost it adds

#### Scenario: Original to ontrack-engineering
- **WHEN** ADR-0021's References are read
- **THEN** they state that the ADR is original to ontrack-engineering

### Requirement: ADR-0018 names the auto-merge setting
ADR-0018's how-to-rule block SHALL say that, with `dependabot` and
`dependencies.automerge` `patch` or `minor`, the check reads in GitHub
Actions that "Allow auto-merge" is on, that the step needs `GH_TOKEN`, and
that the setting is not read outside GitHub Actions. ADR-0018 SHALL be at
revision 2, with a Revisions entry saying nothing is to be ruled on again.

#### Scenario: Setting named
- **WHEN** ADR-0018's how-to-rule block is read
- **THEN** it names "Allow auto-merge", `GH_TOKEN`, and its `revision` is `2`

### Requirement: Wiring ADRs ship their check
ADR-0008, ADR-0010, ADR-0011, ADR-0012, ADR-0018, ADR-0021 and ADR-0024
SHALL
each ship with `check: npx --no-install ontrack-engineering-check <number>`, at their
current `revision`. Each how-to-rule block SHALL say that the line runs once
the ADR is `accepted`, which files the check looks for, that it checks
presence only, and that a value it has no row for passes with "nothing to
check". ADR-0011's SHALL add, from revision 7, that with `forge.gate: blocking`
the check reads in CI the setting that makes the pipeline required (a
ruleset requiring a status check on GitHub, "Pipelines must succeed" on
GitLab), and, from revision 2, that with
`forge.audit: zizmor` the check also runs zizmor on the workflows, so for
that key it checks content, not presence.

#### Scenario: Check line without a revision bump
- **WHEN** ADR-0018 is read straight from ontrack-engineering after this change
- **THEN** it holds `check: npx --no-install ontrack-engineering-check ADR-0018` and its `revision` is `1`

#### Scenario: How-to-rule names the files
- **WHEN** ADR-0018's how-to-rule block is read
- **THEN** it names `.github/dependabot.yml` for `dependabot` and says that `none` has nothing to check

#### Scenario: Gate setting named
- **WHEN** ADR-0011's how-to-rule block is read
- **THEN** it says that with `blocking` the check reads the ruleset in GitHub Actions, and its `revision` is `7`

### Requirement: ADR-0009, ADR-0015 and ADR-0016 ship their check
ADR-0009, ADR-0015 and ADR-0016 SHALL each ship with
`check: npx --no-install ontrack-engineering-check <number>`, at their current
`revision`. Each how-to-rule block SHALL say that the line runs once the ADR
is `accepted`, what the check runs for each value, which tool it needs
installed, and what it does not check: for ADR-0009, that in GitHub Actions
it reads the repository's merge settings against `branching.merge` and
`branching.model` and needs `GH_TOKEN`, not outside it; that on GitLab it
reads them in GitLab CI with a `GITLAB_TOKEN` the project provides, and not
without it; that a tool branch (`release-please--…`, `releaser-pleaser--…`,
`dependabot/…`, `renovate/…`) has nothing to check only when ADR-0012 or ADR-0018
names its tool, so ADR-0012 and ADR-0018 are to be ruled with or before it, and that
`--branch <name>` may be appended; for ADR-0015, `secrets.storage`, that
`--from <ref>` may be appended, and that a local hook skipped with
`--no-verify` is what this check catches in CI; for ADR-0016, that it also
runs `openspec validate --all`.

#### Scenario: Check line without a revision bump
- **WHEN** ADR-0015 is read straight from ontrack-engineering after this change
- **THEN** it holds `check: npx --no-install ontrack-engineering-check ADR-0015` and its `revision` is `1`

#### Scenario: How-to-rule names the tool
- **WHEN** ADR-0015's how-to-rule block is read
- **THEN** it says the check runs `gitleaks` on the branch's commits and that `gitleaks` must be installed where it runs

#### Scenario: Unchecked keys named
- **WHEN** ADR-0009's how-to-rule block is read
- **THEN** it says the merge settings are not read outside CI, nor on GitLab without `GITLAB_TOKEN`

#### Scenario: Merge settings named
- **WHEN** ADR-0009's how-to-rule block is read
- **THEN** it says the check reads the repository's merge settings in GitHub Actions, that the step needs `GH_TOKEN`, and its `revision` is `2`

#### Scenario: Tool branches named
- **WHEN** ADR-0009's how-to-rule block is read
- **THEN** it says a branch starting with `release-please--`, `releaser-pleaser--`, `dependabot/` or `renovate/` has nothing to check only when ADR-0012 `delivery.release_tool` or ADR-0018 `dependencies.updater` names that tool, and tells the reader to rule those ADRs with or before it

### Requirement: ADR-0012 asks what accompanies a version
ADR-0012 SHALL ask `delivery.release_notes`, with the values `changelog`,
`highlights` and `none`, and SHALL recommend `highlights`. `changelog` SHALL
mean the generated changelog alone. `highlights` SHALL mean the changelog
plus a short text for readers that heads the release's notes on the forge;
a release SHALL NOT be finished until that text is written. `none` SHALL
mean there are no versions, and SHALL be the value when
`delivery.release_tool` is `none`. The highlights SHALL name every ADR the
release revises, where the repository ships ADRs. ADR-0012's References
SHALL name `deliver-release-notes` from `pm-skills@product-on-purpose` on
its Suggested skills line. Adding the key SHALL raise ADR-0012 to revision
3.

#### Scenario: Key shipped without a value
- **WHEN** ADR-0012 is read straight from ontrack-engineering
- **THEN** its `traits:` block holds `delivery.release_notes` with no value, and its `revision` is 3

#### Scenario: Recommendation is reasoned
- **WHEN** ADR-0012's Decision section is read
- **THEN** it recommends `highlights` and says the changelog lists commits for whoever maintains the repository while the highlights tell a consumer what the release brings and what they must do

#### Scenario: No versions
- **WHEN** a repository rules `delivery.release_tool: none`
- **THEN** ADR-0012 tells it to rule `delivery.release_notes: none`

#### Scenario: Suggested skill
- **WHEN** ADR-0012's References are read
- **THEN** its Suggested skills line names `deliver-release-notes` from `pm-skills@product-on-purpose`

### Requirement: ADR-0012 states the definition of done of a change
ADR-0012 SHALL state, without a key, that the last tasks of any change are
that its pipeline passes on the pull request once a pipeline file exists, and
that the same pull request updates the documentation the change makes false.
It SHALL say that what a check can verify belongs in a check, and that
review covers the rest. It SHALL place no task at the release itself
except the highlights, when `delivery.release_notes` is `highlights`.
ADR-0012's Suggested skills line SHALL also name
`verification-before-completion` from `superpowers@superpowers-marketplace`.

#### Scenario: Behaviour change without documentation
- **WHEN** an agent finishes a change that alters what a page of the repository's documentation describes
- **THEN** ADR-0012 tells it to update that page in the same pull request, not in a later one or at release time

#### Scenario: Nothing to do at release with `changelog`
- **WHEN** a repository rules `delivery.release_notes: changelog`
- **THEN** ADR-0012 asks for no act when a release is made

#### Scenario: Skill for the definition of done
- **WHEN** ADR-0012's References are read
- **THEN** its Suggested skills line names `verification-before-completion` from `superpowers@superpowers-marketplace`

### Requirement: User documentation and architecture documentation are ruled apart
ADR-0008 SHALL govern only the documentation written for whoever uses the
product: `docs.root`, `docs.audience`, `docs.channels` and Diátaxis SHALL
apply to it alone, and its `rejected` SHALL mean "no user documentation",
whatever ADR-0010 rules. ADR-0010 SHALL take nothing from ADR-0008 but a
possible shared site, and SHALL say that the audience of the architecture
document and of the ADRs is the repository's visibility, observed rather
than asked. Neither ADR SHALL say that a path moves with `docs.root`: the
ADRs stay in `docs/adr/`, the architecture document in
`docs/architecture/arc42/` and the model in `docs/architecture/model/`.
ADR-0010 SHALL be at `revision: 2`. ADR-0008 SHALL be at `revision: 3`,
whose Revisions entry says that `docs.channels` was added and that a
repository whose `docs.tool` is not `none` must rule on it.

#### Scenario: No path follows docs.root
- **WHEN** ADR-0008 and ADR-0010 are searched for a path said to move with `docs.root`
- **THEN** none is found

#### Scenario: The glob snippet warns of what it publishes
- **WHEN** ADR-0008 shows the Starlight `glob` loader over `./docs`
- **THEN** it says the pattern also publishes `adr/` and `architecture/`, and shows how to exclude them

#### Scenario: Revision 3 entry
- **WHEN** ADR-0008's Revisions list is read
- **THEN** its `Revision 3:` entry names `docs.channels` and says who must rule on it

### Requirement: ADR-0023 asks under which licence others may use the repository
ADR-0023 "License" SHALL ask one trait, `license.spdx`, holding a free SPDX
license expression, with the recommended value `MIT`. It SHALL name
`Apache-2.0` for when a patent grant matters, `UNLICENSED` for a private
repository, and SHALL accept compound expressions. Its Decision SHALL fix
that the root manifest's licence field (`license` in `package.json`,
`[project] license` in `pyproject.toml`) holds the trait, and that a licence
file is committed at the root unless the value is `UNLICENSED`. It SHALL say
in prose that the copyright holder is the organisation owning the
repository, or else the ADR's `authors:`, and SHALL NOT make it a key. It
SHALL say why ontrack-engineering itself ships under MIT-0. It SHALL leave dependency
licence compliance to ADR-0019's exclusion. It SHALL ship with
`check: npx --no-install ontrack-engineering-check ADR-0023`, and its how-to-rule
block SHALL say that the check reads neither the licence text nor manifests
outside the root.

#### Scenario: One trait
- **WHEN** ADR-0023's frontmatter is read as shipped
- **THEN** it holds `license.spdx` with an empty value, `status: proposed` and `revision: 1`

#### Scenario: Agent creating a manifest
- **WHEN** an agent creates `package.json` in a repository that rules `license.spdx: MIT`
- **THEN** ADR-0023 tells it to write `"license": "MIT"` and a `LICENSE` file, which `npm init` leaves out

#### Scenario: Holder not a key
- **WHEN** ADR-0023's traits are listed
- **THEN** there is no key for the copyright holder, and the Decision names who holds it

#### Scenario: Original to ontrack-engineering
- **WHEN** ADR-0023's References are read

### Requirement: ADR-0024 asks what analyses the repository's own code
ADR-0024 "Code scanning" SHALL ask two traits:
- `code_scanning.tool`, a free string recommending `codeql`, accepting any tool that writes SARIF, naming `semgrep` for a private repository without GitHub Code Security, and accepting `none`;
- `code_scanning.fail_on` (`critical`, `high`, `medium`, `low`, `none`), recommending `high`.

It SHALL give the reason `high` differs from ADR-0019's `critical`: the
finding is in the repository's own code, and the agent that wrote it can fix
it at once. Its Decision SHALL fix, whatever the repository rules:
1. no blocking scan without `forge.gate: blocking`; blocking goes through the ruleset rule that requires code scanning results, which the check does not verify;
2. the scan runs in a workflow (CodeQL's advanced setup), with its actions pinned by SHA and, for CodeQL, `tools: linked` so that the bundle and its default queries follow the pinned action, on every pull request and every push to the default branch. Its results go to GitHub code scanning as SARIF, as ADR-0019's scanner's do, or stay a job artifact where the plan does not allow the upload. CodeQL blocks through the ruleset rule that requires code scanning results, with its security-alert threshold at `fail_on`. Any other tool blocks through its own exit code at `fail_on`. Default setup alone does not satisfy the ADR;
3. all code is scanned, tests included;
4. dismissing an alert, excluding a path (`paths-ignore`, `paths`, a tool's own ignore file) or removing a query or rule (`query-filters`, a narrower suite or ruleset) silences a finding: the agent may propose one with its reason, and a person merges or dismisses (ADR-0019 rule 4, ADR-0022);
5. workflows are `forge.audit`'s concern (ADR-0011), not this ADR's.

It SHALL state that pinning `github/codeql-action` by SHA does not pin the
CodeQL bundle on github.com unless `tools: linked` is set, and that with it
a scheduled scan adds nothing. It SHALL
ship with `check: npx --no-install ontrack-engineering-check ADR-0024`. ADR-0019's
"Not concerned" paragraph SHALL link to ADR-0024 for static analysis,
without changing ADR-0019's `revision:`.

#### Scenario: Two traits
- **WHEN** ADR-0024's frontmatter is read as shipped
- **THEN** it holds `code_scanning.tool` and `code_scanning.fail_on` with empty values, `status: proposed` and `revision: 1`

#### Scenario: Agent narrows the scan
- **WHEN** an agent meets a CodeQL alert in a test file
- **THEN** ADR-0024 tells it to fix the code or to propose a dismissal or exclusion with its reason, not to add `paths-ignore` and merge it

#### Scenario: Private repository
- **WHEN** a private repository without GitHub Code Security reads ADR-0024
- **THEN** it finds `semgrep` named as the value, blocking through its exit code at `fail_on`, with `none` acceptable

#### Scenario: Another tool's threshold
- **WHEN** a public repository rules `code_scanning.tool: semgrep` and `fail_on: high`
- **THEN** ADR-0024 tells it to block on Semgrep's exit code for high findings and to upload its SARIF to code scanning, and says the ruleset's security-alert threshold is not relied on for Semgrep

#### Scenario: CodeQL bundle pinned
- **WHEN** an agent writes the CodeQL workflow
- **THEN** ADR-0024 tells it to pin the actions by SHA and set `tools: linked`

#### Scenario: Original to ontrack-engineering
- **WHEN** ADR-0024's References are read
- **THEN** they say it is original to ontrack-engineering and hold the key table

### Requirement: ADR-0011 revision 2 audits the workflows
ADR-0011 SHALL move to `revision: 2` and SHALL add one key, `forge.audit`,
with `zizmor` recommended and `none` accepted. Its Revisions list SHALL say
that revision 2 adds `forge.audit` and that only that key needs a ruling.
With `forge.audit: zizmor`, its Decision SHALL fix:
1. a workflow job runs zizmor on pull requests, through `zizmorcore/zizmor-action` pinned by SHA (rule 3), with its online audits using the job's `GITHUB_TOKEN`;
2. a finding is silenced only by an inline `# zizmor: ignore[<audit>]` comment that gives its reason; the agent proposes it, a person merges it (ADR-0019 rule 4, ADR-0022). A `zizmor.yml` that loosens a policy is not a way to silence;
3. every action is pinned by hash, including GitHub's own (`actions/*`), whatever zizmor's default policy allows.

Its stage table SHALL gain an `audit` stage that exists when `forge.audit` is
not `none`. Its Consequences SHALL say which of rules 1 to 5 zizmor covers
and which stay with review (rule 1 and rule 4), and SHALL NOT say that no
tool enforces rules 3 to 5. What actionlint and zizmor flag, measured with
their versions, SHALL live on the evidence page its References link to.

#### Scenario: Revision 2
- **WHEN** ADR-0011 is read straight from ontrack-engineering after this change
- **THEN** it holds `revision: 2` or above, a `forge.audit` key, and a Revisions line naming `forge.audit` as the key to rule on

#### Scenario: An agent meets a finding
- **WHEN** zizmor reports `template-injection` on a workflow an agent wrote
- **THEN** ADR-0011 tells the agent to fix the step, or to propose an inline ignore with its reason for a person to merge, not to add the ignore and merge it

#### Scenario: Rules still left to review
- **WHEN** ADR-0011's Consequences are read
- **THEN** they name rule 1 (deploy only from the default branch) and rule 4 (no secret in a log) as not covered by zizmor

### Requirement: ADR-0025 asks where tools outside the package manager are pinned
ADR-0025 SHALL ask, through one trait `tools.manager` (`mise`, `aqua`,
`script`, `none`), how a tool outside the package manager is installed and
pinned. Its Decision SHALL fix, whatever the repository rules:
- one place holds each named tool's version and checksum;
- that place serves the workstation, the runner and an agent session;
- a tool manager is installed pinned, under ADR-0020;
- the ADR states what keeps the pins current.

It SHALL ship with `check: npx --no-install ontrack-engineering-check ADR-0025`, at
revision 1. Its how-to-rule block SHALL say what the check lists (the tools
that `secrets.guard` and `forge.audit` name in accepted, not superseded
ADRs), that with `mise` it fails on a tool ontrack-engineering knows that mise does
not find, and only notes an unforeseen one, and that with `script` or
`aqua` it lists without verifying. Its Neutral consequence SHALL say that a
tool named by a trait the check does not know, or whose binary has another
name than the value, is left to review.

#### Scenario: One trait
- **WHEN** the `traits:` block of ADR-0025 is read
- **THEN** it holds exactly `tools.manager`, empty, with `revision: 1`

#### Scenario: One tool
- **WHEN** a repository has a single tool outside the package manager
- **THEN** ADR-0025 says `script` can be the right value and states its cost

#### Scenario: Same list everywhere
- **WHEN** a tool named by an accepted ADR is needed on a workstation, a runner and an agent session
- **THEN** ADR-0025's Decision requires all three to read the one place holding its version and checksum

#### Scenario: Original to ontrack-engineering
- **WHEN** ADR-0025's References are read
- **THEN** they say it is original to ontrack-engineering and hold the key table

#### Scenario: Check line without a revision bump
- **WHEN** ADR-0025 is read straight from ontrack-engineering after this change
- **THEN** it holds `check: npx --no-install ontrack-engineering-check ADR-0025` and its `revision` is `1`

#### Scenario: Neutral consequence names what review keeps
- **WHEN** ADR-0025's Neutral consequences are read
- **THEN** they no longer say that no check verifies the pins, and they name what is left to review

### Requirement: ADR-0015 and ADR-0011 say where their tool comes from
The how-to-rule blocks of ADR-0015 (gitleaks) and ADR-0011 (zizmor) SHALL
say that the check never takes the tool from `node_modules/.bin`, that it
takes it from mise when ADR-0025 rules `tools.manager: mise`, and from
`PATH` otherwise, and SHALL link ADR-0025. They SHALL NOT recommend an
unpinned install (`brew`, `pipx`, `uvx` without a version). No `revision`
SHALL move.

#### Scenario: ADR-0015 points to ADR-0025
- **WHEN** ADR-0015's how-to-rule block is read
- **THEN** it says the check takes `gitleaks` from mise when ADR-0025 rules `mise`, from `PATH` otherwise, never from `node_modules/.bin`, and its `revision` is `1`

#### Scenario: ADR-0011 drops unpinned installs
- **WHEN** ADR-0011's how-to-rule block is read
- **THEN** it names no `brew`, `pipx` or `uvx` install for zizmor and links ADR-0025

### Requirement: ADR-0022 asks where the review happens
ADR-0022 "Review and merge" SHALL ask two traits, `review.by` and
`review.approvals`. `review.by` says where the review a person does
happens. Its values are:
- `maintainer`: the merge of the one person who keeps the repository is the review;
- `peer`: the approval of the latest push by an account other than the one that opened the pull request is the review;
- `agent`: no person reviews.

It SHALL recommend `maintainer` and say that `peer` is the value once
another account can approve. It SHALL say that `agent` is acceptable for a
repository nobody depends on, when the ADR's text gives the reason.

`review.approvals` SHALL hold the number of approvals the default branch's
ruleset requires, as a whole number:
- `0` with `maintainer` and with `agent`, because a maintainer cannot approve their own pull request and the agent never approves;
- `1` or more with `peer`, recommending `1`.

ADR-0022 SHALL say that this number is the repository's own choice, and
that it changes nothing the agent does. Its Context SHALL NOT assume the size of the repository's team. ADR-0022 SHALL
hold a `Revision 2:` entry. That entry SHALL say that
`review.merge_by` and ADR-0011's `forge.review` are replaced by
`review.by` and `review.approvals`, and SHALL give the mapping:
- `forge.review: author` with `merge_by: person` becomes `maintainer` with `approvals: 0`;
- `forge.review: peer` becomes `peer` with the number of approvals the ruleset already requires, at least `1`;
- `merge_by: agent` becomes `agent` with `approvals: 0`.

Its `instructions:` SHALL hold rules 1 to 3, and its Decision SHALL name
them as rules 1 to 3 without repeating them, then fix rules 4 to 6:
1. whatever the value, the agent opens the pull request ready for review, says when its checks are green, and never approves a pull request, its own or another's, under any account;
2. with `maintainer`, the agent merges nothing: not with `gh pr merge`, not with `--auto`, not through the API, not by pushing to the default branch;
3. with `peer`, the agent may merge once GitHub accepts the merge, and never by working around the ruleset;
4. with `agent`, the agent merges once the checks are green;
5. a bot that a workflow runs under another ADR's ruling is not an agent session, and ADR-0018's automerge is that exception;
6. a review the agent runs is advice and never stands in for the person's merge or approval.

It SHALL describe the ruleset on the default branch that each value needs:
- `maintainer`: a pull request is required, with zero approvals;
- `peer`: `review.approvals` approvals, stale approvals dismissed on push, and the most recent push approved;
- `agent`: a pull request is required, with zero approvals.

For every value, the bypass list SHALL be empty, except the Dependabot
bypass ADR-0018 names under `peer`. It SHALL state what `maintainer` leaves
beside each value of ADR-0011's `forge.gate`:
- with `none`, no control but the maintainer's reading;
- with `blocking`, the pipeline and that reading;
- with `informative`, the maintainer alone decides on a red.

It SHALL name `CODEOWNERS` as outside its convention. For each host of
ADR-0017's `agent.hosts`, it SHALL show the deny entries each value needs:
- for `claude-code`, the `.claude/settings.json` entries;
- for `copilot`, the `PreToolUse` hook in `.claude/settings.json`: one
  entry matching the `Bash` tool, holding a command hook per command that
  exits `2` with a message on standard error when the tool input contains
  `gh pr review` and, with `maintainer`, `gh pr merge`; and that Copilot
  CLI ignores the `claude-code` deny entries, while Claude Code honours the
  hook too;
- for `opencode`, the `shell` deny rules for `gh pr review *` and, with
  `maintainer`, `gh pr merge *`, placed last in the `permissions` array of
  `opencode.json`, since opencode applies the last rule that matches.

ADR-0022 SHALL hold a `Revision 3:` entry, which SHALL say that
the denies are required on each host of `agent.hosts`, and that the keys are
unchanged. It SHALL keep
`check: npx --no-install governance-check ADR-0022`. Its how-to-rule block
SHALL say:
- what the check reads;
- that the check verifies the ruleset only in CI;
- that the check cannot see the bypass list.

ADR-0018 SHALL state that, with `review.by: peer`, Dependabot is the one
actor in the ruleset's bypass list, so its automerge passes the approval
rule, and that this is the exception ADR-0022 allows. ADR-0018's
`revision` SHALL NOT change.

#### Scenario: Two traits, revision 2
- **WHEN** ADR-0022's frontmatter is read as shipped
- **THEN** its `traits:` block holds exactly `review.by` and `review.approvals`, both with empty values, with `status: proposed` and `revision: 4`

#### Scenario: Approvals follow where the review happens
- **WHEN** ADR-0022's Decision is read
- **THEN** it says `review.approvals` is `0` with `maintainer` and `agent`, and at least `1` with `peer`

#### Scenario: Team asks for two approvals
- **WHEN** a team rules `review.by: peer` and `review.approvals: 2`
- **THEN** ADR-0022's ruleset for `peer` requires two approvals, and the agent's rules are the same as with `1`

#### Scenario: Consumer reads what to rule on again
- **WHEN** `ontrack plan` reports ADR-0022 `revised` from revision 1 to 2
- **THEN** its `Revision 2:` entry names `review.by` as the key to rule on and maps the old values to the new ones

#### Scenario: Agent never approves
- **WHEN** an agent in a repository that rules `review.by: peer` is asked to approve a colleague's pull request
- **THEN** ADR-0022's Decision forbids it, whatever account the agent runs under

#### Scenario: Agent at a green pull request, maintainer
- **WHEN** an agent reads `review.by: maintainer` and its pull request's checks are green
- **THEN** ADR-0022 tells it to say so and stop, not to merge or enable auto-merge

#### Scenario: Agent at an approved pull request, peer
- **WHEN** an agent reads `review.by: peer`, its pull request's checks are green and another account approved its latest push
- **THEN** ADR-0022 lets it merge

#### Scenario: Push after approval
- **WHEN** an agent pushes a commit to a pull request that another account approved, in a repository that rules `review.by: peer`
- **THEN** ADR-0022's ruleset dismisses the approval, and the agent may not merge until the new push is approved

#### Scenario: Dependabot under peer
- **WHEN** ADR-0018 rules `automerge: patch` and ADR-0022 rules `review.by: peer`
- **THEN** both ADRs name Dependabot as the one bypass actor, and neither contradicts the other

#### Scenario: Schema accepts the key
- **WHEN** a ruled ADR-0022 holds `review.by: peer`
- **THEN** the schema in `adr/.mdschema.yml` accepts it and refuses any value other than `maintainer`, `peer` or `agent`. A leftover `review.merge_by` is refused by the ADR-0022 check, since the schema tolerates keys it does not list

#### Scenario: Schema types the approvals
- **WHEN** a ruled ADR-0022 holds `review.approvals: two`
- **THEN** the schema in `adr/.mdschema.yml` refuses it, because the value is not a number

#### Scenario: Original to ontrack-engineering
- **WHEN** ADR-0022's References are read
- **THEN** they say it is original to ontrack-engineering and hold the key table

#### Scenario: opencode denies shown
- **WHEN** ADR-0022's Decision is read by a repository whose `agent.hosts` holds `opencode`
- **THEN** it shows the `shell` deny rules for `gh pr review *` and `gh pr merge *`, and says that they go last in `permissions`

#### Scenario: Copilot hooks shown
- **WHEN** ADR-0022's Decision is read by a repository whose `agent.hosts` holds `copilot`
- **THEN** it shows the `PreToolUse` hook with a `gh pr review` command hook and, with `maintainer`, a `gh pr merge` one, and says Copilot CLI ignores `permissions.deny`

### Requirement: ADR-0011 revision 4 moves review to ADR-0022
ADR-0011 SHALL NOT ask `forge.review`. Removing the key SHALL raise ADR-0011
to revision 4, with a `Revision 4:` entry. That entry SHALL say that
`forge.review` moved to ADR-0022's `review.by`, and that a repository
rules on it there and deletes it from ADR-0011. ADR-0011 SHALL say in one
sentence that who reviews and who merges a change is ADR-0022's convention.
The sentence on who reviews a change proposed elsewhere SHALL remain
unchanged.

#### Scenario: Key gone
- **WHEN** ADR-0011 is read straight from ontrack-engineering
- **THEN** its `traits:` block holds no `forge.review`, and its `revision` is 4

#### Scenario: Consumer reads what to rule on again
- **WHEN** `ontrack plan` reports ADR-0011 `revised` from revision 3 to 4
- **THEN** ADR-0011's `Revision 4:` entry says `forge.review` moved to ADR-0022's `review.by`

### Requirement: ADR-0008 asks which versions the site publishes
ADR-0008 SHALL ask `docs.channels`, the versions of the user documentation
the site publishes, as a list of `release` and `main`:
- `release` is the latest published release;
- `main` is the default branch.

The list SHALL hold at least one value and each value at most once. The key
SHALL be required when `docs.tool` is not `none`, and SHALL be absent when
`docs.tool` is `none`. ADR-0008 SHALL recommend:
- `[release, main]` when ADR-0012's `delivery.target` is `package`;
- `[main]` when every merge reaches users.

ADR-0008's Decision SHALL fix these rules:
1. `release` is served at the site root when listed, otherwise `main` is; the other listed channel is served under `next/`.
2. Until the repository has a first release, `main` is served at the root and `next/` does not exist.
3. One workflow deploys the site, and every run rebuilds every listed channel, because GitHub Pages holds one site per repository.
4. Each channel builds from its own checkout of its own commit.
5. When both channels are listed, the pages of `main` carry a banner that points to the released documentation.
6. An agent writes a feature's pages in the pull request that adds the feature, whatever has been released.

ADR-0008's how-to-rule block SHALL say what the check reads for this key.
Its Alternatives SHALL weigh and refuse three options:
- copies of the pages per version;
- a value derived from ADR-0012's `delivery.environments`;
- a single enum value instead of a list.

Its Docusaurus alternative SHALL NOT present versioning as a reason to
choose it. Older majors and a version picker SHALL stay out of the key.

#### Scenario: Package with a site
- **WHEN** an agent rules ADR-0008 with `docs.tool: starlight` in a repository whose ADR-0012 has `delivery.target: package`
- **THEN** ADR-0008 recommends `docs.channels: [release, main]`

#### Scenario: No site
- **WHEN** an agent rules ADR-0008 with `docs.tool: none`
- **THEN** ADR-0008 tells it to leave `docs.channels` out of `traits:`

#### Scenario: Unreleased repository
- **WHEN** a repository rules `docs.channels: [release, main]` and has no release yet
- **THEN** ADR-0008 says `main` is served at the root and `next/` does not exist

#### Scenario: Two deploy workflows
- **WHEN** an agent plans one workflow that deploys `release` on tags and another that deploys `main` on pushes
- **THEN** ADR-0008's rule 3 tells it that the second deploy replaces the first, and to rebuild both channels in one workflow

#### Scenario: Feature not yet released
- **WHEN** an agent adds a feature and its pages while the latest release lacks the feature
- **THEN** ADR-0008 tells it to write the pages in the same pull request, not after the release

### Requirement: ADR-0026 asks under whose identity the agent acts
ADR-0026 "Agent identity" SHALL ask, for a repository kept by one person with
a coding agent, under whose forge identity the agent acts, through one trait,
`agent.identity`, with the values `maintainer` and `own`. On GitHub the
recommended value SHALL be `maintainer`. What `own` means on GitLab is the
requirement "ADR-0026 on GitLab"; the rest of this requirement is GitHub's. It SHALL say that `own` is the stronger value and when it
is worth its setup: when the history must tell the agent from the person, or
when the person's review must be an approval GitHub enforces. When the
repository rules `own`, its Decision SHALL fix four rules:
1. the agent acts under its own GitHub identity, a GitHub App or a machine account with the write role, and its commits, pushes, pull requests and comments are recorded under it;
2. its credentials are kept apart: the session that runs the agent reaches the agent's token and not the maintainer's `gh` session or SSH key, and the token is stored as ADR-0015 says secrets are;
3. ADR-0022 is ruled `review.by: peer` with `review.approvals: 1`: the maintainer's approval of the agent's latest push is the review, and the agent merges once GitHub accepts the merge;
4. a `Co-Authored-By` trailer labels a commit and is not an identity.

It SHALL say that the ruleset is ADR-0022's `peer` ruleset, with the
repository admin role added to its bypass list in the mode "For pull requests
only", so the maintainer's own pull requests merge without an approval nobody
can give, and SHALL state that this bypass also lets the maintainer merge the
agent's pull request unapproved. It SHALL say that `own` with
`review.by: maintainer` records the agent apart but leaves the merge held by
the deny entry alone. It SHALL compare a GitHub App and a machine account by
what each costs to set up and to keep. It SHALL ship without a `check:` line,
and SHALL say that the identity and the token's isolation are not verified,
and that ADR-0022's check reads the ruleset's approvals but not its bypass
list. Its Alternatives Considered SHALL hold, each with its cost:
`maintainer`; the agent approving the maintainer's pull requests; every change
going through the agent; a `Co-Authored-By` trailer alone; `CODEOWNERS` with a
required code owner review.

ADR-0022 SHALL link ADR-0026 where it says an agent's act cannot be told
apart, SHALL name the repository admin role under ADR-0026's `own` beside
Dependabot in its bypass list, and its alternative "One required approval for
a single maintainer" SHALL say that ADR-0026 makes it workable. ADR-0018
SHALL name the same exception where it says no other actor goes in the bypass
list. Neither SHALL change `revision:`.

#### Scenario: One trait
- **WHEN** ADR-0026's frontmatter is read as shipped
- **THEN** it holds `agent.identity` with an empty value, `status: proposed`, `revision: 2` and no `check:` line

#### Scenario: Agent at a green pull request with its own identity
- **WHEN** a repository rules `agent.identity: own` and `review.by: peer`, and the agent's pull request is green but unapproved
- **THEN** ADR-0026 says GitHub refuses the merge until the maintainer approves the latest push, and that the agent merges after

#### Scenario: The maintainer's own pull request
- **WHEN** the maintainer opens a pull request without the agent, under `agent.identity: own`
- **THEN** ADR-0026 says the maintainer merges it as the bypass actor, and states that this bypass also lets the maintainer merge the agent's pull request unapproved

#### Scenario: Bypass list read the same way everywhere
- **WHEN** ADR-0018, ADR-0022 and ADR-0026 are read for who sits in the bypass list under `peer`
- **THEN** all three name Dependabot, and the repository admin role only under `agent.identity: own`

#### Scenario: CODEOWNERS left out
- **WHEN** ADR-0026's Alternatives Considered are read
- **THEN** `CODEOWNERS` is there, with the reason it adds no enforcement while the maintainer is the only account that approves

#### Scenario: Original to ontrack-engineering
- **WHEN** ADR-0026's References are read
- **THEN** they say it is original to ontrack-engineering and hold the key table

### Requirement: ADR-0016 archives a change in the pull request that completes it
ADR-0016 SHALL state, without a key, that with `changes.framework: openspec`
a change is archived in the pull request that checks its last task. A
change whose remaining tasks can only be done after the merge SHALL stay in
`openspec/changes/` until the pull request that checks them, which archives
it. ADR-0016 SHALL state the hole this leaves: a change merged with a task
done but left unchecked is not caught by the check, and is seen in review.
Its Alternatives SHALL weigh and refuse:
- archiving before each release, because it blocks the release pull
  request, cannot hold for a change whose tasks need the release, and has
  no meaning without a release tool;
- a `changes.archive` key with a `manual` value, because it only keeps the
  specs behind the code.

ADR-0016 SHALL be at `revision: 3`, whose Revisions entry says that no key
changed and that the ADR-0016 check now fails on a complete change left
unarchived. ADR-0012's definition of done SHALL point to this rule, and
ADR-0012's `revision:` SHALL NOT move.

#### Scenario: Last task checked
- **WHEN** an agent checks the last task of a change in its pull request
- **THEN** ADR-0016 tells it to archive the change in that same pull request

#### Scenario: Tasks that wait for the release
- **WHEN** a change's remaining tasks are to merge the release pull request and act after it
- **THEN** ADR-0016 lets the change stay in `openspec/changes/` after its first pull request, and archive it in the pull request that checks those tasks

#### Scenario: Revision 3 entry
- **WHEN** ADR-0016's Revisions list is read
- **THEN** its `Revision 3:` entry says that no key changed and that a complete change left unarchived fails the check

#### Scenario: ADR-0012 points to the rule
- **WHEN** ADR-0012's definition of done is read
- **THEN** it names ADR-0016's archive rule for repositories that rule `changes.framework: openspec`

### Requirement: ADR-0011 revision 5 asks what is tested before a change lands
ADR-0011 SHALL ask a third key, `forge.integration`, which says what is
tested before a pull request lands on the default branch. Its values are:
- `queue`: a merge queue tests each pull request on top of the ones ahead of it;
- `up-to-date`: a pull request must contain the tip of the default branch before it merges;
- `none`: nothing is tested beyond the pull request's own run.

Its key table SHALL recommend `queue` for a repository owned by an
organization and `up-to-date` otherwise. It SHALL give the reason: GitHub
offers merge queues only to public repositories owned by an organization,
and to private ones on GitHub Enterprise Cloud. It SHALL state:
- that two pull requests, each green, can leave the default branch red when neither is tested on top of the other;
- that `queue` and `up-to-date` each make the default branch's content exactly what a pipeline ran on;
- that `up-to-date` costs a new run of every open pull request each time one merges, a cost that grows with the number of pull requests open in parallel, which a queue avoids;
- that `queue` and `up-to-date` require `forge.gate: blocking`.

Its Decision SHALL fix, with `queue`:
1. every workflow that reports a check the default branch requires also runs on `merge_group`, and so does every workflow that uploads code scanning results;
2. the default branch's ruleset holds a `merge_queue` rule whose `merge_method` follows ADR-0009's `branching.merge` (`squash` gives `SQUASH`, `merge-commit` gives `MERGE`, `rebase` gives `REBASE`), with `grouping_strategy: ALLGREEN`, so that a pull request whose own checks fail never lands;
3. the other parameters of the rule are left at GitHub's defaults, and a repository that changes them says so in its ADR;
4. `gh pr merge` adds a pull request to the queue, so ADR-0022's `review.by` governs adding a pull request to the queue exactly as it governs merging one.

With `up-to-date`:
1. the required status checks rule of the default branch's ruleset is strict;
2. the agent may bring its own pull request's branch up to date with the default branch, since that is a push and not a merge, and says when the checks are green again.

With `none`, a workflow SHALL run on pushes to the default branch, so that a
default branch broken by two pull requests is at least seen, unless
`forge.gate` is `none` and there is no pipeline.

ADR-0011's stage table SHALL say that, with `queue`, the `test`, `scan` and
`audit` stages also run on `merge_group`. Rule 1, deploy only from the
default branch, SHALL be unchanged: a merge group runs on a temporary
branch, not on the default branch. ADR-0011 SHALL hold
a `Revision 5:` entry. That entry SHALL say that `forge.integration` is a new
key, give its values and its recommendation, and say that nothing else
needs a new ruling. Its Alternatives Considered SHALL weigh each of the
three values. Its how-to-rule block SHALL say what the check reads for
`forge.integration`, and that it reads the ruleset only in CI.

#### Scenario: Revision 5
- **WHEN** ADR-0011 is read straight from ontrack-engineering
- **THEN** its `traits:` block holds an empty `forge.integration`, with `status: proposed` and `revision: 5` or later

#### Scenario: Consumer reads what to rule on
- **WHEN** `ontrack plan` reports ADR-0011 `revised` from revision 4 to 5
- **THEN** its `Revision 5:` entry names `forge.integration` as the one key to rule on

#### Scenario: Repository owned by a user
- **WHEN** a repository owned by a user account reads the key table
- **THEN** the recommendation it can apply is `up-to-date`, and the table says why `queue` is not available to it

#### Scenario: Merge method follows branching
- **WHEN** a repository rules `forge.integration: queue` and ADR-0009's `branching.merge: squash`
- **THEN** ADR-0011 tells it to set the `merge_queue` rule's `merge_method` to `SQUASH`

#### Scenario: Maintainer and queue
- **WHEN** a repository rules `forge.integration: queue` and ADR-0022's `review.by: maintainer`, and an agent's pull request is green
- **THEN** ADR-0011 and ADR-0022 together tell the agent not to add the pull request to the queue, since `gh pr merge` is a merge

#### Scenario: Agent behind the default branch
- **WHEN** a repository rules `forge.integration: up-to-date` and an agent's green pull request is behind the default branch
- **THEN** ADR-0011 lets the agent update the branch and tells it to report the new result, not to merge

#### Scenario: Schema accepts the key
- **WHEN** a ruled ADR-0011 holds `forge.integration: queue`
- **THEN** the schema in `adr/.mdschema.yml` accepts it and refuses any value other than `queue`, `up-to-date` or `none`

### Requirement: ADR-0027 asks how the repository provisions what it runs on
ADR-0027 SHALL ask, through four keys, how the repository provisions the
infrastructure it runs on:
- `infrastructure.tool`: the provisioning tool, a free value;
- `infrastructure.source`: the relative path its files live under;
- `infrastructure.state`: where the state lives, a free value, `local` included;
- `infrastructure.apply`: `manual` or `merge`.

It SHALL recommend `apply: manual` and state its cost: between the merge
and the apply the default branch describes infrastructure that does not
exist yet, and nothing detects a forgotten apply. It SHALL give no
recommended value for the three other keys.

Its Decision SHALL fix, whatever the repository rules:
- the state never enters the repository;
- an agent creates or changes a resource only through the files under `infrastructure.source`, and runs no command that changes the infrastructure or its state unless a person asks for it in the session.

It SHALL say that provisioning is a third act beside the releasing and
deploying of ADR-0012, and that it does not cover deployment declarations
(ADR-0012), static analysis of the files (ADR-0024), or infrastructure
declared in another repository. It SHALL say that the state backend may
hold the provider tokens, and that with `apply: merge` they live in the
forge under ADR-0011. It SHALL ask the ruling repository to write, under
Consequences, what is changed outside the tool and what the tool does not
manage. It SHALL say that `rejected` means the repository provisions
nothing.

ADR-0027 SHALL ship with
`check: npx --no-install ontrack-engineering-check ADR-0027`, and its
how-to-rule block SHALL say which files the check looks for, that it fails
on a tracked state file, and that `infrastructure.state` and
`infrastructure.apply` are not checked.

#### Scenario: Four keys
- **WHEN** the `traits:` block of ADR-0027 is read
- **THEN** it holds exactly `infrastructure.tool`, `infrastructure.source`, `infrastructure.state` and `infrastructure.apply`, all empty, with `revision: 1`

#### Scenario: Manual apply recommended with its cost
- **WHEN** ADR-0027's recommendation table is read
- **THEN** `infrastructure.apply` recommends `manual`, and the ADR says nothing detects a forgotten apply

#### Scenario: Applying from the pipeline is allowed
- **WHEN** a repository rules `infrastructure.apply: merge`
- **THEN** ADR-0027 says the pipeline plans on the pull request and applies on the default branch, and that the provider tokens are then forge secrets under ADR-0011

#### Scenario: An agent needs a new DNS record
- **WHEN** an agent's change needs a resource that does not exist
- **THEN** ADR-0027's Decision has it declare the resource under `infrastructure.source`, and neither create it with a provider's CLI or console nor apply the change unasked

#### Scenario: State in the repository
- **WHEN** ADR-0027's Decision is read
- **THEN** it says the state never enters the repository, whatever `infrastructure.state` holds, and that `local` means a file on one workstation, untracked

#### Scenario: Partial coverage is written down
- **WHEN** a repository reads a server as a data source or sets one resource by hand
- **THEN** ADR-0027's how-to-rule block asks it to say so under Consequences

#### Scenario: A repository that provisions nothing
- **WHEN** a repository has no infrastructure of its own to declare
- **THEN** ADR-0027 says to rule `rejected`

#### Scenario: Other ADRs are not revised
- **WHEN** ADR-0011, ADR-0012, ADR-0015 and ADR-0024 are read after this change
- **THEN** their `revision` is unchanged

#### Scenario: Original to ontrack-engineering
- **WHEN** ADR-0027's References are read
- **THEN** they say it is original to ontrack-engineering and hold the key table

### Requirement: ADR-0016 writes ADRs in the local directory
ADR-0016 rule 1 SHALL tell the adapted OpenSpec schema to write ADRs in
`docs/adr/local/`, and SHALL say that the schema reads `docs/adr/` and its
subdirectories so the ruled copies of a package's ADRs count among the ADRs
in force. This is a wording fix: ADR-0016's `revision` SHALL NOT change for
it. Where ADR-0008 and ADR-0010 name `docs/adr/` as the whole decision log,
they SHALL keep doing so.

#### Scenario: Schema instruction names the local directory
- **WHEN** ADR-0016 rule 1 is read
- **THEN** it says ADRs are written in `docs/adr/local/`

#### Scenario: No revision for the wording
- **WHEN** a repository whose ADR-0016 copy is up to date runs `ontrack plan` after this change
- **THEN** ADR-0016 is not reported `revised`

### Requirement: ADR-0011 revision 6 asks which forge
ADR-0011 SHALL ask `forge.vendor`, with the values `github` and `gitlab`,
and SHALL say that an absent key reads as `github`. It SHALL say that
`gitlab` covers self-managed Community Edition only, and that `rejected`
remains the ruling for any other forge. Its five pipeline rules SHALL apply
on both forges, each stated in the terms of the forge where they differ.

With `gitlab`, its Decision SHALL fix:
1. `forge.gate: blocking` means "Pipelines must succeed" is on and "Skipped pipelines are considered successful" is off;
2. `forge.integration: up-to-date` means the merge method is fast-forward or semi-linear, and automatic rebase before merge is off, since it does not rerun the pipeline;
3. `forge.integration: queue` is not available, since merge trains are a paid feature;
4. `forge.audit: zizmor` is not available, since zizmor reads GitHub Actions workflows;
5. deploy variables are protected, so a branch an agent pushes does not receive them.

Every statement about a GitLab feature SHALL carry the GitLab version and
date it was measured on. ADR-0011 SHALL be at `revision: 6`, with a
`Revision 6:` entry that says a GitHub repository has nothing to rule on,
and that a repository that
ruled it `rejected` because its forge is GitLab may rule it again.

#### Scenario: GitHub inheritor
- **WHEN** `ontrack plan` reports ADR-0011 `revised` to 6 in a repository on GitHub
- **THEN** its `Revision 6:` entry says nothing needs a new ruling

#### Scenario: GitLab repository that rejected it
- **WHEN** a repository on GitLab ruled ADR-0011 `rejected` at revision 5, and `ontrack plan` reports it `revised`
- **THEN** the `Revision 6:` entry tells it that it may rule again with `forge.vendor: gitlab`

#### Scenario: Schema accepts the key
- **WHEN** a ruled ADR-0011 holds `forge.vendor: gitlab`
- **THEN** the schema accepts it, refuses any value other than `github` or `gitlab`, and accepts an ADR without the key

#### Scenario: Portable rules kept
- **WHEN** a repository on GitLab rules `forge.vendor: gitlab`
- **THEN** ADR-0011's five pipeline rules apply to it

### Requirement: ADR-0022 on GitLab
ADR-0022 SHALL say that, with `forge.vendor: gitlab`:
- "Allowed to push and merge" on the default branch is set so that nobody pushes to it, and "Allowed to merge" is Maintainers;
- with `maintainer`, the agent's Developer role makes GitLab refuse its merge, which ADR-0026's `own` requires;
- with `peer`, Community Edition does not require approvals, so the approval is a convention nothing enforces;
- the deny entries for each host name `glab mr approve` and, with `maintainer`, `glab mr merge` and its alias `glab mr accept`, in place of the `gh` commands.

It SHALL be at `revision: 4`, with a `Revision 4:` entry that says a
GitHub repository has nothing to rule on, and that a repository that
ruled it `rejected` because its forge is GitLab may rule it again.

#### Scenario: Peer on Community Edition
- **WHEN** a repository with `forge.vendor: gitlab` reads what `review.by: peer` gives it
- **THEN** ADR-0022 says that GitLab enforces no approval there

#### Scenario: Denies on GitLab
- **WHEN** a repository with `forge.vendor: gitlab` and `review.by: maintainer` reads the entries for `claude-code`
- **THEN** they deny `glab mr approve`, `glab mr merge` and `glab mr accept`

### Requirement: ADR-0026 on GitLab
With `forge.vendor: gitlab`, ADR-0026 SHALL recommend `own` with ADR-0022
`review.by: maintainer` and `review.approvals: 0`, and SHALL say why the
recommendation differs from GitHub's: Community Edition requires no
approval, so the role is the only thing that refuses the agent's merge. It
SHALL fix that:
1. the agent acts under a project access token with the Developer role, never Maintainer;
2. the maintainer's token, `glab` session and SSH key are out of reach of the session that runs the agent, without which the role protects nothing;
3. the agent merges nothing, and the maintainer's merge is the review.

It SHALL be at `revision: 2`, with a `Revision 2:` entry that says a GitHub
repository has nothing to rule on.

#### Scenario: Agent at a green merge request
- **WHEN** a repository rules `forge.vendor: gitlab`, `agent.identity: own` and `review.by: maintainer`, and the agent's merge request is green
- **THEN** ADR-0026 says GitLab refuses the agent's merge and a Maintainer merges

#### Scenario: Agent holds the maintainer's credentials
- **WHEN** a repository on GitLab rules `agent.identity: maintainer`
- **THEN** ADR-0026 says nothing on the forge keeps the agent from merging

### Requirement: ADR-0028 asks which words agents write
ADR-0028 SHALL ask, through three keys, which words an agent writes in the
repository and how long a document may be:
- `writing.glossary`: the relative path of the repository's glossary, or `none`;
- `writing.loanwords`: `keep` or `translate`, what an agent does with an English technical term the glossary does not list;
- `writing.reading_time`: a reading budget in whole minutes for `adr`, `change`, `docs` and `pull_request`, each a positive integer or `none`.

It SHALL recommend `glossary: docs/glossary.md` and `loanwords: keep`, and
state the cost of `keep`: a reader who does not know the English term finds
no French one, so the glossary's `definition` column is where it is
explained.

It SHALL define the glossary as a Markdown file holding one table, with one
column per language the repository writes in, named as ADR-0002 names it;
for each language that has forms to avoid, an `avoid <language>` column
(`avoid french`) listing comma-separated forms, each replaced by the row's
value in that language; and an optional `definition` column, which says in one sentence what the
term is and not why it was chosen: the glossary is a Diátaxis reference
page, and the reason for an entry belongs in the pull request that adds
it. A term ruled
`keep` holds the same value in every language column. A row may hold a
phrase rather than a term: a calque, avoided in one language, with its
replacement.

Its Decision SHALL fix, whatever the repository rules:
1. an agent writes the glossary's term and never a form from the `avoid` column of the language it writes in, in documentation, code comments, commit messages and pull requests;
2. an agent that meets a term the glossary lacks may propose an entry in a pull request, and a person accepts it;
3. Vale rules generated from the glossary, one style per language, run in CI and block the pull request (the reading-time rules only warn); for a language whose typography the package knows, the style also checks it.

It SHALL say that the package knows French typography only (guillemets
« », a space before `;`, `:`, `!` and `?`), and that `.vale.ini` names the
style of the documentation language ADR-0002 rules, with one section per
language when the repository writes in two, and turns the `Avoid` rule off
for the glossary file, which lists every form to avoid.

It SHALL ship a starting glossary with `english`, `french` and
`avoid french` columns: forge terms, each ruled `keep`, whose
`avoid french` cells hold the forms GitLab's French interface uses; and
multi-word French calques of English, each with its French replacement.
It SHALL name the sources of both, and the CNCF glossary and the
Kubernetes glossary, in English and French, as sources for further
entries. It SHALL suggest two optional local hooks, with Vale pinned by
the tool manager ADR-0025 rules: a `pre-commit` hook running Vale on the
staged files, and a `commit-msg` hook running Vale on the commit message
with the style of the commit language ADR-0002 rules (`commits`, else
`default`). It SHALL say that a hook can be skipped, that CI stays the
gate, that the ADR-0028 check does not look for the hooks, and that pull
request bodies are covered by rule 1 but not checked. The hooks SHALL be
written in the part of the ADR that stays once it is ruled, not in the
how-to-rule block that ruling deletes. It SHALL say that, when ADR-0010 rules
`architecture.document: arc42`, arc42's section 12 (`12-glossary.md`)
holds a link to the glossary and no entry of its own, so the repository
keeps one glossary. It SHALL say that the style of sentences, beyond the
listed calques, is not checked, and SHALL suggest `write-for-humans` from
`docs-hygiene@melodic-software` and `tighten-your-output` and
`mind-your-maxims` from `discipline@melodic-software` for it. It SHALL say
that `rejected` means the repository keeps no glossary.

ADR-0028 SHALL ship with
`check: npx --no-install ontrack-engineering-check ADR-0028`, and its
how-to-rule block SHALL say how to generate the Vale rules and what the
check looks for.

#### Scenario: Two keys
- **WHEN** the `traits:` block of ADR-0028 is read
- **THEN** it holds `writing.glossary` and `writing.loanwords`, both empty

#### Scenario: Three keys
- **WHEN** the `traits:` block of ADR-0028 is read
- **THEN** it holds exactly `writing.glossary`, `writing.loanwords` and `writing.reading_time` with `adr`, `change`, `docs` and `pull_request`, all empty, with `revision: 2`

#### Scenario: Recommendation
- **WHEN** ADR-0028's recommendation table is read
- **THEN** it recommends `docs/glossary.md` and `keep`, and states the cost of `keep`

#### Scenario: An agent writes a French commit message
- **WHEN** an agent writes "requête de fusion" in French and the glossary lists it under `avoid french` for `merge request`
- **THEN** ADR-0028's rule 1 has it write `merge request`, even though no check reads commit messages

#### Scenario: An agent writes English
- **WHEN** an agent writes English and a form is listed only under `avoid french`
- **THEN** ADR-0028's rule 1 does not forbid that form in English

#### Scenario: Optional hooks
- **WHEN** ADR-0028 is read by a repository whose ADR-0002 rules `commits: french`
- **THEN** it shows a `commit-msg` hook that runs Vale with `GlossaryFrench` on the message and a `pre-commit` hook that runs Vale on the staged files, says both can be skipped with `--no-verify`, and says CI is the gate; the hooks are still in the file once the how-to-rule block is deleted

#### Scenario: A term the glossary lacks
- **WHEN** an agent meets a technical term the glossary does not list
- **THEN** ADR-0028 has it follow `writing.loanwords`, and lets it propose an entry in a pull request

#### Scenario: Starting glossary
- **WHEN** ADR-0028's starting glossary is read
- **THEN** it lists at least gate, merge request, fork and webhook, each with the same value in every language column and a non-empty `avoid french` cell, and at least eight calques, each of several words; no `avoid french` cell holds a single common French word such as `porte`, `contrôle`, `validation`, `supporter` or `librairie`

#### Scenario: arc42 in use
- **WHEN** ADR-0010 rules `architecture.document: arc42` and ADR-0028 rules `glossary: docs/glossary.md`
- **THEN** ADR-0028 says `docs/architecture/arc42/12-glossary.md` links to `docs/glossary.md` and holds no entry of its own

#### Scenario: A repository with no glossary
- **WHEN** a repository does not want its words checked
- **THEN** ADR-0028 says to rule `rejected`

#### Scenario: Other ADRs are not revised
- **WHEN** ADR-0002, ADR-0008 and ADR-0010 are read after this change
- **THEN** their `revision` is unchanged

#### Scenario: Original to ontrack-engineering
- **WHEN** ADR-0028's References are read
- **THEN** they say it is original to ontrack-engineering and hold the key table

### Requirement: Instructions for agents
ADR-0002 and ADR-0028 SHALL hold an `instructions:` list in their
frontmatter, each item one sentence for a coding agent that names the
trait keys it depends on and never quotes a value:
- ADR-0002: write each medium in the language its `localization.language` key rules (`default` when that key is empty), from the first draft, and do not write English to translate it;
- ADR-0028: write the term of the glossary at `writing.glossary`, never a form from the `avoid <language>` column of the language being written, in documentation, code comments, commit messages and pull requests;
- ADR-0028: for a technical term the glossary lacks, follow `writing.loanwords`, and propose an entry in a pull request, which a person accepts.

Adding them SHALL NOT change either ADR's `revision`. A test SHALL fail
when an instruction of any ADR names, in backticks, a dotted key under the
ADR's trait group that its `traits:` block does not hold.

#### Scenario: ADR-0002's instruction
- **WHEN** ADR-0002's frontmatter is read
- **THEN** its `instructions:` list names `localization.language`, says to write from the first draft, and says not to translate

#### Scenario: ADR-0028's instructions
- **WHEN** ADR-0028's frontmatter is read
- **THEN** its `instructions:` list names `writing.glossary` and `writing.loanwords`

#### Scenario: Revision unchanged
- **WHEN** ADR-0002 and ADR-0028 are read after this change
- **THEN** their `revision` is the one before it

#### Scenario: Instruction naming a missing key
- **WHEN** an instruction names `writing.vocabulary` and ADR-0028's traits hold only `writing.glossary` and `writing.loanwords`
- **THEN** the test fails and names the key

### Requirement: Instructions for agents on ADR-0022
ADR-0022 SHALL hold an `instructions:` list in its frontmatter that names `review.by` and never quotes a ruled value: open the pull request ready for review and approve none; when `review.by` is `maintainer`, merge nothing even when asked to, `--auto` included, and give the merge command instead; when it is `peer` or `agent`, when the agent may merge. Adding them SHALL NOT change its `revision`.

#### Scenario: Strict refusal
- **WHEN** ADR-0022's frontmatter is read
- **THEN** its `instructions:` list names `review.by`, says "even when asked to", and names `--auto`

#### Scenario: Revision unchanged
- **WHEN** ADR-0022 is read after this change
- **THEN** its `revision` is 4

#### Scenario: Prose agrees
- **WHEN** ADR-0022's Decision is read
- **THEN** it names its instructions as rules 1 to 3, says that with `maintainer` the agent merges nothing even when asked, and does not repeat the instructions' wording

### Requirement: Instructions for agents on ADR-0019 and ADR-0024
ADR-0019 and ADR-0024 SHALL each hold one instruction that forbids turning a failing scan green by silencing it, and leaves the ignore rule or exclusion to a person, in a pull request of its own, whatever `review.by` says. ADR-0019 rule 4 and ADR-0024 rule 5 SHALL say the same and name `continue-on-error`, `|| true` and an `if:` that skips the job. Both ADRs SHALL be at revision 2.

#### Scenario: Whatever review.by says
- **WHEN** the frontmatter of ADR-0019 or ADR-0024 is read
- **THEN** its `instructions:` list says "in a pull request of its own" and "whatever `review.by` says"

#### Scenario: Revision raised
- **WHEN** ADR-0019 or ADR-0024 is read after this change
- **THEN** its `revision` is 2 and its Revisions list holds revision 2

### Requirement: Instructions for agents on ADR-0020
ADR-0020 SHALL hold instructions that take a package's name from a source, never from memory; add a version at least three days old and declare it; and, when `admission.approver` is `person`, ask before running any install command. Its `revision` SHALL NOT change.

#### Scenario: Ask before install
- **WHEN** ADR-0020's frontmatter is read
- **THEN** its `instructions:` list names `admission.approver` and says to ask before running any install command

### Requirement: Instructions for agents on ADR-0015
ADR-0015 SHALL hold instructions that keep a secret's value out of files and commits, and, for a pushed secret, forbid rewriting history and ask for revocation. Its `revision` SHALL NOT change.

#### Scenario: No rewrite
- **WHEN** ADR-0015's frontmatter is read
- **THEN** its `instructions:` list names `git filter-repo` and force-push as forbidden and says to revoke

### Requirement: Instructions for agents on ADR-0027
ADR-0027 SHALL hold instructions that change infrastructure only through the files under `infrastructure.source` and run no command that changes it or its state, even when asked to; save the plan and give the command; and never commit the state. Rule 2 SHALL say the same, name `moved`, `import` and `removed` blocks with their minimum versions, and ADR-0027 SHALL be at revision 2.

#### Scenario: Refusal even when asked
- **WHEN** ADR-0027's frontmatter is read
- **THEN** its `instructions:` list says "even when asked to" and names `apply` and `destroy`

#### Scenario: Revision raised
- **WHEN** ADR-0027 is read after this change
- **THEN** its `revision` is 2 and its Revisions list holds revision 2

### Requirement: ADR-0028 revision 2 asks a reading budget
ADR-0028 SHALL be at `revision: 2`, with a `Revision 2:` entry that names
`writing.reading_time` as the key to rule on and says nothing else needs
a ruling. It SHALL recommend `adr: 2`, `change: 2`, `docs: 2` and `pull_request: 1`,
and SHALL say that a minute is 200 words, a rate chosen for a reader who
reads English as a second language.

It SHALL say what each budget covers:
- `adr`: each of the repository's own ADRs (`docs/adr/local/`), not the imported ones, which the repository cannot edit;
- `change`: each `proposal.md`, `design.md` and `tasks.md` of a change in progress under `openspec/changes/`, not its spec deltas and not the archive;
- `docs`: each Markdown page under the documentation root ADR-0008 rules (`docs.root`), except the ADRs under `docs/adr/`, which `adr` covers or the repository cannot edit;
- `pull_request`: a pull request body, which no file holds, so only the instruction carries it.

It SHALL fix three layers, and say what goes in each:
1. `instructions:`, copied into AGENTS.md: the rules an agent breaks on any task;
2. the ADR body: the decision;
3. everything else, outside the ADR: what a check reads goes in the check's output, how to do a task goes in a skill or a how-to page, measurements go in a page of the repository that measured them, and what changed goes in the Revisions list.

It SHALL say that a rule is written once: when an instruction holds it,
the body names it and does not repeat it.

It SHALL hold a third instruction: keep each document within
`writing.reading_time` at 200 words a minute, and move what does not fit to
the layer it belongs to instead of compressing it.

It SHALL say that the reading-time rules only warn in this revision, and
that blocking is left to a later revision.

#### Scenario: Recommendation
- **WHEN** ADR-0028's recommendation table is read after this change
- **THEN** it recommends `2`, `2`, `2` and `1` minutes for `adr`, `change`, `docs` and `pull_request`, and says a minute is 200 words

#### Scenario: Imported ADRs left out
- **WHEN** an adopter rules `adr: 3` and an imported ADR under `docs/adr/<namespace>/` holds 2,000 words
- **THEN** nothing reports that ADR

#### Scenario: A document over budget
- **WHEN** an agent's draft of an ADR goes over its budget
- **THEN** ADR-0028's instruction has it move the reference, how-to and evidence content to their layer, not shorten every sentence

#### Scenario: Pull request bodies
- **WHEN** ADR-0028 is read
- **THEN** it says pull request bodies are covered by the instruction and not checked

#### Scenario: Documentation pages
- **WHEN** an adopter rules `docs.root: docs` in ADR-0008 and `docs: 2`, and a how-to page under `docs/how-to/` holds 600 words
- **THEN** Vale warns on that page, and not on the imported ADRs under `docs/adr/`

### Requirement: At most three instructions per ADR
No ADR in `adr/` SHALL hold more than three items under `instructions:`.
A test SHALL fail, naming the ADR and its count, when one does. ADR-0027
SHALL hold three: its first two merge into one that keeps both rules.
Merging them SHALL NOT change ADR-0027's `revision`.

#### Scenario: A fourth instruction
- **WHEN** an ADR gains a fourth instruction
- **THEN** the test fails and names that ADR and the count `4`

#### Scenario: ADR-0027 keeps its rules
- **WHEN** ADR-0027's instructions are read after this change
- **THEN** there are three, and they still forbid a provider's CLI, API or console, and `apply`, `destroy`, `import`, `state mv`, `state rm` and `taint`

### Requirement: ADR-0011 and ADR-0022 hold at most 600 words once ruled
ADR-0011 and ADR-0022 SHALL each hold at most 600 words once ruled. This
is not ADR-0028's `adr` budget, which covers an adopter's own ADRs: a
catalog convention also carries its alternatives and recommendations. A test
SHALL count them, and SHALL fail with the count when one is over. The count
SHALL cover the body after the frontmatter, and SHALL leave out fenced code
blocks, the how-to-rule block (from its marker sentence to `## Consequences`)
and the Revisions list. Tables SHALL count. No `revision` SHALL change for
the rewrite, and every other requirement on either ADR SHALL still hold.

Content that leaves ADR-0011 SHALL go to these places:
- the local workflow test with actionlint and act, with its measured notes, goes to `docs/how-to/test-a-workflow.md`;
- what actionlint and zizmor flag and miss, and the manual check of rule 1, go to `docs/evidence/forge-and-ci.md`.

ADR-0011's References SHALL link both pages by their address on the
ontrack-engineering repository, since an adopter does not hold them.

#### Scenario: Counted as ruled
- **WHEN** the test counts ADR-0011
- **THEN** it reports at most 600 words, and the how-to-rule block and the Revisions list are not part of the count

#### Scenario: Normative content stays
- **WHEN** ADR-0011 is read after the rewrite
- **THEN** it still holds the five rules, the stage table, what to ask before writing a deploy job, and what a deploy job prints

#### Scenario: Moved content is reachable
- **WHEN** an adopter reads ADR-0011's References
- **THEN** they link the how-to page and the evidence page on the ontrack-engineering repository

### Requirement: Instructions for agents on ADR-0011
ADR-0011 SHALL hold one instruction: take the commit SHA an action is
pinned to from the action's repository (`git ls-remote`, the dereferenced
`^{}` line for an annotated tag), never from memory. When the SHA cannot
be read, the agent SHALL leave the pin out and say which pins are missing,
rather than write a SHA it has not read. Adding the instruction SHALL NOT
change ADR-0011's `revision`.

#### Scenario: Pin read from the source
- **WHEN** ADR-0011's frontmatter is read
- **THEN** its `instructions:` list names `git ls-remote`, `^{}` and "never from memory"

#### Scenario: Offline agent
- **WHEN** an agent writing a workflow cannot reach the action's repository
- **THEN** the instruction has it say which pins are missing instead of writing a SHA it has not read

#### Scenario: Revision unchanged
- **WHEN** ADR-0011 is read after this change
- **THEN** its `revision` is 7

### Requirement: ADR-0019 ships its check
ADR-0019 SHALL ship with `check: npx --no-install ontrack-engineering-check ADR-0019`,
at revision 5, with a Revisions entry saying the keys are unchanged. Its
how-to-rule block SHALL say that, with `grype`, the check reads that a
workflow runs Grype on `pull_request` and on `schedule` and sets
`SYFT_JAVASCRIPT_INCLUDE_DEV_DEPENDENCIES`, or that a tracked `.syft.yaml`
includes the development dependencies, and that with another scanner or on
GitLab it passes. Its keys paragraph SHALL say the check reads the
workflows for rule 2 only.

#### Scenario: Check line
- **WHEN** ADR-0019 is read straight from ontrack-engineering
- **THEN** it holds `check: npx --no-install ontrack-engineering-check ADR-0019` and its `revision` is `5`

### Requirement: ADR-0028 counts tables in the reading time
ADR-0028 SHALL be at revision 3. Its how-to-rule block SHALL say that each
reading-time rule is a Vale `script` rule that reads the raw file, so that
table cells count, and its Revisions entry SHALL say that the keys are
unchanged and that the rules are replaced with what the check prints.

#### Scenario: Script rule named
- **WHEN** ADR-0028's how-to-rule block is read
- **THEN** it names a Vale `script` rule, says table cells count, and its `revision` is `3`

### Requirement: ADR-0028 budgets a track's ADRs
ADR-0028 SHALL be at revision 4 and hold `writing.reading_time.track` in
its `traits:` block. Its recommendation table SHALL recommend leaving it
empty, which takes the value of `adr`, and SHALL say it covers each ADR
of a track the repository publishes, counting only `## Context` and
`## Decision`. Its keys paragraph SHALL name `track` as the one
`reading_time` key that may be empty. Its Revisions entry SHALL say
nothing is to be ruled on again.

#### Scenario: Key and default
- **WHEN** ADR-0028's `traits:` block and recommendation table are read
- **THEN** they hold `writing.reading_time.track`, recommended empty to take the value of `adr`, and its `revision` is `4`

### Requirement: ADR-0015 names betterleaks
ADR-0015's how-to-rule block SHALL say that the check runs `gitleaks` or
`betterleaks`, whichever `secrets.guard` names, with the same command, and
that the hook command is the same for both. The recommended value of
`secrets.guard` SHALL stay `gitleaks`. ADR-0015 SHALL be at `revision` 3,
with a Revisions entry saying the keys are unchanged.

#### Scenario: Betterleaks named
- **WHEN** ADR-0015 is read straight from ontrack-engineering after this change
- **THEN** its how-to-rule block names `betterleaks`, its recommended `secrets.guard` is `gitleaks`, and its `revision` is `3`

### Requirement: ADR-0028 rules sentence length
ADR-0028 SHALL be at revision 5 and hold `writing.sentence_length.english` and `writing.sentence_length.french` in its `traits:` block. Its Decision SHALL fix a fourth rule: one idea per sentence; three or more parallel items, or a sequence of steps, make a list; the reasoning stays in prose. Its recommendation table SHALL recommend `25` for both languages, citing GOV.UK and *Rédiger… simplement*. It SHALL hold three instructions: the glossary and loanwords merged into one, the sentence rule naming `writing.sentence_length`, and the reading-time budget. It SHALL say that the rule warns and that a later revision blocks, and that lists are not checked. Its Revisions entry SHALL say to rule on `writing.sentence_length`.

#### Scenario: Keys and recommendation
- **WHEN** ADR-0028's `traits:` block and recommendation table are read
- **THEN** they hold `writing.sentence_length.english` and `.french`, both recommended `25`, and its `revision` is `5`

#### Scenario: Three instructions
- **WHEN** ADR-0028's `instructions:` are read
- **THEN** there are three, and one names `writing.sentence_length`

### Requirement: ADR-0028 puts the answer first
ADR-0028 SHALL be at revision 6 and hold `writing.summary.adr`, `writing.summary.change` and `writing.summary.track` in its `traits:` block. Its Decision SHALL fix a fifth rule: an ADR and a change proposal open on a `summary:` in their frontmatter, whose first sentence states the decision or the change. Its recommendation table SHALL recommend `40` for `adr` and `change`, and `track` empty to take the value of `adr`. It SHALL say that a ruled ADR may keep no summary, and that no instruction carries the rule. Every ADR the package ships SHALL hold a `summary:` of at most 40 words, and `.mdschema.yml` SHALL allow the field.

#### Scenario: Keys and summaries
- **WHEN** ADR-0028's `traits:` block and the package's ADRs are read
- **THEN** ADR-0028 holds the three `writing.summary` keys at `revision: 6`, and each ADR has a `summary:` within 40 words

### Requirement: ADR-0029 rules the reading load
ADR-0029 SHALL ship `proposed`, at revision 1, with `check: npx --no-install ontrack-engineering-check ADR-0029`, a `summary:`, and the keys `reading.budget.adr`, `change`, `docs`, `pull_request`, `track`, `issue`, `comment` and `reading.code_spans`. It SHALL recommend 2, 2, 2, 1, empty (the value of `adr`), 2, 1 and 5. Its Decision SHALL fix that a budget is met by moving text to its layer; that a file moves its surplus out and a text with no file folds it in a `<details>` block; that a reference names its subject; and that a rule is written once. It SHALL hold two instructions, and say the rules warn until a later revision.

#### Scenario: Keys
- **WHEN** ADR-0029's `traits:` block is read
- **THEN** it holds the seven `reading.budget` keys and `reading.code_spans`, all empty

### Requirement: ADR-0028 hands its budgets to ADR-0029
ADR-0028 SHALL be at revision 7, with no `writing.reading_time` key, no reading-time instruction, and a sentence that names ADR-0029 for how long a document may be. Its Revisions entry SHALL tell a repository to give `reading.budget` the values of `writing.reading_time`.

#### Scenario: Budgets moved
- **WHEN** ADR-0028's `traits:` block is read
- **THEN** it holds no `reading_time` key and its `revision` is `7`

### Requirement: ADR-0030 rules pipeline optimization
ADR-0030 SHALL ship `proposed`, at revision 1, with `check: npx --no-install ontrack-engineering-check ADR-0030`, a `summary:`, and the keys `pipeline.timeout` and `pipeline.cache`. It SHALL recommend `30` and `untrusted-only`. Its Decision SHALL state four forge-neutral rules: skip jobs, never the pipeline a merge waits for, and never narrow a scan; no cache in a job that publishes, deploys, signs, reads a secret or holds a write permission; a timeout on every job; and a new push cancels the superseded run, never one on the default branch or a release. It SHALL give each rule's form on GitHub Actions and on GitLab CI, and link a how-to page with examples. Its three instructions SHALL name no forge's syntax.

#### Scenario: Keys
- **WHEN** ADR-0030's `traits:` block is read
- **THEN** it holds `pipeline.timeout` and `pipeline.cache`, both empty

### Requirement: ADR-0031 rules the task runner
ADR-0031 SHALL ship `proposed`, at revision 1, with `check: npx --no-install ontrack-engineering-check ADR-0031`, a `summary:`, and the key `tasks.runner`, whose values are `mise`, `just`, `make`, `scripts` and `none`. It SHALL recommend `mise`. Its Decision SHALL fix five task names every repository answers, `setup`, `test`, `lint`, `build` and `check`; a no-op with a description for a task with nothing to do; tasks that call the package script or the tool rather than copy it; and CI steps that call the tasks, CI-only steps staying inline. Its instructions SHALL name no runner's syntax.

#### Scenario: Key
- **WHEN** ADR-0031's `traits:` block is read
- **THEN** it holds `tasks.runner`, empty

### Requirement: ADR-0032 rules CI cost control
ADR-0032 SHALL ship `proposed`, at revision 1, with `check: npx --no-install ontrack-engineering-check ADR-0032`, a `summary:`, and the keys `pipeline.budget.amount` (a number, 0 or more, or `none`) and `pipeline.budget.on_exhaustion` (`block`, `cap`, `self-hosted` or `none`). It SHALL recommend `cap` for `pipeline.budget.on_exhaustion`. Its Decision SHALL apply only when `pipeline.budget.amount` is not `none`, and fix six rules: the release pull request skips tests and image builds, scans still running; dependency bots open one grouped pull request per ecosystem, weekly, rebased only on conflict, security updates staying immediate; quick controls share one light job on the cheapest runner; a draft runs only the light job until marked ready; with a merge queue, a pull request runs only the light job; an agent runs the `check` task green before pushing.

#### Scenario: Keys
- **WHEN** ADR-0032's `traits:` block is read
- **THEN** it holds `pipeline.budget.amount` and `pipeline.budget.on_exhaustion`, both empty

### Requirement: ADR-0033 rules imposed reviews
ADR-0033 SHALL ship `proposed`, at revision 1, with `check: npx --no-install ontrack-engineering-check ADR-0033`, a `summary:`, and the key `reviews`: a list, `[]` for none, whose entries hold `kind` (kebab-case, once in the list), `at` (`pr` or `release`), `paths` (a flow list of git pathspecs), `skill` and `plugin` (`<plugin>@<marketplace>` or `none`). It SHALL recommend one `security` entry at `pr`, and list `code`, `devex`, `accessibility` and `architecture` entries as examples with their skills, preferring skills from Anthropic's marketplace, `claude-plugins-official`. Its Decision SHALL fix six rules: each review leaves a committed report, under `docs/reviews/<branch>/<kind>.md` with `at: pr` and `docs/releases/v<version>/<kind>.md` with `at: release`; the report names the commit it covers in `covers:`; the review runs from a fresh subagent with the entry's skill, from Anthropic's marketplace where it has one; the report ends with a `## Findings` section that a person fills in unless ADR-0022 rules `review.by: agent`; a security report never describes a vulnerability that is not public; branches of the release tool and the dependency bot owe no `pr` report.

#### Scenario: Keys
- **WHEN** ADR-0033's `traits:` block is read
- **THEN** it holds `reviews`, empty

### Requirement: Keys that accept one value per path
`architecture.pattern` (ADR-0003), `languages.main.name` (ADR-0004),
`validation.boundary` (ADR-0005), `tests.coverage_target` (ADR-0007) and
`delivery.target` (ADR-0012) SHALL accept one value per path, and the table of
keys of each ADR SHALL say so. No other key SHALL accept it. ADR-0011's `image`
stage and ADR-0021 SHALL apply as soon as one path of `delivery.target` holds
a value they name.

#### Scenario: A ruling taken before
- **WHEN** a repository ruled ADR-0003 `hexagonal` at revision 1 and runs `ontrack plan`
- **THEN** ADR-0003 is reported `carried`

#### Scenario: One path ships an image
- **WHEN** `delivery.target` holds `backend/: container` and `frontend/: platform`
- **THEN** ADR-0011's `image` stage exists, and ADR-0021 applies

### Requirement: ADR-0014 declares the repository's labels
ADR-0014 SHALL be at revision 3, with
`check: npx --no-install ontrack-engineering-check ADR-0014`. Its keys
`tracking.signals`, the labels something reads and acts on, and
`tracking.labels`, the labels people sort issues with, SHALL each be a list of
entries with `name` and `means`, or `[]`. An empty key SHALL NOT be a value.
It SHALL recommend `[]` for `tracking.labels`, and for `tracking.signals` the
`ontrack` label alone, meaning "A ruling this repository does not follow yet". It SHALL
document `ontrack:propose` and `ontrack:apply` as an option for the
repositories that call those workflows. It SHALL say that no label is in
both lists, that neither holds a label another tool manages, and that a label
in neither list stays free.

Its fifth rule for agents SHALL allow an agent to add a signal only
when a person named that label and that issue or pull request in the session.
A person who accepts a proposal that shows both SHALL count as having named
them. ADR-0016 SHALL send a label that asks for a proposal to `tracking.signals` and
this rule.

#### Scenario: What to rule on again
- **WHEN** ADR-0014's Revisions list is read
- **THEN** its `Revision 3:` entry names `tracking.signals` and `tracking.labels` as the keys to rule on

#### Scenario: The schema reads the keys
- **WHEN** a ruled ADR-0014 holds `tracking.signals` and `tracking.labels`, each as a list of entries, or `[]`
- **THEN** the schema accepts it, and refuses either key left empty

### Requirement: ADR-0012 asks when a version goes out
ADR-0012 SHALL be at revision 6 and ask two keys, both required:

- `delivery.cadence`, which is one of:
  - `continuous`: each merge that changes the version is released, with no further act;
  - `train`: changes wait for the day the repository set, when a person releases them;
  - `on-demand`: a person releases when they judge it useful;
  - `none`, with `delivery.release_tool: none`;
- `delivery.train`: the train's rhythm in words, or `none` when the cadence is not `train`.

It SHALL recommend no value for either, say when each cadence fits, and say that the agent asks. One instruction SHALL tell the agent to say when a merged change will ship, from these keys, and never to merge a release pull request to respect a date.

#### Scenario: No recommended cadence
- **WHEN** ADR-0012's table of recommended values is read
- **THEN** `delivery.cadence` and `delivery.train` hold no recommended value, and the agent is told to ask

#### Scenario: What to rule on again
- **WHEN** ADR-0012's Revisions list is read
- **THEN** its `Revision 6:` entry names `delivery.cadence` and `delivery.train` as the keys to rule on

#### Scenario: The schema reads the keys
- **WHEN** a ruled ADR-0012 holds `delivery.cadence: train` and `delivery.train: every other Tuesday`
- **THEN** the schema accepts it, and refuses either key left empty or another cadence

### Requirement: ADR-0016 suggests two OpenSpec hooks
The how-to-rule part of ADR-0016 (changes) SHALL give a `lifecycle` block to add to
`openspec/config.yaml`, for a repository that rules `changes.framework: openspec`.
The block SHALL hold two hooks:
- on `change.apply.completed`, archive the change in the pull request that checks its last task;
- on `change.archive.before`, run `npx ontrack check` and fix what it reports, save the fault that asks to archive this change.

ADR-0016's Decision SHALL say what the hooks do, that they are optional, and
that they need OpenSpec 2.3.0 or later. The ADR-0016 check SHALL NOT look for
them, and ADR-0016's `revision` SHALL NOT change for them. The package SHALL
ship no OpenSpec preset and no OpenSpec schema.

#### Scenario: Hooks copied
- **WHEN** a repository adds the block to `openspec/config.yaml` and runs `openspec lifecycle actions`
- **THEN** the command lists both hooks and exits `0`

#### Scenario: Hooks left out
- **WHEN** a repository rules `changes.framework: openspec` without the block
- **THEN** the ADR-0016 check does not mention it

### Requirement: ADR-0017 says what a suggested skill binds an agent to
ADR-0017 (agent tooling) SHALL hold two instructions, whatever `agent.hosts` holds:
- an agent neither installs nor invokes a skill that a `Suggested skills` line names unless the repository's committed settings or skills directories enable it;
- a local ADR that replaces or ignores a suggested skill prevails over the line.

Its `revision` SHALL NOT change for them, and its check SHALL NOT look for them.

#### Scenario: Suggested skill not enabled
- **WHEN** a repository has accepted ADR-0017 and an agent reads a `Suggested skills` line naming a skill the repository does not enable
- **THEN** `AGENTS.md` tells it neither to install nor to invoke that skill

#### Scenario: Skill replaced by a local ADR
- **WHEN** a local ADR's instruction names another skill than the one ADR-0006 suggests, and `ontrack apply` runs
- **THEN** `AGENTS.md` holds that instruction, and ADR-0017's, which says that the local ADR prevails

### Requirement: ADR-0017 shows how to replace a suggested skill
ADR-0017's Decision SHALL say how a repository enables a skill, and that a
local ADR, not an edited line, replaces or ignores a suggested one. It SHALL
link `docs/how-to/replace-a-suggested-skill.md` on the ontrack-engineering
repository.

#### Scenario: How-to page
- **WHEN** a maintainer reads the page
- **THEN** it shows a local ADR that replaces one skill and ignores another ADR's, and `npx ontrack decide`, the command that starts it

### Requirement: ADR-0034 rules the work in progress
ADR-0034 SHALL ship `proposed`, at revision 1, with a `summary:`, a `check:` line and two keys, each a positive whole number or `none`:

- `wip.open_prs`, recommended `3`, or `none` with `review.by: agent` (ADR-0022, review and merge);
- `wip.pr_size`, recommended `400`.

It SHALL say that ready pull requests take a place whoever wrote them, and that drafts, bots' pull requests and the release one take none. It SHALL say that the lowest numbers hold the places, and that a larger pull request gives its reason on an `Oversized: <reason>` line. Its instructions SHALL tell an agent to open nothing at the limit, not even a draft. They SHALL tell it to split a change over the size, or give the reason. It SHALL say that the same rules apply to GitLab's merge requests.

#### Scenario: Keys
- **WHEN** ADR-0034's `traits:` block is read
- **THEN** it holds `wip.open_prs` and `wip.pr_size`, both empty
