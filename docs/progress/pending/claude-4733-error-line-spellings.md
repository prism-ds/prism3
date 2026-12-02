## (2026-12-02) — The error-line scanner catches more first-line spellings, and bounded() keeps the why line (#4733)

The #4730 review left two places where a first-line-only error report could come back without a gate noticing. Both
are closed in `apps/studio/`. No product code changes.

- **`FIRST_ONLY` (`test-error-lines.ts`) catches more spellings.** Its subject is now an error's `.message`, or any value
  closed in parentheses (`String(err)`, `(error as Error)`). Before, it needed a binding named `e` or `x`. Its cut is now
  a split on `'\n'`, `"\n"`, `/\n/`, `'\r\n'` or `/\r?\n/`, with or without a limit argument, taking `[0]`, `.shift()`
  or `.at(0)`. A `.slice(0, … .indexOf('\n'))` cut also counts. Each spelling is a hand-typed line with its own arm (13
  must-match, 6 must-not-match), so a pattern that stops matching one fails with that spelling's name. The must-not
  lines include a length cap (`slice(0, 120)`), `[1]`, `.length`, a `','` split and `.at(-1)`. They keep the pattern
  from growing into "any split".
- **No scanned suite had one of the new spellings.** A probe of the widened pattern over the six scanned suites found
  nothing. Outside them, it finds the three `test-chrome.mjs` catches held for #4708, test-chrome's own `why()`,
  `actionReading`'s evaluate (not an action error), and `bounded()`, fixed below.
- **`bounded()`'s threw path keeps the WHY line.** `test-smoke.mjs` passes `hooks.click(…)` to `bounded()` as its
  action, so a thrown input can carry the WHY line. The path printed the first line only. To avoid an import cycle
  (`test-hooks.mjs` imports `test-bounded.mjs`), `WHY` and `firstLineAndWhy` moved into `test-bounded.mjs`.
  `test-hooks.mjs` re-exports both, so no suite's import changes. The helper gained `headMax`, which caps the first
  line only, so the threw path keeps its old 120-character cap on the first line and prints the WHY line whole.
- **The new arm runs `bounded()` instead of reading its source.** It uses a stand-in page whose evaluate answers, so it
  renders a frame, and whose CDP session fails, so there is no debugger. The action throws a typed Playwright-shaped
  timeout. The arm checks the reported failure for the WHY line's typed words.

Mutations, each after a `wip:` commit and restored with `git reset --hard`: putting `FIRST_ONLY` back to its #4730 form
fails six `#4733 the first-line-only pattern matches …` arms, each by its spelling. The seventh, `(error as Error).message`,
already matched through `.message` and stays green; it pins that a cast binding keeps matching. Putting the threw path back to
`String(out?.message ?? out).split('\n')[0]` fails `#4733 bounded() reports a thrown input with its why line, whole`.
