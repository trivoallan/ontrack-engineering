## ADDED Requirements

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
