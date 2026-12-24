## (2026-12-24) — The docs site has search (#5983)

**What changed.** A Search button in the top line, or `/` anywhere, opens a panel over the page. It finds components, pages and their sections, and every token of the Prism3 example brand; a token result lands on its row (Q-DS7). No dependency: the site build writes one file, `/docs/search.json`, and `docs.js` fetches it the first time search opens.

**What a diff cannot show.**
- The index has titles, headings and first lines, not the body of a page. A word that is only in the body, such as "Clean up", finds nothing.
- It is about 27 KB compressed. The `###` headings of a report or a release note and the headings of a component's page are left out: they are names with entries of their own, or the same words on every page.
- `test-docs-search-panel.mjs` drives the panel in a browser, in `test:smoke`. Its first run caught Escape emptying the field instead of closing the panel, which is what a browser does in a search field.
- There is no sitemap: it needs the site's public address, which nothing in the repository holds.
