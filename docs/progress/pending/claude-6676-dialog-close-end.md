## (2026-12-27) — Dialog's close button sits at the end edge with no title or description (#6676)

**What changed.** Dialog's header row packs at its end. At `title=none` no title box is built, so nothing pushed the close button across and it was drawn at the start, in every placement and footer.

**What a diff cannot show.**

- **`end`, not `space-between`.** Figma packs the only child of a space-between row at the start, so that would have left the fault in place. Slider's header and Textarea's footer already pack at the end for this reason. Where the title box is built it fills the row, so the other three values look the same.
- **No executor revision.** Only the definition changed, and the plugin already writes how a row packs. The plans that move are Dialog's 64 variants and no other set's.
- **Dialog has no right-to-left set yet.** It isn't in the list a brand can choose from, so no file holds one. The test turns Dialog's plans with the engine's own `mirrorPlan`, so a set added later draws the button at the left.
- **The other rows were checked, and none has the fault.** The test walks every row in the catalog and names one that packs at its start and can lose the child that fills it. Popover's and Banner's text boxes, Toast's content and List item's text are always built, and Popover's title hides inside a box that stays.
- **The code side.** The docs said where the button goes, not how to hold it there with nothing beside it, and said that right to left it "moves to the start edge". Both are corrected on Dialog. Popover's docs carry the second sentence too; changing it would mark Popover's set out of date with nothing drawn changed, so it is its own issue (#6703).
