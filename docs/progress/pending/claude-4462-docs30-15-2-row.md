## (2026-12-05) — docs/30 gains its missing 15.2.0 contract row (#4462)

The "Additions since 15.0.0" table in `docs/30-versioning-and-compatibility.md` went from 15.1.0 to 15.3.0. The
15.2.0 raise was #4332 (#2857, owner Q-MP7 option 3), which added six guaranteed paths:
`motion.duration.{long,longer,longest}` and their `motion.duration-reduced.*` twins. The row now sits between them,
in the shape of its neighbors.

### How the facts were found

From history, not memory: `git log -S` on `packages/engine/schema/token-contract.json` names #4332 as the commit
that moved `contractVersion` from 15.1.0 to 15.2.0, and its diff adds exactly those six names under `guaranteed`.
The eight `motion.duration-ms.*` primitives it added went to `brandDependent`, so they are not in the row. The row
gives the step values (900, 1100 and 1300ms, still in `DURATION_BASE` in `theme-motion.ts`) but not the reduced
values: the `version.ts` note says 0ms, which 16.0.0's `min(full, 100ms)` rule (Q-MP17 A) later replaced.

### What else is missing

Every baseline `contractVersion` in the file's history was checked against the doc. Inside the tabulated range
(14.0.0 on), 16.1.0 (#2857 phase 2) has no row: there is no "Additions since 16.0.0" table, and the version is
named only as the "from" of the 17.0.0 section. Out of scope for #4462; filed as #4941. Versions before 14.0.0 have no
additions table in docs/30 at all, so they were not counted as gaps.
