## (2026-12-22) — A bound minimum counts as a floor, so the tab and the segment hug above theirs (#1758)

**What changed.** `fillsAxis` (`anatomy-figma.ts`) counted a fixed size or a literal `minWidth` as bounding an axis. It now also counts a bound `minHeight` down and a bound `minWidthKey` across. `tab-item` and `segmented-control-segment` then swap `height: size.{size}.height` for `minHeight` and hug. This is PR 5 of the split on #1758; Tag follows, because its remove slot needs the same rule.

**The rule alone moves nothing.** With only the projector change, a hash of every def's projected set matches `main` on all 75 sets that project. With the swap, two move, and only at the root: `height` to `minHeight`, and the height's sizing mode from FIXED to AUTO. Every child's plan is unchanged.

**What the sweep missed: two more places hold this rule.**
- The validator (`component-schema.ts`) derives "is this parent bounded" on its own, on purpose (docs/34), and refused the tab's growing `content` under a hugging column. It now accepts `minHeight` for a column and `minWidthKey` for a row, and still refuses a column with neither.
- `lint-fill-under-hug` refuses a fill across a hugging height until that shape is measured on a real file (#3014). Both swapped shapes are new to it: the tab's `content` grows down a hugging column, and the segment's `indicator` stretches across a hugging row. The offline shim is not a measurement, so neither was added to `MEASURED_SAFE` from this lane.

**One line keeps its height.** `#1758 one-line height` sums each member's padding, line boxes, icon and count badge off the plan, against a height ladder typed in the test: 450 rows a def, over three sizes, three densities and five brands.

**Update.** `bound minimum/<id>` in `test-update-apply.ts` builds each set at the old fixed height, updates it, and finds every member and child with its key and id, and a label typed on a placed instance kept. No executor file moves, so `EXECUTOR_REVISION` stays.

**Trap.** `figmaAnatomySet` does not run the validator. The projection, the swap and the plan hashes all looked right while the def was invalid; only the engine suite's `Tab.Item def is structurally valid` said so.
