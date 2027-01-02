## 1. ADRs

- [x] 1.1 Give each ADR its `domain:`, and place the five ADRs the README's table left out
- [x] 1.2 Give `requires:` to each ADR whose text needs another's ruling
- [x] 1.3 Accept both keys in `adr/.mdschema.yml`

## 2. Tests and README

- [x] 2.1 Fail when an ADR has no domain, or when the table and the ADRs disagree
- [x] 2.2 Fail when a requirement names no other ADR of the track
- [x] 2.3 Document the import by domain and the ontrack version it needs

## 3. Trial

- [x] 3.1 With ontrack's main branch, import each domain into an empty repository: it receives the domain, what it requires and ADR-0001 only
- [x] 3.2 With a repository that holds every ADR, check that `ontrack plan` reports nothing
