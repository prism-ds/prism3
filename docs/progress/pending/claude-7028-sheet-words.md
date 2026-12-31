## (2026-12-31) — Words typed on a section's heading or beside its rows aren't deleted, and Docs lists words typed anywhere on a sheet (#7028)

**What changed.** A style guide section whose heading somebody typed over, or that holds a layer they put beside its blocks, is theirs for as long as that is there. A run that no longer draws it keeps it, Clean up doesn't offer it, and Docs lists it. Docs' list also reads the words outside the sections: the sheet's header, its notes and the card.

**The loss.** The issue asked whether a run writes over those words. It doesn't, anywhere: each word is refreshed only while it reads as Prism3 last wrote it. But a section is deleted by its print, and a run takes that print again after moving the retyped heading to the new rows, with any layer beside them still there. The words were then part of what Prism3 "drew". Retype a heading, update, then remove the section's tokens: the next update deleted it as "unedited", and so did Clean up under None.

**The fix asks the words and the layers, not the print** (`holdsTheirs`). Leaving the heading out of the print would have made every section in every file read as changed.

**A copied heading.** Duplicate a section's heading, type over either one, and the next run deleted it with the old rows: one heading moves to the new rows, and nothing asked about the rest. A heading left behind with somebody's words now keeps its section in Earlier docs, as words typed on a row do (#6896). The test stand-in's `clone` dropped an instance's properties, which hid this from a test; it keeps them now, as Figma does.

**Clean up under None reads again as it removes.** A section somebody typed on after it was listed stays, even when its tokens are gone. The panel sends which tables it listed as untouched (`untouched` on `style-guide-cleanup`), so one a person picks by name from a run's own offer still goes. An agent's Clean up asks the same. DRAFT words in the answer: "changed or deleted since", in place of "already deleted".

**Checked by typing** in thirteen places on a sheet, each through six kinds of run and clean up. The section heading's two were lost. The review found the other two: beside the blocks, and on a copied heading. A run refused partway, at every third of its writes, lost none of the three.

**Not covered:** a heading recolored or resized, which is lost the same way (#7045). Nothing records what a heading looked like.

**`EXECUTOR_REVISION` 133** is its gate's ask, since `style-guide.ts` changed. It names no set, so no component reads as due.
