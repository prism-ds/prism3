## (2026-12-06) — Agent commands for the panel-only actions (#4994 PR B)

**What changed.** The audit of 38 Mac verification jobs counted 14 clicks in the plugin's own panel. Four new agent-link commands and one new `apply-theme` argument cover the panel-only actions #4994 named, and each one calls the code the panel's own message calls:
- `add-queue {ids, on}` calls `addQueue`.
- `updates-off {def, off}` calls `ACTIONS.updatesOff`, which the panel's `updates-off` message now also goes through.
- `panels-add` calls `saveDocs`, the `doc-settings-save` handler pulled out into a function.
- `style-guide-select {tables?, view?, titles?, add?}` calls `saveDocs`, with the page's own record rules from `state/style-guides.ts` (`savedOf`, `addedWith`, `readSaved`, `selectionOf`) over `readStyleGuideCatalog`, split out of `styleGuideCatalog`.
- `apply-theme {input, collisions?}` passes the choices to `applyTheme` as the panel's message does.

**Answered as the panel is answered.** `addQueue` and `saveDocs` now answer through a sink, so each command's verdict is the panel's own answer message (`add-queue`, `doc-settings`, `updates-off`). The dispatcher forwards every agent verdict to the panel, so the panel's queue, Docs and Update file update exactly as they do after its own click. `panels-add` and the style-guide add show the add notice with the kind Docs works out (`again` when nothing new was added). An `add-queue` add shows it too, with View updates, as a Components box does, and a remove shows none (the owner's decision B on #5005, 2026-12-06). Routing the panel's `add-queue` and `doc-settings` answers through `uiSink` also offers them to the activity log, which ignores both types (`VERDICT_KINDS`), so `activity` is unchanged.

**New visible strings.** The run notice for an agent's `updates-off` names it "Updates off" (`AGENT_RUN_WORDS`, `AGENT_CMD_WORDS`): "Agent running Updates off — closing Prism3 now stops it partway." and "Agent's Updates off did not finish — …". The owner approved these words (decision B on #5005, 2026-12-06). The new refusals follow the existing `bad-args` wording. A table key the catalog doesn't list, or an `add-queue` id that isn't a set Prism3 builds, is refused by name, the command fails, and nothing is saved. So is a write the file refuses: `addQueue` and `saveDocs` answer it with `ok: false`, so `add-queue`, `panels-add` and `style-guide-select` fail in the words the panel shows, and the add notice doesn't show.

**Collisions, for an agent.** A refused `apply-theme` gives each entry in `data.conflicts` its `key`, the same `conflictKey` the panel's rows use, and a re-refusal carries `data.chosen`, the choices already used, as the panel's refusal does. The verdict is unchanged, so the agent's verdict stays the panel's, byte for byte.

**Guarding.** `updates-off` maps to the `build-components` hold in `guardFor`, as the panel's write is guarded; the other three are never guarded, like the panel's.

**Tests.** `test-panel-actions-command.ts` drives the real `main.ts`, holding each command, and the panel's message where it has one, to typed outcomes read back off the file's data. `updates-off` runs unstubbed: a round trip read back off the set's mark, both hold directions (agent during a panel write, panel during an agent write), and the run notice. A host that refuses the write fails each of the three plugin-data commands by name, and `add-queue`'s notice is held by an arm. `apply-theme`'s collisions run end to end through the real Apply Theme into the file shim: a refusal, a re-refusal with `chosen`, then the apply. Eighteen mutations fail by name.

**Size.** `release/main.js` is 2,293,412 B on this branch, with #5002 (at `541de566`) and main `13a4767c` merged in (`CI=1 build:release`, local). #5002's head alone builds 2,287,493 B, so this PR's own share is +5,919 B. That leaves 206,588 B under the 2,500,000 B ceiling (#5003). `release/ui.html` is 2,549,464 B, 100,536 B under its 2,650,000 B ceiling.
