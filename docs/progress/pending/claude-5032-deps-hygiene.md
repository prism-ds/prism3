## (2026-12-09) — Deferred dependency updates, measured: no bump is a lockfile-only change, and the Style Dictionary floor is now 5.5 (#5202)

The dependency updates #5032's security PR deferred (#5202), each tried and measured. None of them lands as a lockfile-only bump, so this PR moves no dependency. It does rerun the Style Dictionary version matrix and correct what it found.

- **style-dictionary stays on 5.5.0.** 5.8.0 changes the shipped token CSS, and both `check:package` and `check:consumability` fail on it by name:
  - Durations are written in seconds (`200ms` becomes `0.2s`, from 5.7.0).
  - Alpha colors are quantized to 8 bits (`0.05` becomes `0.051`, from 5.5.3).
  - Measured by building `sd.ship.mjs` under each release, so the newest byte-identical one is known: 5.5.2. Taking anything later is a decision about the values a client installs, so it's open on #5202.
- **playwright stays on 1.62.1.** 1.65.2 moves Chromium from 151 (revision 1234) to 159 (revision 1255). `FINGERPRINTS` (`test-bounded.mjs`) has a table only for the current build's id, so test-chrome's two #4465 arms would fail until it's re-seeded from planted waits on Linux. Filed as #5234.
- **The Specs-schema pin stays on 0.39.0.** The owner decision on #4142 is still open.
- **The matrix rerun moved the floor.** `tools/sd-version-matrix/matrix.mjs` now measures 5.8.0 too.
  - Since the October run (#2424), the engine writes some colors and dimensions as DTCG objects (`{ colorSpace, components, hex }`, `{ value, unit }`). 4.x and 5.0.0 print those as `[object Object]`, and 4.x throws on native.
  - The minimum version that needs no preset is now **5.5.0**, not 4.0.0. `packages/tokens/README.md` and the `check-platforms.mjs` header now say so.
- **`npm audit` reports three advisories the register doesn't name** (two on glob, one on minimatch), on the same installed versions as `main`. Adding them is a new decision, so they're filed as #5236.
- **Trap for the next lane.** A Style Dictionary bump is not judged by the matrix. The matrix reads verdicts per type, and 5.5.3's alpha change moves no verdict. Judge a bump by the shipped bytes: build `sd.ship.mjs` under the old and new release and diff `dist/`. Then run `check:package`.
