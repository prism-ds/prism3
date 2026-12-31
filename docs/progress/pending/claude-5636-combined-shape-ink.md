## (2026-12-31) — An icon drawn as a combined shape takes the color of the part it sits in (#5636)

**What changed.** Update, a fresh build and the paste script color a combined shape (`BOOLEAN_OPERATION`) inside an icon as they color a vector (owner decision Q5636.1 A). Search field no longer reports 84 bindings it couldn't make, and its disabled icon looks disabled. A color set by hand on that shape inside a variant is read as a hand edit and kept.

**Why / what a diff cannot show.** The writer was one condition; the reading was the work. Prism3 didn't read a combined shape's color as an icon's, so coloring one without that would have written over a color somebody set there on an older file. `icon-shapes.ts` is now what the writer, the hand-edit reading and the drawn-wrong check all ask.

**Two traps.** A combined shape counts as an edit only where it differs from its component's: older versions left it in its component's color beside vectors in the part's, which would read as an edit nobody made. And its fill is no longer also read as a layer's own, or an icon recolored after the build would read as an edit on every variant.

**Revision 135 names the 35 sets that show an icon**, though nothing moves in a file whose icons are vectors. The shim's files hold only vectors, so the reach gate measures no change; `executor-reach.ts` says to name what an author knows it can't see.

**Not covered.** An icon drawn as plain shapes in a frame (an ellipse, a rectangle), and a provider logo's black tint, which still colors vectors only.
