## 1. Check

- [x] 1.1 Read jobs, steps, permissions, caches and concurrency from the committed workflows
- [x] 1.2 Check the four rules, the ruleset's required checks in GitHub Actions, and exit 78 where rule 1 is not read
- [x] 1.3 Read `.gitlab-ci.yml` on GitLab: `workflow: rules`, `extends:`, `default:`, timeouts, caches, `interruptible`, `auto_cancel`
- [x] 1.4 Cover passing workflows, empty or invalid keys, each rule's failures, and the 78 cases

## 2. ADR and this repository

- [x] 2.1 Write ADR-0030
- [x] 2.2 List ADR-0030's keys in `.mdschema.yml` and the README
- [x] 2.3 Write the how-to page, per forge
- [x] 2.4 Add `timeout-minutes` and `concurrency` to this repository's workflows
