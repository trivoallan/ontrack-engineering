# Tasks

- [x] 1.1 Have Syft write the scan's SBOM with devDependencies, and Grype scan it
- [x] 1.2 Override `cross-spawn` to 7.1.2; `npm audit` and the gate pass
- [x] 1.3 Say it in ADR-0019's rule 2 and pipeline example; move it to revision 3
- [x] 2.1 Run `npm test` and `openspec validate --all --strict`; verify both pass
- [x] 2.2 Run Syft and Grype as the workflow does: the gate fails on `cross-spawn` 7.0.6 and passes with the override
