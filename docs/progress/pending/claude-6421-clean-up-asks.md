## (2026-12-24) — Clean up starts with anything that may be yours unticked, and says why (#6140, #6415, #6176, #6421)

**What changed.** PR 5 of "Your work in a file Prism3 updates" (#5484, Q-HE7 A). A style that was renamed or copied, a published item, a variable, and a style-guide table somebody changed start unticked, marked Edited, Published or Not checked. The table removal saves a version first. "Nothing stale in this file." no longer stands over a list.

**Why / what a diff cannot show.**
- **The plugin's main thread holds the rule, not only the checkboxes.** An agent's confirm sends no choices, and used to delete everything listed. Now an item with a reason stays unless its row was ticked (`also`), whoever confirms. The reasons are read again for the delete.
- **Every variable reads Not checked for now.** Its name was the only proof, and a careful designer names a new token like its neighbors (#6415). Once Theme records what it writes (#678), Prism3's own can start ticked again.
- **The tables listed while style guides are on are the edited ones.** A run removes the untouched ones by itself, so what's left was changed, moved or copied. They used to start ticked.
- **#6421 was narrower than filed.** Styles, variables, usage panels and specs already saved a version. Only the panel's table removal didn't.
- **A copy is told by its description.** Prism3 writes each description once, so two styles sharing one means one is a copy. The mark can't tell: a copy may carry it.
- **Left out.** A style whose values were changed in place still starts ticked, as nothing records them yet (#678). A table with only a note on it isn't listed at all once #6316 lands.
