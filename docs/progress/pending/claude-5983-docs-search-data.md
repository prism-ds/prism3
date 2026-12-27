## (2026-12-24) — The docs site has a search index, not yet on a page (#5983)

**What changed.** `apps/studio/docs-data/search.mjs` reads every page the site serves and gives its title, first paragraph and headings. Nothing loads it yet: whether the site has search, and which kind, is Q-DS7.

**What a diff cannot show.** It asks the docs route for the pages instead of keeping a list, so component and token pages join the index when they join the site. `test-docs-search.ts` compares it with the files the site build wrote. Body text is left out: the index is 92 KB before compression, most of it the token usage report's headings.
