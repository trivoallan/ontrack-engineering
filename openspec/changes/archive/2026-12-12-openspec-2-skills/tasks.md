## 1. Upgrade

- [x] 1.1 Pin `@fission-ai/openspec` at 2.3.0, the newest release past the ADR-0020 cooldown
- [x] 1.2 Run `openspec update` and add `skillsScope: project` to `openspec/config.yaml`; a second run changes nothing
- [x] 1.3 Check that `openspec validate --all` passes and `openspec show --diff` prints the same output as 1.13.1

## 2. ADR

- [x] 2.1 Move ADR-0017 to revision 4 with rule 6 and its Revisions entry
