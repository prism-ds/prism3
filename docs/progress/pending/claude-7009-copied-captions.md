## (2026-12-31) — An update keeps captions and backdrops somebody copied or changed (#7009)

**What changed.** A redraw of a set's canvas labels, backdrop and scrims removed every instance carrying the set's hidden tag,
on any page. Each draw now records in the tag what it wrote on that piece: its own node id, words, size, place against the
set and properties (`Drawn`). A redraw removes only the pieces that still match their record (`drawnPieces`). The rest stay,
and the run says how many it kept.

**Why / what a diff cannot show.** Figma keeps the tag on a copy, but a copy has a new node id, which is why the id is in the
record. The first two rounds had no record and worked the old draw out from the variants, and each missed a kind of size
change that a theme makes: all variants by one amount, then Dialog's by a different amount for each footer. That reading
(`earlierPieces`) is now only for a set last drawn before this, and is used once per set, since the draw after it records.

**The traps.** Most of a set's pieces agreeing proves nothing: dragging the row labels moves 35 of Button's 42. Each piece is
judged by itself, at its place against the set or where the set stood when it left the piece there, which is why the record
holds where the set stood too. Prism3 moves sets itself (seating, re-spacing, the right-to-left block, a set changing pages),
so each of those goes through `moveOwn`, which shifts the record with the piece. A new place that moves a set and its pieces
has to as well, or the pieces double once somebody moves the set with one of them. A change to a template reaches every piece,
so a name or property that differs from the record counts only where it differs from today's template too. A field Figma lists
as overridden is a person's or the draw's by two lists that cover every field Figma documents; the "most pieces list it" rule
is left only for a field Figma adds later. The earlier reading has to run in the update's check: the write moves the grid the
pieces were drawn around. There, a place gives only the size of the widest or tallest variant, so a scrim is matched by its
corner, which growing doesn't move. A label's width isn't held to its record while it hugs its words, so a restyled `_Label`
doesn't read as everybody's hand edit.
