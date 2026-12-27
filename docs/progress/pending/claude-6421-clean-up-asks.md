## (2026-12-24) — Clean up starts with anything that may be yours unticked, and says why (#6140, #6415, #6421)

**What changed.** PR 5 of "Your work in a file Prism3 updates" (#5484, Q-HE7 A). Every stale style, variable and mode starts unticked, as does a style-guide table somebody changed, each marked Edited, Published or Not checked. What still starts ticked is what Prism3 can check: labels, panels and specs it drew, untouched tables, empty pages. The table removal saves a version first.

**Why / what a diff cannot show.**
- **The plugin's main thread holds the rule, not only the checkboxes.** An agent's confirm sends no choices, and used to delete everything listed. Now an item with a reason stays unless its row was ticked (`also`), whoever confirms. The reasons are read again for the delete.
- **Nothing records a style's, a variable's or a mode's values yet, so each reads Not checked at best.** A variable's name proves nothing: a careful designer names a new token like its neighbors (#6415). A mode's recorded id proves nothing either: it survives a rename, so the first version of this let an agent delete a renamed mode with every value in it (review of #6479). Once Theme records what it writes (#678), Prism3's own can start ticked again.
- **The reasons are part of the check's hash.** Something published between the check and Remove is refused, not removed.
- **The tables listed while style guides are on are the edited ones.** A run removes the untouched ones by itself, so what's left was changed, moved or copied. They used to start ticked.
- **An agent's answer never contradicts its check.** When everything listed was kept, the result says only that, with each item's kind, not that the file held nothing stale (second review of #6479).
- **#6421 was narrower than filed.** Styles, variables, usage panels and specs already saved a version. Only the panel's table removal didn't.
- **A copy is told by its description,** and only from a style that is surely the original: one the brand writes, or a text style whose words are its own name. The mark can't tell, as a copy may carry it.
- **Left out.** #6176 is #6438's. A table with only a note on it isn't listed at all once #6316 lands.
