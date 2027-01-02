---
adr: ADR-0029
slug: reading-load
title: Reading load
summary: >-
  Every text an agent writes has a reading budget, met by moving text to
  its layer. References name their subject, and inline code stays sparse.
  Vale warns on files.
status: proposed
revision: 1
date:
authors: []
supersedes: []
domain: Decisions & docs
requires: [ADR-0001]
check: npx --no-install ontrack-engineering-check ADR-0029
instructions:
  - "Keep each text within its `reading.budget`, at 200 words a minute. In a file, move what does not fit to its layer. In an issue, pull request or comment, fold it in a `<details>` block whose summary says what it holds."
  - "Name what you refer to: an ADR, an issue or a pull request gets its subject next to its number. Above `reading.code_spans` per 100 words, put keys and paths in a table or a code block."
traits:
  reading:
    budget:
      adr:
      change:
      docs:
      pull_request:
      track:
      issue:
      comment:
    code_spans:
---

# Reading load

## Status

Proposed

## Context

Agents write a lot, and a person reads all of it. The fatigue has two sources:

- **The volume.** A reader stops before the end: 2,000 words take ten minutes.
- **The density.** Each key, path and bare ADR number is one more thing to decode
  and hold in mind.

## Decision

**What ontrack-engineering fixes, whatever you rule:**

1. **A budget is met by moving text, not by compressing it.** What does not
   belong moves to its layer.
2. **A file moves its surplus out**, to one of three layers:
   - `instructions:`, read in every session: the rules an agent breaks on any
     task, three per ADR at most;
   - the body: the decision;
   - outside the file: the check's output, a how-to page or a skill, a page of
     measurements, the Revisions list.
3. **A text with no file folds its surplus** in a `<details>` block whose
   `<summary>` says what it holds: an issue, a pull request, a comment. The
   folded part does not count.
4. **A reference names its subject**: `[ADR-0002, localization](…)` or
   `#269 (sentence length)`, never the number alone.
5. **A rule is written once.** When an instruction holds it, the body names it
   and does not repeat it.

A minute is 200 words, tables included, fenced code left out. The rules warn.

**What ontrack-engineering recommends, and why.**

| Key | Recommended value | Reason |
| --- | --- | --- |
| `reading.budget.adr` | `2` | your own ADRs: you cannot edit the imported ones |
| `reading.budget.change` | `2` | each file of a change in progress. The archive is frozen |
| `reading.budget.docs` | `2` | a page past two minutes holds two pages |
| `reading.budget.pull_request` | `1` | a body is read once, to review |
| `reading.budget.track` | empty: the value of `adr` | only Context and Decision, the part read to rule |
| `reading.budget.issue` | `2` | an issue is read once, to decide whether to act |
| `reading.budget.comment` | `1` | a comment answers one point |
| `reading.code_spans` | `5` | per 100 words of prose, tables and code blocks left out. The track's median |

[Check reading load with Vale](https://github.com/trivoallan/ontrack-engineering/blob/main/docs/how-to/check-reading-load-with-vale.md) has the setup.

Everything below disappears when you rule, from this sentence up to the
Consequences heading, which stays. To rule, follow the steps in
[ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md).

**The `check:` line stays.** Once this ADR is `accepted`, `ontrack check` fails
when a Vale rule is missing, does not match, or is enabled by no section. It
prints what to write. It does not run Vale; CI does.

## Consequences

### Positive

- A text over its budget, or too dense, is reported in the pull request
  that makes it.
- Issues and comments get a budget, and a way to meet it.

### Negative

- A budget counts words, not clarity: a short text can still be
  unreadable.
- Folding can be gamed: everything goes in `<details>`. Review catches it.

### Neutral

- Parentheses and nested asides are left to the reviewer: too noisy for a
  check.

## Alternatives Considered

### Keep the budgets in ADR-0028

One ADR fewer. But ADR-0028 ran to 2,850 words, seven times its own
budget. Splitting it applies the rule to itself.

### A budget per path

More flexible than one per type, and it lets a repository leave the
imported ADRs in scope, where nothing can be done about them.

### Block from the start

When this ADR shipped, 24 of the track's 28 ADRs exceeded their budget.
Blocking would have stopped every change to them.

## References

- Original to ontrack-engineering.
- [ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md): how ADRs are ruled on, and Nygard's format.
- [ADR-0028, writing](ADR-0028-writing.md): the words and the sentences, and the reading budgets before its revision 7.
- Vale: [`script` rules](https://vale.sh/docs/checks/script), [`existence` rules](https://vale.sh/docs/checks/existence).
- Read on 2026-12-12.

**The keys.**

| Key | What it holds | Allowed values |
| --- | --- | --- |
| `reading.budget` | a reading budget in minutes, under `adr`, `change`, `docs`, `pull_request`, `track`, `issue` and `comment` | a positive whole number, or `none`; `track` may be empty, which means the value of `adr` |
| `reading.code_spans` | the most inline code spans per 100 words of prose | a positive whole number, or `none` |

**What each budget covers.**

| Budget | Files | What it needs |
| --- | --- | --- |
| `adr` | `docs/adr/local/` | nothing |
| `change` | each `proposal.md`, `design.md` and `tasks.md` under `openspec/changes/`, the archive left out | ADR-0016's `changes.framework: openspec` |
| `docs` | each page under the documentation root, except the ADRs under `docs/adr/` | ADR-0008's `docs.root` |
| `track` | in a repository that publishes a track, each of its ADRs | `ontrack.adr` in `package.json` |
| `pull_request`, `issue`, `comment` | none: only the instructions carry them | nothing |

**More on the rules.**

- **Rule 2, outside the file.** What a check reads goes in the check's output.
  How to do a task goes in a skill or a how-to page. Measurements go in a page of
  the repository that measured them. What changed goes in the Revisions list.
- **The rate.** 200 words a minute is a rate for a reader of English as a second
  language.
- **The density.** At the track's median of 5, half the track rewrites.
- **The layers.** ontrack copies `instructions:` into AGENTS.md.
- **The length.** Michael Nygard, whose format
  [ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md) picks, asks for one or
  two pages.
- **The warning.** Blocking is left to a later revision, once the track's own
  ADRs comply.

**`rejected` means the repository sets no reading budget.** Every key is
required: an empty key is not a value, except `budget.track`, which takes
the value of `adr`. The value is written in this file and nowhere else;
whoever needs it links here. See ADR-0001 for the check command.
