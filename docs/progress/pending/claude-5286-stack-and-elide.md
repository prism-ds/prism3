## (2026-12-17) — Studio Preview at 380: Motion's Transitions and the Foreground grids stack where their pills don't fit, and the Type tables' Token pills elide to their column (#5286, items 2 and 4)

### What changed

- Owner decision Q5286.1 A (2026-12-17, extending 4186.2 A): two card grids stack to one column in a narrow specimen ground (`@container sg-ground`, `apps/studio/src/styles.css`). Their pills wrap at their dots, but at the plugin's 380 floor (the ground leaves 160px) a segment was wider than its column, and `word-break: break-word` broke it inside the word.
  - Motion › Transitions (`.mo-grid`) stacks below 240px. Two columns need 204px on the prism3 example. Its duration and easing pills now wrap at their dots too (`tokenPillWrapping`), as its preset pill already did. Before, `motion.duration.moderate` still broke inside `moderate` in a stacked card.
  - The Foreground section's Bold and Subtle grids (`.sg-g5.sg-fg5`, tagged in `preview/sections/foreground.ts`) stack below 260px. Two columns need 224px. The other five-column grids (Icon, Disabled) elide their pills rather than wrap them, so they keep their columns.
  - Each threshold leaves room for CI's wider Linux face and is rounded up, as 4186.2 A's are.
- Owner decision Q5286.2 A: the Type tables keep their named scroll boxes, and `.mtbl-stick`'s Token pill elides to its 112px column (#289). A table cell grows to its content, so `max-width: 100%` didn't hold it. The pill now takes the column's width less the cell's padding and border. Before, `font.family.display` drew the column at 159px on Type, and the Shape tables' at 128px.

### How it is held

- `test:chrome` section `4186`, on every place, in both hosts and themes, at 380 and 1280:
  - `#5286 Q5286.1 A no token-path segment in Motion's Transitions or the Foreground grid breaks mid-letter`: the same line-box read #4186 uses, over `.mo-grid, .sg-grid.sg-g5`. On main it finds 49 breaks on Motion and 10 on Brand at 380.
  - `#5286 Q5286.2 A each table's pinned Token cell is drawn at its 112px column, its pill on one line`. The 112px is the column the issue names, typed in the arm.
- Mutations, each failing its arm by name: 
  - Motion's container rule dropped: the Q5286.1 arm fails on Motion at 380, in both hosts and themes.
  - The Foreground grids' rule dropped: it fails on Brand and Surfaces & fills at 380.
  - The duration and easing pills back to one-line `tokenPillBadged`: it fails on Motion at 380 (`moderate` in `motion.duration.moderate`).
  - The Token pill's width dropped: the Q5286.2 arm fails on Shape and Type at 380 and 1280.

### Traps for whoever re-verifies

- Rebuild both bundles after a mutation: `test:chrome` refuses a `dist/ui.html` older than `styles.css`.
- The three new rules aren't in `apps/studio/live-css.json` yet. `lint-live-css` passes and lists them as unprotected until the next `--accept`, which re-sweeps the four browser suites (about an hour).
