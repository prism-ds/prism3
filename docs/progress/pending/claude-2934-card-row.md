## (2026-12-28) — Card row: cards in equal columns, with the space between them a brand setting (#2934)

**What changed.** Card row is a component a brand can add: any card, in equal columns, under an optional title and a View all link. It is two, three or four across on a desktop, two on a tablet, one or two on a phone. "Space between cards" is a brand setting that starts at the page gutter. The drawing code gained one ability, a grid (`grid` on a part), at `EXECUTOR_REVISION` 111; it redraws nothing that shipped before.

**Why / what a diff cannot show.** Figma refuses a grid on a native slot, so the slot holds one and Columns is set there (Q-CA7 A). A grid has no primary or counter axis, so its plan states neither: it hugs down, its cards are set to Fill, and every row is set to Hug after the cards are in, because the rows exist only then. Leave that out and cards overlap from the second row on.

**Traps for whoever re-verifies.**
- A page-grid token is one path per breakpoint in code and one Figma variable with a mode per breakpoint. A def names the `md` path, `figmaVarName` drops the breakpoint, and `refOfVar` puts `md` back. Anything that turns a variable's name into a token path by swapping slashes for dots misses `grid/*`.
- CSS measures a container's content box. The 768 and 1024 steps are on the space the row sits in, margins included, so the query container carries no padding. Put the margins on it and a 768 page steps at 816.
- The as-built record reads a grid's fields on a grid alone, so no other layer's record moved.

**Held for the owner.** The names, the copy, the title style, the placeholder card, where `smallColumns` lives and the borrowed tile drawing, all listed on the PR. Not tried in Figma: a space that differs from the gutter, two across on a phone, and an Image placeholder filling a column.

**A gate that had to learn something.** `lint-push-base.ts` replays a fold about component numbers from today's tree. This is the first PR since the last release to add a guaranteed token name, so the tree owed a token bump that belongs to a different fold, and the replay failed on it. `settleStamps` now settles that bump as it already settled pending deprecations (#4165).
