## (2026-12-21) — `fillsAxis` sibling-carrier arm removed: it decided nothing on any emitted plan (#2294)

#2294 said the last arm of `fillsAxis` (a part fills its hugging parent's cross axis when a sibling holds the floor
the parent hugs to) had no consumer after #2292. A sweep over all 75 shipped defs confirmed it. Called on an authored
def, the raw predicate differs on 15 axes with and without the arm: dialog `body`, `footer` and the three action rows;
progress `header`, `track`, `lead`, `fill`, `rest`, `messageComplete` and `messageError`; skeleton `firstLine`,
`firstBar` and `block`. But the only callers are inside `figmaAnatomyPlan` and `fillsAxis`'s own recursion, always on
the built def, where the parent is already bounded by the time a part is asked. Every one of the 10,406 plan members
(all defs, default and `swapTarget` runs) is byte-identical with and without the arm. So the arm was not live on any
output, and it is removed.

### The change

- `packages/engine/anatomy-figma.ts`: `fillsAxis` returns `bounded`; the carrier arm and `floored`, whose only caller it
  was, are gone, and the header comment says so. The plan projection is unchanged, so no `EXECUTOR_REVISION` or reach
  change and no emitted byte moves.
- `packages/engine/test.ts`: a `#2294` block. A synthetic hugging column with a floored sibling and a stretching part
  does not fill, and `dialog.body` and `progress.track` still STRETCH with a FIXED cross axis wherever they appear,
  as literals.
