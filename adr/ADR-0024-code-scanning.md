---
adr: ADR-0024
slug: code-scanning
title: Code scanning
summary: >-
  Scan the code the repository writes for security flaws, on every pull
  request. Recommended: CodeQL, blocking on a high finding.
status: proposed
revision: 3
date:
authors: []
supersedes: []
domain: Code
requires: [ADR-0001, ADR-0011]
check: npx --no-install ontrack-engineering-check ADR-0024
instructions:
  - "Never turn a failing code scan green by silencing it: no dismissed alert, no excluded path, no removed query or rule, no lower `code_scanning.fail_on`. Fix the code, tests included. When the finding is a false positive, propose the exclusion with its reason, in a pull request of its own, and leave it to a person to dismiss or merge, whatever `review.by` says."
traits:
  code_scanning:
    tool:
    fail_on:
---

# Code scanning

## Status

Proposed

## Context

[ADR-0019, vulnerabilities](ADR-0019-vulnerabilities.md) scans what the repository depends on.
Nothing reads the code it writes.

Unruled, an agent does not know whether a tool analyses its code, whether an
alert blocks, or whether it may dismiss it.

**Not concerned:** workflows ([ADR-0011, forge and CI](ADR-0011-forge-and-ci.md)'s
`forge.audit`), secrets ([ADR-0015, secrets](ADR-0015-secrets.md)), dependencies
(ADR-0019).

## Decision

**What ontrack-engineering recommends, and why.**

| Key | Recommended value | Reason |
| --- | --- | --- |
| `code_scanning.tool` | `codeql` | free on public repositories; its results carry the severity GitHub's merge protection reads. `semgrep` for a private repository without GitHub Code Security |
| `code_scanning.fail_on` | `high` | the agent that wrote the code can fix it in the same change. ADR-0019 stops at `critical` because a dependency's fix waits on someone else's release |

For `tool`, `none` suits a repository whose code handles no outside input. Any
tool that writes SARIF is a value too.

**What ontrack-engineering fixes, whatever you rule:**

1. **No blocking scan without `forge.gate: blocking`** (ADR-0011).
2. **The scan runs in a workflow, pinned**, on every pull request and push to
   the default branch. Its actions are pinned by SHA, with `tools: linked`
   for CodeQL. Its SARIF goes to GitHub code scanning, or stays a job
   artifact where the plan does not allow the upload. Default setup alone does
   not satisfy this ADR.
3. **CodeQL blocks through the ruleset rule** "Require code scanning results",
   with its security-alerts threshold at `fail_on`. Any other tool blocks
   through its own exit code at `fail_on`.
4. **All code is scanned, tests included.**
5. **Narrowing the scan is a person's call.** The agent fixes the code, or
   proposes one of these acts with its reason, in a pull request of its own. A
   person dismisses, or approves and merges, whatever
   [ADR-0022, review and merge](ADR-0022-review-and-merge.md)'s `review.by` says:
   - dismissing an alert;
   - excluding a path (`paths-ignore`, `paths`, a tool's ignore file);
   - removing a query or rule (`query-filters`, a narrower suite);
   - lowering `fail_on`;
   - skipping the job (`continue-on-error`, `|| true`, an `if:` that skips it).

[Scan your code](https://github.com/trivoallan/ontrack-engineering/blob/main/docs/how-to/scan-your-code.md) has both tools' workflow.

Everything below disappears when you rule, from this sentence up to the
Consequences heading, which stays. To rule, follow the steps in
[ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md).

**The `check:` line stays.** Once this ADR is `accepted`, `ontrack check` looks
for the workflow your ruling implies. With `codeql`, **in GitHub Actions only**,
it also reads the ruleset of rule 3. Give the step the job's token
(`GH_TOKEN: ${{ github.token }}`).

## Consequences

### Positive

- An agent writing a route or a query knows a tool reads it, and what to
  do when it objects.
- Every alert, from this scan and from ADR-0019's, is in one place, and
  every way to silence one goes through a person.
- The scan's version moves only in a pull request.

### Negative

- At `high`, a false positive blocks the merge until a person dismisses it.
- The scan adds minutes to every pull request.
- A private repository pays for GitHub Code Security, or blocks on a tool's
  exit code and loses the common view.

### Neutral

- The ruleset that makes CodeQL's alerts block is a GitHub setting, outside
  the repository: the check reads it in GitHub Actions only.

## Alternatives Considered

### Default setup

One click in the repository's settings, and GitHub picks the languages,
the queries and their version. Nothing in the repository records it, the
check cannot see it, and the version moves without a pull request. It is
fine to try, as ontrack-engineering did, before writing the workflow.

### `fail_on: critical`

ADR-0019's threshold. Fewer blocked merges, and high findings that only
report. It suits code whose fix the agent cannot make, which is not the
case for a repository's own code.

### `semgrep` as the default

It runs anywhere, with no plan condition, and its rules are easy to read
and write. Its results do not carry the severity GitHub's merge protection
reads, so blocking goes through each workflow's flags instead of one
ruleset.

### The exit code everywhere, no SARIF

Simpler: the job fails or passes. Alerts then live in CI logs, and a
finding is silenced by changing a flag instead of dismissing an alert with
its reason.

### Excluding tests by default

Less noise, as with ontrack-engineering's false positive. It needs a list of test
paths per language that ontrack-engineering would guess for every repository, and
it is an exclusion nobody decided.

### A key in ADR-0019

ADR-0019 asks what a release contains. This convention is about the code the
repository writes. One ADR for both would be the catch-all the supply-chain
ADRs were split to avoid.

## References

- Original to ontrack-engineering.
- [ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md): how ontrack-engineering ADRs are ruled on.
- [ADR-0011, forge and CI](ADR-0011-forge-and-ci.md): the gate, the pinning rule, and `forge.audit` for workflows.
- [ADR-0019, vulnerabilities](ADR-0019-vulnerabilities.md): the dependency scan, its SARIF upload and its rule 4.
- [ADR-0022, review and merge](ADR-0022-review-and-merge.md): who reviews and merges.
- GitHub:
  - [about code scanning with CodeQL](https://docs.github.com/en/code-security/code-scanning/introduction-to-code-scanning/about-code-scanning-with-codeql);
  - [customizing advanced setup](https://docs.github.com/en/code-security/code-scanning/creating-an-advanced-setup-for-code-scanning/customizing-your-advanced-setup-for-code-scanning);
  - [uploading a SARIF file](https://docs.github.com/en/code-security/code-scanning/integrating-with-code-scanning/uploading-a-sarif-file-to-github);
  - [SARIF support](https://docs.github.com/en/code-security/code-scanning/integrating-with-code-scanning/sarif-support-for-code-scanning);
  - [merge protection](https://docs.github.com/en/code-security/concepts/code-scanning/merge-protection);
  - [GitHub Advanced Security](https://docs.github.com/en/get-started/learning-about-github/about-github-advanced-security);
  - `github/codeql-action`'s [`init` inputs](https://github.com/github/codeql-action/blob/main/init/action.yml) (`tools: linked`).
- Semgrep: [CLI reference](https://docs.semgrep.dev/cli-reference), [rule syntax](https://docs.semgrep.dev/writing-rules/rule-syntax), [JSON and SARIF fields](https://docs.semgrep.dev/semgrep-appsec-platform/json-and-sarif).
- Read on 2026-11-15.

**The keys.**

| Key | What it holds | Allowed values |
| --- | --- | --- |
| `code_scanning.tool` | what analyses the repository's own code | `codeql`, another SARIF-writing tool, or `none` |
| `code_scanning.fail_on` | the lowest severity that blocks a merge | `critical`, `high`, `medium`, `low`, `none` |

**A scan of small code finds little.** Measured on ontrack-engineering itself, a
TypeScript CLI that validates its inputs: CodeQL's 87 default queries reported
one alert, a false positive in a test helper. The convention is proposed for the
repositories where routes, queries and paths do come from outside.

**More on the rules.**

- **Rule 1.** With `informative` or `none`, a required check does not exist.
- **Rule 2, pinning.** A SHA pin alone does not freeze CodeQL's queries: on
  github.com the action uses the bundle GitHub recommends at run time. With
  `tools: linked`, the bundle and its queries change only when Dependabot
  updates the action, in a pull request that is scanned. A scheduled scan then
  adds nothing.
- **Rule 2, default setup.** It is a setting no file records, and it runs the
  version GitHub picks.
- **Rule 3.** For `high`, the ruleset's threshold is `high_or_higher`. Another
  tool's SARIF is not documented to carry the `security-severity` that threshold
  reads.
- **Rule 4.** ontrack-engineering cannot tell what counts as test code in
  another repository. A fixture that shells out is still a command built from a
  string.
- **Rule 5.** A dismissed alert stays in the Security tab, with who dismissed it
  and why. An excluded path or a removed query leaves nothing to see: the alert
  never exists.

**What the check reads.** That the files your ruling implies are committed, not
what those files say.

| Ruling | What it looks for |
| --- | --- |
| `tool: codeql` | a workflow that holds `github/codeql-action/analyze` |
| another tool | one workflow that holds the tool's name, and either `github/codeql-action/upload-sarif` or `actions/upload-artifact`. ADR-0019's SARIF upload alone does not count |
| `tool: none` | nothing |
| `fail_on`, with `codeql` | a ruleset of the default branch that requires CodeQL's results at this threshold: `critical`, `high_or_higher`, `medium_or_higher`, or `all` for `low`. It is read through `gh api`, as ADR-0022's check does. Outside GitHub Actions, the check says it did not read the ruleset |
| `fail_on`, with another tool | only that it is written: the threshold lives in the workflow's flags |

It reads neither `tools: linked` nor default setup, which needs admin rights.
With `forge.vendor: gitlab`, no tool is not measured: the check says so, and
passes without reading anything.

**An empty key is not a value.** The value is written in this file and
nowhere else; whoever needs it links here. See ADR-0001 for the check
command.

**Revisions.** What changed in the convention at each revision, and what
a repository that already ruled must rule on again.

- Revision 2: rule 5 leaves narrowing the scan to a person whatever ADR-0022's `review.by` says, in a pull request of its own. It names a lower `fail_on`, `continue-on-error`, `|| true` and a skipping `if:` as silencing. The keys are unchanged: nothing to rule on again.
- Revision 3: with `codeql`, the check reads in GitHub Actions that a ruleset requires CodeQL's code scanning results at the threshold `fail_on` names. The keys are unchanged: nothing to rule on again. Give the ADR-0024 step `GH_TOKEN`, and align the ruleset if the check fails.
