## (2026-12-24) — A style guide table is replaced only once the new one is whole (#5940)

**What was wrong.** A redraw removed the old table and then drew the new one, cell by cell. A write Figma refused, or the plugin closing, left the guide with its header and part of a table. The cell being made was left loose on the open page.

**The order now.** The new rows are drawn under the old ones, in a frame marked `filling`. Once they are whole the frame becomes the table and the old one goes. The header's words change after that, so a refused redraw leaves the guide exactly as it was. `takeBack` removes what the refused table made. Rows left by a closed run go at the next redraw. #6188's sheets use the same mark and the same order.

**What a person typed is kept, whichever rows it's in.** The Name column's cells are the one text in a table a redraw keeps. Drawing takes seconds, and both sets of rows are on the page meanwhile, so a title can be typed in either. The old rows are read again just before the swap. The unfinished rows record the titles they were given, so a title that differs is somebody's.

**A first draw keeps its frame.** If its rows are refused, the header and frame stay, without rows, so the next run draws in the same place. Removing them would put the guide at the end of its row next time.

**Traps.** Unfinished rows aren't hidden while they're drawn, as #6188's are: a spacing sample's width is read back from the layout, and whether Figma lays out a hidden frame isn't checked. So a table is briefly twice as tall. And `test-style-guide.ts` keeps new frames off the page, so it can't see a loose layer. The new suite uses `docs-shim.ts`, which puts them where Figma does.
