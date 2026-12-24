## (2026-12-24) — The docs site's component pages have their data (#5983)

**What changed.** `apps/studio/docs-data/components.mjs` reads the engine's `components.ai.json` and returns the 73 components that get a page, with the text each page may show. Nothing is drawn yet: the pages wait on the owner's look and Q-DS3.

**What a diff cannot show.** The fields are an allow-list, and `test-docs-components.ts` types its own lists of shown and withheld fields, so a field the engine adds fails by name until someone decides which it is. The site build runs in plain Node, so this reads committed JSON rather than importing the engine's TypeScript.
