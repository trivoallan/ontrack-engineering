# Tasks

- [x] 1.1 Replace `@jackchuka/mdschema` with its six platform packages as exact `optionalDependencies` (approved under ADR-0020)
- [x] 1.2 Resolve and run the platform binary in the ADR-0001 check; fail with a message when none is installed
- [x] 1.3 Group the six packages in `.github/dependabot.yml`
- [x] 1.4 Test: the current platform's package is declared, matches `os`/`cpu`, has no script
- [x] 2.1 Run `npm test` and `openspec validate --all --strict`; verify both pass
- [x] 2.2 Install the packed tarball in an empty project with npm 12: no `install-scripts` warning, `npx ontrack check` passes ADR-0001
