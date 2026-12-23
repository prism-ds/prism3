## (2026-12-23) — You choose what a scan reads: the selection, this page or the whole file (#5563)

**What changed.** Start's "From this Figma file" is a control now: Selection, This page or Whole file, the page's frames (picking one selects it on the canvas), a Scan button that repeats the choice, and Stop while it reads. It follows the selection. Remap's page will use the same control. The pauses and the stop themselves came with the scan (#6068); this is their screen, plus `current-page` as a scope, so This page is read whole while something on it is selected.

**No layer count before a scan.** The drawing shows "1 frame · 212 layers" beside Selection. Counting means walking the frame, and the same page says nothing is read until Scan is pressed, so the control names the frame and stops there. The host reads names, types and sizes of top-level and selected layers only, and the test host throws if a frame's contents are touched.

**It repaints itself, in place.** The selection moves while somebody is typing. A redraw of Start would drop a half-typed color, and a redraw per progress reading would replace Stop between press and release, so both change words in place. A redraw of Start for its own reasons keeps the same control node.

**A stopped scan is not offered as a file.** The facts report has no field that says it is part of a scan, and a saved one would read as whole. Stopped before the first layer, Start goes back to where it was.

**Left out on purpose.** A frame renamed with the selection unmoved shows its old name until the next move: following renames needs every page loaded, or a listener per page.

**A stopped scan counts the pages it read.** The report's page count is the scope's, which was the same thing until a scan could be stopped from the panel. The review of a file stopped on page 2 of 6 said six pages were scanned. The panel's scan now writes the number it read, on a stopped scan only, so a whole one is the same bytes.

**Start's question stays whole at the window's foot.** The scope control makes Start taller, so at 380 px wide a question opened under an example (#6195) landed on the window's edge. Focus scrolls only Cancel into view, which cut the card off below it; the card itself is now scrolled in, with room to spare. The two PRs were each green alone, and the merge queue caught it.
