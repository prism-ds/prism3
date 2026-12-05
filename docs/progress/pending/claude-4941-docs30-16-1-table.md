## (2026-12-05) — docs/30 gains its missing "Additions since 16.0.0" table (#4941)

`docs/30-versioning-and-compatibility.md` had tables for the MINOR additions since 14.0.0 and since 15.0.0, but none
since 16.0.0. 16.1.0 showed up only as the "from" of the 17.0.0 section. The 16.1.0 raise was #4601 (#2857 phase 2,
owner Q-PT3/4/7/13/14 A), and it added 38 guaranteed paths. The new table sits between the 16.0.0 and 17.0.0 sections,
in the shape of the 15.x table.

### How the facts were found

They come from history, not memory. `git log -S` on `packages/engine/schema/token-contract.json` names 4d905075
(#4601) as the commit that moved `contractVersion` from 16.0.0 to 16.1.0. Its baseline diff adds 38 names under
`guaranteed` and removes or retypes none:

- `motion.preset.pop.*` and `motion.preset.press.*`, five slots each
- the five-slot `exit.*` half of `fade`, `reveal`, `surface`, `settle` and `pop`. `press` has no exit half.
- `motion.delay.{hide,skip}`
- `motion.duration-ms.300`. It was promoted from `brandDependent` rather than newly emitted.

That count matches #4601's own "Added names" list. The 300ms delays, and the fact that they don't scale with tempo,
are still in `MOTION_DELAYS` (`theme-motion.ts`).

### What else is missing

Every baseline `contractVersion` from 14.0.0 to 17.0.0 was checked against the doc. Each one now has a row or a
section. The issue also notes that in `packages/engine/version.ts` the 16.1.0 note sits inside the 15.4.0 comment
block, and that sequence has no 16.0.0 note. That is still true. It is left alone because fixing it would make this
PR touch engine source; it is filed as its own issue.
