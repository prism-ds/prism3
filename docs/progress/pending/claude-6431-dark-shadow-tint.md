## (2027-01-01) — Shadow tint is off in an added brand's dark, which is always black (#6431)

**What changed.** With an added brand's dark showing, both Shadow tint sliders are off and a line says why. They changed the brand's light and nothing on the page. The amount
reads 0, which is what ships.

**What a diff cannot show.** An added brand's light and dark must hold the same settings (#5734), and the engine gives their one tint to light alone, so no write from the
dark could show there. The file's own Dark sets its own tint, and so does a dark mode added to the file with no brand on it, so neither is held.
