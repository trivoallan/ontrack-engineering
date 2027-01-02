---
adr: ADR-0021
slug: build-provenance
title: Build provenance
summary: >-
  Attest how each release was built, from which source. Recommended: SLSA
  build level 2, signed on GitHub-hosted runners.
status: proposed
revision: 1
date:
authors: []
supersedes: []
domain: Supply chain
requires: [ADR-0001, ADR-0011, ADR-0012]
check: npx --no-install ontrack-engineering-check ADR-0021
traits:
  supply_chain:
    build_level:
---

# Build provenance

## Status

Proposed

## Context

Someone who installs what this repository publishes trusts that it was built from
its source. Nothing lets them check. The version, the tag and the changelog
([ADR-0012, delivery](ADR-0012-delivery.md)) do not say which commit and which workflow
produced the file. A token stolen from a laptop can publish a package no commit
explains.

Unruled, an agent setting up a release does not know whether to attach a
provenance, or of what strength. SLSA's Build track names that strength, from `0`
to `3`.

**Not concerned:** the provenance of what this repository installs
([ADR-0020, adding dependencies](ADR-0020-adding-dependencies.md)), SBOMs
([ADR-0019, vulnerabilities](ADR-0019-vulnerabilities.md)), commit and tag signing, reproducible
builds.

## Decision

**What ontrack-engineering fixes, whatever you rule:**

1. **The key applies to every repository whose artifacts leave it**: when
   ADR-0012's `delivery.target` is `package` or `container`, on at least one path,
   whatever `delivery.release_tool` says, `manual` included. With
   `platform` or `none`, rule this ADR `rejected`: there is no provenance to
   produce.
2. **An unverified provenance proves nothing.** Whoever consumes the artifact
   verifies it.
   [Attest a release](https://github.com/trivoallan/ontrack-engineering/blob/main/docs/how-to/attest-a-release.md)
   shows how to produce it, and how to verify it. ADR-0020's admission rule reports
   a dependency's provenance when it is added.
3. **The provenance is produced by the workflow that publishes**, under
   [ADR-0011, forge and CI](ADR-0011-forge-and-ci.md)'s rules: actions pinned by SHA,
   permissions limited to what signing needs. Never by hand, never from a
   workstation.

**What ontrack-engineering recommends, and why.**

| Key | Recommended value | Reason |
| --- | --- | --- |
| `supply_chain.build_level` | `2` | on GitHub-hosted runners the platform signs with a short-lived certificate bound to the workflow's identity, with no key to manage |

**Level `2` has a precondition on a private repository.** npm provenance needs a
public source repository. GitHub artifact attestations on a private or
internal one need GitHub Enterprise Cloud. On Free, Pro and Team, a private repository cannot reach `2` through
them.

Everything below disappears when you rule, from this sentence up to the
Consequences heading, which stays. To rule, follow the steps in
[ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md).

Write the value as a bare number (`2`, not `"2"`).

**The `check:` line stays.** Once this ADR is `accepted`, `ontrack check` looks,
with `1`, `2` or `3`, for a committed workflow that attests. It does not tell the
levels apart.

## Consequences

### Positive

- A consumer can tell which commit and which workflow produced what they
  install, and refuse what no workflow explains.
- A token leaked from a workstation can no longer publish a package that
  passes for a release.
- An agent setting up a release knows what to add to the workflow.

### Negative

- The publishing workflow gains `id-token: write`, a permission to keep
  confined to that job.
- Level 2 does not protect against a step that tampers with the build
  from inside the workflow.
- The protection exists only where someone verifies.
- A private repository on GitHub Free, Pro or Team cannot use npm provenance
  or GitHub artifact attestations. Level `2` there takes a public repository
  or GitHub Enterprise Cloud.

### Neutral

- Attestations live on GitHub or in the registry, outside the repository.

## Alternatives Considered

### `0`

No provenance. Nothing to maintain; nothing for a consumer to check
either. A legitimate value only for a repository whose consumers never
install the artifact from a registry.

### `1`

A provenance file, unsigned or signed with a key the repository manages.
It records how the build ran, but anyone who can publish can also write
it. Costs nearly as much as `2` on a hosted runner, for less.

### `2`

Recommended. Signed by the platform, no key to manage. Does not isolate
the build from its own steps.

### `3`

The build runs on a hardened platform: on GitHub, a reusable workflow that
isolates the build from the calling workflow, or `slsa-github-generator`'s
builders and generators. It defends against a compromised step tampering
with the artifact during the build. The cost: the release workflow is
restructured around a reusable workflow, follows that generator's releases
and constraints, and is harder to debug. Worth it when the repository's
consumers model a compromised build step as a threat.

## References

- Original to ontrack-engineering.
- [ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md): how ontrack-engineering ADRs are ruled on.
- [ADR-0011, forge and CI](ADR-0011-forge-and-ci.md): the rules every workflow obeys, the publishing one included.
- [ADR-0012, delivery](ADR-0012-delivery.md): `delivery.target`, which decides whether this ADR applies.
- [ADR-0020, adding dependencies](ADR-0020-adding-dependencies.md): the admission rule that reports a dependency's provenance.
- SLSA: [v1.1 security levels](https://slsa.dev/spec/v1.1/levels), [v1.2 Build track basics](https://slsa.dev/spec/v1.2/build-track-basics). GitHub: [using artifact attestations](https://docs.github.com/actions/security-guides/using-artifact-attestations-to-establish-provenance-for-builds), [actions/attest-build-provenance](https://github.com/actions/attest-build-provenance) (plan limits in its README), [reaching SLSA L3](https://github.blog/enterprise-software/devsecops/enhance-build-security-and-reach-slsa-level-3-with-github-artifact-attestations/), [slsa-github-generator](https://github.com/slsa-framework/slsa-github-generator). npm: [generating provenance statements](https://docs.npmjs.com/generating-provenance-statements). PyPI: [attestations](https://docs.pypi.org/attestations/). Read on 2026-11-14.

**The key.**

| Key | What it holds | Allowed values |
| --- | --- | --- |
| `supply_chain.build_level` | the SLSA Build level the repository's published artifacts reach | `0`, `1`, `2`, `3` |

**SLSA's Build levels**, in v1.1:

| Level | What it requires | What it defends against |
| --- | --- | --- |
| 0 | nothing | nothing |
| 1 | a provenance exists, describing how the artifact was built | mistakes, missing records |
| 2 | the provenance is signed, and generated by a hosted build platform | tampering after the build |
| 3 | the hosted platform is hardened: runs are isolated, the signing material is out of the build steps' reach | tampering during the build |

**A provenance is a claim, not a proof.** A signed provenance nobody checks
protects exactly as much as no provenance.

**What the check reads.** With `1`, `2` or `3`, a workflow holds
`actions/attest-build-provenance`, `--provenance` or
`pypa/gh-action-pypi-publish`. With `0`, it has nothing to check, and passes.
With `forge.vendor: gitlab`, no level is not measured: the check says so, and
passes without reading anything.

**What the check does not see.** It refuses an empty or unknown value. It
reads neither ADR-0012 nor which workflow publishes. With `build_level: 2`, a
release workflow that attests nothing passes when another workflow attests.
Review catches it.

**An empty key is not a value.** The value is written in this file and
nowhere else; whoever needs it links here. See ADR-0001 for the check
command.
