## (2026-12-28) — A long label wraps at its group's width in Checkbox and Radio groups (#6199)

**What changed.** The two groups set the layers inside each row to fill (`nestFill` on a nested part, `FigmaNodePlan.nestFill`), so a long label or helper text wraps at whatever width the group has. The rows are drawn as they were, and a row placed alone still hugs. `EXECUTOR_REVISION` 112.

**Why, and what a diff cannot show.** Figma has no layer that both hugs a text and wraps it, so a row can't do both by itself. A script run in real Figma on 2026-12-27 tried six shapes. Only this one passed, and no grid did. The writes use `layoutSizingHorizontal` because that is the call the script measured on layers inside an instance. The primitives this executor uses everywhere else were not measured there.

**Order matters.** The row is filled first, then its layers from the outside in. A fill written inside a layer that still hugs freezes that layer at its width. An update leaves a layer that reads FIXED, because that is a width somebody set, so a wrong order would look like a person's edit and stay.

**What it does not reach.** No component groups Switch rows, so nothing fills one from outside: that is a question for the owner on the PR. A row added fresh from the slot's list has none of the group's settings. A duplicated row has them.

**The test.** `test-long-text.ts` lays a placed copy out with `placed.ts`, which is held to the numbers the Figma script read. It also lists every other text that stays on one line, with the reason. Six belong to Tooltip, Nav item, Step item and Pagination item, and are left for later.
