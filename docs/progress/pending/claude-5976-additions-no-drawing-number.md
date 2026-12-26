## (2026-12-26) — A new component takes no executor revision when nothing else changes (#5976)

**What changed.** A pull request that only adds a component no longer raises `EXECUTOR_REVISION` (owner decision,
2026-12-23, choice 4 B: only if a check proves that no existing component can change).

- **Why it had to.** The gate asks for a number when any engine code the executor runs changes. The set layout looks each
  component up in one list, `CANVAS_FURNITURE`, so adding an id to it counted. For Choice tile (#5905) and Number input
  (#5935) that list was the only change.
- **The proof** (`addition-proof.ts`) has two halves. By its code, the change may only add ids to that list, each a
  component this tree has and the base doesn't. By what it draws, every component the base has is planned and drawn by the
  base's plugin on the base's engine, and by this tree's on this tree's, and both must match.
- **`lint-executor-reach.ts` couldn't stand in.** It runs both plugins on this tree's engine, so a changed engine helper
  reads the same on both sides.

**What trying to break it found.** The first version took any id the base had no component for. A right-to-left set is
built under a name no definition holds (`rtl/checkbox-row`), so that name on the list passed as a new component, and
nothing compared the right-to-left sets. Now an added id must be a component's own, and every right-to-left set is planned
and laid out both ways. They are not drawn: `reach-draw.ts` has no arm for one.

**It plans everything before it draws anything.** A share that found a changed plan used to stop while the others drew for
minutes. Now a refusal comes back after the plans.

**A trap.** The check reads a component's whole plan, prose included, so an addition that also rewords an existing
component's `codeOnly` note asks for a number it doesn't need. That is the safe side.
