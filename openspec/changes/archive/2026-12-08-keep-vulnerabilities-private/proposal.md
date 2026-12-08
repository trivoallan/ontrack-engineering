# Proposal

Issue served: none

## Why

An agent that fixes a vulnerability not yet public writes about it in
public: the issue, the change's `proposal.md`, the pull request, the commit
messages and the release notes. ADR-0019 says how to handle a red scan,
never where an unpublished vulnerability may be written. Scanner alerts
are not the leak: GitHub shows them only to people with write access.

This repository has no `SECURITY.md`, and private vulnerability reporting
is off, so nobody can report one privately either.

## What Changes

- ADR-0019 moves to revision 4. Rule 8 keeps a vulnerability that is not
  yet public in the forge's private channel until its advisory is
  published. It sorts a finding by five things an agent names (the
  lower-trust principal, its input, the control, the boundary crossed, the
  result): all five go private, none of principal and boundary is a
  public hardening note, and part of them goes to a person. It asks for a
  `SECURITY.md` and private reporting. Its Context covers the repository's
  own code for this rule. A second instruction says the same to agents.
  The keys are unchanged.
- `SECURITY.md` says how to report a vulnerability in this repository.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adr-catalog`: ADR-0019's Decision holds rule 8.
- `vulnerabilities`: this repository receives reports privately.

## Impact

- `adr/ADR-0019-vulnerabilities.md`, `SECURITY.md`.
- Private vulnerability reporting is a repository setting a maintainer
  turns on.
