## (2026-12-15) — History: readings Q5198.30 and .36 each have their own test (#5442)

**What changed.** Test-only. The chrome section 5198-S5 gains two arms in each of its three themes, for two readings the code already met but no arm held directly (should-fix from the #5425 review):

- **Q5198.30:** with Update file's receipt open, History is hidden for the Queue and shown again. The same receipt shows, and Escape steps back from it to the list. Escape is the arm's second read because a receipt can stay drawn after the drawer no longer treats it as open, and then Escape closes the drawer.
- **Q5198.36:** with the receipt open, an Apply theme result lands. The reader stays on the receipt, and the new run joins the list behind it. The test doesn't check its place in the list, because the kept runs sit at fixed local times and the new one is stamped with the current time.

**Mutations, each failing by name.** For .30: `shown(false)` setting `openKey = null`, which fails `(Q5198.30) a receipt open when History is hidden …`. Before Escape was added to the arm, this mutation was caught only by the later Escape arm, as the review found. For .36: `openKey = null` in the reading handler whenever a result lands (`landed.size`), which fails `(Q5198.36) a run that lands while a receipt is open …`.
