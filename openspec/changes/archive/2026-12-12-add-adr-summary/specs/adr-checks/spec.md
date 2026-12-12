## ADDED Requirements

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
