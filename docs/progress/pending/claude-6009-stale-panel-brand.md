## (2026-12-23) — An open panel no longer puts an old brand back over a teammate's or an agent's (#6009)

**What changed.** `main.ts` keeps the brand the file held when this panel last read or wrote it (`brandSeen`, through `brandMark`). A Theme write from the panel stops when the file holds another one, and the panel offers "Load the file's brand" or "Replace it". An agent's `apply-theme` is refused while the panel has unsaved edits, with the refusal `set-override` already used. Once written, its brand is sent to the panel.

**Why the file's brand and not the one on screen.** An imported brand is unlike the file's and must still apply. Only the file moving under the panel is a reason to stop. The check runs before anything else and again after the version is saved, because that save can take seconds. A file with no brand, or already holding the brand being written, stops nothing.

**Replace covers one brand.** It allows the brand the last refusal was about. If the file moves again before the click, the panel asks again.

**"Unsaved" is the panel's word.** `due-request` carries `unsaved`, which is Reset's own rule (`canReset`). Comparing the panel with the file would read a teammate's change, or a brand migrated at load, as the designer's edits, and lock the agent out.

**An edit made in the last quarter second.** The recount waits 250 ms, so the main thread may not have heard of an edit when an agent's brand lands. The panel then holds the file's brand and offers it in the strip, as a late boot read is held (#3697 R9).

**Trap for tests.** A `due-request` with no `unsaved` counts as unsaved edits, so a suite that drives an agent's `apply-theme` after one says `unsaved: false`.

**Not covered.** Two windows writing at the same moment is #5966's.
