# Attest a release

A how-to for [ADR-0021, build provenance](../../adr/ADR-0021-build-provenance.md),
with `build_level: 2`.

## Produce the provenance

The mechanism follows from where you publish:

| Where you publish | How | Permissions it needs |
| --- | --- | --- |
| a GitHub release, a binary, a container image | `actions/attest-build-provenance` after the build step | `id-token: write`, `attestations: write` |
| npm | `npm publish --provenance`, or trusted publishing, which adds it | `id-token: write` |
| PyPI | Trusted Publishing with `pypa/gh-action-pypi-publish`, which uploads PEP 740 attestations by default | `id-token: write` |

For an artifact attested on GitHub:

```yaml
# in the publishing job of .github/workflows/release.yml
permissions:
  contents: read
  id-token: write
  attestations: write
steps:
  # ... checkout and build, pinned by SHA ...
  - uses: actions/attest-build-provenance@<sha> # vX.Y.Z
    with:
      subject-path: dist/*
```

## Verify it

| What you consume | Command |
| --- | --- |
| npm packages | `npm audit signatures` |
| an artifact attested on GitHub | `gh attestation verify <file> -R <owner>/<repo>` |
| a container image attested on GitHub | the same, with `oci://<image>` for the file |
| a Python package | `pypi-attestations verify pypi`, a separate, manual step: no installer verifies PEP 740 attestations |
