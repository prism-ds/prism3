## (2026-12-22) — Update file removes the sizes a brand turned off (#5556, PR 2)

**What changed.** A size left out of `componentSizes` is its own case in Update file: counted apart from drops, removed when the person ticks **Remove sizes turned off** and nothing in the file uses it, and otherwise kept, marked deprecated and listed with where. A size turned back on is adopted if it was kept, and built fresh if it was removed.

**Why / what a diff cannot show.**

- **A size goes whole or stays whole.** The first build removed variant by variant. The suite caught it: a large Tag's hover link points at the large hover variant, so removing the unused ones broke the prototype links of the one in use, and it then read as edited by hand for good. The decision's own words are about a size, so that is the unit.
- **Removal is one pass after every set is written,** parents first. An unused parent has to go before its nested control reads as unused, while the update writes nested sets first; and a use the update itself re-points only clears once its set is written. So a stopped run removes nothing, and its sets stay due.
- **The build still lays a turned-off size out,** in one row under the grid, because the executor puts every kept variant there and this change does not touch it. `closeUp` then fits the set round what stays, in rows no wider than the grid. Without it, 192 Buttons left unticked made one row across the page.
- **The check's list is outside the confirm's hash,** as the icon offer is: what uses a size depends on other sets, so a run over fewer sets than were checked would read as a changed file. The removal counts again instead.
- **The mark now comes off a variant the plan has again.** Nothing did that before: a dropped variant that came back stayed "Deprecated" while reading as current. This covers drops too.
- **A kept size whose instances are later swapped away is not listed by itself.** Its set reads current, because the ledger holds its def. The next check of the set offers it; until then the variants can be deleted by hand, and the setting keeps them away. A re-read on every recount was built and dropped: it cost 1.3 KB of `main.js`, and it is part of swap-then-delete, which the owner put later.

**Traps.** `getInstancesAsync` in the shim is searched afresh each time, as Figma's is, but how long it takes over thousands of variants in a real file is not measured. A size kept because one variant was edited by hand has no "overwrite": delete it by hand, and the setting stops it coming back.
