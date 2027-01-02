# Scan with Grype

A how-to for [ADR-0019, vulnerabilities](../../adr/ADR-0019-vulnerabilities.md),
with `scanner: grype` and `sbom: cyclonedx`.
[Syft](https://github.com/anchore/syft), from the same publisher, writes the
SBOM, unless your ruling names another tool.

## In the pipeline

Run this on pull requests and on a weekly `schedule:`. Syft leaves the
development dependencies out of a lockfile by default, so turn them on:

```yaml
- uses: anchore/sbom-action@<sha> # vX.Y.Z
  env:
    SYFT_JAVASCRIPT_INCLUDE_DEV_DEPENDENCIES: 'true'
  with:
    path: .
    format: cyclonedx-json
    output-file: sbom.cdx.json
    upload-artifact: false
- uses: anchore/scan-action@<sha> # vX.Y.Z
  with:
    sbom: sbom.cdx.json
    severity-cutoff: critical   # vulnerabilities.fail_on
    only-fixed: true            # rule 3
    fail-build: true
    output-format: sarif
```

Upload the SARIF output to code scanning to keep the findings below the
threshold visible.

The check looks for `anchore/scan-action`, or `grype` in a `run:`. In place of
the variable, it accepts a tracked `.syft.yaml`:

```yaml
javascript:
  include-dev-dependencies: true
```

## On your machine

```bash
SYFT_JAVASCRIPT_INCLUDE_DEV_DEPENDENCIES=true syft . -o cyclonedx-json=sbom.cdx.json
grype sbom:./sbom.cdx.json --fail-on critical --only-fixed
```

A release's SBOM leaves the development dependencies out: it describes what is
shipped.

## In the release job

`anchore/sbom-action` with `format: cyclonedx-json` uploads the SBOM as a
release asset, when it runs during a GitHub release.

For an image, `actions/attest` with `sbom-path` binds the SBOM to the image's
digest. It needs `id-token: write`, `attestations: write` and
`artifact-metadata: write`.

## Ignore one finding

Only when no fix exists, or the vulnerable code is not reachable. The agent
proposes the rule in a pull request of its own, and a person merges it:

```yaml
# .grype.yaml
ignore:
  - vulnerability: CVE-2026-12345
    reason: "parser only reached through admin CLI; no fix released yet"
```

## Keep the database fresh

Grype refuses a database older than five days (`db.max-allowed-built-age`).
Leave it so: a stale database is a green check that knows nothing.
