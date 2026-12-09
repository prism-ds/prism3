## (2026-12-09) — Studio: the ratio badge's ✓ is a named non-text mark at 3:1, and the Updates inset sits on the page in light (#5197, #5199)

**What changed.** Two owner decisions of 2026-12-09, both fallout of #5193.

- **#5197, option C.** The ratio badge's pass mark (`span.sg-ratio-mk "✓"`) is a non-text mark, held to WCAG 1.4.11's 3:1. `apps/studio/test-smoke.mjs` lists it in `NON_TEXT_MARKS`, a named exemption with the decision and its date, which `barOf` reads. The sweep doesn't skip the mark: each state that draws it asserts it clears 3:1, by name (`non-text mark #5197 …`). The run fails as NOT EXERCISED if the mark is never drawn. It also reads `MARK_MIN` out of `badge-marks.ts` and fails if that has moved off the row's floor, so the stamp and the sweep stay one rule. The floor is typed in the test, not imported. The `KNOWN_CONTRAST_GAPS` row #5193 planted is gone, and the list is empty again, its mechanism kept.
- **#5199, option A.** `fill-1` follows the brand's light card, which #5185 rule 1 moved to neutral 025. That is also the step `levers-bg` reads, so the Updates inset was no longer lighter. In light the inset now reads the page (`color.background.primary`). In dark it keeps neutral 900 (`color.background.secondary`). These come through one new chrome variable, `upd-inset-bg`, with its pairs (`text`, `text-2`, `icon-2`, `focus-ring`). `chrome.css` has no light-only selector, so the split is a variable. `levers-bg` itself doesn't move: the levers panel, tab row and section containers stay neutral 025. The stale "fill-1 is 050" comment and the "DRAFT" note are corrected.

**The test.** `test-chrome.mjs` (ia2) now expects the light inset to be the emission's `background.primary`. A new assertion compares the measured colors: in light, each inset is lighter than every `fill-1` chip drawn on it (`inset one step lighter: lighter than fill-1`).

**Mutations, each after a `wip:` commit.**
- The ✓ inked in `edge`: 2.79:1 on Harbor's light card. That fails `non-text mark #5197 … clears 3:1` in light and hc-light, and only that check: the ✓ appears in no 1.4.3 failure.
- A second glyph, a `•` planted in the badge in the same `edge` ink. At 3.18:1 on Prism3's light page it fails the WCAG 1.4.3 sweep (`… known gaps and named non-text marks aside — span.sg-ratio-mut "•" at 3.18:1`). The ✓ beside it at the same ratio passes. So the row covers its one node, not glyphs in general.
- The ✗ miss mark was tried first as the second glyph. No state in the sweep draws a missed badge, so it measured nothing.
- `upd-inset-bg`'s light row pointed at `color.foreground.primary`, `fill-1`'s role. This fails `inset one step lighter: inset` and `inset one step lighter: lighter than fill-1` (read #f7f7f7 against chips #f7f7f7), light only.
- Putting `.p3-upd-inset` back on `levers-bg` never reaches the test: the chrome build refuses it first (`mapped but unused variable --p3-upd-inset-bg`).

**A trap.** In light, the inset is now the page color, and the Updates drawer is also the page color, so the inset draws no visible fill there. Its hairline-split rows and its small-capital title still mark it. This is what option A asks for, and it is surfaced on the PR for the owner. PR #5200 (#5198 slice 1) removes the inset from the Queue entirely. If it lands first, this PR's inset half reduces to the variable and its comment.
