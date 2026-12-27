## (2026-12-27) — A long Progress value wraps in Figma, at half the row (#6432)

**What changed.** Progress's four value texts wrap at half the row (owner decision A, 2026-12-26). The bar's two end each line at the end edge; the ring's two start beside the ring (owner decision B, 2026-12-27). `PartDef.wrap` takes `'half'`: the row's width at the root's build width, less its gaps, halved, projected as `maxWidth` the way `'hug'` is. `PartDef.textAlign: 'end'` projects `textAlignHorizontal: 'RIGHT'`. `EXECUTOR_REVISION` is 110. Popover's right-to-left note is corrected in the same change (#6703).

**What a diff cannot show.**
- **The executor's code did not have to change.** Since #5510 both executors write the plan's `textAlignHorizontal`, and since #1762 its `maxWidth`. The revision is raised because #6432's plan and the drawing line said so, and its reach is empty: the reach check draws every set with both executors. Progress is due because its plan moved, and Popover because its note is in the plan digest.
- **Right to left needed a third state.** "Every text aligns right" was written over whatever the plan said, so an end-aligned text would have stayed right. `mirrorPlan` now turns a stated side, `'RIGHT'` to `'LEFT'`, and `rtlSets` writes `'RIGHT'` only where none is stated. `'LEFT'` is stated rather than left out, so that mirroring twice gives the bar back.
- **A ring's row hugs, so it has no width to halve.** It is read at its column's, 320, which gives 156.

- **The ring departs from #6432's plan**, which set both fields on all four texts. Beside a ring there is no far edge to end at, so end-aligned lines stood away from it. The owner chose B from `docs/assets/6432-progress-ring-options.png`.

**Limits.** The width is a literal: an instance made much narrower keeps 176, and the label gets what is left. Words typed as the set's own default value are put back by an update, as on every set (#6417). That Figma wraps a right-aligned text at its max width is modeled, not measured.
