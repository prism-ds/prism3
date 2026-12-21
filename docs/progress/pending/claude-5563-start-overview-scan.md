## (2026-12-21) — Start's file review opens with an overview of what the scan found (#5563 Track 1, part 1, under #5345)

**What changed.** The review screen (`apps/studio/src/shell/start-area.ts`) gains a first block, above the pinned preview: three tiles (raw values, distinct values, pages scanned), one stacked bar split by category, and a legend giving each category's values, uses and share. `overviewOf` in `state/start-review.ts` reads it straight from the report's `usage` rows, so a Node test holds it (`test-start-review.ts`) and both hosts draw the same thing. Categories are colors, spacing, corner radius, font family, font weight, font size and line height, the owner's list from the reference (comment 7868206670). A category with no raw value is left out, so the bar and legend hold only what a designer could still bind. What is already bound is named beside its category, not drawn. A file with nothing raw says so in one line. Studio only; the engine, the scan and the plugin are untouched.

**Decisions inside the lane.**
- "Raw values" counts layer uses; "Distinct values" counts the distinct raw values (a color by its paint and hex with alpha, spacing by its number), not the scan's usage rows, which also split by role and property. The reference's tiles were ambiguous, and the legend's "N values · M uses" needs both numbers anyway.
- Stroke width is in the owner's category list but not in the report: the scan reads stroke paints, never stroke weights. It is a scan gap (engine and plugin), filed on #5563 and not built here.
- Font style, effects and grids are not categories: the reference didn't list them, and they are not raw values to bind.
- Bar segments are steps of the text color, so the bar stays recessive (`docs/voice-standard.md`). The legend's order and its shares carry the meaning, not the shade.
- A share that rounds to nothing reads `<1%`. Shares are whole percents of raw uses, so a legend can sum to 99 or 101.
- Part 2 (the candidates for each pick) is the next PR, after this one merges. No near-match, mapping or write logic is here: Track 2 is not part of this lane.

**Size.** `studio-site-main` measures 435,714 B gzip against its 439,500 B ceiling (+639 B over main's 435,075 B). The ceiling is unchanged.

**Mutation, failing by name.** `OVERVIEW_GROUPS` without the corner-radius category fails `#5563 overview: raw uses, distinct values and pages` and `#5563 overview: only the categories with a raw value, in the owner's order`. The chrome suite's `#5563 … the overview's legend and bar hold the seven categories` holds the other six.

**Strings.** Every new string is DRAFT (#5563), pre-approved by the owner; they are `START_COPY.overview*` in `state/start-review.ts` and the category labels in `OVERVIEW_GROUPS`.
