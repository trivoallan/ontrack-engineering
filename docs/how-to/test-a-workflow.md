# Test a workflow before pushing

A how-to for [ADR-0011](../../adr/ADR-0011-forge-and-ci.md), forge and
continuous integration. The stage table it refers to is in that ADR.

**Testing a workflow before pushing**, in three steps, cheapest first. Install
`actionlint` and `act` as standalone binaries from their GitHub releases,
checked against the checksum file each project publishes, in
`$HOME/.local/bin`, without `sudo`.

| Step | Command | Expect |
| --- | --- | --- |
| 1. the configuration parses | `actionlint` (it finds `.github/workflows` itself) | no error |
| 2. the predicted jobs are there | `act -l` (needs no Docker daemon) | at least the jobs the stage table predicts, and none it excludes |
| 3. they run | `act -P ubuntu-latest=catthehacker/ubuntu:act-latest --env-file /dev/null --secret-file /dev/null --var-file /dev/null` | lint, test and build green; deploy red, since it runs against nothing |

Notes on `act`, measured on 2026-09-20:

- **Always pass `-P`.** Otherwise `act` asks which image to use, and a
  non-interactive run fails with a bare `level=fatal msg=EOF`.
- **Always pass the three empty files.** `act` loads `.env` (printed in
  clear), `.secrets` and `.vars` from the repository root by default.
- **Never pass `-s GITHUB_TOKEN="$(gh auth token)"`.** `act` replaces
  `actions/checkout` with a local copy that needs no token, and the jobs that
  really need the GitHub API cannot be tested locally anyway.
- **`act -l` does not evaluate `if:`.** It lists the static graph, so
  distrust a job it shows.
- On Apple Silicon, add `--container-architecture linux/amd64`. `act -j
  <job>` runs a single job.
- Do not lift these flags to get green.
- **Three greens do not make a working deploy.** Registry access, the apply
  tool, the namespace and admission policies are untouched.
