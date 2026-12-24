## (2026-12-23) — One sheet for any component you select (#4365, PR 3 of 3)

**What it does.** In Docs › Specs, "Draw sheet for selection" draws one frame for the component selected in Figma, whoever made it: its status, its properties, and its spec. It takes the component itself, a layer in it, or a copy of it from a library.

**How it runs.** The main thread reads the component, puts what it read in order, and posts it with the definition's spec for the file's brand. The panel compares, plans the sheet (`component-sheet-plan.ts`) and posts the plan back. The main thread draws it (`component-sheet.ts`) and adds only the hex under each swatch. Every word is in the plan.

**The look is #4488's approved Specs sheet:** 2200 px wide, a narrow column of notes, sizes and states as columns, drawn from the shared Docs parts. The measurements are today's redlines (`drawRedlines`, `spec-panel.ts`).

**It never depends on its place.** The sheet is drawn clear of whatever is on the open page, in whichever file, and keeps the component by key and id. Drawing again replaces a sheet nobody edited, where it stands now. One somebody edited is kept and named.

**Nothing is left out silently.** What a file can't say, what couldn't be read, what a read leaves out, and any row past the limit are each on the sheet in words. The rows a sheet uses to say so are never the ones cut to make room.

**What people write (owner decisions Q4365.4 A and Q4365.5 A).** A section nobody has written shows its heading, marked "Needs an author", with a frame to write in. The frame is marked in its plugin data, and the sheet's print leaves it out, so writing there is no edit of the sheet. A redraw moves each written frame to the new sheet as it is, and only then removes the old one.
- A switch in Docs › Specs leaves the unwritten sections off. It's on (shown) by default and kept in the file's Docs settings (`sheetLeaveOut`). Turned off, the sheet says in one line how many it left out.
- A section somebody has written stays with the switch off. The main thread looks for writing before the panel plans.
- A written frame the plan has no place for keeps its whole sheet, so writing done while a sheet is being drawn is safe.
- From a sheet that stays because it was edited elsewhere, the writing is copied once.

**DRAFTS for the owner:** every word on the sheet and in the panel, but "Needs an author" and the five statuses.

**Traps.**
- The panel's bundle had room for the comparison and the plan and not for the reading (`size-budget.json`), so `specOfFacts` runs in the main thread: about a quarter of a second for Button in Node. The panel has 2,021 B left.
- The release build refuses `node:` anywhere in `main.js`, and minifying turns a property called `node` into it. `targetOf` returns `target` for that reason.
- Figma puts each new layer on the open page until it is moved, so every layer the drawing makes is listed and taken back if a draw fails (#5821).
- `RedlineMark` moved to `component-sheet-model.ts`: a type import from `spec-panel.ts` in `messages.ts` pulled that whole file into the studio's stricter typecheck.
- Two missing values that never meet are one rule. Without it, Button's 288 missing combinations were a wall of rows.

**Not measured in Figma:** drawing time, and where the measurements land. `tools/docs-sheets/component-sheet.ts` lays the sheet out in a browser, for pictures.
