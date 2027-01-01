## (2027-01-01) — A mode's own radius reaches the control corner in Figma (#6768)

**What changed.** `control` has a mode for each mode whose control corner differs from the brand's, as well as each with its own density. So a checkbox in a
Dark with square corners is square in Figma, as it is in code. An added brand's corner goes through its `brand` twin, and wireframe's is 0.

**What a diff cannot show.** The mode is added by what the corner resolves to, not by the radius setting: the corner is clamped to the box, so a radius from
0.5 to 1.25 leaves it at 2px, and a mode that changes nothing would be one more for a designer to set. `size` is never touched, since a radius moves no height.
No example brand has such a mode, so no committed file moves.
