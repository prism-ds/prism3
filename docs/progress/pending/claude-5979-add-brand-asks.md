## (2026-12-23) — Replacing the open brand always asks, and always leaves Undo load (#5979)

**What changed.** On "Add a brand to this file", a color, a blank and an example replaced the open brand with no question and no Undo load when it had no unsaved edits, and the next Update file would have written the new brand over the file's. They ask first now, and Undo load follows. The same rule covers plain Start, **New project…** and a confirmed scan: a brand that is the file's own, an import or a scan is somebody's work without an edit in it.

**The rule.** `replaceAsks` (`provenance.ts`) decides both the question and whether Undo load is kept, so the two can't disagree. `needsOverwriteConfirm` keeps its meaning, unsaved edits, for the browser's leave prompt and Reset. An untouched example or fresh start is still replaced silently, which keeps the question worth reading (#721), except on the add page, whose title promises the opposite.

**What a diff cannot show.**
- The owner decided on 2026-12-20 (Q5345.10) that a color and an example open a new project here, so this doesn't change what they do. Whether a color should add a brand instead is asked on #5979.
- "Use these", on a confirmed scan, replaced an edited brand with no question at all. It goes through the same guard now.
- A silent load over an untouched blank used to drop a standing Undo load. It keeps it, so looking at a second example doesn't lose the first brand.
- `test-start-screen.mjs` held "New project… with no edits loads at once" over the file's own brand. That arm was the defect written down; it now asserts the question and the way back.
- Undo load keeps the reason the writes were off beside the brand (`undoFailure`). A file brand that did not open can now be replaced and undone, and without that reason Update file came back on holding the demo's theme.
- With an untouched blank or example open, the offer that stands belongs to the brand before it (`standingUndo`). The question names that brand, so two replacements in a row on the add page still go back to an import.
- Two limits stay, filed as #6141: the file's own brand arriving late offers no Undo load (#1037's rule), and a web reload ends the offer.
