## (2026-12-04) — Update file's badge recount holds the panel-format credit through main.ts (#4892)

After #4835, nothing held the recount half of #3205's panel-format credit through `main.ts`. If `fileDue` handed `dueOf` the file's `present` sets as the unpaneled list, every set skipped the credit and the badge stopped counting an out-of-date panel, and no suite failed. The same mutation in `fileSets` already failed `#4809 existing file: an out-of-date panel is Due`. This PR is test-only. Nothing under `src/` changes, so it carries no engine change note and no executor revision.

### What it adds

- **`test-build-completed.ts`, the `#4809 existing file` arm:** after the full read, it sends a `due-request`. The recount must read Badge's out-of-date panel as `{"state":"due","reason":"panel"}`, with Badge not in `unpaneled`. The expected values are typed by hand. Mutation: `fileDue` handing `dueOf` `present` → `#4892 existing file (recount): …` fails, and no other assertion in the suite does. The floor goes from 140 to 157.
- **`test-update-doc-block.ts`, arm 0c, from the review nit on `panelsFirstOf`:** the case runs in the shim: a file with no variables and no text styles, panels added, no Theme step, Link built. Two mutations each fail by name. Dropping `updateDefsOf`'s `!c.blocked` fails `#4892 unthemed: the run …`. Dropping `docBlockThemed` from `blockFirst` (`main.ts`) fails `#4892 unthemed: asked …`, and the arms after it fail too. The suite's variables are now a live set (`liveVars`), so this arm can clear them and put them back. The floor goes from 71 to 97.

### What the nit measured

The nit was reasoned, not run, and it does not happen. `panelsFirstOf` does not ask about the theme because two guards in front of it already do:

1. The scoped check reads Link and Focus Ring as blocked by the theme. `updateDefsOf` keeps only the panel sets the check does not block, so `panelsFirstOf` gets no panel defs and returns null. The run has no sets step, and none of `_Doc-block`'s four sets gets built.
2. A build that asks for the template anyway (`docBlock: true`) builds only the set asked for, because `blockFirst` also requires `docBlockThemed`. The second mutation above shows what the nit feared: without that guard, Badge's build adds Tag, List item and Divider, and `_Doc-block` never gets built.

Once the variables and styles are back (Theme has run), the next Update file plans `sets → update`. Its sets step builds the three missing sets and `_Doc-block`. The file converges on that run. Set up file is not what closes the gap. No behavior change is owed, so no issue was filed.
