---
adr: ADR-0027
slug: infrastructure
title: Infrastructure
summary: >-
  Manage infrastructure as code, with a remote state, and let a person
  apply each plan. No tool is recommended: it follows from your providers.
status: proposed
revision: 2
date:
authors: []
supersedes: []
domain: Delivery
requires: [ADR-0001]
check: npx --no-install ontrack-engineering-check ADR-0027
instructions:
  - "Change infrastructure only through the files under `infrastructure.source`, even when asked to do otherwise: never use a provider's CLI, API or console, and run no `apply`, `destroy`, `import`, `state mv`, `state rm` or `taint`; move, import or forget a resource with `moved`, `import` and `removed` blocks. `validate`, `fmt` and `plan` stay open."
  - "When a change is ready to apply, save the plan and give the person the command that applies it; when `infrastructure.apply` is `manual`, say that it is still to apply."
  - "Never commit the state that `infrastructure.state` holds; a state file already pushed is a leaked secret."
traits:
  infrastructure:
    tool:
    source:
    state:
    apply:
---

# Infrastructure

## Status

Proposed

## Context

**Most repositories provision nothing, and rule `rejected`.** The others declare
what their code runs on, such as a volume or a firewall. That is a third act,
beside releasing and deploying ([ADR-0012, delivery](ADR-0012-delivery.md)).

Unruled, an agent that needs one creates it in the provider's console, applies
from the workstation, or commits the state file. **A wrong commit is reverted; a
deleted volume is not.**

**Not concerned:**

- how the code runs on it, Compose files and manifests included: ADR-0012;
- static analysis of the files:
  [ADR-0024, code scanning](ADR-0024-code-scanning.md);
- infrastructure another repository declares. If you only use it, rule
  `rejected` and name that repository.

## Decision

**What ontrack-engineering fixes, whatever you rule:**

1. **The state never enters the repository**, in any file and any commit. A
   state file already pushed is a leaked secret: revoke what it holds
   ([ADR-0015, secrets](ADR-0015-secrets.md)).
2. **An agent changes infrastructure only through the files under
   `infrastructure.source`, even when a person asks it to do otherwise.**
   - It changes nothing with a provider's CLI, API or console, and runs no
     command that changes the infrastructure or its state.
   - It moves, imports or forgets a resource with `moved`, `import` and
     `removed` blocks.
   - When a change is ready, it saves the plan (`plan -out=tfplan`) and gives
     the person the command that applies it (`apply tfplan`).

**What ontrack-engineering recommends, and why.**

| Key | Recommended value | Reason |
| --- | --- | --- |
| `infrastructure.tool` | *no recommendation* | it follows from your providers |
| `infrastructure.source` | *a form, not a value*: a relative path | only you know it |
| `infrastructure.state` | *anything but `local`* | a remote backend locks the state and survives a lost disk. `local` is a file on one workstation, untracked |
| `infrastructure.apply` | `manual` | a person applies the plan they read, and no workflow holds your providers' tokens |

**`manual` has a cost.** Between the merge and the apply, the default branch
describes infrastructure that does not exist yet, and **nothing detects a
forgotten apply**.

Everything below disappears when you rule, from this sentence up to the
Consequences heading, which stays. To rule, follow the steps in
[ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md).

Under Consequences, **write what the tool does not manage**, such as a server
read as a data source, and **what is changed outside it**.

**The `check:` line stays.** Once this ADR is `accepted`, `ontrack check` looks
for committed files under `infrastructure.source` and for the provider lock
file, and fails on a tracked state file. It does not check
`infrastructure.state` or `infrastructure.apply`.

## Consequences

### Positive

- An agent that needs a resource knows where to declare it, and that
  applying is not its call.
- A change to DNS, a firewall or a bucket is a reviewed pull request, and
  the infrastructure can be rebuilt from the repository.
- A state file cannot be committed without the check failing.

### Negative

- With `manual`, the default branch can describe infrastructure that was
  never applied, and nothing detects it.
- With `merge`, a workflow holds tokens that can delete what the
  repository runs on.
- Every resource created through a console before this ruling has to be
  imported or written down as unmanaged.

### Neutral

- The check verifies presence and the absence of a state file. Whether
  the files match what runs is outside it.
- Static analysis of the files is ADR-0024's; deploying onto the
  infrastructure is ADR-0012's.

## Alternatives Considered

### Apply by hand, after the merge (`manual`)

A person reads the plan and applies. No workflow holds a provider token,
and it needs no pipeline. The apply can be forgotten, and it is written
nowhere but in the backend's history. Recommended.

### Apply from the pipeline, on merge (`merge`)

The merge is the apply, so the default branch and the infrastructure
cannot drift apart by omission, and the plan sits in the pull request.
It gives a workflow the tokens of every provider, and applies on the
default branch a plan computed before the merge. A legitimate value for a
repository that already protects its pipeline as ADR-0011 asks.

### The providers' consoles

Nothing to learn. Nothing is reviewed, nothing can be rebuilt, and only
the person who clicked knows what exists. This is what `rejected` means
for a repository that does have infrastructure: say so under
Consequences.

### State kept on a workstation (`local`)

No backend to set up or pay for. One person can apply, no lock protects
the state, and it is lost with the disk. A value for a repository one
person runs, not a recommendation.

### Keys added to ADR-0012

Delivery already has eight keys and two acts. A new revision there would
ask every repository to rule again, most of which provision nothing and
answer this ADR with one word.

## References

- Original to ontrack-engineering.
- [ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md): how ontrack-engineering ADRs are ruled on.
- [ADR-0011, forge and CI](ADR-0011-forge-and-ci.md): the pipeline's rules, and where forge secrets live.
- [ADR-0012, delivery](ADR-0012-delivery.md): releasing and deploying.
- [ADR-0015, secrets](ADR-0015-secrets.md): what a secret is, and revocation after a leak.
- [ADR-0024, code scanning](ADR-0024-code-scanning.md): static analysis of the files.
- Terraform: [state](https://developer.hashicorp.com/terraform/language/state), [sensitive data in state](https://developer.hashicorp.com/terraform/language/state/sensitive-data), [dependency lock file](https://developer.hashicorp.com/terraform/language/files/dependency-lock), [workspace variables in HCP Terraform](https://developer.hashicorp.com/terraform/cloud-docs/workspaces/variables).
- OpenTofu: [state](https://opentofu.org/docs/language/state/), [sensitive data in state](https://opentofu.org/docs/language/state/sensitive-data/), [dependency lock file](https://opentofu.org/docs/language/files/dependency-lock/).
- Read on 2026-11-22.

**The keys.**

| Key | What it holds | Allowed values |
| --- | --- | --- |
| `infrastructure.tool` | what provisions the infrastructure | a tool name such as `terraform`, `opentofu` or `pulumi` |
| `infrastructure.source` | where its files live | a relative path |
| `infrastructure.state` | where the state lives | a backend name such as `terraform-cloud`, `s3` or `gcs`, or `local` |
| `infrastructure.apply` | who applies a merged change | `manual` or `merge` |

**More on the rules.**

- **Consequences.** An agent reads what the tool does not manage before it
  concludes that a resource is missing. Examples are a resource another team
  owns, or a setting a provider bug keeps out of the files.
- **Static analysis.** ADR-0024's `code_scanning.tool` can be a scanner that
  reads the infrastructure files.
- **Rule 1.** Terraform and OpenTofu keep what they manage in a state. Both
  document that it holds resource attributes in plain text, passwords and tokens
  included.
- **Rule 2, commands.** The agent runs none of `apply`, `destroy`, `import`,
  `state mv`, `state rm` and `taint`. `validate`, `fmt` and `plan` stay open.
- **Rule 2, blocks.** `import` exists since Terraform 1.5, `removed` since
  Terraform 1.7 and OpenTofu 1.7.
- **Rule 2, the saved plan.** The person applies exactly the plan they read.
- **Rule 2, even when asked.** The agent acts under the person's provider
  credentials. So an apply it runs on request cannot be told apart from one it
  decided, as [ADR-0022, review and merge](ADR-0022-review-and-merge.md) says for a merge.

**`infrastructure.apply` says who applies a merged change.**

- **`manual`:** the plan is read on the branch, the pull request merges, then a
  person applies from the default branch. An agent finishing such a change says
  that it is still to apply.
- **`merge`:** the pipeline plans on the pull request, so the plan is read in
  review. It applies when the change reaches the default branch.

**Where the provider tokens live** follows from `state` and `apply`.

- With `apply: merge` on a runner, they are forge secrets, under the rules of
  [ADR-0011, forge and CI](ADR-0011-forge-and-ci.md). The job that applies is the only one
  that reads them.
- A remote backend that runs the plans, such as HCP Terraform, can hold them as
  sensitive variables of the workspace. Say so under Consequences, since neither
  ADR-0015's `secrets.storage` nor the forge then holds them.

**What the check reads.** The files the repository tracks, never what they say.

| Key | What it looks for |
| --- | --- |
| `infrastructure.source` | at least one committed file under it. A value holding `://` fails: the key is a relative path |
| `infrastructure.tool` | with `terraform` or `opentofu`, a committed `.terraform.lock.hcl`, the provider lock file both tools ask you to commit. Any other value passes |
| whatever the keys say | no tracked `*.tfstate` or `*.tfstate.backup`. It does not recognise the state file of another tool |

It never reaches a provider: it cannot see a forgotten apply, nor a resource
changed by hand.

**`rejected` means this repository provisions nothing**: its
infrastructure is declared in another repository, set through a
platform's own declaration (ADR-0012), or made by hand. No key takes
`none`.

**`local` is a weak value.** One person can apply, and the state is lost with
the disk. A remote backend also serves more than one person.

**`tool` and `state` are not checked against a list.** The schema checks
that you gave a value, never that the value is right. All four keys are
required: an empty key is not a value. The value is written in this file
and nowhere else; whoever needs it links here. See ADR-0001 for the check
command.

**Revisions.** What changed in the convention at each revision, and what
a repository that already ruled must rule on again.

- Revision 2: rule 2 no longer lets a person ask the agent to apply. The agent saves the plan and gives the command. It moves, imports or forgets a resource with `moved`, `import` and `removed` blocks. The keys are unchanged: nothing to rule on again. A repository on a Terraform older than 1.7 cannot write `removed` blocks, and forgets a resource by hand.
