## (2026-12-29) — The `soft` spring, and a spring preset's combined transition (#1756)

Q-MH4 A, with the name the owner approved. The value is damping 1, stiffness 200 (about 2.25 Hz): the owner
chose it for now on 2026-12-31. The external team's frequency, which the first answer named as the source, isn't
recorded; if it comes, stiffness is (2π × Hz)² at mass 1, one line in `SPRINGS` plus regen.

The combined value: a spring preset's composite is `springTransition`, which the DTCG projection omits (#642), so the
CSS build had no `--…-motion-preset-<name>-transition` for it. It now goes into the CSS-only source typed `transition`,
and stock Style Dictionary's shorthand joins the three slot references. No custom transform.
