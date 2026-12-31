## (2026-12-31) — Docs says which drawn sheets hold somebody's own work, and goes to each (#4882, PR 9)

**What changed.** Under each Docs row's state: how many of its drawings are edited by hand, hold notes written in, are kept in Earlier docs, or can't be told, by name, each with Show on canvas. More than one opens as a list. A drawing deleted since the read says "No longer in this file" where its button was.

**Most of it existed.** The host has answered `edited` since PR 2 (#6670), and nobody asked: `requestDocsState` now sends `edits: true`. Show on canvas is Remap's `select-layers`, which reads each layer afresh, loads its page and selects it. It now also answers `layers-gone`.

**What counts as an edit didn't move.** `specPanelRead` already read a sheet with writing in its author frames as edited, for Clean up. `onlyWritten` only says why, so the list is the same one said in more words. A sheet drawn from the selection had no tag the reader knew (`readLooseSheet`), so it was never listed; the rule it's held to is the same `sheetRead`.

**Read only.** Reading writes nothing, and showing moves the view and the selection. It's held while a write runs, as the host refuses it then.

**A sheet with no record** is one somebody changed while it was drawn, and the next draw keeps it. Docs read "no record" as "can't say" and left it out (found in review of #7026), so it asks now, as the draw does.

**The second answer can be lost.** A run that started while the layers were being read ended that read for good. It's owed now, as the first answer already was.

**Not counted:** words typed over a style guide sheet's own header or notes column, outside any table. `editedTables` reads tables.

**A trap for tests:** `test-component-sheet.ts` wraps the current page in a proxy, so a selection made through a layer's own page lands on the page itself, not on `sel`.
