## (2026-12-22) — A saved brand with an old icon name loads, migrated, with a note (#5729)

**What changed.** #5669 removed the 23 old icon names, so a brand already saved with one was refused when it opened. By owner decision A of 2026-12-22 on #5669, such a brand is now migrated at load, as #4206 does for older inputs, and the strip names what moved. New input that uses an old name is still refused, by the same words as before.

**One function, one table.** `migrateIconNames` (`packages/engine/icon-map.ts`) reads `REMOVED_ICON_NAMES`, beside the refusal that reads it too. Nothing in the engine calls it. Studio calls it in `migrateStoredInput`, which covers the file's brand, the web's saved brand and its baseline, a held late restore, and Reset. Undo keeps the brand in memory, which is already migrated. The motion page's Compare reads the last good input, so it holds no copy of its own.

**The plugin's main thread needed its own step.** It builds components, plans Clean up and draws the style guide from the stored brand, not from the panel's. `restoreInput` now returns the migrated brand, in memory. Two readers take the stored one, `storedInput`: what goes to the panel, or the panel would have nothing to say, and `holdsInput`, or Update file would read the file as up to date and never save the new names.

**Opening writes nothing.** In a file, Update file saves the change, as #4206. The web saves a #5068 migration back at boot, and that is unchanged, but a brand whose icon names moved is left as stored until the next edit, so its note returns on each reload until then. The web line has one more sentence for that.

**Conflicts.** What the brand set for the new name stands, as a map entry or as art, and the note names the setting left out. Two old names can share one successor (`eye` and `eye-filled` are both `show`): the first in the table stands, and the table lists the names that kept their drawing before the retired ones.

**Trap.** `map: { show: eye }` with the brand's own `eye` art would become an icon mapped to itself, which the engine refuses. It becomes that art under `show`. A brand's own icon saved under a new name before that name existed (`map: { eye: show }`) resolves the same way.

All new wording is DRAFT.
