## (2027-01-01) — Type's text types are closed and counted, and its Show advanced switch is gone (#5484)

Q-CT1 A, the round-two drawing. Each text type is one line saying what it holds ("6 sizes"; Code, "Spacing,
weights"), the headings' mobile scaling is one line under Scale, and Every text type folds as Color's
sections do, with its count. The switch "Show advanced settings" is removed: nothing is taken out of the
page, each setting is in its group, and the "Advanced" marks go with the switch they named.

- **A search opens what it matches** and clearing it closes it again; so does a refused edit or an open
  picker. A read-only mode can still open a line (`.p3-secfold` is in `STAYS_LIVE`).
- **The card keeps its block** and its legend is drawn for a screen reader only, because the line says the
  title. The hidden legend needs a positioned parent: without one it did not scroll with the panel, and the
  rhythm sweep (#3337) found it over another control.
- **Not in this change:** a count of changed settings on a closed text type, which Color's sections have and
  the drawing shows. Type has no per-row change mark yet.
- **Draft words:** "1 size" / "6 sizes" and "Spacing, weights". "Every text type" keeps its name; the drawing
  says "Shared by every text type".
- **Tests:** `goPlace('type')` opens the lines as a person would; `openTypeFolds` replaces
  `openTypeAdvanced`.
- **Size:** Studio's script grows 148 B gzip and the chrome CSS 600 B. Both were already over their warning
  sizes.
- **Pictures:** `docs/superpowers/notes/5484-text-types/`.
- **Guide:** `docs/public/guides/theme-a-brand.md` named a "Show N advanced settings" button Type no longer had; it now says which lines start closed.
- **After review:** a press on the sample (#7150) opens a closed text type (`shell/open-setting.ts` walks every
  `[data-fold]`, not only sections). A closed line says what is wrong inside it ("8px is below the contrast
  floors’ sizes", or "Refused"; both DRAFT), has `aria-controls`, and a search cleared leaves it open while it
  holds a picker or a refusal. The separate pass that forced lines open after a redraw is gone.
