# Tasks

## 1. The alias

- [x] 1.1 Drop `governance-check` from `package.json` `bin` and refresh `package-lock.json`; verify `git grep governance-check package.json package-lock.json` prints nothing
- [x] 1.2 Make the `bin` test expect only `ontrack-engineering-check` and `ontrack-engineering-glossary`; verify `npm test` passes
- [x] 1.3 Verify `git grep -n 'check: npx --no-install governance-check' docs/adr/` prints nothing, so this repository's checks still run

## 2. Specs

- [x] 2.1 Rename the command in every spec requirement that names it, and in the `adr-checks` purpose; drop the alias sentence and its two scenarios; verify `openspec validate remove-check-alias --strict` passes

## 3. Consumers

- [ ] 3.1 After the release, tell tambouille to re-import its ADRs before upgrading
