## (2026-12-03) — PoC arm 1: a getting-started guide for an outside developer, and a start line per scorecard row (#4870)

A fresh-clone dry run of `poc/arm-1` found that every step worked but no path led a developer outside the team through
them (#4870, 12 findings). This adds that path, its wording approved by the owner on 2026-12-03, and the one code fix the issue
asked for.

### The change

- **`docs/poc/GETTING-STARTED.md`**, linked from the root README twice (under the signpost note and in "Where to go
  next"). It covers what arm 1 is and what a finished evaluation looks like; Node 22.23 from `.node-version`, `npm ci`
  and `npx playwright install chromium`, with the 12 audit findings traced to dev tooling (`npm audit --omit=dev`
  reports 0); the Storybook dev command and port, the pinned version behind the "Upgrade now" banner, and the
  expected chunk-size warning; both ejection modes, where the client lands, how to open `dist/index.html` from disk,
  why `client/` needs its sibling `tarballs/`, that count (a) at 0 is the pass and the rest is information, and that
  the page loads Google Fonts; a fast scorecard run with `--only` over six named rows, the full run's time, and
  `render --out`; the questions for the evaluator; and a glossary. Each command and timing was run in a fresh worktree
  of `origin/poc/arm-1` with a warm npm cache, and the guide says so.
- **`tools/poc-scorecard/scorecard.ts`**: `record` prints `recording <id> (i of n)…` as each row starts, and names the
  row's setup when it has one (the Storybook rebuild that takes most of those rows' time). The loop moved into
  `recordAll`, which takes its run, write and log functions so the self-test can hold the order. The new self-test arm
  compares literal lines, never lines built with `startLine`, so it doesn't share the code it holds.

### Verification

Mutations, each committed first and restored with `git reset --hard`: deleting the start line's `io.log` fails
`record prints a line as each row starts, before that row runs (#4870)` by name, printing the two run lines with no
start lines; an off-by-one in the row number (`0 of 2`) fails the same arm by name.

Timings measured for the guide: `npm ci` 18s (warm cache), the Chromium install 12s, Storybook dev ready in about
4s, package-mode ejection 17s and source mode 6s, the six fast rows 63s, and the full `record` 26 minutes (1,578s;
axe alone 496s), every row passing. The figma-geometry row passed at 809 comparisons, so the guide states that and
keeps the FAIL wording only as what a difference would show.

### Not done here

The client page's two halves still have no visible headings (finding 8); the guide says which half is which. A
visible heading would change the ejected page, which is a design call: filed as #4873.
