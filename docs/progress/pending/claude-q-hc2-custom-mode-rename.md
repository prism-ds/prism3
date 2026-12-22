## (2026-12-22) — A saved custom mode on a generated high-contrast name is renamed as the file opens (#4472, Q-HC2 A)

**What changed.** A file saved before #5779 with a custom mode named like `brand-b-hc-light` opened with its brand refused. Now the mode becomes `brand-b-hc-light-2` at load, with its settings, and a note in Studio and the plugin says so. Update file renames the Figma mode and its shadow styles in place. Studio no longer takes such a name with high contrast off either.

**Why / what a diff cannot show.** Opening a file writes nothing, so between opening and the next Theme write the brand holds the new name and Figma the old one. Everything on the plugin's main thread that matches a mode by name had to know that: without it Clean up would offer the person's own mode as stale, the read at open would report it missing, and the style guide would score it by Brand B's high contrast, which has the old name now. `pendingModeRenames` answers it from the stored brand, and is empty for every other file.

**Checked on a real old file.** The plugin code from the commit before #5779 wrote a two-brand file with such a mode, and this branch updated it. Mode ids, variable ids and the seven shadow styles were kept, no value in the custom mode moved, and a second run changed nothing. `test-write-brand.ts` arm N keeps an equivalent check.

**Trap.** Only the rename at load is followed. A custom mode renamed by hand in Studio still gets a new Figma mode at the next Update, as before this change. That includes renaming the moved mode again before the first Update.
