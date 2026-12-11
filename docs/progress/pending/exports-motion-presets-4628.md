## (2026-11-30) — The shadcn/ui and Tailwind themes carry the brand motion presets (#4628)

Owner decision Q-ME8 A filed this apart from the motion editor. The two web themes #4609 exports carried no motion:
a Tailwind consumer had no `duration-*` or `ease-*` utility per preset, and a shadcn consumer got stock motion.

### The change

- **`projections/tailwind.ts`** adds `TAILWIND_MOTION`: per preset, `transition-duration-<preset>` →
  `motion.preset.<preset>.duration` and `ease-<preset>` → `motion.preset.<preset>.easing`, in the engine's preset
  order. `TAILWIND_MAP_VERSION` is 1.1.0 (names added). `projections/shadcn.ts` spreads the same rows into
  `SHADCN_THEME_VARS`, so the registry item's `cssVars.theme` carries the same keys.
- **`web-themes.ts`** writes them as literals, as it writes the radius rungs: motion does not vary by mode, so a
  `var()` would buy nothing. `durationCss`, `cubicBezierCss` and `motionValue` read them, and refuse anything else
  by name.
- **A spring-eased preset.** A brand can play a preset on a spring (`presets: { press: { easing: 'spring.snappy' } }`).
  That easing is a `linearEasing`, which DTCG has no type for, so the consumer handoff leaves it out and it lives
  only in `<brand>.css-only.json`. The first build threw `motion.preset.press.easing is not in the handoff` on
  #4571's isolation test. The handoff now carries the CSS-only source (`handoffOf`'s fourth argument: `buildCssOnly`
  in memory, `<brand>.css-only.json` on disk), and `--ease-press` is the spring's `linear()` curve. No committed brand
  plays a preset on a spring, so `test.ts` holds this with a synthetic brand.
- **#4571's motion-isolation test** treated the web themes as non-motion parts. Their preset rows now go to the
  motion side of the comparison, and every other byte of each file is still held.

### What holds it

`check:shadcn` (`packages/tokens`) gains two arms. Neither imports the engine. Both list the presets from each brand's
full `<brand>.tokens.json`, not from the map, so a preset the engine adds is covered with no edit to the gate:

- **`[MOTION]`**: the Tailwind theme's `@theme inline` block and the registry item's `cssVars.theme` each carry both
  keys per preset, at the duration (in ms) and the curve (the four control points, or a `linear()` string) read from
  the tree with the gate's own alias walk.
- **`[MOTION-UTILITY]`**: the pinned stock CLI (`@tailwindcss/cli` 4.3.3, no new dependency) compiles
  `duration-<preset>` to `transition-duration` and `ease-<preset>` to `transition-timing-function` at those values.
  Tailwind v4 documents `--ease-*` but not `--transition-duration-*`, so a Tailwind release that stops reading
  either namespace fails here by name.

### Traps

- **`--duration-<preset>` makes no utility** in Tailwind 4.3.3: there is no `--duration-*` namespace. The scoping lane
  found it; the owner chose `--transition-duration-<preset>` (comment 7293523768, A).
- **`SHADCN_MAP_VERSION` stays 1.0.0.** It versions the pinned per-mode set `shadcn-vars.ts` holds, which this does
  not move; raising it would fail that gate's `MAP VERSION RAISED WITH NO NAME MOVED`.
