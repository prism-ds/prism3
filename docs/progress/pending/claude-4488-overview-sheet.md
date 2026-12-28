## (2026-12-28) — Style guides gain an Overview sheet (#4488, PR 8)

The brand at a glance, first among the style guides, as approved on #4488 (Q4488.1 C).

- **It is seven more tables, not a new kind of drawing.** Their rows are borrowed from the tables already planned, so choosing, stopping, kept notes, due rows and Clean up came with the sheet writer. Only three shapes are new: a color ramp, the In use card and a motion bar.
- **Component instances needed their own reading, and the first one was wrong.** It read an instance as its name, variant and words, and dropped the size of everything around it, so a person's red fill, note or resize read as unchanged and Clean up could have removed their work (review of #6813). The rule that holds is a comparison: each layer of the instance against the component's own layer, keeping what differs. The in-memory file hid two cases, because its swap leaves the old layers in place where Figma rebuilds them.
- **A new first sheet found two faults in the row layout.** Drawn below the page, it took the row down with it; and a sheet a person had dragged away still held its place, so its neighbor landed on it.
- **The width is the brief's, not the other sheets'.** The drawing is 2200 with a side column, which #3928 took off the other sheets two days later. Built as the brief says, and asked on the PR.
- **Tests draw stand-in sets** (`standInComponents` in `docs-shim.ts`): the real executor needs a richer host. The real components in the card have not been seen in Figma.
