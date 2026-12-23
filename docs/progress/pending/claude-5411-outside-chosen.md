## (2026-12-22) — Usage panels and specs outside Chosen stay up to date (#5411)

**What changed.** Going from All components to Chosen components leaves what is drawn in the file, and Update file now keeps those drawings up to date too, as it already did for style guides (owner decision 2026-12-22, A). One deleted by hand doesn't come back, and under None nothing is updated.

**One rule.** `withDrawn` in `output-choice.ts` adds the components already drawn to the chosen ones, for what is updated only. What is missing is still asked of the choice alone.

**Trap: which census.** The file read says which usage panels are drawn, but an update takes its own census first. With the read's, a panel deleted since would have been drawn again.
