# Proposal

## Why

Adopters say the documents agents produce are too long to read: ADRs,
changes, documentation. The catalog shows it. A catalog ADR averages
1,830 words, about 8 minutes, and ADR-0011 reaches 4,600 words, about
22 minutes. ADR-0001 picks Nygard's format, and Nygard asks for one or two
pages. Nothing tells an agent how long a document may be. Nothing reports
it when a document is longer.

A rewrite test on ADR-0011 brought it under 3 minutes. The decision held,
but only because the rest moved somewhere else. So a word budget alone
would make agents cut at random. The budget needs a map of where the rest
goes.

## What Changes

- **ADR-0028 revision 2** adds `writing.reading_time`: a budget in
  minutes for an ADR body (`adr`), each file of a change (`change`) and
  a pull request body (`pull_request`). Recommended values: 3, 2 and 1.
  The ADR converts minutes to words at 200 words a minute.
- ADR-0028's Decision gives **the three layers**:
  1. `instructions:` (copied into AGENTS.md) hold the rules an agent
     breaks on any task;
  2. the ADR body holds the decision;
  3. the rest goes to the check's output, a skill, a page in the
     ontrack-engineering repository, or the Revisions list.

  A rule is written once. When an instruction holds it, the body does
  not repeat it.
- One Vale `metric` rule per budget, level `warning`, enabled for the
  repository's own ADRs and for the files of its changes. Vale reports;
  it does not block. Pull request bodies get an instruction only,
  because no file holds them.
- ADR-0028 gains a third instruction: keep within `writing.reading_time`,
  and move what does not fit instead of compressing it.
- **Three instructions at most per ADR**, held by a test. ADR-0027
  merges two of its four.
- **The generic ruling steps move to ADR-0001** (revision 7): the five
  steps, the filled-frontmatter example, the "What is this file?" note
  and the note on Alternatives. Each convention's how-to-rule block keeps
  its marker sentence and what is specific to that ADR.
- **ADR-0011 and ADR-0022 are rewritten** as examples. Once ruled, each
  body fits 600 words, without code blocks or the Revisions list.
  ADR-0011's measurements and its local workflow test move to two pages
  in this repository, linked from its References.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adr-catalog`:
  - ADR-0028 asks a third key and fixes the three layers;
  - a cap of three instructions per ADR;
  - ADR-0011 and ADR-0022 fit the budget once ruled;
  - ADR-0011's "what the tools do not catch" moves to its Consequences
    and an evidence page.
- `adr-format`: the how-to-rule block points to ADR-0001 for the generic
  steps. ADR-0001 holds them, at revision 7.
- `adr-checks`: the ADR-0028 check verifies the reading-time rules and
  their `.vale.ini` sections. When a rule is missing or wrong, it prints
  the rule to write.

## Impact

- `adr/ADR-0001`, `ADR-0011`, `ADR-0022`, `ADR-0027` and `ADR-0028`.
  The 26 other conventions lose about 300 words each of generic text,
  with no `revision` change.
- `checks/ontrack-engineering-check.ts` (ADR-0028), new tests in `checks/`.
- New pages `docs/how-to/test-a-workflow.md` and
  `docs/evidence/forge-and-ci.md`.
- Adopters: `ontrack plan` reports ADR-0001 and ADR-0028 `revised`.
  `writing.reading_time` is a new key to rule on.

## Non-goals

- Budgets for other documentation. An adopter's `docs/` also holds the
  imported ADRs, which it cannot edit, and a Vale section cannot leave
  them out without a negation we have not verified.
- Bringing the 26 other catalog ADRs under budget. Each one follows in
  a change of its own.
- Blocking. That comes in a later revision, once the catalog fits.
