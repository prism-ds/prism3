## (2026-12-24) — An agent can clean up style-guide tables, and the person is asked first (#4994)

**What changed.** `panels-clean` takes `of: 'tables'`: a count, then with a confirm the removal, of the style-guide tables nobody has changed, while Docs has style guides set to None. The bridge now asks the person before any `panels-clean` confirm, as it does before `prune`.

**Why an agent gets less than the panel.** Clean up also offers tables Prism3 no longer draws while style guides are kept. A run already deletes the untouched ones by itself, so every table left in that offer is one a person edited, moved or copied. Removing those stays a person's press.

**The question is always asked, a count of none included.** `prune`'s confirm carries its preview's hash, so nothing new can go. This one carries no hash and the plugin reads the file again, so an old count of none could be out of date. The question says what the last count found, and never promises a number.

**Trap.** The panel's session reads any `panels-clean-result` that isn't the specs' as the usage panels'. An agent's result about tables is therefore not sent to the panel; its list of tables is read again instead.
