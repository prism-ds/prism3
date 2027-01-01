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
