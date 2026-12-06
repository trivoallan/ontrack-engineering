---
adr: ADR-0019
slug: vulnerabilities
title: Vulnerabilities
status: proposed
revision: 3
date:
authors: []
supersedes: []
instructions:
  - Never turn a failing vulnerability scan green by silencing it: no ignore rule, no lower `vulnerabilities.fail_on`, no removed or skipped job. Fix it by updating the dependency. When no fix exists or the vulnerable code is not reachable, propose one ignore rule that names the vulnerability and its reason, in a pull request of its own, and leave it to a person to approve and merge, whatever `review.by` says.
traits:
  vulnerabilities:
    sbom:
    scanner:
    fail_on:
---

# Vulnerabilities

## Status

Proposed

> **What is this file?** A convention ontrack-engineering proposes to your
> repository, with the values it recommends. While it says
> `status: proposed`, you may edit it freely. `revision:` dates the
> convention, not the file: you do not fill it, and it only moves when the
> convention changes. `rejected` is a full ruling: when the convention
> does not apply here, rule `rejected`, remove the whole `traits:` block,
> and say what stands in for it.
> [ADR-0001](ADR-0001-record-architecture-decisions.md) explains the
> mechanics.

## Context

[ADR-0018](ADR-0018-dependencies.md) keeps dependencies current. It does
not say whether what you ship **right now** carries a known vulnerability,
nor what happens when it does. Its updates arrive weekly, after a cooldown;
a CVE published this morning against a version you already released does
not wait for them.

While these keys are empty, an agent that meets a red vulnerability scan
does one of two things: it ignores the finding to turn the check green, or
it stops every change until someone looks. And nobody can say, a month
after a release, which versions of which packages that release contained.

**Two artefacts, one convention.** The **SBOM** (software bill of materials)
is the list of components a release contains, written in a standard format
when the release is built. The **scan** matches a list of components against
a vulnerability database. The SBOM answers "what did we ship?"; the scan
answers "is any of it vulnerable?". Scanning the SBOM of a release answers
the second question about exactly what was shipped, not about what the
working copy holds today.

**A vulnerability is found in code nobody changed.** The database moves
every day; the lockfile does not. A scan that runs only on pull requests
stays green on a repository nobody touches, until someone does.

**Not concerned:** secrets ([ADR-0015](ADR-0015-secrets.md)), static analysis
of your own code ([ADR-0024](ADR-0024-code-scanning.md)), and licence
compliance, even though an SBOM lists
licences too.

## Decision

**What ontrack-engineering fixes, whatever you rule:**

1. **No blocking scan without `forge.gate: blocking`**
   ([ADR-0011](ADR-0011-forge-and-ci.md)). With `informative` or `none`, a
   `fail_on` other than `none` blocks nothing, and writing it claims a gate
   that does not exist. That combination is forbidden.
2. **The scan runs on every pull request and on a schedule** on the default
   branch, at least weekly: the first catches what a change brings in, the
   second what the database learned since. It reads the development
   dependencies too: they run in CI and on contributors' machines. Syft,
   which Grype catalogs with, leaves them out of a lockfile by default.
3. **Only a fixable vulnerability fails the check** (`--only-fixed` for
   Grype). A vulnerability with no fixed version cannot be resolved by a
   change, so blocking on it blocks every change. It is still reported.
4. **An agent never silences a finding to turn a check green.** Not by
   adding an ignore rule, not by lowering `fail_on`, not by removing or
   skipping the job (`continue-on-error`, `|| true`, an `if:` that skips
   it). It fixes by updating the dependency, through ADR-0018's updater
   when one is ruled. When no fixed version exists, or the vulnerable code
   is not reachable, it proposes an ignore rule in a pull request of its
   own, and a person approves and merges it, whatever
   [ADR-0022](ADR-0022-review-and-merge.md)'s `review.by` says: delegating
   merges is not lowering the threshold, and an ignore rule riding in a
   feature pull request is approved with the rest.
5. **Every ignore rule names one vulnerability and says why**: in
   `.grype.yaml`, an entry under `ignore:` with `vulnerability:` and
   `reason:`. An ignore by severity, by package alone or without a reason
   is not an answer, it is a switch turned off.
6. **The SBOM is built from what is released**, by the release job, and
   published with it: attached to the GitHub release, and for an image,
   attested to its digest. An SBOM regenerated later from the source
   describes the source on that later day, not the release.
7. **The scanner and its actions obey ADR-0011**: pinned by SHA (rule 3),
   explicit `permissions:`, no secret.

What is yours to decide is the format, the tool, and the threshold.

**What ontrack-engineering recommends, and why.**

| Key | Recommended value | Reason |
| --- | --- | --- |
| `vulnerabilities.sbom` | `cyclonedx` | designed for security use (vulnerabilities, VEX); Grype reads it as well as SPDX |
| `vulnerabilities.scanner` | `grype` | a single binary with no account, it scans an SBOM, a directory or an image, and its threshold and ignore rules are plain configuration |
| `vulnerabilities.fail_on` | `critical` | a critical vulnerability with a fix available justifies stopping a merge; below that, a blocking check is turned off sooner or later, by a person or an agent, and then blocks nothing at all |

Grype's SBOM companion is [Syft](https://github.com/anchore/syft), from the
same publisher; ruling `sbom: cyclonedx` with `scanner: grype` means Syft
writes the SBOM, unless you name another tool in your reason.

**What `grype` looks like in practice.** In the pipeline, on pull requests
and on a weekly `schedule:`, with `anchore/sbom-action` and
`anchore/scan-action` pinned by SHA. Syft writes the SBOM with the
development dependencies (rule 2), and Grype scans it:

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

The SARIF output can be uploaded to code scanning, so findings below the
threshold remain visible. Locally, or on a release's SBOM (which leaves
the development dependencies out: it describes what is shipped):

```bash
SYFT_JAVASCRIPT_INCLUDE_DEV_DEPENDENCIES=true syft . -o cyclonedx-json=sbom.cdx.json
grype sbom:./sbom.cdx.json --fail-on critical --only-fixed
```

In the release job, `anchore/sbom-action` with `format: cyclonedx-json`
uploads the SBOM as a release asset when it runs during a GitHub release.
For an image, `actions/attest` with `sbom-path` binds the SBOM to the image
digest; it needs `id-token: write`, `attestations: write` and
`artifact-metadata: write`.

An ignore rule, proposed by an agent, approved or merged by a person:

```yaml
# .grype.yaml
ignore:
  - vulnerability: CVE-2026-12345
    reason: "parser only reached through admin CLI; no fix released yet"
```

Grype refuses to scan with a database older than five days by default
(`db.max-allowed-built-age`). Leave it: a stale database is a green check
that knows nothing.

Everything below disappears when you rule, from this sentence up to the
Consequences heading, which stays.

**How to rule: five steps, all in this file.** Read all of them before
doing any, because the last one deletes the other four, and do them in one
commit.

1. **Write the value of each key** under `traits:` in the frontmatter, or,
   if you rule `rejected`, **remove the whole `traits:` block**.
2. **Change `status:`** from `proposed` to `accepted` or `rejected`.
3. **Fill `date:` and `authors:`**: `date:` as `YYYY-MM-DD`, the day you
   rule; `authors:`, the names of the people who decided, without email
   addresses.
4. **Rewrite the Positive, Negative and Neutral lists under Consequences**
   for your ruling: what it makes easier, and what it costs.
5. **Last, delete this block**, from its first sentence up to the
   Consequences heading, which stays. In its place, write the reason for
   your decision wherever you depart from the recommendation, or, if you
   adopt it as is, one line that says so.

The first step is the one people forget: a decision written only in prose
leaves an agent guessing. This is what the frontmatter looks like once
filled, and it is the one part of the file an agent reads without
interpreting it:

```yaml
---
adr: ADR-0019
slug: vulnerabilities
title: Vulnerabilities
status: accepted
revision: 3
date: 2026-11-14
authors: [Your Name]
supersedes: []
traits:
  vulnerabilities:
    sbom: cyclonedx
    scanner: grype
    fail_on: critical
---
```

The Alternatives Considered below were weighed by ontrack-engineering without
knowing your context. Weighing them against yours is still to do, and it is
what makes a decision different from an accepted default.

## Consequences

### Positive

- An agent facing a red scan knows its move: update the dependency, or
  propose an ignore rule for a person to approve or merge. Never silence it.
- Every release says what it contains, in a file a scanner reads, so a CVE
  published later can be checked against releases already shipped.
- The weekly scan finds vulnerabilities in code nobody touched.

### Negative

- The scheduled scan can turn the default branch red without any change;
  someone has to read it.
- `critical` lets high vulnerabilities merge with only a report; the SARIF
  upload is where they are seen, if anyone looks.
- `--only-fixed` hides from the gate a critical vulnerability with no fix,
  however exploitable; reading the report is the only defence.
- Ignore rules accumulate, and Grype gives them no expiry date: they are
  reviewed by reading `.grype.yaml`, or not at all.

### Neutral

- Dependabot alerts and GitHub's own SBOM export (SPDX, from the
  dependency graph) may run alongside; neither is the gate this ADR asks
  for.

## Alternatives Considered

### `grype` with Syft

Recommended. No account, no service, configuration in one file. Its cost:
two tools to pin instead of one, and a vulnerability database downloaded on
every run unless cached (`cache-db`).

### `trivy`

One tool for the SBOM, the scan, images, and infrastructure files. A
legitimate value, especially for a repository that also wants its
Dockerfiles or Terraform checked. Its cost: a wider tool means a wider
action to trust, and rule 3 of ADR-0011 (pin by SHA) applies to it as to
any other.

### GitHub only (Dependabot alerts, `dependency-review-action`)

Nothing to install: the dependency graph exports an SPDX SBOM, alerts
report vulnerable dependencies, and `actions/dependency-review-action` can
fail a pull request that adds one. Its limits: it sees manifests the
dependency graph understands, not an image's operating-system packages,
and the SBOM it exports describes the default branch today, not a release.
Write `github` as the scanner if that is enough for you.

### `fail_on: high`

Stricter. Each high finding with a fix stops the merges until the update
lands; on a repository without automerge
([ADR-0018](ADR-0018-dependencies.md)), that is often enough to have the
gate turned off.

### `fail_on: none`

The scan reports and blocks nothing. Honest when `forge.gate` is not
`blocking`, and the required value then (rule 1).

### `sbom: spdx`

The ISO standard (ISO/IEC 5962), and the format GitHub exports. Equally
readable by Grype. Preferred where a customer or regulator asks for SPDX.

### No SBOM (`sbom: none`)

The scan still runs on the working copy. What a past release contained is
then reconstructed from its tag, if the lockfile was complete.

## References

- Original to ontrack-engineering.
- [ADR-0001](ADR-0001-record-architecture-decisions.md): how ontrack-engineering ADRs are ruled on.
- [ADR-0011](ADR-0011-forge-and-ci.md): `forge.gate`, the `scan` stage, and the rules every workflow obeys.
- [ADR-0012](ADR-0012-delivery.md): the release job that builds and publishes the SBOM.
- [ADR-0018](ADR-0018-dependencies.md): the updates that fix what the scan finds.
- [Grype](https://github.com/anchore/grype) and its [CLI](https://oss.anchore.com/docs/reference/grype/cli/) and [configuration](https://oss.anchore.com/docs/reference/grype/configuration/) references, [Syft](https://github.com/anchore/syft), [anchore/scan-action](https://github.com/anchore/scan-action), [anchore/sbom-action](https://github.com/anchore/sbom-action), [actions/attest](https://github.com/actions/attest); GitHub documentation, [exporting an SBOM for a repository](https://docs.github.com/en/code-security/supply-chain-security/understanding-your-software-supply-chain/exporting-a-software-bill-of-materials-for-your-repository), read on 2026-11-14.

**The keys.**

| Key | What it holds | Allowed values |
| --- | --- | --- |
| `vulnerabilities.sbom` | the format of the SBOM each release publishes | `cyclonedx`, `spdx`, `none` |
| `vulnerabilities.scanner` | what matches components against a vulnerability database | a tool name such as `grype`, `trivy` or `github`, or `none` |
| `vulnerabilities.fail_on` | the lowest severity of a fixable vulnerability that fails the required check | `critical`, `high`, `medium`, `low`, `none` |

**`scanner: none` means nothing scans**, and then `fail_on` is `none` too.
**`sbom` follows releases**: a repository whose `delivery.release_tool`
(ADR-0012) is `none` writes `sbom: none`.

**What the check does not see.** The schema refuses an empty key and an
unknown `sbom` or `fail_on`. It reads neither the workflows nor ADR-0011:
`fail_on: critical` with `forge.gate: informative` passes it, and review
catches it. An empty key is not a value: all three are required. The
value is written in this file and nowhere else; whoever needs it links
here. See ADR-0001 for the check command.

**Revisions.** What changed in the convention at each revision, and what
a repository that already ruled must rule on again.

- Revision 2: rule 4 leaves an ignore rule to a person whatever ADR-0022's `review.by` says, in a pull request of its own, and names `continue-on-error`, `|| true` and a skipping `if:` as silencing. The keys are unchanged: nothing to rule on again.
- Revision 3: rule 2 scans the development dependencies, and the pipeline example has Syft write the SBOM with them, since Grype alone leaves them out of a lockfile. The keys are unchanged: nothing to rule on again; a pipeline copied from revision 2 scans only the runtime dependencies.
