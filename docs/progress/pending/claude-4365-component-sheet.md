## (2026-12-23) — One sheet for any component you select (#4365, PR 3 of 3)

**What it does.** In Docs › Specs, "Draw sheet for selection" draws one frame for the component selected in Figma, whoever made it: its status, its properties, and its spec. It takes the component itself, a layer in it, or a copy of it from a library.

**How it runs.** The main thread reads the component and its records, and posts them. The panel works out the status (`component-sheet-read.ts`), plans the sheet (`component-sheet-plan.ts`) and posts the plan back. The main thread draws it (`component-sheet.ts`) and adds only the hex under each swatch. Every word is in the plan.

**The look is #4488's approved Specs sheet:** 2200 px wide, a narrow column of notes, sizes and states as columns, drawn from the shared Docs parts. The measurements are today's redlines (`drawRedlines`, `spec-panel.ts`).

**It never depends on its place.** The sheet is drawn clear of whatever is on the open page, in whichever file, and keeps the component by key and id. Drawing again replaces a sheet nobody edited, where it stands now. One somebody edited is kept and named.

**Nothing is left out silently.** What a file can't say, what couldn't be read, what a read leaves out, and any row past the limit are each on the sheet in words. The rows a sheet uses to say so are never the ones cut to make room.

**What people write (owner decisions Q4365.4 A and Q4365.5 A).** A section nobody has written shows its heading, marked "Needs an author", with a frame to write in. The frame is marked in its plugin data, and the sheet's print leaves it out, so writing there is no edit of the sheet. A redraw moves each written frame to the new sheet as it is, and only then removes the old one.
- A switch in Docs › Specs leaves the unwritten sections off. It's on (shown) by default and kept in the file's Docs settings (`sheetLeaveOut`). Turned off, the sheet says in one line how many it left out.
- A section somebody has written stays with the switch off. The main thread looks for writing before the panel plans.
- A written frame the plan has no place for keeps its whole sheet.
- From a sheet that stays because it was edited elsewhere, the writing is copied once.

**While a sheet is still being drawn (the review of #6311).** A draw hands the thread back, so somebody can type into a sheet that isn't finished.
- A frame to write in is marked and printed as soon as it's made. Printed at the end, words typed meanwhile were recorded as Prism3's own, and the next draw deleted them.
- When an earlier sheet's writing arrives for a frame somebody has just written in, both stay.
- Each finished piece is printed too, and read again before the measurements go on. If anything was added, reworded or taken out, the sheet gets no print, so the next draw keeps it as an edited one.
- **Tried in Figma at `c45e7502`, and taken apart there.** Deleting the new sheet while it drew ended the run with Figma's own error. Now nothing is put in a sheet, a section or a row that somebody has deleted or taken out (`put`). The sheet deleted ends the run in plain words, and the earlier sheet and whatever was taken out are as they were. A row or a section gone ends only what was going in it: the rest is drawn, but the result says the sheet isn't finished, never that a sheet was drawn, and no earlier sheet makes way for it.
- **It's drawn clear of everything from its first layer,** and named "(unfinished)" until it ends. It was built at 0,0, on top of the component. At the end it takes the place of the sheet it replaced.
- **An unfinished sheet left behind** (the plugin closed, or a deleted one brought back with Undo) is known as one, and each piece keeps its own print. The next draw replaces it if it holds only what was drawn, and keeps it whole if it holds anything of somebody's.
- The earlier sheets are read first, then the writing moves and they go in one step, so nobody can delete the new sheet between the two.
- `docs-shim.ts` has `wait`: a hook at every call Figma answers later. The tests delete or move the sheet, a section and a row at each one, and close the plugin at each one.
- A draw that fails takes its layers back, unless somebody has already changed the sheet. Then the sheet stays and the failure says so.
- A sheet somebody moves while it's drawn stays where they put it, and a failure after that leaves it there.
- **Anything somebody takes out of an unfinished sheet is theirs.** The clean-up used to remove every layer the draw had made that wasn't in the sheet, which also took a frame somebody had written in and dragged out. Each layer is now noted when it's put in the sheet. One that was put in and is no longer there stays, wherever it went, whether the draw failed or the sheet was deleted. Going by finished pieces alone would still have lost an unfinished row, or one cell of a row.
- The same rule holds for an empty frame dragged out before older writing arrives, an earlier sheet taken to another page, and an earlier sheet whose replacement was deleted at the last moment.
- **Two untouched sheets for one component are both replaced, and the result says two.** That sentence is a DRAFT.
- The extra prints add about 0.15 s to Button's 2,330 layers on the test stand-in.

**DRAFTS for the owner:** every word on the sheet and in the panel, but "Needs an author" and the five statuses.

**A raw color at 0% has no row.** Button's stroke read `#000000 0% · raw` on a set built before #5637. It holds the border's space and draws nothing, and the owner already had the consistency audit skip it (#5434 B). The sheet does the same, and lists it among what it leaves out. A color bound to a variable keeps its row, at 0% too.

**Traps.**
- A plugin closed in the middle of writing one text can leave that one empty text layer on the page.
- `main.js` is the file with little room (`size-budget.json`), so everything that needs no Figma runs in the panel. #6291 freed 1105 KB there first.
- The release build refuses `node:` anywhere in `main.js`, and minifying turns a property called `node` into it. `targetOf` returns `target` for that reason.
- Figma puts each new layer on the open page until it is moved, so every layer the drawing makes is listed and taken back if a draw fails (#5821).
- `RedlineMark` moved to `component-sheet-model.ts`: a type import from `spec-panel.ts` in `messages.ts` pulled that whole file into the studio's stricter typecheck.
- Two missing values that never meet are one rule. Without it, Button's 288 missing combinations were a wall of rows.

**On the one Docs page (#4882, PR 4).** Docs has one button for the file, Update file, and Draw specs is gone, with the state and the result line the sheet shared. The sheet keeps its button on the Specs row, since Update file draws what the file keeps and can't draw a selection.
- It has its own `sheetState` and result line. Read from `specsState`, Update file's specs would show there as the sheet's result, and its button would read "Drawing the sheet".
- `specsState` still moves with it, so History's Specs row, the rail and what holds other component writes are as they were.
- The two buttons hold each other. A sheet counts as a person's own write (`ownWriteView`), which turns the foot's button off, and any run turns Draw sheet off (`sheetHeld`). The draw asks again when it's pressed, so a stale paint can't start one.
- "Run again" on a sheet's result in History draws the sheet. It would have drawn Update file's specs.

**Not measured in Figma:** drawing time, and where the measurements land. `tools/docs-sheets/component-sheet.ts` lays the sheet out in a browser, for pictures.
