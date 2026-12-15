## (2026-12-14) — Clean up becomes a checkbox list with holds, and the host removes only what's checked (#5198 slice 4)

Slice 4 of #5198 (part of #4992), built to the q5-cleanup and q5-cleanup-drill boards (owner-approved as drawn,
2026-12-09) and the owner decisions of 2026-12-10. The Updates drawer's Clean up tab stops being one row per kind and
becomes the Queue's checkbox list, reusing slice 1's row, checkbox, group and master code and slice 2's slide-over.

- **The list.** Groups in the board's order: Styles · Variables · Modes · Canvas labels and backdrops · Usage panels ·
  Style-guide tables. One row per style, per collection (a stranded collection, or the stale variables of a rooted
  one), per mode, per set's canvas labels, per set's usage panels and per retired table, each with the board's second
  line and a status word: Stale, Panels off or Retired. A master checkbox, "Remove (k of n)", goes mixed when some rows
  are held. The board draws no Collections group, so collections are rows in Variables with a chevron.
- **Holds.** An unchecked row stays in the list, dimmed, and reads "Kept · stays for a later clean-up". A hold is per
  row, never per variable: a collection is removed as a whole. The foot reads "Removing k of n items" over Cancel and
  "Remove k items", and counts items (a collection counts its variables), not rows.
- **The slide-over.** A collection's chevron opens a read-only list of its stale variables by full path, with the note
  "A collection is removed as a whole. Keep it with its checkbox." The foot stays. Escape or back returns to the list.
- **The host.** The `prune` confirm and `panels-clean` messages carry an optional `hold`. `holdPrunePlan`
  (`prune-figma.ts`, pure) drops the held collections, modes and styles from the plan after the preview-hash check, so
  the hash still guards the whole list the user saw; held furniture is filtered by def before `pruneFurniture`.
  `removeUneditedPanels` skips a held set and counts it in `held`. With no hold, both messages are exactly what they
  were, so an older UI removes everything as before. The preview's groups gain `collectionVars` and
  `colorCollections` (which collection a row's tile shows as a palette), both optional.
- **Per-set panel names.** `panelsCleanCount` now returns `sets`, each named as the file names the COMPONENT_SET node
  (looked up by id, because `panelRootYielding` answers criteria searches with panel frames only), falling back to the
  def id. An older host with no `sets` draws no Usage panels rows.
- **Size.** The release and offline UI ceilings in `apps/plugin/size-budget.json` go from 2,700,000 to 2,800,000 B
  (owner-approved 2026-12-14): 958 B were left after slice 3, and this slice adds about 6 kB.
- **Readings.** Where the boards are silent the closest reading is built and raised on #5198 as Q5198.14 onward.
- Tests: `apps/plugin/test-prune-hold.ts` (new, the file shim: holds one row of each kind, removes, reads back),
  `test-doc-panel.ts` "clean/per set", the #5198 s4 arms in `apps/studio/test-update-file.ts`, and `test:chrome`
  §3137's Clean up part, rewritten for the list.
