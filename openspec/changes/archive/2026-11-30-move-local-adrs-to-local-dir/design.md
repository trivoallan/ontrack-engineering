# Design

## Context

ontrack (`src/instructions.ts`, `adrFiles`) names `docs/adr/*.md` and
`docs/adr/local/*.md` alike `local/<name>`. `ontrack-engineering-check`
already skips a `local` directory when it looks for a package's copy
(`findAdr`), and its tests already write local ADRs under `docs/adr/local/`.
Only the prose of ADR-0001, ADR-0016 rule 1 and the check's silence on flat
files still point at `docs/adr/` itself. See proposal.md for why.

## Goals / Non-Goals

**Goals:**
- One place for a repository's own ADRs, enforced by an existing check.
- The check tells the repository exactly what to run.

**Non-Goals:**
- No trait and no configurable path. ontrack only reads `docs/adr/`, so any
  other location would first need an ontrack change.
- No change to ontrack. It already reads both places under the same name.
- The check moves nothing. A check must not modify the repository
  ("The ontrack-engineering-check command" requirement).

## Decisions

**The location step runs inside the ADR-0001 check, before the format.**
ADR-0001 is the ADR that says where ADRs go, and its `check:` line already
runs in every repository that imported it, so no new `check:` line and no
wiring are needed. The step runs whatever the format, because the place is
independent of the section layout. Alternative: a separate check for
location. Rejected: it would need a new `check:` line for the same ADR.

**Only `ADR-NNNN-*.md` files directly in `docs/adr/` fail.** ADR-0008 lets a
site publish `docs/adr/`, so a `README.md` or `index.md` may sit there
legitimately. Matching the naming of rule 2 catches every ADR without
flagging those pages. Alternative: every `*.md`. Rejected for that reason,
even though ontrack reads those pages as `local/<name>` too.

**One `git mv` line per file, then a non-zero exit, and nothing else
checked.** Listing each file gives a command the user can copy. Stopping
before mdschema keeps the output about one problem. Alternative: one glob
command. Rejected: names that do not match the glob would be missed
silently.

**Revision 5 with "No key changed".** Rule 6 raises `revision` only when the
convention changes, but revision 4 set the precedent of raising it for a
rule change that no key carries, so that `ontrack plan` tells repositories
that already ruled. The same reasoning holds here: what a repository must do
changed. ADR-0016, ADR-0008 and ADR-0010 get wording fixes with no revision:
none of them asks anything new.

## Risks / Trade-offs

- [The check turns red in family-fraud as soon as it updates] → The failure
  prints the `git mv` lines, and the Revision 5 entry says the same.
  `supersedes:` references keep working because ontrack names both places
  `local/<name>`.
- [Relative markdown links to the moved files break] → The check cannot see
  them. The Revision 5 entry tells the repository to fix links in the same
  commit.
- [A repository holds the same name in both places during the move] →
  ontrack would see two `local/ADR-000x`. The check fails until the flat
  file is gone, so that state does not last.

## Migration Plan

1. Ship the ADR text, the check and the tests in one release.
2. In this repository, `ontrack apply` brings revision 5 into
   `docs/adr/trivoallan/`. There are no flat ADRs, so its check stays green.
3. In family-fraud, `ontrack plan` reports ADR-0001 `revised` 4 → 5. The
   repository runs the printed `git mv` lines and fixes its links.

Rollback: revert the release. Files already moved to `docs/adr/local/` stay
valid for ontrack.
