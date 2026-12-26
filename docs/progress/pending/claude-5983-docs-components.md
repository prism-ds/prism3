## (2026-12-24) — Every component has a page on the docs site (#5983)

**What changed.** `/docs/components/` lists every component by group, and each has a page: when to use it, anatomy, styles, usage, content, accessibility, props and related components, in the order the owner approved (design pass 3). Its specs are a page of their own (Q-DS12 A). The rail has a Components group, which opens at the component you are on. The engine's markdown for each is served beside its page, at `components/<id>.md`.

**Where the words come from.** A page is drawn from the engine's own `out/components/<id>.md`, so nothing is written twice. `test-docs-component-pages.ts` looks for every string of the engine's other file, `components.ai.json`, on the drawn page. A section the engine adds stops the site build until `docs-components.mjs` says where it goes.

**What a diff cannot show.**
- The renderer now reads `\|` in a table cell, a backslash before a sign, and a list or a paragraph inside a list item. That also repairs the Props vocabulary report, whose Types column was split at every bar. No other page changed.
- Two things differ from the drawing. "Avoid when" is the engine's sentence rather than a table, because few are written so that one could be made from them. The rail lists the whole group, not the first six.
- The purpose line isn't drawn: the line under the title says the same.
- A long token name in a component page's table may break after a dot or a slash, so no table scrolls sideways at 1280 or 380. Around 1024 some still scroll inside their own box, and `docs.js` gives any such table keyboard focus.
- There are no pictures of components yet. They come with the drawing function in #6412 (Q-DS2).
- The Do and Don't pills need the look's four status colors, and two are see-through in dark. `lint-ecosystem.ts` measures those over the page.
