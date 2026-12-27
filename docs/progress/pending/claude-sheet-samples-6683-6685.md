## (2026-12-27) — A style guide's samples show their own size, weight and mode (#6683, #6685)

**What changed.** A font sample lets go of the part's text style first, and takes its row's own property last. It is then read
back, and one at another size, weight or font is a miss by name. A mark is pinned to its own mode, on the layer itself, before
it is painted: the color rows, Modes, the palette strips, and the shapes and captions on a dark stage. A value with nothing
under it hides the empty line that lifted it off the row's middle. A usage panel's examples take their mode before their
component. A section an earlier build drew is due once.

**Why / what a diff cannot show.** #6683's cause is read off the file the first real build left. Setting a plain line height made
Figma drop the sample's text style and write that style's bindings back, over the size bound a moment before. The weight samples
are the other half: the style's font style stayed bound, and it holds the face. `docs-shim.ts` now does both, and `main`'s order
fails on it as Figma did.

**#6685 is confirmed as a stale window, and this fix for it is not.** The file showed the right colors once it was closed and
opened again. The issue's guess at why, a pin made after the paint, is true of the palette strips and the dark stages, but
not of the rows it was seen on: their swatches were pinned in the component before any row was made. What was left is that a mark
had no mode of its own, only its parent's. The swatch behind it, which does hold its own pin, looked right. So each mark now
holds one. If a new build still shows a dark mark on a dark swatch before the file is reopened, a pin of its own is not enough, and the
marks have to be painted again once their rows are showing.

**The pins are on the rows, not in the component,** though that costs a color row two more writes and a Modes row one for each
swatch and collection. A section's print reads every pin inside its rows. Pins added to the component would reach the old
rows too, and every section not yet redrawn would then read as edited by hand and be left with its old samples.

**How an old file is told apart.** A section's `prism3-style-guide-look` record reads `2` once its rows are drawn. One that reads
`sheet` is due if its print still matches, so one changed by hand is not. A note or a link on a row doesn't count as a change,
since a redraw carries it over. Raise `SECTION_LOOK` when samples change and row values don't.

**Closed partway through that redraw,** a section keeps its old rows and gains hidden half-drawn ones, which moved its print, so it
read as changed by hand and was never offered again. `behindSections` alone reads the print without them. Clean up and the list of
edited tables still count them, since those two decide what may be removed or is called changed. The next run also takes out every
half-drawn block: it took them out of the list it was going through, which in `docs-shim.ts` skipped every other one.
