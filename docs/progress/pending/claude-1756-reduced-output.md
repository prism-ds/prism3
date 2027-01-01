## (2027-01-01) — Reduced motion drops delays and spring curves, and a typed distance opens again (#1756, #7066)

Q-MH6 A. No default brand sets a delay or a spring on a preset, so no committed output moves; the engine test builds a
brand that does.

- **The overlay reads the tree, not the base.** The conforming base omits a spring's `linear()` easing (#642), so which
  halves play a spring can only be read from the tree.
- **The curve that takes a spring's place** is the preset's own default role, `exit` for an exit half.
- **A Figma reduced entry on a delayed preset binds no delay variable** and is written 0, rather than binding the
  hidden `duration-ms/0` primitive (Q-MS1 A).
- **A spring's Tailwind easing row now reads a variable** (`--motion-ease-<preset>`), since `@theme inline` gives no
  later rule a way to reach a literal, the same reason as the durations (#4752).
- **For the `hold` delay (the row 6 PR):** it is a preset delay like any other here, so it would drop too. Whichever of
  the two lands second decides whether it stays.
- **#7066:** the repair reuses the refusal's nearest-step helper, so the two can't name different steps.
