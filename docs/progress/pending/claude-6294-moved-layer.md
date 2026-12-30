## (2026-12-30) — A layer somebody moved or resized in a variant is listed and kept (#6294)

**Reproduced on `main` at `0e732935e`.** In Menu item, Tab and Button, a focus ring or spinner moved or resized by hand read as untouched, and Update file put it back.

**What changed.** The as-built record holds where each layer out of the flow sits (`Baseline.place`): its place, its size, its parent's size and its pin, per axis.
The check asks where the pin should have put the layer (`sameSpot`, one copy with `run-edits.ts`), never whether it is where it was, since a theme resizes the parent
and Figma then moves what is pinned. This is the design on the issue (owner decision Q-HE8 A).

**A record from before this holds no place, on purpose.** Nothing in the file says whether a layer was moved, so an older variant lists nothing, moved or not, and its
first update still puts a moved layer back. From then on it is covered.

**Where it differs from the design.** A layer pinned to the middle, the far edge or to scale gets an allowance even when its parent is the size it was. Each odd change of
a button's size can leave its spinner half a pixel further on, and they add up: the first version allowed one pixel, and review found six of twelve untouched Buttons listed
after a size had changed and come back twice. `DRIFT` is four pixels for the middle and the far edge, which holds for three times there and back with no update between. Nothing
in the file tells a longer drift from a small move by hand, so any figure trades one for the other.

**The trap for whoever re-verifies.** `lint-executor-reach` counts a member's record as drawing, so every set with such a layer read as redrawn. `reach-draw.ts` leaves
`place` out of the record it compares; the layer's own `x`, `y`, `width` and `height` are still compared. Two arms of `test-edits-during-run.ts` changed a layer's
size or place after the build, which is an edit now: one records the variant again, the other scales the parent with its glyph.
The theme arm of `test-update-components.ts` moved Tag's ring by 7 with everything else; it now moves it as its pin does, stretched with the tag. That Figma does the
same is what the live check has to show.

**Measured on older files.** Sets built by the executors of 12-18 and 12-28 from their own plans, then checked, updated and checked again by this one: 143 builds, 1,259 variants, nothing listed.

**Limits.** A move under four pixels on a spinner, a pinned icon or a bar (a ring's is seen from one); a layer in the flow with a size of its own; a vector inside a drawing.
