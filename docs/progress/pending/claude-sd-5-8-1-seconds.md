## (2026-12-21) — Style Dictionary 5.8.1: the token CSS writes durations in seconds and alphas unrounded (#5202)

`packages/tokens` moves from Style Dictionary 5.5.0 to 5.8.1. Owner decision C1 accepts the two things that changes in the shipped CSS, and `docs/35` §9.5 records it. The engine's DTCG and every committed artifact stay as they were.

- **What moved, measured** by building `dist/` under both versions and comparing line by line: 301 lines of `prism3.css`, all durations (126, `200ms` to `0.2s`) or alphas (175, `0.1` to `0.102`). Nothing else.
- **Both gates compare a duration as a time.** `check-platforms.mjs` holds the CSS and SCSS duration to a typed number of ms, in either unit. `check-package.mjs` reads both sides into ms, with the expected side still coming from the engine's tree. A bare number with no unit fails both.
- **The alpha is now pinned.** No gate noticed `0.1` becoming `0.102`, because `check-package.mjs` rounded alphas to two decimals. It now reads three, the precision an 8-bit alpha needs. `check-platforms.mjs` also gains a typed literal per brand. Ref Legacy's is `0.1`, because its palette is authored that way, so the pair also shows that the alpha is carried rather than snapped to 8 bits.
- **The version matrix's floor stays at 5.4.0.** The tool required the lockfile version's exact verdicts, so `200ms` against `0.2s` alone would have moved the floor to 5.8.0 and told consumers on 5.4 that they need a preset. It now compares what the gate pins: whether each type is usable. 5.3.3 still falls below, on CSS and SCSS dimensions and shadows.
- **The bump clears five advisories.** The glob and minimatch rows in `docs/dependency-advisories.md` are gone, and `test.ts` fails if an installed copy falls back into their ranges.
- **Class: minor.** No artifact in `out/` moves, so a patch would pass the gate. But `cli.ts --css` and `export_theme` hand a client different values, and minor is the class for any behavior change.

**Trap.** Style Dictionary 5.8.1 reads a duration object in CSS and SCSS, but still writes `[object Object]` in Android, where the string gives a usable `200ms`. So durations stay strings (#4123), and `packages/tokens/README.md` now says why for this version.
