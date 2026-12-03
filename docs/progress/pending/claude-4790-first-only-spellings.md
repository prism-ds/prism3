## (2026-12-03) — The error-line scanner catches four more first-line spellings (#4790)

The #4789 review found first-line-only spellings that `FIRST_ONLY` (`apps/studio/test-error-lines.ts`) still missed. No
scanned suite used any of them. This PR closes the four that fit on one line. No product code changes.

- **Covered now.** A `.slice(0, … .indexOf('\n'))` cut whose `indexOf` sits on `String(e?.message ?? e)`. This is the
  subject the suites' catches use. The second argument may now hold parentheses nested up to two deep, as long as none
  is left open. Also covered: `[ 0 ]` with spaces inside, `.split('\n').slice(0, 1)`, and a declaration that
  destructures only the first element, `const [head] = e.message.split('\n');`. Each has a typed must-match arm (five,
  counting a two-level `String((e as Error).message)` slice).
- **Must-not-match lines keep the widening from over-reaching.** There are four: `.slice(0, 2)`, which keeps two
  lines; `const [head, why] = …`; `const [head] = ….split('\n').slice(1)`; and a length cap followed by an `indexOf` on
  another value on the same line. The last one is why the slice uses a balanced-parentheses match rather than `.*`.
- **Left out on purpose, and recorded in the file's header.** A cut on a local that holds the message
  (`const msg = String(e); … msg.split('\n')[0]`): the pattern reads one line at a time, and matching the cut on any
  bare identifier would flag every first-line split, error or not. The per-catch arms still pin each known catch by its
  words. Also left out: nesting deeper than two levels, destructuring without `const`/`let`/`var` (so `lines[0] = …`
  can't match), and spellings nobody has seen yet.
- **No new hits anywhere.** A probe of the widened pattern over every `.mjs`/`.ts` file in `apps/studio/` and
  `apps/plugin/` finds exactly the lines the #4789 pattern found.
- The composed pattern is now built from named parts (`NL`, `SPLIT`, `SUBJECT`, `TAKES_FIRST`, `BALANCED`), so each
  widening is one readable edit. The arm count goes from 46 to 56, and the suite's floor in `suites.json` moves with it.
