## (2026-12-24) — Release notes and reports are pages, and every docs link is checked (#5983)

**What changed.** The Release notes and Reports cards opened raw markdown. Both are now drawn as pages by the renderer the guides use, at `/docs/releases/<version>.html` and `/docs/reports/<name>.html`. Every `.md` and `.json` address still answers. `test-docs-route.ts` follows every link in the files the site build writes, on every page kind, and fails on one that lands nowhere, or on one that opens markdown, JSON or text without its words saying so.

**What a diff cannot show.** The crawl found no broken link; what it found was raw destinations: the two cards, and the tokens guide's link to the release notes. The check reads the built files on disk rather than asking the route, so a page the build forgets fails it even when the dev server would draw one. It also resolves links into this repository on GitHub, and to this site by full address, against the tree, so a renamed README heading fails here. Links to any other site aren't fetched. The ecosystem map draws its links in the browser from `ecosystem.json`; `lint-ecosystem.ts` holds those.

These pages wear today's guide page on purpose. The owner's chosen look (Q-DS1) arrives with the shell PR, which restyles `_page.html` once for all of them.
