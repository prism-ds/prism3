## (2026-12-05) — Apply's motion distance binds in the collections it writes (#4948)

Found in the review of #4947, which made `motion/distance/nudge` alias `space/100` (#4589). That PR's pass B in
`applyVarCollectionPlan` found a target it did not write by reading every variable in the file, ignoring `bindIn`,
the list #1904 added so that each binding looks only in the collections Apply writes. It never bound the wrong
variable, since a name held twice binds neither, but a file that still holds a stranded collection with its own
`space/100` got an unbound distance and a "the file holds two" miss on every Apply.

### What changed
- **`binding-targets.ts`** gains `bindingPool`, the same `bindIn`-scoped set as `bindingTargets` but as a list. Pass B
  needs the list, not the by-name map, because it must still see a name its collections hold twice and refuse it.
  `bindingTargets` is now that list indexed by name; its callers are unchanged.
- **`applyVarCollectionPlan`** takes `bindIn` and reads pass B's out-of-plan targets through `bindingPool`.
  `runApplyTheme` passes its list to both calls, the type variables and the motion variables. The type pass finds
  nothing out of plan today, so passing it there changes nothing; it keeps both production calls on one rule.
- **The paste path stays whole-file** (`mcp-steps.ts`), as the issue asked: it matches the passes around it.

### Verification
- `test-write-preflight.ts` #4948: a Prism3 file, then a stranded collection holding a same-named FLOAT copy of each
  distance target (`pds3/space/100`), re-applied through `runApplyTheme`. Every distance stays aliased to the written
  variable and the motion run names no distance miss. With pass B reverted to the whole-file read, the check fails by
  name with `the file holds two`.
- Not executor code: `EXECUTOR_REVISION` and `executor-reach.json` do not move.
