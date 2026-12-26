## (2026-12-24) — Search engines can find every docs page (#5983)

**What changed.** The site build writes `sitemap.xml`, which lists Studio and every page of the docs, and a `robots.txt` that names it. Both are at the site's root, and neither is committed: a page the site gains is on the list with nothing to add.

**What a diff cannot show.** The site had no `robots.txt`, which search engines read as "everything is allowed"; the new one says the same. The public address is typed once in `docs-route.mjs`, and the test holds it to the one in `README.md`.
