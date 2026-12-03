## (2026-12-03) — The Tailwind and shadcn/ui themes honor reduced motion (#4752)

#4628 and #4760 gave the two web themes each motion preset's duration and easing, enter and exit, as literals in
`@theme inline`. The reduced duration stayed out. The investigation on #4752 showed why the owner's first shape (a media
override of the same keys) is inert: `@theme` refuses an `@media` inside it, and under `inline` every utility carries
the literal, so no later rule reaches it. The owner chose option A and the names on 2026-12-03 (comment 7363447441).

### The change

- **`projections/tailwind.ts`** adds `motionDurationVar` (`transition-duration-<p>[-exit]` → `motion-duration-<p>[-exit]`),
  `TAILWIND_MOTION_DURATION_VARS` (each variable with its full and its `-reduced` role) and
  `TAILWIND_REDUCED_MOTION_MEDIA`. `TAILWIND_MAP_VERSION` is 1.3.0 (17 names added per brand: 12 presets, 5 exits).
- **`web-themes.ts`**, still the one serializer every surface runs (#4609): the Tailwind file writes the variables at the
  full duration in `:root`, then `@media (prefers-reduced-motion: reduce) { :root { … } }` at the reduced ones, then
  `@theme inline { --transition-duration-<p>: var(--motion-duration-<p>) }`. The registry item writes the same rows
  into `cssVars.light`, the same `var()` into `cssVars.theme`, and the media rule into `css` beside the focus rules.
  Easing rows stay literals. The plain `shadcn/<brand>.css` is unchanged.
- **Versions.** `CONTRACT_VERSION` doesn't move: the guaranteed surface is DTCG token paths, and every
  `motion.preset.*.duration-reduced` (exit halves included) was already in `token-contract.json`. The new names are
  export names, versioned by `TAILWIND_MAP_VERSION`. `SHADCN_MAP_VERSION` stays 1.0.0: it versions shadcn's own pinned
  variable set (`shadcn-vars.ts`), which this doesn't touch.
- **`apps/studio/README.md`**: the **Motion.** paragraph says the `duration-` utilities slow under reduced motion and
  names the variables. Draft copy, the owner's to settle.

### The shadcn CLI check (decision 3's condition)

shadcn 4.23.0, the version `shadcn-vars.ts` already names, was run on the generated item in a scratch project, network
cut off. It writes the item's `css` `@media` block into the consumer stylesheet unlayered, after `:root`, so option A
holds for shadcn too and decision 3's fallback wasn't needed. Compiled with `@tailwindcss/cli` 4.3.3 and measured in
Chromium, every `duration-*` utility went from the preset's duration to its `duration-reduced`. The CLI also echoes
each `motion-duration-*` key into `@theme inline` as `--k: var(--k)`; Tailwind puts that self-reference in
`@layer theme`, where the unlayered `:root` row beats it. The measurement includes that.

### What holds it

- `check:shadcn` (engine job, no engine import): `[MOTION]` and `[MOTION-UTILITY]` follow exactly one `var()` hop, to
  the variable name typed from the decision, in the theme's `:root`, the item's `cssVars.light` and the compiled
  `:root`. `[COLLIDE]` also scans the reduced-motion `:root` and every variable the item writes against the shipped
  `--pds3-*` names.
- `lint-shadcn-roundtrip.ts` `[REDUCED]` (studio job, where Chromium is): each brand's two themes are compiled by the
  pinned CLI, the item through `shadcnConsumerCss` (the shape shadcn 4.23.0 was seen to write), and each utility's
  computed `transition-duration` is read under `no-preference` and `reduce` against the tree's `duration` and
  `duration-reduced`, listed from the tree. That's 340 reads, held as a count, plus a premise per brand that some
  reduced duration differs from its full one.
- `test.ts` `#4752`: the rows and the rule in both files for one brand.

### Traps

- **The shadcn CLI isn't a dependency.** This lane couldn't change the lockfile, so `[REDUCED]` models the CLI's
  output rather than running it. If a later shadcn writes `css` differently (layered, or before `:root`), the
  model wouldn't notice. Pinning shadcn in `packages/tokens` and running `shadcn add` in the arm would close that.
- **Reduced can equal full.** On the corpus, `state`, `pop`, `pop-exit` and `press` are already at or under the
  reduced ceiling, so their rows don't move. The premise needs only one row per brand that does.
