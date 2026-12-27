## (2026-12-24) — Start in an empty file: the brand color leads, and the other ways are one quiet list (Q-FR2 A, #5484)

**What changed.** Start opens on the brand color, with the page's one filled button and a small preview that follows the color
as it is typed. An example, a design.md, a blank brand and a scan are rows of one list under it, each with an icon. The top bar
names no brand until one is chosen. The web shows the same page, with "Open a scan" where the plugin has the file scan.

**The scan's row changes in place.** The host says at any moment whether there is something to read (`canScan`), and a redraw
would take the color being typed. So `fileWay` hands `paintScan` to the scope control, which repaints the row and nothing else.
A file with more than one page counts as having something, because another page's layers aren't loaded.

**The preview is the brand's light mode in both panel themes** (`brandPreview`), as the owner decided for component previews on
the same day. It costs the engine about 13ms a color, so it is drawn on each valid color and not on a timer.

**"Add a brand to this file" keeps its own order.** A scan and a design.md are what it adds, so the list comes first there, the
paste box is open, and the preview is left out.

**For tests.** Paste and the scan are folded: `openPaste` and `openScan` in `test-hooks.mjs` open them as a person does.
