## (2026-12-22) — The Engine README describes the motion the engine emits (#5744)

**What changed.** The README's Motion section is rewritten: reduced motion is the shorter of each step and 100ms, never 0, with the two loops slowed to 2600ms; four springs, not three; presets in place of a `transition.*` group that doesn't exist. `container.max` is given as 1440px by default. The same old reduced-motion rule is corrected in `theme-motion.ts`'s header and `docs/01-token-architecture.md`, and one comment in `emit-dtcg-overlay.ts` names the real transition path.

**Why / what a diff cannot show.** The reduced-motion line mattered most: a reader would have built "large movement disappears", where the engine swaps it for a short fade. `container.max` is a brand's to set, so the README can't state one number for all: the default is 1440px, one example brand sets 1280px and the reference brand 1920px. The old 1280 still matches that example brand, so it looked right in one place.

**Held now.** `test.ts` `#5744` reads the README's two sections against the committed default tree, so a spring, curve, cap or container size that moves without the README fails by name. `docs/05-token-coverage-roadmap.md` keeps its line about the 2026-06-27 build: it records what shipped then.

No emission, behavior or shipped file changes, so there is no change note.
