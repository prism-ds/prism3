## (2027-01-01) — A mode's own radius reaches the control corner in Figma (#6768)

**What changed.** `control` has a mode for each mode of `radius`, as well as each with its own density. So a checkbox in a Dark with square corners is square in
Figma, as it is in code. An added brand's corner goes through its `brand` twin, and wireframe's is 0.

**What a diff cannot show.** The first build gave `control` a mode only where its corner differed, to spare a designer one that changes nothing: the corner is clamped to
the box, so a radius from 0.5 to 1.25 leaves it at 2px. Review found the cost. Theme never writes a mode its plan leaves out, so Dark going from radius 0 to 1.25 left the
checkboxes square beside corners that moved. `size` is never touched, since a radius moves no height. No example brand has such a mode, so no committed file moves.
