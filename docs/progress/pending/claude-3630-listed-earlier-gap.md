## (2026-12-22) — A Related list emptied by the once-rule is recorded as listed earlier (#3630)

**What changed.** `docGaps` gives a Related list its own reason, `listed earlier`, when the definition names components in it and earlier lists already draw every one. A list the definition leaves empty is still `empty`. `lint-component-docs.ts` holds the reason to the definition (`RELATED GAP`).

**What a diff cannot show.** The issue counted three such lists; there are four on this head, because definitions landed since. The gate works out the expected reason from the definition's own lists and its own copy of the list order, not from the section model, so a model that says `empty` again fails by name. It also fails if no definition has such a list, because the new reason would then be checked on nothing.

**What did not move.** Only `schema/component-maintainer.json` changes, and it does not ship. No page, prop or token moves.
