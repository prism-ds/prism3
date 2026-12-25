## (2026-12-24) — The panel says what a run changes, and what one is doing now (#5950, #5831, #6212)

### The Updates button counts the cover and specs (#5950)

**What changed.** The number in the Updates button's circle left out the Queue's Specs and Cover rows, so a Queue with only a cover showed no number. The button now shows the count the Queue tab does.

**What a diff cannot show.** The shell summed the parts by hand beside `badgeCount`, which had the two rows. Both now read one function, `badgeSum`.

### History says an agent's Update file checks and updates (#5831)

**What changed.** While an agent's `update-file` runs, its History row says "Checking the sets…" or "Updating the sets…", the approved words `update-components` has. It said "Building the set…".

**What a diff cannot show.** The row is still titled Build set, as `update-components`' is. That title is not part of this issue.

### Frames on this page is held while Prism3 writes to the file (#6212)

**What changed.** Picking a frame while Prism3 wrote to the file did nothing, said nothing and moved the choice back to Selection. The list is now held until the write ends, with a line saying why, and the choice stays. With no frames listed there is no line.

**What a diff cannot show.** The host still refuses the pick, which is right: moving the selection could fight the write's own page moves. The panel now knows the same thing from its own readings, so the plugin's main thread doesn't change. The line is DRAFT.
