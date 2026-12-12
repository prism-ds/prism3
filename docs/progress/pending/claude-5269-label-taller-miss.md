## (2026-12-10) — Usage panels: a label line taller than the body line is named, not clamped silently (#5269)

From the review of #5267 (nit 2). A Field's label offset is `firstLinePad(D, L)`, half of (description line − label
line), and it clamps at 0. A brand whose label style has a taller line than its body style would leave the description's
first line sitting high against the label, and neither the template build nor `repairDocBlock` said so. No brand emitted
today reaches it: at sm the label's leading would have to be more than 14/12 of the body's.

### The change

- **`labelLineMiss(row, size)`** in `apps/plugin/src/doc-block.ts` names what a Field can't line up, in one wording for
  the build and the repair. It returns the existing `AUTO` miss (`pxLineMiss`) when either text has no px line, and,
  new, `a label line no taller than the description's (label/sm/emphasis is 30px, body/sm/default 24px)` when the
  label line is taller, in the owner's wording (2026-12-11 on #5277). Lengths print through `formatPx`, the plugin's
  px formatter, since a hand two-place round trips #3697 L3. The build still sets the clamped 0 padding, as before. Only the miss is new.
- **The repair** names it through the misses channel #5270 adds. The run reports it once for the template, never in a
  panel's own clause.
- **Not done: padding the description down.** The block has no cell for it; the owner chose A on #5269 (2026-12-11):
  named only.

### Depends on #5270

This branch merges `claude/5270-repair-auto-miss` (#5270, not yet merged) with a normal merge, for `repairDocBlock`'s
`misses` channel and `templateItems`. Land #5270 first, then merge `main` here.

### Tests

`test-doc-panel.ts`, `#5269 tall label/…`: label/sm at a 30px line over body/sm's 24px, typed. The build names the typed
miss (`build`), and each panel draw's repair names it while the run says it once (`repair`). Mutation: the tall branch of
`labelLineMiss` dropped → both fail by name.
