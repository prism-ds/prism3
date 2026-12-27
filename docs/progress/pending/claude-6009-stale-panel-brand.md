## (2026-12-23) — An open panel no longer puts an old brand back over a teammate's or an agent's (#6009)

**What changed.** `main.ts` keeps the brand the file held when this panel last read or wrote it (`fileSeen`: the saved brand through `brandMark`, and the file's variables through `file-moved.ts`). A Theme write from the panel stops when the file holds another one, and the panel offers "Load the file's brand" or "Replace it". An agent's `apply-theme` is refused while the panel has unsaved edits, with the refusal `set-override` already used. Once written, its brand is sent to the panel.

**Why the file's brand and not the one on screen.** An imported brand is unlike the file's and must still apply. Only the file moving under the panel is a reason to stop. The check runs before anything else and again after the version is saved, because that save can take seconds. A file whose saved brand is gone, with its variables as they were, stops nothing. Nor does one that now holds the brand being written.

**Why the variables too.** With two windows on one file in Figma, comparing the saved brand alone let the old brand back with no question. For that to happen, the first window's own copy of the saved brand must still have been the old one, or empty: every other way past the check is closed. Why it was, only Figma can say. So the variables' values are compared as well, before the run and again after the version is saved. When they moved and the saved brand didn't, the panel asks and offers no Load, since the saved brand here is the old one.

**The styles, and a stamp for the panel that opens later.** Theme bakes shadows, gradients and grids into styles, so a change to one moved no variable and was written over. The styles are read too, less any field bound to a variable. At open there is nothing earlier to compare with, so each Theme write leaves a stamp (`themeHeld`): what every variable and style reads as just after it, hashed, tied to the saved brand. The value record beside it couldn't answer. It holds what the engine planned, before a font's own spelling, a Skip or Rename, or Figma's rounding, and a style's print there is of the plan's row.

**The rule: when the plugin can't tell, it asks.** A failed read, no stamp, or a stamp for another brand all ask. So a file whose theme an older Prism3 or the agent paste wrote is asked about once, until the panel next writes it. The paste leaves no stamp.

**`set-override` too.** It adds its change to the saved brand and writes the whole of it, so on an old saved brand one border color brought the old palette back. It is refused as `file-moved`, at the preview, at the write, and again after the version is saved.

**What no read of the variables and styles can see.** The brand's name, the button icons, the smallest button width and the border weight change neither. Only the saved brand shows those, so if it is late, they are written over with no question.

**What it also asks about.** A Prism3 variable or style changed by hand. Theme wrote over both before, without a word. One added by hand isn't asked about: Theme doesn't touch it.

**Trap: styles with no mark.** An agent paste through its ledger, and the test stand-in, leave styles unmarked. The check also knows Theme's styles by the engine's own description, or it would skip them silently.

**The stand-in.** `FileShim.otherWindow` is a second window whose variables arrive here and whose root data waits for `deliver`. It models what the live check showed, not a measured rule of Figma's.

**Replace covers one brand.** It allows the brand the last refusal was about. If the file moves again before the click, the panel asks again.

**"Unsaved" is the panel's word.** `due-request` carries `unsaved`, which is Reset's own rule (`canReset`). Comparing the panel with the file would read a teammate's change, or a brand migrated at load, as the designer's edits, and lock the agent out.

**An edit made in the last quarter second.** The recount waits 250 ms, so the main thread may not have heard of an edit when an agent's brand lands. The panel then holds the file's brand and offers it in the strip, as a late boot read is held (#3697 R9).

**Known when it is on screen, not when it is sent.** The host numbers each brand it sends after open, and the panel answers `brand-taken` with that number once it is loaded. The number, not the brand, because every brand the panel posts must go through `posted()` (#3883). A brand its engine refuses, or holds behind a fresh edit, isn't known, so the next Theme write asks again.

**An imported brand counts as unsaved** in a file that holds none, edited or not, so an agent's theme can't replace it on screen.

**Trap for tests.** A `due-request` with no `unsaved` counts as unsaved edits, so a suite that drives an agent's `apply-theme` after one says `unsaved: false`. A suite that writes a second brand straight into the file has the panel read it (`saved-input-request`, then `brand-taken`) before the panel's next apply.

**Not covered.** A change neither half of which has reached this window by the time the version is saved. Two windows writing at the same moment is #5966's.

**With #6646.** `main` made `runApply` the one place that posts a Theme, and it posts nothing while no brand is chosen. Replace it
now goes through it too, so that guard holds all three ways in. `test-start-screen.mjs` §4d, "with Updates", holds the two
together: a brand that arrives on Start with Updates open or closed, over a typed draft, after a failed restore, or late.
