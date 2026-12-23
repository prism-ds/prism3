## (2026-12-23) — Two tabs never replace each other's work unasked, and Studio says when it isn't saving (#6055, #6060)

**What changed.** The web Studio opens the browser's storage in one place, `src/saving.ts`, which knows whether the last write was kept. When another tab has saved since, this tab stops saving and asks: open the newer brand, or keep this one. Undo load holds the one not picked. With site data blocked Studio opens and works, and when a write isn't kept the strip says so, with the design.md download beside it. A saved entry this build can't read shows the saved-brand notice and exports as its own text.

**Why / what a diff cannot show.** The two issues are one PR because the fix is one: both needed something that knows what the store holds and whether a write landed. The check compares the stored text with what this tab last read or wrote, right before each write, and also on the browser's `storage` event, so an idle tab says so as it happens rather than after the next edit. A tab still on Start with nothing chosen stays quiet until it has something to save.

`persistInput` writes two entries. If only the second fails, the edits come back after a reload but no longer count as edits, so a load would replace them with no question. That counts as not saved.

A newer brand this tab's build can't open reloads the page instead, where the saved-brand notice says why; the leave prompt guards the edits here.

**From review.** "Clear saved brand" on a notice left open in an older tab deleted what a newer tab had saved. It now clears only the brand this tab read, and returns before noting the newer one as read, or this tab's next save would replace it. Keeping this one downloads a brand this tab can't open first, since Undo load can't hold it. A refusal made while the question is up shows behind the strip's Details.

**From the second review.** Undo load holds one brand, and the strip's buttons each took it over. When the other tab saved again, the offer still holding this tab's own unsaved edit was dropped. Opening the newer brand now keeps that offer while nobody has edited the brand on screen since, and any other offer that has to make way is downloaded first. While this tab isn't saving, the leave prompt also covers a brand with no edits, such as an import.

**Limit.** The compare and the write are two calls, so two tabs saving in the same instant can both write. Each then hears of the other and asks.
