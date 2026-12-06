# Proposal

Issue served: trivoallan/ontrack-engineering#197.

## Why

Installing the track with npm 12 warns that `@jackchuka/mdschema`'s
`postinstall` was blocked. It is the first warning a new user meets, and it
asks them to judge a package they never chose. The script is not needed: the
binary comes from a platform package, and the track's own `allowScripts`
entry does not reach the projects that install it.

## What Changes

- The package depends on mdschema's six platform packages
  (`@jackchuka/mdschema-{darwin,linux,windows}-{arm64,x64}`) as exact
  `optionalDependencies`, instead of the `@jackchuka/mdschema` wrapper.
  npm installs only the one matching the platform; none has an install
  script.
- The ADR-0001 check resolves the binary of the platform package for
  `process.platform` and `process.arch` and runs it directly. With none
  installed, it fails and says why.
- Dependabot bumps the six packages together.
- The `allowScripts` entry for the wrapper stays while the repository's own
  development copy of the track (0.9.x) still brings it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adr-checks`: the package's runtime dependencies, and where the ADR-0001
  check finds mdschema.

## Impact

- `package.json`, `package-lock.json`, `.github/dependabot.yml`.
- `checks/ontrack-engineering-check.ts`, its tests.
