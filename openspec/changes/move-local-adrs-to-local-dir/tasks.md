# Tasks

## 1. Check

- [x] 1.1 In `checks/ontrack-engineering-check.test.ts`, add tests for the three new scenarios of the "ADR-0001 check" requirement: a flat `docs/adr/ADR-0001-question-banks.md` next to `docs/adr/trivoallan/` fails, prints `git mv docs/adr/ADR-0001-question-banks.md docs/adr/local/`, and leaves the file in place; with `format: madr` a flat `docs/adr/ADR-0002-x.md` still fails; ADRs in `docs/adr/local/` plus a `docs/adr/README.md` do not fail the location step. Verify: `npm test` shows the new tests failing.
- [x] 1.2 In `adrs()` in `checks/ontrack-engineering-check.ts`, before reading the format, list the `ADR-NNNN-*.md` files directly in `<root>/docs/adr/`, print one `git mv <file> docs/adr/local/` line per file, and return non-zero when there is any. Verify: `npm test` passes, the existing ADR-0001 tests included, and coverage stays at or above `tests.coverage_target`.

## 2. ADR text

- [x] 2.1 In `adr/ADR-0001-record-architecture-decisions.md`, rewrite rule 2 (own ADRs in `docs/adr/local/`, numbered apart, named `local/<name>` by ontrack, the check refuses an ADR file directly in `docs/adr/`), change rule 9 to send a departure to `docs/adr/local/`, set `revision: 5`, and add the `Revision 5:` entry (no key changed; move any `docs/adr/ADR-*.md` into `docs/adr/local/` and fix the links to them). Verify: `grep -n "docs/adr/" adr/ADR-0001-record-architecture-decisions.md` shows no line that places own ADRs in `docs/adr/` itself.
- [x] 2.2 In `adr/ADR-0016-changes.md` rule 1, say ADRs are written in `docs/adr/local/` and that the schema reads `docs/adr/` and its subdirectories; leave `revision` unchanged. Read the `docs/adr/` mentions in `adr/ADR-0008-documentation.md` and `adr/ADR-0010-architecture-documentation.md` and change only those that mean the repository's own ADRs. Verify: `git diff adr/ADR-0016-changes.md adr/ADR-0008-documentation.md adr/ADR-0010-architecture-documentation.md` touches no `revision:` line.
- [ ] 2.3 After the release that ships revision 5 (ontrack reads the published package, not `adr/`), run `npx ontrack apply` so `docs/adr/trivoallan/` picks up revision 5 of ADR-0001 and the wording fixes, then `npx ontrack check`. Verify: ADR-0001 is reported `pass`, and `npx ontrack plan` reports nothing left. Until then: `node checks/ontrack-engineering-check.ts ADR-0001` exits `0` on this repository.

## 3. Wrap-up

- [x] 3.1 Run `openspec validate move-local-adrs-to-local-dir --strict` and `npm test`. Verify: both exit `0`.
