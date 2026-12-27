## (2026-12-25) — Studio's web page fetches Theme's Motion page once it is idle, 18 KB gzip (#4869)

**What changed.** Theme's Motion page, both panes, is now `dist/motion.js`, 21 KB gzip, fetched once the page has loaded and is idle, the way Start's review is. `dist/main.js` goes from 423,756 to 405,390 B gzip on `main` at be123aab. Motion opens offline as before. Opened before its file is here, both panes say "Opening Motion" and the page mounts when the file lands. The plugin bundles it as before.

**Why / what a diff cannot show.** Start's review had its own slot and its own loader. Both are now shared (`on-demand-slot.ts`, `web-on-demand.ts`), so a third part is one row in `PARTS`, one line in the loader and one in the plugin's `on-demand-parts.ts`. Each part borrows from `main.js` under names with a letter of its own.

**For the next lane.** A new module that only Motion uses belongs in Motion's `own` list in `on-demand.mjs`. Left out, it goes into `main.js` and takes a second copy of what it imports from the list with it, so the settings and the stage would each keep their own state; the build now stops there and names the module. A page opened by `openLater` (`frame.ts`) mounts a moment later on the web, so a test that opens one waits for its content. "Opening Motion" and the two failure sentences are a DRAFT for the owner.
