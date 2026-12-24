## (2026-12-24) — Reset keeps an Undo, and the gradients kept while their switch is off (#5936, #6183)

### Reset to last save always offers its Undo when it changes the brand (#5936)

**What changed.** In the plugin, applying a theme, editing it back to the values the file opened with and pressing Reset brought the applied theme back with no Undo. It now offers Undo reset.

**What a diff cannot show.** Reset is on when the brand differs from the last apply, but the Undo was kept only when it differed from the brand that was loaded. `resetToSaved` already checks that the reset changes something, so that check now decides. The Start suite had waited for this Undo and gone on without it; it now asserts it, and reads Reset as gone, not off, since Undo stands in its place.

### Gradients kept while the switch is off follow a Reset and a removed color (#6183)

**What changed.** Two narrow cases gave a gradient the wrong color when Gradients was turned back on. Renaming a color, pressing Reset and renaming it again gave primary; the gradient now follows the last name. Removing a color and adding one that took its name gave the new color; the stop now stays on primary, as the question before the removal says.

**What a diff cannot show.** The kept list is settled where the change happens, in `resetToSaved` and `removeBrandColor`. `setGradientsOn` keeps its second name, which the review of #6127 would have dropped: on the web, Undo reset returns to the same provenance, and the names from before the reset are what it needs. A color removed and then put back by a Reset still returns to its gradient, as before.
