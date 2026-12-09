## (2026-12-09) — Deferred dependency updates, measured: no bump is a lockfile-only change, and the Style Dictionary floor is now 5.4 (#5202)

The dependency updates #5032's security PR deferred (#5202), each tried and measured. None of them lands as a lockfile-only bump, so this PR moves no dependency. It does rerun the Style Dictionary version matrix and correct what it found.

- **style-dictionary stays on 5.5.0.** 5.8.0 changes the shipped token CSS, and both `check:package` and `check:consumability` fail on it by name:
  - Durations are written in seconds (`200ms` becomes `0.2s`, from 5.7.0).
  - Alpha colors are quantized to 8 bits (`0.05` becomes `0.051`, from 5.5.3).
  - Measured by building `sd.ship.mjs` under each release, so the newest byte-identical one is known: 5.5.2. Taking anything later is a decision about the values a client installs, so it's open on #5202.
- **playwright stays on 1.62.1.** 1.65.2 moves Chromium from 151 (revision 1234) to 159 (revision 1255). `FINGERPRINTS` (`test-bounded.mjs`) has a table only for the current build's id, so test-chrome's two #4465 arms would fail until it's re-seeded from planted waits on Linux. Filed as #5234.
- **The Specs-schema pin stays on 0.39.0.** The owner decision on #4142 is still open.
- **The matrix rerun moved the floor.** `tools/sd-version-matrix/matrix.mjs` now measures 5.8.0 too, and 5.3.3 and 5.4.0, the releases either side of the floor.
  - Since the October run (#2424), the engine writes some colors and dimensions as DTCG objects (`{ colorSpace, components, hex }`, `{ value, unit }`). 4.x and 5.0.0 print those as `[object Object]`, and 4.x throws on native.
  - The minimum version that needs no preset is now **5.4.0**, not 4.0.0. It is the earliest version that gives 5.5.0's per-type verdicts on every platform, the ones `check-platforms.mjs` pins. 5.3.3, the last release before it, carries every token but breaks CSS and SCSS dimensions and shadows.
  - Review caught the first version of this fix stating 5.5.0. That was the earliest version *sampled*, and carrying every token was the tool's only test, though 5.1-5.3 carry every token and still break values. The tool now takes the floor from the lockfile version's verdicts and names the version measured just below it. `check-platforms.mjs` gains a `[FLOOR]` arm, which holds every floor the README or its own header states to the report, and fails if the report doesn't bound the floor from below.
- **The three glob and minimatch advisories `npm audit` reports** are already in the register: #5220 added them, closing #5209. #5236, filed by this lane before #5220 landed, is closed as its duplicate.
- **Trap for the next lane.** A Style Dictionary bump is not judged by the matrix. The matrix reads verdicts per type, and 5.5.3's alpha change moves no verdict. Judge a bump by the shipped bytes: build `sd.ship.mjs` under the old and new release and diff `dist/`. Then run `check:package`.
