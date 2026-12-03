# Tasks

- [x] 1.1 Split the ADR-0009 check into the branch-name part and a merge-settings part, both run; read the settings through `gh api graphql` in GitHub Actions only, skip on GitLab
- [x] 1.2 Test both parts: outside GitHub Actions, match, drift, squash off, `gh` failing, both failing at once
- [x] 1.3 Move ADR-0009 to revision 2, say what the check reads and that the step needs `GH_TOKEN`, add the Revisions list
- [x] 1.4 Give this repository's ADR-0009 CI step `GH_TOKEN`
- [x] 2.1 Run `npm test` and `openspec validate adr-0009-merge-settings --strict`; verify both pass
- [x] 2.2 Archive this change and open the pull request against `main`
