## (2026-12-24) — An agent can clean up style-guide tables, and the person is asked first (#4994)

**What changed.** `panels-clean` takes `of: 'tables'`: a count, then with a confirm the removal, of the style-guide tables nobody has changed, while Docs has style guides set to None. The bridge now asks the person before any `panels-clean` confirm, as it does before `prune`.

**Why an agent gets less than the panel.** Clean up also offers tables Prism3 no longer draws while style guides are kept. A run already deletes the untouched ones by itself, so every table left in that offer is one a person edited, moved or copied. Removing those stays a person's press.

**A yes is for one file.** The review of the first version approved a removal in one file and watched it run in another that had connected while the question was open. A hash of the list isn't enough by itself: a duplicate of a file has the same layers by id, so it gives the same hash. So the plugin takes only a hash its own window gave, and the bridge sends an approved confirm to the window it asked about or nowhere. That second half covers `prune` and the updates too.

**What the table's print doesn't read.** An annotation, a prototype link, an export setting, a dev status, a lock or a turn doesn't count as an edit, for the panel either. An agent leaves such a table alone; the panel's own rule is its own issue.

**Trap.** The panel's session reads any `panels-clean-result` that isn't the specs' as the usage panels'. An agent's result about tables is therefore not sent to the panel; its list of tables is read again instead.
