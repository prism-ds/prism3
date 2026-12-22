## (2026-12-22) — An added brand's own grays and status colors (#4472)

**What changed.** An added brand's grays come into the file when they differ from the file's, and its status colors when its design.md sets them, each as one 20-step palette in `core` that only that brand's modes draw from. Its shadow takes the tint its grays give it. The Studio's pickers read the palettes of the mode shown.

**Why / what a diff cannot show.** The plan in #4472 settled the rule: grays when they differ, status only when set. "Differ" is read off the ramps' hexes, not the inputs, so two spellings of one gray add nothing.

- **Why `brandColors[].ramp`.** An ordinary brand color is pinned at its own lightness; a derived gray and every status are not. Stored as an ordinary color, harbor's gray would have been a different ramp from harbor's own. The mark also lets the engine refuse an ordinary color as a stand-in for the grays, which every contrast floor is measured from.
- **The trap.** `resolveAllModes` built every mode's page from the file's gray ramp. Swapping the roles alone left a brand's text on its own grays and its page on the file's. Arm k1 compares each mode with the brand compiled alone, which is what catches it.
- **Found on the way.** The Studio's pickers read `roleToPalette`, the file's routing, in every mode, so an override in Brand B's modes was written on Prism3's blue. The same one-line lookup fixes that for the primary as for the grays.
- An inverse band that names a palette (`{ palette: primary, step: 800 }`) was copied into the brand's mode unswapped, so it drew the file's color. The grays need the same swap, so one line fixes both.
- A brand added before this keeps the file's grays until its design.md is added again. Nothing in a saved file is rewritten on open.
- **Status colors take no `pins`.** Their ramp comes from hue and chroma alone, so a pin was saved and then dropped. The engine now refuses one by name, and Studio draws no Add a color under such a color. The brand's grays take pins as the file's do.
