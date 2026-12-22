## (2026-12-22) — The token CSS gives a phone the phone heading sizes: a mobile `.media.` overlay (#4152)

**What was wrong.** Each fluid type style has a phone size and a desktop size, and the phone one lived only in the canonical tree's `$extensions`. The conforming projection drops those, so the shipped CSS set every heading at its desktop size at every width.

**The fix (owner decisions, 2026-11-19 and 2026-12-22).** Every brand emits `out/<brand>.mobile.media.tokens.json`, named the way #4146 decided. `sd.ship.mjs` builds it as `dist/prism3/mobile.css` under `@media (max-width: 767.98px)` and joins it after the theme blocks, before reduced motion. The rest of each brand's joined CSS is byte-identical to `main`'s, measured on all five example brands. No token added, no name moved, `CONTRACT_VERSION` unchanged.

**Three traps.**
- **A type style is one composite, so restating its size restates its slant.** The shared rule covers every theme, and Brand B's headings are italic where the light ones are upright. With the one file the issue describes, Brand B would have turned upright on phones. A mode whose phone values differ from the base's gets `<brand>.mobile.<mode>.media.tokens.json`, and a rule on its own selector after the shared one. Dark also applies by system preference, so a dark that re-sizes type gets a rule under both queries.
- **Tracking is baked in px at the desktop size (#4128).** Re-pointing `fontSize` alone would have shipped desktop letter spacing in the DTCG file. `buildMobileMedia` moves the sizes in the canonical tree first and resolves tracking after. The CSS shorthand carries no tracking, so only `test.ts`'s arm sees this one.
- **A Playwright viewport is always a whole number**, whatever `deviceScaleFactor` says, so a test through `setViewportSize` can't tell `767px` from `767.98px`. The gate gets its fractional widths from a browser launched at a device scale of 1.1 (767.27, 768.18) and a zoomed frame (767.98), and reads each width back before measuring.

**Held by.** `lint-mobile-type.ts` (new, Chromium, studio job): every type style's computed size, line height, letter spacing, slant and weight, in every theme and import order, for the example brands and two planted ones. `check-package.mjs` [MOBILE]: the rules, their order and specificity, in the installed package and harbor. `test.ts` [#4152]: the DTCG files.

**Not changed.** The studio's download and `export_theme`'s `tokens` files hold no `.media.` overlay, as before; `export_theme`'s `css` has the phone sizes. The shadcn and Tailwind themes carry no type sizes, and the studio README now says so.
