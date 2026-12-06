## (2026-12-06) — Agent commands for the panel-only actions (#4994 PR B)

**What changed.** The audit of 38 Mac verification jobs counted 14 clicks in the plugin's own panel. Four new agent-link commands and one new `apply-theme` argument cover the panel-only actions #4994 named, and each one calls the code the panel's own message calls:
- `add-queue {ids, on}` calls `addQueue`.
- `updates-off {def, off}` calls `ACTIONS.updatesOff`, which the panel's `updates-off` message now also goes through.
- `panels-add` calls `saveDocs`, the `doc-settings-save` handler pulled out into a function.
- `style-guide-select {tables?, view?, titles?, add?}` calls `saveDocs`, with the page's own record rules from `state/style-guides.ts` (`savedOf`, `addedWith`, `readSaved`, `selectionOf`) over `readStyleGuideCatalog`, split out of `styleGuideCatalog`.
- `apply-theme {input, collisions?}` passes the choices to `applyTheme` as the panel's message does.

**Answered as the panel is answered.** `addQueue` and `saveDocs` now answer through a sink, so each command's verdict is the panel's own answer message (`add-queue`, `doc-settings`, `updates-off`). The dispatcher forwards every agent verdict to the panel, so the panel's queue, Docs and Update file update exactly as they do after its own click. `panels-add` and the style-guide add show the add notice with the kind Docs works out (`again` when nothing new was added). Routing the panel's `add-queue` and `doc-settings` answers through `uiSink` also offers them to the activity log, which ignores both types (`VERDICT_KINDS`), so `activity` is unchanged.

**No new visible strings.** The run notice names an unlisted command by its wire name, as it already did. The new refusals follow the existing `bad-args` wording. A table key the catalog doesn't list is refused by name, and nothing is saved.

**Guarding.** `updates-off` maps to the `build-components` hold in `guardFor`, as the panel's write is guarded; the other three are never guarded, like the panel's.

**Tests.** `test-panel-actions-command.ts` drives the real `main.ts`, holding each command, and the panel's message where it has one, to typed outcomes read back off the file's data. `updates-off` and `apply-theme` are checked to reach the same action-table entries with the same arguments. Six mutations fail by name.

**Size.** On its own this grows `release/main.js` by about 5.4 KB and crosses the draft ceiling, so, like PR A, it waits for the size-trim lane (#4995). The numbers are on #4994.
