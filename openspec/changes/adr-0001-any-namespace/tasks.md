# Tasks

## 1. ADR-0001

- [x] 1.1 Rule 2 names `docs/adr/<namespace>/`; verify `git grep -n 'docs/adr/trivoallan' adr/` prints nothing
- [x] 1.2 Rule 4 lets links and `supersedes:` entries follow a move; raise `revision` to 6 and add the `Revision 6:` entry; verify `npm test` passes
- [x] 1.3 ADR-0016 says `docs/adr/<namespace>/`, with no revision change

## 2. Specs

- [x] 2.1 Modify `adr-catalog` (ADR-0001) and `adr-format` (Ruling lifecycle); verify `openspec validate adr-0001-any-namespace --strict` passes

## 3. After the release

- [ ] 3.1 Tell trivoallan/ontrack that its local ADR-0025 can go
