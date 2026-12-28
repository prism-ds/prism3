## (2026-12-23) — An open panel no longer puts an old brand back over a teammate's or an agent's (#6009)

**What changed.** `main.ts` keeps the brand the file held when this panel last read or wrote it (`fileSeen`: the saved brand through `brandMark`, and the file's variables through `file-moved.ts`). A Theme write from the panel stops when the file holds another one, and the panel offers "Load the file's brand" or "Replace it". An agent's `apply-theme` is refused while the panel has unsaved edits, with the refusal `set-override` already used. Once written, its brand is sent to the panel.

**Why the file's brand and not the one on screen.** An imported brand is unlike the file's and must still apply. Only the file moving under the panel is a reason to stop. The check runs before anything else and again after the version is saved, because that save can take seconds. A file whose saved brand is gone, with its variables as they were, stops nothing. Nor does one that now holds the brand being written.

**Why the variables too.** With two windows on one file in Figma, comparing the saved brand alone let the old brand back with no question. For that to happen, the first window's own copy of the saved brand must still have been the old one, or empty: every other way past the check is closed. Why it was, only Figma can say. So the variables' values are compared as well, before the run and again after the version is saved. When they moved and the saved brand didn't, the panel asks and offers no Load, since the saved brand here is the old one.

**The rule, written once in `file-moved.ts`.** A window knows a value because it set it, because the file showed as the panel opened (or loaded its brand) that the value goes with the saved brand, or because the person said to replace it. What it set is noted in the same step it is set, before the thread is handed back. What it knows after a write is what it knew just before, with that on top, and the stamp (`themeHeld`) it leaves beside the saved brand holds the same, so a panel that opens later knows it too. Just before a write the file is read again. Anything the window doesn't know, or can't tell, stops the write and asks.

**Never read back.** The stamp was first taken by reading the file after the write, so values another window wrote just before that read were taken as this one's, and the old brand later went back with no question. The write that stops part-way read back too. Both reads are gone. The variable, text, grid and animation executors say each value as they set it (`Tick.wrote`). `write-styles.ts` doesn't, because the component build shares it and a change there asks every built component to update (`EXECUTOR_REVISION`), so `notedStyles` works out its row from its tick.

**Why not stamp the plans.** The plans come before a font's own spelling, a Skip or Rename, a value Figma refused and Figma's rounding, so the plugin would ask when nothing had changed. The value record beside the stamp holds the plans, which is why it can't answer.

**What isn't set but is this window's.** Figma fills an added mode for every variable in the collection, and every mode of a new variable. `writeNotes` works those out. Miss one and the plugin asks with nobody else there: `test-brand-interleaved.ts`, "one window alone".

**An agent's `apply-theme`** isn't asked about the file (choice 2 is only about unsaved edits). What it finds counts as known only when the stamp says so. Leftovers it doesn't know stay out of its stamp, so the next Update file asks.

**When the plugin can't tell, it asks.** A failed read, no stamp, or a stamp for another brand. So a file whose theme an older Prism3 or the agent paste wrote is asked about once, until the panel next writes it. The paste leaves no stamp.

**Tested as a table.** `test-brand-interleaved.ts` plays every operation, by each wait inside it, by six things that can arrive there, and judges from the file alone. It found two more on its first runs: a saved brand that arrived while the last check was reading was written over, and Reset called a whole new brand unknown.

**`set-override` too.** It adds its change to the saved brand and writes the whole of it, so on an old saved brand one border color brought the old palette back. It is refused as `file-moved`, at the preview, at the write, and again after the version is saved.

**What no read of the variables and styles can see.** The brand's name, the button icons, the smallest button width and the border weight change neither. Only the saved brand shows those, so for the seconds before it lands, the word below is what shows them.

**What it also asks about.** A Prism3 variable or style changed by hand. Theme wrote over both before, without a word. One added by hand isn't asked about: Theme doesn't touch it.

**Trap: styles with no mark.** An agent paste through its ledger, and the test stand-in, leave styles unmarked. The check also knows Theme's styles by the engine's own description, or it would skip them silently.

**The stand-in.** `FileShim.otherWindow` is a second window whose variables arrive here and whose root data waits for `deliver`. It models what the live check showed, not a measured rule of Figma's.

**Replace covers one brand.** It allows the brand the last refusal was about. If the file moves again before the click, the panel asks again.

**"Unsaved" is the panel's word.** `due-request` carries `unsaved`, which is Reset's own rule (`canReset`). Comparing the panel with the file would read a teammate's change, or a brand migrated at load, as the designer's edits, and lock the agent out.

**A word for the brand being written.** Removing one of several brands (#4472) usually moves no variable, since its mode and colors stay for Clean up. Only the saved brand showed it, and Theme writes that last, so Update file pressed meanwhile put the removed brand back. The saved brand isn't slow to arrive: each value takes about a second, and it is written 5 to 7 seconds after the first. So Theme's first write is now a hash of the brand it is writing (`themeComing`), left in the file. A word for another brand than the saved one makes a window ask, unless that word is its own from a write that stopped. After a write that stopped, it takes the word it wrote, never the one in the file.

**Undo reset takes the knowledge back.** Load makes the file's brand known, and Undo reset then puts the brand from before it on screen. The next Update file wrote that over the other window's with no question. The panel now says the brand is off the screen again (`brand-taken` with `undone`), and the host goes back to what it knew before. Pressed while a write runs, it stands after that write ends.

**With Theme writing only what differs (#6595).** A value left alone was read as the one this window would set, in the step it would have set it, so it is noted as this window's. That holds only while the look is made as each value's turn comes. A look made once a run would skip a value another window landed since, then stamp it as this one's: `#6009 left alone/never taken`.

**Measured in Figma, 2026-12-27, two windows.** Each value reaches the other window within about a second. The window that updates writes the variables first, and the saved brand and stamp 5 to 7 seconds later. The stamp often reads blank for up to a second before the new one. `#6009 mid-write` presses Update file at each of those moments.

**An edit made in the last quarter second.** The recount waits 250 ms, so the main thread may not have heard of an edit when an agent's brand lands. The panel then holds the file's brand and offers it in the strip, as a late boot read is held (#3697 R9). Only an edit counts: a recount waiting because a run ended held a brand that should have loaded, which main's `ia2` chrome case caught.

**Known when it is on screen, not when it is sent.** The host numbers each brand it sends after open, and the panel answers `brand-taken` with that number once it is loaded. The number, not the brand, because every brand the panel posts must go through `posted()` (#3883). A brand its engine refuses, or holds behind a fresh edit, isn't known, so the next Theme write asks again.

**An imported brand counts as unsaved** in a file that holds none, edited or not, so an agent's theme can't replace it on screen.

**Trap for tests.** A `due-request` with no `unsaved` counts as unsaved edits, so a suite that drives an agent's `apply-theme` after one says `unsaved: false`. A suite that writes a second brand straight into the file has the panel read it (`saved-input-request`, then `brand-taken`) before the panel's next apply.

**Not covered.** What arrives after the last check has read it, and before this window sets the same value, is written over. What is left of the other window's change is still asked about at the next Update file. An animation style's entries go in one at a time, each waiting on Figma, so its value is noted after the last one. Two windows writing at the same moment is #5966's.

**With #6646.** `main` made `runApply` the one place that posts a Theme, and it posts nothing while no brand is chosen. Replace it
now goes through it too, so that guard holds all three ways in. `test-start-screen.mjs` §4d, "with Updates", holds the two
together: a brand that arrives on Start with Updates open or closed, over a typed draft, after a failed restore, or late.
