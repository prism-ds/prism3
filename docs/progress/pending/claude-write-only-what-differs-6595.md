## (2027-01-01) — Update file sets only what differs (#6595)

**What changed.** An in-place update reads each property right before setting it, and leaves it where the layer holds the value already (`put-what-differs.ts`, through `put` in `write-components.ts`). Over the stand-in's 78 sets, every variant due, that is 69,256 writes instead of 613,546, and 89 million reads instead of 102 million. A build still sets everything. `EXECUTOR_REVISION` is 140, with an empty reach entry: every set draws the same. 138 and 139 belong to other PRs and are empty here until those land.

**Why / what a diff cannot show.** In real Figma (2026-12-31) setting a value that is already there cost 8 to 25 times what reading it does. Traps for whoever re-verifies:
- **A layer left as it is must still be told to the edit watch** (`during?.wrote`), whether or not anything is then set. Told only after a real write, a focus ring its parent resizes reads as somebody's edit.
- **Reading the same isn't always being the same.** A plain value under a variable or a style, words with one made bold, a bound height on a layer that hugs, and a value an instance may only have from its component are all still set.
- **Order matters where one write changes another field.** Figma fixes a hugging side when the layer fills its parent, so a fill is set again after any sizing was. And a layer that only hugs to the planned width is still resized, or fixing it afterwards takes another width.
- **A label that keeps its text style takes no style write, so there is no wait inside it.** The tests that make an edit during that wait now build the label in another style first.
- **`reach-draw.ts` passes over three things that aren't a drawing:** how often a layer was unlocked, six values and one method that are only asked, and an opacity of 1 that Figma fills in.
