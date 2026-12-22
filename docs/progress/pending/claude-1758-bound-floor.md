## (2026-12-22) — A bound minimum counts as a floor, so the tab and the segment hug above theirs (#1758)

**What changed.** `tab-item` and `segmented-control-segment` swap `height: size.{size}.height` for `minHeight` and hug. `fillsAxis` (`anatomy-figma.ts`) counted a fixed size or a literal `minWidth` as bounding an axis. It now also counts a bound `minWidthKey` across, and a bound `minHeight` down a row, which the segment's `indicator` stretches across. This is PR 5 of the split on #1758; Tag follows, because its remove slot needs the same rule.

**Tab's structure changed too, because the first one froze.** Its `content` used to grow down the tab. Measured in real Figma (#1758, 2026-12-22): with a bound minimum on the hugging column, five lines of label left the tab at 44px with the text cut off, and lowering the minimum to 36 left it at 44. Now the column is centered and `content` hugs; the bar is still pinned at the foot and the 2px inset is kept. Measured the same day, that shape grew 44 → 82, came back, and followed the minimum to 36.

**Trap: the frozen tab still read `HUG`.** `layoutSizingVertical` said `HUG` the whole time, so reading the sizing back does not find this. Only the height does. So `lint-fill-under-hug` and the validator (`component-schema.ts`) both keep refusing a grow down a hugging column, bound minimum or not. The segment's stretch across a row measured safe (44 → 88, `indicator` 36 → 80) and is in `MEASURED_SAFE`.

**Nothing drawn moves on one line.** Against `main`, the tab's plan differs in six fields at every size and density, none of them horizontal: the root's `height`, `minHeight`, height sizing and vertical alignment, and `content`'s growth and height sizing. `#1758 one-line positions` lays out each member and finds the label, count and icon centered above the bar and the bar on the last 2px, at every size, density and example brand. `#1758 one-line height` does the same for the height of both defs. Both are calculated from the plans, not measured in Figma.

**Update.** `bound minimum/<id>` in `test-update-apply.ts` builds each set the old way (the tab's `content` filling), updates it, and finds every id, a label typed on an instance and two hand edits kept. No executor file moves, so `EXECUTOR_REVISION` stays.

**Known limit: a hand edit on one of the tab's two boxes.** Update leaves every field of a hand-edited layer alone. A tab variant edited on its root keeps the old fixed, top-aligned root around a `content` that now hugs, so its label moves to the top. One edited on `content` keeps the old growth, so it stays at its minimum when its label gets taller. Overwriting the edit fixes either.

**Trap.** `figmaAnatomySet` does not run the validator. The projection and the plan hashes can look right while a def is invalid; only the engine suite's `Tab.Item def is structurally valid` says so.

**The height line from #5724.** It merged first, so both defs' line changes here: `lowered` to `carried`, and its ending to "Figma binds the same height as the frame's minimum", as Pagination's and the buttons' read.
