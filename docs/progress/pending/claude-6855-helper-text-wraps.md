## (2026-12-29) — Helper text wraps in Checkbox and Radio groups, and the stand-in treats a hidden layer as Figma does (#6855)

**What changed.** Where a layer inside a nested row is hidden, both executors show it by the row's own switch, set it to fill, and hide it again. The earlier write left such a text at a fixed size, `textAutoResize` NONE: one line tall and never wrapping, over the label above and the row below. A script in real Figma (2026-12-29) showed that showing and filling it again doesn't mend it, and that `textAutoResize = 'HEIGHT'` alone does, while it stays hidden, so the update writes only that. A width somebody dragged reads HEIGHT, so it is told apart and kept. One hidden by hand keeps its width. `EXECUTOR_REVISION` 117.

**Why, and what a diff cannot show.** #6821 passed every offline check and failed in real Figma. The stand-in took a fill on a hidden layer, and the live script behind #6821 had no hidden layer in it. The read-back then took "fixed" for a width somebody had set, so the update run reported nothing. The stand-in now leaves such a layer fixed, and the code merged in #6821 fails six checks against it.

**What it does not reach.** Once somebody types in a placed group, Figma gives that group rows of its own, and nothing the set changes inside them arrives. `placed.ts` now has that rule (`copyOf`), and `older/typed in` records it as a limit. What to do about it is Q6855.1 on the issue.

Two limits in the set itself, which the run doesn't name. Helper text turned on after an update with #6821's code stays fixed, since it can't be told from a width set by hand. And helper text that is off and was given a fixed width and height by hand has its height freed, since it can't be told from the earlier write.
