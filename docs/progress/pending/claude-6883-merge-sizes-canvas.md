## (2026-12-29) — A size set inside a placed instance survives a merge, and a run says it recolored pages (#6883)

**What changed.** Where an update moves placed instances onto another variant, a width or height set on a layer inside one is held, written back and checked, however that layer is pinned. If Figma won't take it, the instance stays and the result names it, as for anything else set on it (#6851). And a run that sets pages' canvas color counts them on its receipt, in History, in Docs' receipt, in the toast and in the update's headline.

**Why / what a diff cannot show.**
- **Why a pinned layer was skipped.** Figma lists a width as set on a layer somebody resized, and also on one that only followed what holds it (#6864). Holding every listed one would freeze followers at the old variant's size, so #6851 held none. A pin has an invariant: the distance from the holder's size, or the share of it. A follower's is its component's own, so comparing that tells the two apart, and it is also what is written back, since an instance that fills can be another width after.
- **The instance's own size goes back last,** and resizing it moves what is pinned inside, so the values inside are read once more after it.
- **What is in a slot** had its sizes left out of the comparison altogether. They are compared the same way now. Prism3 doesn't write them: a slot that lost one keeps its instance where it is.
- **The panel dropped the canvas line, the plugin never did.** The update's own lines had "Page canvas: 38 set to #F7F7F7". The receipt and the toast are worded from the steps, and the cover step's words are "Cover page drawn", whatever else it did.
- **Left alone:** whether a Cover-only run should recolor at all is the owner's question, on the PR. The words are DRAFT.
- **Not run in Figma:** whether it lets a plugin resize a layer inside an instance. Either answer is safe: kept, or named.
