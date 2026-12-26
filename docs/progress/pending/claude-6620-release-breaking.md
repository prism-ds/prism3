## (2026-12-26) — Release notes say a set is renamed, and list what breaks under a name that stays (#6620)

**What changed.** `release-notes.ts` reads a whole rename (`kind: 'def'`) as "is now called", for sets and for coded components, and lists under Breaking what used to be a fix or nothing: a moved default, a prop left out that now means something else, a token name given to another step, a file no longer written, a coded component's new name, and a prop a component now needs. `lint-release-notes.ts` derives each with its own code, and `lint-folded-tree.ts` now runs it on the page the next fold would write. All seven committed pages are redrawn by the generator; only 0.238.0's items change.

**Why / what a diff cannot show.** The generator and its gate both skipped `kind: 'def'` and both ignored the token contract's `reassigned` list, so they agreed. Separate code wasn't enough: they read the same records and had the same blind spot. Where a change is recorded twice, the gate now reads the other record. The table is in its header. The best of them is the token one: it finds a name given to another step from the emitted values alone, in every brand. Over the eight ranges since 0.233.0 that picks out `icon.size.xs` and nothing else.

- **Renaming hides changes.** The old page never said that Nav item has no `size`, because both sets read as whole. Once they are one set, their properties have to be compared across the two names, so the page gains lines as well as losing them.
- **A combine is two old sets and one new one.** `flush-icon-button-neutral` took a name another set held. Both are compared with the result, and a change they share is listed once.
- **Respelled defaults.** The 0.238.0 page said "`max` now defaults to `99`, not `99`" nine times, because the record went from a string to a number. Under Breaking that would be false, so those lines are gone.
- **A required prop was "new" on both sides.** Neither file read `required`, so joining `ImagePlaceholder` to `Image` put `alt` under "Nothing that already works changes". The gate now reads it from `component-contract.json`. Before 0.240.0 that file doesn't exist, so for 0.238.0's six the two sides read one record with separate code.
- **The two policies differ on purpose, for now.** A moved default is still a PATCH of the component contract. That number says whether a name still resolves; the page says what to check.

**The trap.** `--version` dated a redrawn page by its squash commit, a day after 0.238.0's fold. It now keeps the date on the page.

**Not in here.** What to do about each breaking line, and the long "In detail", are the owner's (#6620, points 3 and 4). `x-small` on Icon and Spinner grows from 16px to 18px in code, and no record says so (#6644).
