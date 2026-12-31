## (2026-12-31) — An update keeps captions and backdrops somebody copied or changed (#7009)

**What changed.** A redraw of a set's canvas labels removed every instance carrying the set's hidden tag, on any page. It
now removes only the ones that still read as the draw left them: the same word, place and size, not restyled, detached or
switched to another variant (`drawnPieces`). The rest stay, and the run says how many it kept.

**Why / what a diff cannot show.** Figma keeps the tag on a copy, and no draw recorded what it wrote, so files drawn before
today can only be judged by working the draw out again. That has to be read in the update's check: the write moves the grid
the labels were drawn around, and read after it, 32 of Button's 34 looked changed. A changed piece still in its place
holds it, so nothing is drawn on top. **The trap:** a label somebody only made wider can't be told from one its own words
made wider. "Fixed width" isn't used as the sign, because Figma's `resize` may set it on the draw's own labels, which would
have kept every caption and doubled it. A set whose variants somebody moved by hand keeps its old labels beside the new ones.
