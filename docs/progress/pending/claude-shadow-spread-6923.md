## (2026-12-30) — Shadows in a file with two brands keep their spread (#6923)

**What changed.** After linking a shadow's color and blur, `write-styles.ts` sets every other field again, then reads the style back. A field that is lost all the same is written once more over an empty list, and one that still won't hold is a miss, so Theme stays due. The paste script in `materialise-to-figma.ts` sets the fields again too. `older-file.ts` reads a spread of 0 on a linked shadow as the recorded one.

**The cause.** `setBoundVariableForEffect` gives back a copy with a spread of 0 in Figma's desktop app, whichever field is linked. Only a file with two brands links its shadows, so a file with one kept them. Not run in Figma by this PR: the live files fit it (the 15 styles with a spread are the 15 that were wrong), and other plugin authors measured the same call (a Figma forum report from 2023, and field notes from Desktop 126.12.8 in December 2026). Figma's connector is reported to keep the spread, so a check through it can't show this.

**Why the tests passed.** Every stand-in kept the whole effect at the link. `file-shim.ts` now drops the spread as the desktop app does, and `keepsSpread` gives the connector's answer. `test-shadow-spread.ts` runs both.

**A trap: the plans didn't move.** Theme is due when the print of its plans moves (`theme-emission.ts`), and this fix changes the writer, not the plans. A file built the day before would have read "Up to date" and kept its flat shadows. The print now says so for a brand that links a shadow with a spread, so such a file is due once. A file with one brand keeps its print.

**What it can't tell.** In a file from before the stamps, a spread somebody set to 0 by hand on a linked shadow looks like the one Prism3 left, so Update file puts it back without asking.

**Revision 124.** `write-styles.ts` counts as the component executor's, and 121 to 123 are taken by #6915, #6904 and #6920. No set is redrawn.
