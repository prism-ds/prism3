## (2026-12-24) — Tokens' headings go down one level at a time, and styles and bar steps nothing uses are gone (#6406, #2165, #2224, #3010)

**What changed.** On Tokens each group's title is an `h2` under the page's `h1`; it was an `h3`, so a level was missing.
`palSection` takes the level, 3 by default, because the Theme previews draw the same sections under a heading of their own.
`styles.css` loses 25 rules no page draws. The top bar's fit keeps the one step that
could still happen, cutting the brand's name short.

**How each rule was shown to be unused.** The live-CSS sweep listed it as drawn by no page, and no TypeScript in Studio or the
plugin puts its class on an element. Being on the sweep's list isn't enough: the rest of that list (Motion's stage samples, the
component page's "last" line, the "Copied" states) is live code that no browser suite reaches. Those stay, and #2224 stays open
for them. `.faint` stays too: the class rules in `main.ts` name it as one of two shared utilities.

**The bar's fit.** The steps dropped the tiles' labels, then the product name, then a second row. The bar has held none of the
three since #2909, so each of those widths came out equal to the full one and the step could never be picked. The suite's oracle
for them went as well; section 29d still holds the cut name, its tooltip and the one row at every width.

**Trap.** `live-css.json` still lists the removed rules until the next `--accept`. The gate allows that for a rule nothing drew.
`--ctl-py` (#4737) is unused too, but it sits on `:root`, which is drawn, so taking it out needs an accept: an hour or more of
browser suites. It is left for the next PR that runs one.
