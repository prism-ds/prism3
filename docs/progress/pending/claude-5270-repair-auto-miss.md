## (2026-12-10) — Usage panels: the template's repair names an AUTO line height, once per run (#5270)

From the review of #5267 (nit 3). `repairDocBlock` works a Field's label offset out again at every usage-panel draw.
When the label's or the description's style was switched to an `AUTO` line height after the template was built, it
skipped the cell with no word, so the cell kept its old padding and nothing told the designer. The build and the panel's
disc already named theirs.

### The change

- **One wording.** `pxLineMiss(size)` is the build's miss, `a px line height on label/<size>/emphasis or
  body/<size>/default`, and the repair now uses it too. No number is guessed for `AUTO`: #3360's rule reads only
  `PIXELS` and `PERCENT`.
- **The repair collects misses.** `repairDocBlock` takes an optional `misses` list. Set up file, on a template
  already there, reports them as `, _Doc-block kept (⚠ not found: …)`. The panel draw puts them on the
  outcome's new `template` field, not in `misses`.
- **Named once.** The template is one per file, and the repair runs at every panel draw. So `templateItems` folds
  every panel's `template` into one clause for the run, `_Doc-block kept (⚠ not found: …)`. Both are the owner's wording
  (2026-12-11 on #5273), one word order.
  `furnitureItems` adds it after the per-set clauses, and no panel's own clause carries it.

### Tests

`test-doc-panel.ts`, `#5270 auto line/…`: after the type-change arms, label/sm is switched to `AUTO` and two panels are
drawn. Each draw's repair names the typed miss (`repair`), the run says the typed clause exactly once and no panel's
clause has it (`once`), the cell keeps its padding (`kept`), and Set up file on the template already there says
the typed clause (`set up`). Mutations, each failing by name: the repair's push
dropped → `repair` and `once`; the dedupe in `templateItems` dropped → `once`; `docBlockNote`'s present clause dropped → `set up`.
