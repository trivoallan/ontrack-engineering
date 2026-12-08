## MODIFIED Requirements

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
