## (2026-12-21) — `fillsAxis` sibling-carrier arm is live, not dead: pinned by a test instead (#2294)

#2294 said the last arm of `fillsAxis` (a part fills its hugging parent's cross axis when a sibling holds the floor
the parent hugs to) had no consumer after #2292, and asked for it to be removed or pinned. Re-running the sweep over
all 75 shipped defs (each part and axis, with the arm instrumented to record when it alone returns true) found 16 filled
axes that need it: dialog `body`, `footer` and the three action rows; progress `header`, `track`, `lead`, `fill`, `rest`
and the two messages; skeleton `firstLine`, `firstBar` and `block`. Replacing the arm with `return false` changes the
fill set by exactly those 16 and still passed `engine-test`, so the arm was live and unpinned. It stays.

### The change

- `packages/engine/test.ts`: a `#2294` block beside the #2292 field arms. A synthetic column with a floored sibling
  and a stretching part (fills), with a control for each condition (no floor, own floor, main axis), plus three shipped
  parts (`dialog.body`, `progress.track`, `skeleton.block`) as literals. Deleting the arm fails the synthetic and the
  shipped arms by name.
- No change to `anatomy-figma.ts`, so no `EXECUTOR_REVISION` or reach change and no emitted byte moves.
