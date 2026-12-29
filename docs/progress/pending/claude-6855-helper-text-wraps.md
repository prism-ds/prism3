## (2026-12-29) — Helper text wraps in Checkbox and Radio groups, and the stand-in treats a hidden layer as Figma does (#6855)

**What changed.** Where a layer inside a nested row is hidden, both executors show it by the row's own switch, set it to fill, and hide it again. A text the row's switch hides, and that is fixed, is filled too, because that is what the earlier write left behind. That write can fix the text's height too, which a fill alone leaves one line tall, over the label above and the row below (seen in real Figma in a right-to-left Checkbox group), so the height is set to hug as well. One hidden by hand keeps its width. `EXECUTOR_REVISION` 117.

**Why, and what a diff cannot show.** #6821 passed every offline check and failed in real Figma. The stand-in took a fill on a hidden layer, and the live script behind #6821 had no hidden layer in it. The read-back then took "fixed" for a width somebody had set, so the update run reported nothing. The stand-in now leaves such a layer fixed, and the code merged in #6821 fails six checks against it.

**What it does not reach.** Once somebody types in a placed group, Figma gives that group rows of its own, and nothing the set changes inside them arrives. `placed.ts` now has that rule (`copyOf`), and `older/typed in` records it as a limit. What to do about it is Q6855.1 on the issue.

Two things in the set itself stay as they are, and the run doesn't name them. Helper text turned on after an update with #6821's code stays fixed, since it can't be told from a width set by hand. And a fixed width set by hand on helper text that is off is filled, since it can't be told from the earlier write.
