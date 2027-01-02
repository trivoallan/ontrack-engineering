# Scan your code

A how-to for [ADR-0024, code scanning](../../adr/ADR-0024-code-scanning.md).

## With CodeQL

CodeQL reads the code without running it. It supports Python and
JavaScript/TypeScript, among other languages.

```yaml
# .github/workflows/codeql.yml
on:
  pull_request:
  push:
    branches: [main]
permissions:
  contents: read
jobs:
  analyze:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      security-events: write
    strategy:
      matrix:
        language: [javascript-typescript]   # or python
    steps:
      - uses: actions/checkout@<sha> # vX.Y.Z
        with:
          persist-credentials: false
      - uses: github/codeql-action/init@<sha> # vX.Y.Z
        with:
          languages: ${{ matrix.language }}
          tools: linked
      - uses: github/codeql-action/analyze@<sha> # vX.Y.Z
```

Then, in the default branch's ruleset, turn on "Require code scanning results"
for CodeQL. Set its security-alerts threshold from your `fail_on`:

| `fail_on` | Threshold |
| --- | --- |
| `critical` | `critical` |
| `high` | `high_or_higher` |
| `medium` | `medium_or_higher` |
| `low` | `all` |

A private repository needs GitHub Code Security for this.

## With Semgrep

Semgrep is a rule-based scanner that runs anywhere. In the job:

1. Run `semgrep scan --sarif --output semgrep.sarif`.
2. Send the file with `github/codeql-action/upload-sarif`, or
   `actions/upload-artifact` where your plan does not allow the upload.
3. In a separate step, run `semgrep scan --error --severity ERROR`. It fails the
   job on what `fail_on: high` covers.

Do not rely on the ruleset's threshold: Semgrep's SARIF is not documented to
carry the severity it reads.
