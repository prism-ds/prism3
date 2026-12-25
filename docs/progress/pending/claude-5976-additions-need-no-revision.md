## (2026-12-23) — A new component takes no executor revision when nothing else changes (#5976)

**What changed.** A pull request that only adds a component no longer raises `EXECUTOR_REVISION` (owner decision,
2026-12-23, choice 4 B: only if a check proves that no existing component can change).

- **Why it had to.** The gate asks for a number when any engine code the executor runs changes. The set layout looks each
  component up in one list, `CANVAS_FURNITURE`, so adding an id to it counted. For five of the last six new components
  that list was the only change.
- **The proof** (`addition-proof.ts`) has two halves. By its code, the change may only add ids to that list, for components
  the base doesn't have. By what it draws, every component the base has is planned and drawn by the base's plugin on the
  base's engine, and by this tree's on this tree's, and both must match.
- **`lint-executor-reach.ts` couldn't stand in.** It runs both plugins on this tree's engine, so a changed engine helper
  reads the same on both sides.

**Checked with small hidden changes.** One padding step in one component, a layout helper that reverses a set's columns, and
1px less inside a set each fail by name. So do a base that doesn't load and a comparison of nothing.

**Cost.** Minutes, and only for a pull request that adds a component. It replaces the drawing that the raised number asked for.
