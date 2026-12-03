## (2026-11-29) — The focus caret takes no layout space, so the placeholder holds still at focus (#4706)

The owner's Mac check after #4674 found the medium Text field's placeholder at x=17 at rest and hover and x=18 at
focus-visible. #4674's stroke reserve held (the `content` frame sat at 17 in both states). The cause was one level
down: the focus-visible `entry` row put the 1px `caret` frame before the placeholder with no gap, so the caret took a
cell. Textarea had the same caret in its control row and moved its placeholder the same way. Search, password and
card number fields share Text field's anatomy through `makeTextField`.

### The change

- **`PartDef.atNextStart`** (`component-schema.ts`), a box field: draw the box over the start of its next in-flow
  sibling, out of the flow. Projected as `FigmaNodePlan.atNextStart`. Both executors lift the node as it is appended,
  so it never counts in the hug, then after the flow pass place it at the next in-flow sibling's live `x`, and on the
  cross axis where the row put it in the flow: centered on the sibling in a `CENTER` row, at its top otherwise (review
  should-fix: placing its top at the sibling's top held in Figma only because the caret's height equals the line box,
  and in the host shim it moved Text field's caret 6px down). Constrained `MIN`/`MIN`; report a miss if the lift did not hold or no sibling follows. Refused on a non-box, on
  the root, beside `corner`/`foot`/`grow`/`crossAxisFill`, under a parent with no auto layout, and on a last child.
- **Text field's and Textarea's `caret`** take it. The caret is drawn where it was (the placeholder's rest start, the
  top of the first line in a textarea); the placeholder now sits under its first pixel column, as a browser draws its
  native caret over the start of the text. The caret stays the first child, so the placeholder draws over it.
- **Why not the existing `pin`:** a pin is a slot's, inset from the parent's edge and vertically centered, with a
  padding reserve. Textarea's caret sits at the top of a box that grows with its rows, where a centered pin would draw
  it halfway down.
- **`EXECUTOR_REVISION` 77**, reach `card-number-field, password-field, search-field, text-field, textarea`. The
  readback reads the lift and the constraints (`anatomy-readback.ts`), the as-built ledger files it under size, and
  `lint-fill-under-hug` counts it as out of flow.
- **The engine stub's `y`** in `test.ts` now reads a literal top padding where none is bound, as `component-shim.ts`
  has since #3360. Without it a focused textarea's reserve (`paddingPx`, #4599) read as 0 on the paste leg.

### Gates

- `test:roundtrip` **#4706 caret**: every focus-visible member (60) of each def that paints the `caret` slot and has a
  `placeholder` holds the placeholder at its rest x and y, and the caret at the offset it had on main, typed from a
  shim build of main (`CARET_ON_MAIN`; centered in Text field's row, at the top of Textarea's). The scope comes from the paint,
  not from `atNextStart`, and must be exactly the five defs. In-suite mutation: `atNextStart` stripped from the plans
  fails it by name.
- `test.ts` **#4706 paste leg / plugin leg**: on medium Text field and Textarea, each executor builds the caret
  ABSOLUTE `MIN`/`MIN` where the same leg puts it in the flow (the plan with `atNextStart` stripped), with the
  placeholder at its rest offset.
- By hand: the caret's `y` shifted by 1 in the plugin executor fails `#4706 caret` (60 off) and `#4706 plugin leg`.
  The plugin executor without the lift fails `#4706 caret` and the readback; the paste payload without its
  lift fails `#4706 paste leg` (placeholder 46 against 45 at rest, the original defect) and `#1392 … runs CLEAN`.

### Owed after merge

A Mac check in a blank scratch file: rebuild Text field and compare the placeholder's x at `state=rest` and
`state=focus-visible` (equal), with the caret at the placeholder's start and its y the same as on main.
