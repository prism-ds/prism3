## (2026-12-29) — What an update says and leaves behind (#6819, #6823)

**What changed.** An icon whose stroke reads a uniform width is no longer "edited by hand", and the run log names the field that does
make one read so. A row's "won't update as it is" goes once Overwrite is chosen for every set the wait is on. A component moved out of a
set that the update changed is named with the run's result. About this
library is dated where the person is, not in UTC.

**Why / what a diff cannot show.**

- **The icons are inferred, not seen.** `variableWidthStrokeProperties` was in the list of fields Figma leaves empty, and its typings give a
  uniform profile as an ordinary value. If the six still read as edited in Figma, the run log's `reads as edited by hand` line names why.
- **Canvas labels left under new ones are not fixed.** A cleanup before the redraw was tried and taken out after review: it deleted
  labels the check never listed, among them a stopped set's and a person's copy. Listing them means changing `canvas-furniture.ts`,
  which raises `EXECUTOR_REVISION` and reads every set as due. Clean up already offers labels under an earlier name, with a preview.
- **A wait is followed all the way down:** Link can wait for nav item, which waits for page nav.
- **Not reproduced:** #6819's sets due just after being added. Built through `main.ts` they read current, and usage panels have since
  become sheets. Its Specs line about an absent part went with the old specs panel (#6839).
- **Left:** #6819's "All" question and its History line (#6720), and #6823's width of placed nav items (the swap is #6851's code).
- **Not run in Figma:** the local date in the plugin's sandbox, and everything above.
