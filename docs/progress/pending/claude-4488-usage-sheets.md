## (2026-12-28) — The two usage sheets, planned and drawn, with nothing drawing them yet (#4488, PR 6 part 1)

A component's usage as Overview and Guidance: `usage-plan.ts` says what is on each, `usage-sheet.ts` draws them from the shared Docs parts. No command calls it, so a file sees nothing and `main.js` doesn't carry it. Part 2 switches Update file over and removes the panel.

- **One frame holds both sheets,** with no fill. It will carry the tag the panel has, so the census, Clean up, the hand-edit check and the moves keep asking one layer.
- **Examples are placed, not swapped in.** The panel swapped a variant into its block, which is where #4900 came from. It is also why the sheets take a third fewer layers: a block brought every row it hid.
- **The numbered markers moved to `part-markers.ts`,** as they were, so the panel and the sheets draw one number in one look. `PANEL_FORMAT` is unchanged, and no drawn panel reads as due.
- **Trap: `drawMarkers` grows the padding of whatever is passed as the stage.** On a sheet that is a frame around each example and not the stage, or a caption would sit in the gutter.
- **`plan-set.ts` is a fixture.** It writes the engine's plans as layers, nested components included. It is no check of the executor.
- **Every word and chip of the panel is compared, for all 77 components.** The first test passed over the chips, and three rows' States and twelve components' values were on neither sheet. A property the set doesn't carry now has a row that says so, and each row says when it is chosen.
- **An added brand's hidden colors are not the roles (#6523).** `panelModes` and both drawings' backgrounds read past them, which today's panel didn't.
