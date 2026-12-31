## (2026-12-31) — A retyped section heading isn't deleted, and Docs lists words typed anywhere on a sheet (#7028)

**What changed.** A style guide section whose heading somebody typed over is theirs for as long as the words are there. A run that no longer draws it keeps it, Clean up doesn't offer it, and Docs lists it. Docs' list also reads the words outside the sections: the sheet's header, its notes and the card.

**The loss.** The issue asked whether a run writes over those words. It doesn't, anywhere: each word is refreshed only while it reads as Prism3 last wrote it. But a section is deleted by its print, and a run takes that print again after moving the retyped heading to the new rows. The words were then part of what Prism3 "drew". Retype a heading, update, then remove the section's tokens: the next update deleted it as "unedited", and so did Clean up under None.

**The fix asks the words, not the print** (`retitled`). Leaving the heading out of the print would have made every section in every file read as changed.

**Checked by typing** in thirteen places on a sheet, each through six kinds of run and clean up. Only the section heading's two were lost.

**Not covered:** a heading recolored or resized, which is lost the same way (#7045). Nothing records what a heading looked like.

**`EXECUTOR_REVISION` 133** is its gate's ask, since `style-guide.ts` changed. It names no set, so no component reads as due.
