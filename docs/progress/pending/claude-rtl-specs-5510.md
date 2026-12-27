## (2026-12-27) — A component's sheet says what changes right to left (#5510, PR 10, tables)

**What it does.** In a file whose brand has Arabic, the sheet Docs › Specs draws has one more section, "Right to left", after "Built from": what moves, what flips, and where typing goes on (owner decisions Q-RC17, Q-RC18 and Q-RC19, all A). 70 of the 77 components have one. The drawings, and the text cursor marked on them, are the next PR.

**Read off the mirror, not off prose.** `rtl-spec.ts` mirrors each member with `mirrorLayout`, which the right-to-left sets are built with, and lists what differs. So the sheet can't say a part moves that a set leaves where it is.

**Only what shows.**
- A row inside a row that reverses too is one row, as the approved drawing had it.
- A box that a child fills looks the same either way, so it has no row.
- A nested part says which side its content starts at, read at the variant it's nested at. Read at its default, Dialog's three footers all "ended at the right", and only one does.

**No other brand's sheet changes.** Every component's plan for a brand without Arabic was compared with `main`'s: 77 of 77 the same to the byte. What a sheet keeps to tell whether it's out of date reads the component alone, so turning Arabic on doesn't make one read as out of date either. The section appears at the next redraw.

**The approved Text field drawing left out one thing.** It gave `dir="auto"` alone for an empty field with the cursor at the right edge. Chromium puts it at the left without `text-align: match-parent`, so every typed field shows both. Three definitions don't say so: #6767.

**All of it runs in the panel,** so `main.js` doesn't grow.

**Trap.** The panel may not read a glyph's outline: most provider marks reach it without theirs (`drop-mark-outlines.mjs`). The mirror flipped glyphs and layout in one function, so CI's `readers/artwork` failed. `rtl-layout.ts` is now the layout half, and `rtl-plan.ts` adds the glyphs.

**The words are approved** (Q-RC22 A), Textarea and Search field follow Text field's typing rule (Q-RC20 A), and the six that only say "Never" keep the section (Q-RC21 A).

**Trap.** The six components that only ever say "Never" (Wallet button, Checkbox control, Radio control, Image, Spinner, Accordion's indicator) are in the 70, because that is the number the owner decided on.
