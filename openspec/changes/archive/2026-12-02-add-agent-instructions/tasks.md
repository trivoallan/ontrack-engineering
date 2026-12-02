# Tasks

- [x] 1.1 Write `checks/instructions.test.ts`: for each ADR under `adr/`, every backticked dotted key in its instructions that starts with a trait group of that ADR exists in its `traits:` block; include a case with a missing key; verify it fails on that case
- [x] 1.2 Add the instructions to ADR-0002 and ADR-0028, after `check:` (else after `revision:`), revision unchanged; verify the test passes
- [x] 2.1 Run `npm test` and `openspec validate add-agent-instructions --strict`; verify both pass
- [x] 2.2 Archive this change and open the pull request against `main`
