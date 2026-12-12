## Why

ontrack-engineering imports its own releases from npm, and ADR-0020's three-day cooldown makes it wait for its own code. #241 lifted the window by hand with `--min-release-age=0`, which ADR-0020 does not allow and which leaves nothing to review. A provenance attestation (ADR-0021) proves which repository built a version: for a first-party package, that is what the cooldown waits to learn (#270).

## What Changes

- ADR-0020 revision 2: a key `admission.first_party`, a list of source repositories (`https://github.com/<owner>/<repo>` or `<owner>/*`) or `none`.
- Rule 2 gains one exception: a package whose provenance names a listed repository may be excluded from the cooldown by name (npm `min-release-age-exclude`, pnpm `minimumReleaseAgeExclude`, uv `exclude-newer-package`). Its dependencies still wait. CI verifies the signatures with `npm audit signatures`.
- ADR-0020 gets a `check:` line. For each name `.npmrc` excludes, the check reads the SLSA provenance of every version `package-lock.json` installs under that name, from the registry, and fails when none exists or it names an unlisted repository. With an exclusion, a workflow must run `npm audit signatures`.
- The second instruction names the exception.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-catalog`: ADR-0020 holds `admission.first_party` and the first-party exception, at revision 2.
- `adr-checks`: a new ADR-0020 check.

## Impact

`adr/ADR-0020-adding-dependencies.md`, `checks/ontrack-engineering-check.ts` and its tests. A repository that ruled revision 1 and excludes nothing keeps passing: the check says `first_party` is not ruled yet. The check needs `curl` and the network only when `.npmrc` excludes a package. This repository adopts the exception when it imports the release that ships it.
