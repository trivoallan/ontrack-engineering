# Give an agent its own identity on GitLab

A how-to for [ADR-0026, agent identity](../../adr/ADR-0026-agent-identity.md),
ruled `own` with `forge.vendor: gitlab`.

## Why the role matters

On GitHub, a required approval stops an agent that holds the write role.
Self-managed GitLab CE requires none. Where only Maintainers may merge, a
token with the Developer role is refused the merge, and a Maintainer's is
not. With `agent.identity: maintainer`, nothing on the forge keeps the
agent from merging.

## Set it up

1. Protect the default branch as
   [ADR-0022, review and merge](../../adr/ADR-0022-review-and-merge.md) says.
2. Create a project access token with the **Developer** role. With it, the
   agent pushes its branches, and opens and rebases its merge requests. It
   can also approve its own merge request, which proves nothing.
3. Keep your token, your `glab` session and your SSH key out of the agent's
   reach, as on [the GitHub page](give-an-agent-its-own-identity.md). Add
   `glab`'s configuration directory to the denied paths. For glab 1.86.0 on
   macOS, it is `~/Library/Application Support/glab-cli`.

## Try it before you rely on it

In a project made for that, with the agent's token:

1. try to merge a green merge request;
2. try to push to the default branch;
3. try to change the branch's protection.

GitLab must refuse all three, and a Maintainer must then be able to merge
the same merge request. If one goes through, the role does not hold on your
instance. Rule ADR-0026 without it, and say so.

## Limits

A Maintainer can change the protection, and an instance administrator can
do anything. These rules hold neither.

Measured on a disposable GitLab CE 19.6.2 on 2026-11-30. Not measured: any
other instance, group access tokens, service accounts, deploy keys and the
web interface.
