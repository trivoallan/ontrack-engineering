## ADDED Requirements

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

## MODIFIED Requirements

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
