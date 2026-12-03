## (2026-12-02) — The Animation styles table draws, and Docs › Style guides can pick it (#4814, #4815)

Both were found by the #4799 Mac check (RESULT 118), and both predate #4776.

### #4814: one cell past the grid

`planAnimationStyles` gave each row its Plays text twice: as the cell's value and as the first `extra`. The drawer prints the cell's value after the specimen and then every `extra`. So a row wrote Token, Specimen, Plays, Plays, Reduced and Description, six cells into a five-column grid. The host refused the sixth cell in its own words: "appendChildAt: Column index 5 or row index 1 out of bounds for grid with 5 columns and 36 rows". The effect and grid tables already follow the rule that the cell's value is the first value column and `extra` holds the rest. The animation row now does too: `extra` is Reduced alone.

**Why the shim missed it.** The issue guessed the shim doesn't enforce grid bounds. It does: `test-style-guide.ts`'s `appendChildAt` already refused a cell past the grid. The gap was coverage. The shim had no `getLocalCustomAnimationStylesAsync`, so no section ever drew the animation table. Section 45 now gives the shim animation styles and `applyAnimationStyle`, and draws the table from 59 styles typed by hand. The shim's refusal now uses the host's words, checks negative indexes, and covers both `appendChildAt` and `setGridChildPosition`. No other shim section tripped the bound, so no other latent bug surfaced.

**35 rows, 36 grid rows.** The 22 starter patterns give 32 folders that hold a `default` style, plus 3 patterns that are style-guide only (State/hover, State/pressed, State/pressed/release). That is 35 rows. The header makes 36 grid rows, which matches the host's message.

### #4815: no catalog entry

`catalogFor` listed the text, effect, gradient and grid styles, but not the animation styles. The page builds its kind chips and its tables in view from the catalog's collections, so the table had no item, showed 0 and couldn't be picked. With #4782's add model, a table that can't be picked can't be added at all. The page now gets an "Animation styles" entry (`animationStyles: true`) with one item per row the table draws, each under that table. A row is a pattern folder, not a style: its default and reduced styles share one row, and a style-guide-only pattern has a row but no style. `countsOf` counts these items as patterns, never variables, so picking the table alone reads "1 table · 35 patterns" (owner decision on the PR, 2026-12-03, which also approved the entry name).

**Review fix.** The review found the studio adapter's `animationStyles` pass-through untested: dropping it left every studio suite green while the summary recounted each animation row as a variable. `test-write-adapter.ts`'s catalog now carries an animation entry and a grid entry (the same pre-existing gap for `gridStyles`), and a new arm reads the adapted catalog's summary against a hand-typed string. Dropping either pass-through fails it by name.
