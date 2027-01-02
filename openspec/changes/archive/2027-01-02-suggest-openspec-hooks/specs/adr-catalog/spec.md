## ADDED Requirements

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
