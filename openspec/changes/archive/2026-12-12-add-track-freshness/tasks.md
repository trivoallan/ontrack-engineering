## 1. Rule

- [x] 1.1 Write docs/adr/local/ADR-0001-track-freshness.md and run `ontrack apply`
- [x] 1.2 Check the lag with checks/track-freshness.ts, tested with a stubbed `npm`, and run it in `mise run check:adrs`

## 2. Import on release

- [x] 2.1 Add the `import` job to release.yml: wait for npm, update the lockfile, `ontrack apply`, open a `chore/import-<version>` pull request
