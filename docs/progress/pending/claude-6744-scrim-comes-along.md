## (2026-12-27) — Adding Dialog to a file with no Scrim adds Scrim too (#6744)

**What changed.** `drawnOver` (`scrim-backdrops.ts`) names Scrim for each set the canvas draws a scrim behind. Two walks read it beside a set's nests: the plugin's `missingDependencies`, which builds what is missing first, and the panel's `addsFirst` (`component-groups.ts`), behind Needed, "+ Scrim", "Also adds" and the run's order. The owner chose this on #6675.

**Why / what a diff cannot show.**
- **Not in `nests`.** The catalog's `nests` is also what "Contains" lists and what splits a family's boxes, and no Dialog holds a Scrim. So the rule sits beside `nests`, at the two places that ask what a build adds first.
- **The queue still holds Dialog alone.** Scrim is worked out on read, like any needed set, so unticking Dialog lets it go. An agent's `add-queue` gets the same, and its `build-components`, which has no queue, gets Scrim from the plugin's walk.
- **A Scrim named `scrim/Component`** (built before #6201) counts as there, because the canvas draws from it and the panel already reads it as present. Without that test a Dialog build would rename it and could report it as stale.
- **A person's own component named exactly `scrim`** also counts as there, as a hand-made `focus-ring` does, and Dialog keeps today's "No scrims drawn" line. One named `Scrim` doesn't, so Prism3's is built and theirs is left alone.
- `test-scrim-order.ts`' fixture kept whichever page sat first after Set up file, not the original one; it now keeps the original.
