## (2026-12-23) — A usage panel is drawn before the old one is removed (#5898)

**What was wrong.** `drawDocPanel` removed a set's unedited panels first, so they weren't in the new one's way, and only then drew and looked for layers in the way. A designer's note over the panel, or a write Figma refused, left the set with no panel, and links to it broke. A refused draw also left its half-built frame on the open page.

**The order now** is the spec panel's: draw, place, check, tag, then remove. The old panels are left out of what counts as in the way, since they go once the new one is there. The new panel is tagged and its print recorded before the old one is removed, so a failure at any step leaves at least one whole panel.

**A refused draw cleans up after itself**, through one helper the spec panel now shares (`wholeDraw`, from #5821): every frame, text and template block the draw makes is listed and removed if it throws. The template's own repair runs inside the draw, so the list is emptied after it: a label cell added to `_Doc-block` is never taken back with a panel.

**The swap.** The first old panel is removed while the new one can still be taken back, so a refusal there leaves the old one. Nothing after that throws: a second old panel, or an edited one Figma won't move, stays where it is, the run says so, and the panel's plan is written last so the next update still sees work to do.

**The file's record had to change too.** The run recorded the set as up to date whether or not its panel was drawn. That was hidden while the old panel was deleted, because the census then listed the set as having none. With the old one kept, "Move it, then run Update file" offered nothing. A set that keeps an old panel because the new one was not drawn now records panel format 0, so it stays listed until one lands. Build records it the same way.

**Checked one write at a time.** `test-doc-panel.ts` refuses Badge's redraw at one write after another and reads the page each time. `PRISM3_SWEEP=<part of a sweep's name>` refuses every write of that sweep.

**The run's words.** "No usage panel for badge: …" was no longer true with the old one still there, so it reads "The usage panel for badge stays as it was: …" (DRAFT). A set with no panel keeps the old wording.

**Trap for tests.** "About this library" is redrawn on the Cover page by each run in this shim, so a comparison of every page's layers moves for that alone.
