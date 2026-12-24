## (2026-12-24) — A theme named `base` is in the token CSS (#5806)

**What changed.** A brand with a theme named `base` gets its `[data-theme="base"]` rule, and the light defaults are written once. In `sd.ship.mjs`'s per-mode files, `base.css` stays the light defaults and the theme is `base.theme.css`.

**Why / what a diff cannot show.** The CSS build used the string `base` for the light defaults, so the theme was read as a second copy of them. The defaults now go by `:root`, which no mode can be called, since a mode's name is a slug. It stays a string because `test.ts` reads the list as names. `sd.consumer.mjs` and `sd.platforms.mjs` use the same string, and are left as they are: they build only the engine's own committed brands, never a client's, and none of those has a theme named `base`.
