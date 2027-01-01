## (2026-12-31) — Three choices on Color are picture tiles (#5484, Q-CT1 A)

Scrim strength, Hover fill and the gray buttons' emphasis were rows of names. Each option is now a tile:
a small picture of what it does, over the same name.

- **The control is the same `choice`**, with an optional picture per option, so its keyboard behavior,
  hooks and selected style are unchanged.
- **The pictures are drawn from Light's colors.** A button's label is a bar, so an option's text stays
  its name alone (a word in the picture read as "ButtonSolid", and `test:chrome` said so).
- **The scrim's two alphas are typed in Studio**, matching the engine's `SCRIM_STEPS`, which the engine
  does not export.
- **The two palette choices** (Dark sections, Main button) are still selects: they are their own change.
- **After review:** the pictures are the brand in view's, drawn from its Light, as the mode line's button finds
  it; they read the main brand's Light before. Brand B shares the main brand's grays, so its case tells the two
  apart by the hovered solid fill. A tile has the same room under its name as above its picture, and a
  read-only choice's picture dims as its name does. The heights at 380 are unchanged.
