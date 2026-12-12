---
title: Devex review of 0.15.0
description: The adopter and agent journeys replayed on an empty repository before 0.15.0 is tagged, and the maintainer's findings.
---

# Devex review of 0.15.0

Replayed on 12 December 2026 with the package packed from the release
branch at `949a815` (`chore: release 0.15.0`), against 0.14.0 from npm.
Both were installed in an empty git repository under the `trivoallan`
alias, with `@trivoallan/ontrack` 0.11.0 and npm 12.2.2. The track
follows ontrack's practice ([ontrack local/ADR-0036](https://github.com/trivoallan/ontrack/blob/main/docs/adr/local/ADR-0036-each-release-commits-its-highlights-and-a-devex-review-when-the-cli-changed.md)).
It has no rule of its own for it yet.

## Adopter journey

Installing the track needs the unscoped alias. Installed under its own
name, `npx ontrack plan` exits `1` with
`ontrack[E107]: track "@trivoallan/ontrack-engineering" must be installed under an unscoped alias`,
as with 0.14.0.

`npx ontrack plan` exits `2` with `trivoallan: 31 new`, against 28 with
0.14.0. The three new lines are ADR-0029 (reading load), ADR-0030
(pipeline optimization) and ADR-0031 (task runner). Nothing else differs.

`npx ontrack apply` imports 31 ADRs and creates `AGENTS.md`: 46 lines and
186 words, against 43 lines and 174 words with 0.14.0. The next step reads
`next: 30 proposed ADRs, ruled when you choose: the repository works as it is`.

`npx ontrack check` prints `0 failed, 1 passed, 0 unchecked` and exits `0`,
as with 0.14.0: only ADR-0001 is decided.

## Agent journey

A subagent with no history of this session worked in a copy of that
repository, told to stay inside it. It was given only the user's request:
"We want one task runner as the entry point for this repo's commands. Rule
the task-runner ADR the track proposes, and set it up". It was told to
start from `npx -p @trivoallan/ontrack ontrack review ADR-0031` and to
assume the user agrees.

It ruled ADR-0031 `accepted` with `tasks.runner: mise`. It wrote a
`mise.toml` with the five tasks and their descriptions:

- `setup` runs `mise install`, then `npm ci`;
- `test`, `lint` and `build` are no-ops that say why;
- `check` runs `npx --no-install ontrack check` after `lint` and `test`.

`ontrack apply` updated `AGENTS.md`, and `ontrack check` printed
`0 failed, 2 passed, 0 unchecked`.

The run was not fully blind. To learn why the check failed before
`mise trust`, it read the track's compiled check in `node_modules`.

Where it hesitated or went astray:

1. **`authors`.** ADR-0001 asks for the names of the people who decided.
   It did not know the user's name, so it wrote the git `user.name`.
2. **Nothing to delegate to.** "A task delegates; it does not copy. It
   calls the package script or the tool." The repository has no package
   scripts. It made `test`, `lint` and `build` no-ops under rule 2. It
   called `ontrack check` directly from `check`.
3. **`mise trust`.** The ADR-0031 check fails until `mise trust` runs.
   ADR-0031 does not say so; the check's error does ("Run `mise trust` in
   this repository, then check again"). The agent ran it before meeting
   that error, from the check's source.
4. **The block to remove.** "Everything below disappears when you rule,
   from this sentence up to the Consequences heading". It was unsure
   whether the keys table and the `rejected` paragraph after References
   belong to it. It kept them, and the schema check passed.
5. **Consequences.** Rewriting them is ADR-0001's step 4. The review prompt
   does not mention it, and the agent did it anyway.
6. **`setup` and an unruled ADR-0025.** `setup` runs `mise install`
   while ADR-0025 is still proposed, and nothing pins mise itself.
7. **Committing.** ADR-0001 says to rule in one commit. The agent was not
   asked to commit, and did not.

## Findings

Each item above: fixed in a pull request, moved to an issue, or none.

1. None. The git `user.name` is the name a person gave; nothing better is
   within the agent's reach.
2. None. Rule 2 asks for a no-op that says why when a task has nothing to
   do, which is what the agent wrote.
3. None. The check's error names `mise trust`, so an agent that reads the
   output finds it.
4. Moved to #295: ADR-0001 should say what of a convention stays after
   References when ruling.
5. None. The review prompt defers to the track's own steps, and ADR-0001's
   step 4 asks for the Consequences.
6. None. `mise install` with nothing pinned does nothing; pinning tools is
   ADR-0025's, once ruled.
7. None. The agent was not asked to commit.
