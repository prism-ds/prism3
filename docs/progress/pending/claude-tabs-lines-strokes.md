## (2026-12-21) — Tabs: the baseline and the bars are one-sided strokes (#5564 T1)

**What changed.** The `tabs` baseline (1px) and the `tab-item` bar (2px) paint their `border` slot as a stroke on the
bottom side of their own box (`strokeEdges`, #2695), where they painted `fill`. Owner decision D1 on #5564 (option T1):
same roles, same pixels, no new token. The nodes, their order (#3344) and their pin across the foot (#2928) are unchanged.
ENGINE minor (change note). CONTRACT unchanged. `EXECUTOR_REVISION` unchanged, and no executor file is touched.

**Why.** A border role is scoped for strokes, so Figma's fill picker never offers it; as filled boxes these lines bound a
border role in a fill slot (rows 2 to 4 of the audit).

**What a diff cannot show.**

- **The two boxes have no auto layout,** so their strokes can't take layout space (#4599). Both are listed in
  `STROKE_OUTSIDE_LAYOUT`, as Divider's rules are. The projector throws without the entry.
- **`border` is structural, as `fill` is.** A disabled unselected tab still has no bar, because no rest key exists for it.
  An unselected tab at rest binds the bar's weights and paints no stroke.
- **An in-place Update needs no new `EXECUTOR_REVISION`.** The plan itself moved, so the dry run reads every existing
  member as out of date. The executor clears a fill the plan no longer gives (`claimDefaults`) and binds the four side
  weights before it paints the stroke, so its 1px fallback stands down. `tab lines/…` in `test-update-apply.ts` builds
  the old filled shape, updates it, and checks both sets: ids kept, old fill gone, stroke written, next dry run current.
- **Unverified:** that live Figma draws an inside bottom stroke over exactly the pixels the fill covered. The shim holds
  bindings and boxes, not rendered pixels. The Mac check is in the PR body.
