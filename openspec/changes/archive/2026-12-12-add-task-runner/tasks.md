## 1. Check

- [x] 1.1 List the tasks from mise, just, a committed Makefile or package.json's scripts
- [x] 1.2 Fail on a missing task, or a mise task with no description; exit 78 where the tasks cannot be listed
- [x] 1.3 Cover each runner, `none`, an empty key and a missing mise

## 2. ADR and this repository

- [x] 2.1 Write ADR-0031
- [x] 2.2 List ADR-0031's key in `.mdschema.yml` and the README
- [x] 2.3 Add the five tasks, `check:commits` and `check:adrs` to `mise.toml`
- [x] 2.4 Make the `ci` workflow call the tasks
