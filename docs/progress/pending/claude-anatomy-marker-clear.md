## (2026-12-29) — The Anatomy's numbers keep off words and controls, and point at their part (#6847)

Seen in Figma: Dialog's leaders ran through its body text and Cancel button, and Text field's Label pointed at the space beside the word. `routeMarks` in `apps/plugin/src/part-markers.ts` now places each number from what the example draws.

- **What was wrong.** A part's leader always came from above or below, at the middle of its box, and the placing knew only the listed parts. Nested text, buttons and other markers were never asked about. A text that fills its row has a box wider than its words, so its middle is often empty.
- **What decides now.** Every text's words (`absoluteRenderBounds`) and every layer with a color is in the way, except what holds the part or lies behind it. A leader takes the nearest clear place along the part's edge, from any of four sides. A divider may be crossed where the way round is longer. The smallest parts choose first.
- **A leader turns once where no straight way in exists:** the value between a stepper's two buttons, the middle label under a slider. 3 of the 335 numbers.
- **The example's frame grows by what the markers take,** and not by a sum of rows. On an example lower than a disc, one at its side used to hang over the caption.
- **Trap: the suite before this passed because its host lays nothing out,** and the old panel's suite asked only about listed parts. `sheet-layout.ts` gives the in-memory file a layout, and `test-anatomy-markers.ts` reads what is in the way from the drawing.
- **The old placing is a fixture now** (`older-part-markers.ts`), for the tests that put a real panel on a page. The checks in `test-doc-panel.ts` that held only that placing are gone, so its floor goes from 253 to 245.
- **`USAGE_FORMAT` is 2,** so every drawn sheet is due once. An edited one goes to Earlier docs, as before.
- **`EXECUTOR_REVISION` is 116,** because the executor reads `doc-panel.ts` and `part-markers.ts`. `executor-reach.json` names no component for it: none is drawn differently.
- **#5047's case moved** from `test-doc-panel.ts` to `test-anatomy-markers.ts`, against the new placing.
