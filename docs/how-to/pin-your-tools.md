# Pin your tools

A how-to for [ADR-0025, tools](../../adr/ADR-0025-tools.md): what each value of
`tools.manager` takes.

| Value | Where the pins live | Refusing an unpinned tool | The manager itself |
| --- | --- | --- | --- |
| `script` | one script in the repository, holding the version, the checksum per platform and the `sha256sum -c` | the script exits on a mismatch | none |
| `mise` | `mise.toml`, and `mise.lock` with `lockfile = true` | `mise install --locked` fails on a tool with no lockfile entry; a checksum mismatch fails the download | `MISE_VERSION` for the install script, `version:` for `jdx/mise-action` |
| `aqua` | `aqua.yaml`, and `aqua-checksums.json` with `checksum.enabled: true` (off by default) | `AQUA_ENFORCE_CHECKSUM` and `AQUA_ENFORCE_REQUIRE_CHECKSUM` | `aqua_version:` for `aquaproj/aqua-installer` |

## What can move the pins

Dependabot supports none of these. Write in your ruling who or what does:

| Value | What moves the version and the checksum |
| --- | --- |
| `script` | a person. Renovate's regex manager can propose the version, and is not documented to update a checksum beside it |
| `mise` | Renovate's `mise` manager, which also updates `mise.lock` |
| `aqua` | Renovate with the `aqua-renovate-config` preset, for versions. Its documentation does not say it updates `aqua-checksums.json` |

## Two limits to know before choosing

- `mise.lock` holds a checksum only where the backend provides one. A tool
  installed through mise's asdf backend is recorded by version alone, which the
  ADR's rule 1 refuses.
- With aqua, a checksum missing from `aqua-checksums.json` is added on first
  download. Review the file's diff as you would a lockfile's.
