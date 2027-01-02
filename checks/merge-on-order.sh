#!/bin/sh
# The check of local/ADR-0002: Claude Code asks before `gh pr merge`, and
# denies `gh pr review`. A deny on the merge would block an ordered one.
set -eu
node -e '
const { permissions = {} } = JSON.parse(require("fs").readFileSync(".claude/settings.json", "utf8"));
const has = (list, command) => (permissions[list] ?? []).some((rule) => rule.startsWith(`Bash(${command}`));
const faults = [];
if (!has("deny", "gh pr review")) faults.push("permissions.deny has no Bash(gh pr review entry");
if (!has("ask", "gh pr merge")) faults.push("permissions.ask has no Bash(gh pr merge entry");
if (has("deny", "gh pr merge")) faults.push("permissions.deny blocks gh pr merge, even on an order");
for (const fault of faults) console.error(`.claude/settings.json: ${fault}`);
process.exit(faults.length ? 1 : 0);
'
