## (2026-12-24) — Reset keeps an Undo, and the gradients kept while their switch is off (#5936, #6183)

### Reset to last save always offers its Undo when it changes the brand (#5936)

**What changed.** In the plugin, applying a theme, editing it back to the values the file opened with and pressing Reset brought the applied theme back with no Undo. It now offers Undo reset.

**What a diff cannot show.** Reset is on when the brand differs from the last apply, but the Undo was kept only when it differed from the brand that was loaded. `resetToSaved` already checks that the reset changes something, so that check now decides. The Start suite had waited for this Undo and gone on without it; it now asserts it, and reads Reset as gone, not off, since Undo stands in its place.

### Gradients kept while the switch is off follow a Reset and a removed color (#6183)

**What changed.** Two narrow cases gave a gradient the wrong color when Gradients was turned back on. Renaming a color, pressing Reset and renaming it again gave primary; the gradient now follows the last name. Removing a color and adding one that took its name gave the new color; the stop now stays on primary, as the question before the removal says.

**What a diff cannot show.** The kept list is settled where the change happens, in `moveKept` (a rename or a removal) and `resetToSaved`, so `setGradientsOn` no longer needs a second name. The first version kept only one earlier name, and the review found three orders where that lost the right one: rename, Update file, remove, Reset; rename, Reset, remove, Reset; and, with no saved brand, a Reset after another color took the old name, then Undo. So each rename and removal now adds the list as it was to a short history, and a Reset takes the newest name in it, other than primary, that the brand put back holds. The third had another cause: with no saved brand a Reset reused the provenance object, and wrote over the list its own Undo goes back to. It now makes a new one, which carries the modes' names in the file (#5828) as the old one did.

**Still wrong, as on `main`** (#6532): two colors that swap names before a Reset, and a color removed, replaced by one of the same name and saved, then Reset. Both need the kept stops to follow the color, not its name.
