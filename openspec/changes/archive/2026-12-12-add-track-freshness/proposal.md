## Why

This repository imports its own releases from npm under the `trivoallan` alias, and the import falls behind: 0.12.0 imported while 0.14.0 was out. Releases come several times a day, so the weekly Dependabot run is always late, and CI runs today's checks against rulings taken on an older text (#270).

## What Changes

- A local ADR, `docs/adr/local/ADR-0001-track-freshness.md`: the import lags by one minor at most, and no newer release waits more than three days. The rule is this repository's, not the track's.
- `checks/track-freshness.ts`, the ADR's `check:` line, run in the pull request gate by `mise run check:adrs`. It reads release dates with `npm view`. Not shipped.
- An `import` job in `release.yml`: after `npm publish`, it opens a `chore:` pull request that imports the version just published, with `RELEASE_PLEASE_TOKEN` so that the pull request's CI runs.

## Capabilities

### New Capabilities

### Modified Capabilities
- `dependency-updates`: the own release is imported on release, and its freshness is gated.

## Impact

`docs/adr/local/`, `checks/track-freshness.ts` and its tests, `mise.toml`, `.github/workflows/release.yml`, `AGENTS.md`. The gate fails until the import catches up. The import job installs a release inside the cooldown, so it needs `.npmrc`'s first-party exclusion (ADR-0020 revision 2) before its first run.
