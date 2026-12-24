## (2026-12-24) — Two plugin tests wait for Motion's preview to settle (#5484)

**What failed.** `test-build-verdict.mjs` stopped in a merge-queue run because "Toast enter" wasn't on the page. The PR in that run changed nothing in Motion.

**Why.** Motion's preview draws "Used by" as chips, then swaps them for a menu once it has measured a narrow pane. The test looked for the menu once. When the look came before the swap and the click after it, the click waited for a chip that was gone.

**The fix.** Both plugin tests now wait for the preview's `data-fit`, which it sets when it has measured itself.

**The trap.** Slowing the swap alone doesn't show the race: the test then clicks the chip before it goes. The swap has to land between the look and the click. With a pause there, the old test failed at the same line and the same count as in the queue (471 of 472).
