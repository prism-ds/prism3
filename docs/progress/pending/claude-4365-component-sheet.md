## (2026-12-23) — One sheet for any component you select (#4365, PR 3 of 3)

**What it does.** In Docs › Specs, "Draw sheet for selection" draws one frame for the component selected in Figma, whoever made it: its status, its properties, and its spec. It takes the component itself, a layer in it, or a copy of it from a library.

**How it runs.** The main thread reads the component and posts what it read. The panel plans the sheet (`component-sheet-plan.ts`) and posts the plan back. The main thread draws it (`component-sheet.ts`) and adds only the hex under each swatch. Every word is in the plan.

**The look is #4488's approved Specs sheet:** 2200 px wide, a narrow column of notes, sizes and states as columns, drawn from the shared Docs parts. The measurements are today's redlines (`drawRedlines`, `spec-panel.ts`).

**It never depends on its place.** The sheet is drawn clear of whatever is on the open page, in whichever file, and keeps the component by key and id. Drawing again replaces a sheet nobody edited, where it stands now. One somebody edited is kept and named.

**Nothing is left out silently.** What a file can't say, what couldn't be read, what a read leaves out, and any row past the limit are each on the sheet in words. The rows a sheet uses to say so are never the ones cut to make room.

**DRAFTS for the owner:** every word on the sheet and in the panel. "Needs an author" is Q4365.4's recommendation (A). Nothing here needed Q4365.5.

**Traps.**
- The release build refuses `node:` anywhere in `main.js`, and minifying turns a property called `node` into it. `targetOf` returns `target` for that reason.
- Figma puts each new layer on the open page until it is moved, so every layer the drawing makes is listed and taken back if a draw fails (#5821).
- `RedlineMark` moved to `component-sheet-model.ts`: a type import from `spec-panel.ts` in `messages.ts` pulled that whole file into the studio's stricter typecheck.
- Two missing values that never meet are one rule. Without it, Button's 288 missing combinations were a wall of rows.

**Not measured in Figma:** drawing time, and where the measurements land. `tools/docs-sheets/component-sheet.ts` lays the sheet out in a browser, for pictures.
