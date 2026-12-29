## (2026-12-29) — Words typed on a Docs row keep the sheet they're on (#6881)

**What changed.** A Docs sheet's print now reads what each part's copy shows and its component doesn't: its properties, its texts and what is hidden (`apps/plugin/src/shown-words.ts`). Usage sheets, specs and "About this library" use it, and so does everything that asks whether one was edited: the redraw, Clean up, Docs' list, the size and List item checks, and the removal of sheets whose set is gone. The stand-in (`docs-shim.ts`) lists `height, width` for a copy whose words are set, as Figma did.

**Why / what a diff cannot show.** The print read a copy only through `InstanceNode.overrides`. On a real `_Docs-row` that list was `height, width` before a row was reworded and after, both left out of the print, so the sheet matched and was removed. The stand-in listed `componentProperties` and `characters`, from the typings, so the suite that made this very edit passed. Style guides and the cover didn't have the hole: a section's print reads each row's `componentProperties` itself, and the cover's reads every text.

**A sheet the build before drew.** Its print matches whether or not somebody typed, so a match proves nothing about its words. Usage and specs: it is replaced only where its copies show exactly what the new sheet's do. About: where its words are the ones its own record gives (engine, contract, date). Otherwise nobody can tell, so it is kept, named "(kept)", and the run says why. Expect that once for a sheet whose definition's words changed since it was drawn, and for a panel in the look before the sheets, whose blocks' switches Figma may not list. Nothing records such a sheet again as Prism3's.

**The trap.** A copy's component is the one thing Figma answers later. Asking inside a print opened a gap between reading a sheet and removing it, and while a sheet was drawn. So whoever reads twice, or reads and then writes, asks first (`mainsOf`) and hands the answer on.

**Not in it.** An example on a sheet is still the documented set's, words included. The "(kept)" name, the run's sentences and Clean up's notes are DRAFT for the owner.
