## (2026-12-24) — The docs site wears the look of our Figma docs sheets (#5983)

**What changed.** Every `/docs` page but the ecosystem map now has one shell: a rail of links, a path line, a large title with the page's sections under it, a foot, a skip link, and a Menu drawer on a small window. The home page, guides, release notes, reports and a new 404 page share it. The look is the owner's choice on Q-DS1, direction B. `docs.css` is rewritten; its ten hand-picked colors are replaced by the Prism3 example brand's own.

**Staying one look.** `apps/studio/docs-look.ts` is a small table typed from the spec: each text role's size and weight, and each color role's token. `apps/plugin/test-docs-parts.ts` holds the Figma sheets to it and `test-docs-look.ts` holds the site to it, so a title that changes size on one side fails until the table and both sides agree. Neither side imports it, on purpose: a table read by its subject would agree with whatever the subject says.

**What a diff cannot show.**
- `docs/public/index.html` is now the home page's content only, and `docs/public/_page.html` is the page around everything. What `/docs/` serves is the two together.
- `lint-ecosystem.ts` used to require `docs.css` to repeat the ecosystem map's colors. It now holds the docs' own text pairs to 4.5:1, and `test-docs-look.ts` holds the values to the emission. The map keeps its colors until its own PR.
- Built around the open questions: the face is one line in `docs.css` with no font file (Q-DS11), the rail keeps today's guide order (Q-DS6), the home page keeps today's content (Q-DS9), and there is no search control (Q-DS7).
- The drawing's theme button switches Light and Dark. This one steps through Auto, Light and Dark, because the first pass listed Auto among the things that stay.
- `docs.js` turns `/docs/releases` into `/docs/releases/`. Vercel answers both, and without the slash every relative link on the page would break.
