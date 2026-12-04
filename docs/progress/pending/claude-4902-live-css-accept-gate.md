## (2026-12-04) — CI runs the live-css accept path end to end (#4902)

`lint:live-css` holds `styles.css` against `live-css.json` and never sweeps. Nothing in CI ran the path that writes that baseline, `lint-live-css.mjs --accept`. So #4894's first head broke the accept with every gate green: the sweep's fingerprint was read from the source file, a frame holds the minified sheet, and the accept refused with "test:smoke opened no frame carrying apps/studio/src/styles.css". The #4894 review found the gap (comment 7403505636).

A new step, "The live-css accept path sees every corner's frame (#4902)", runs `npm run -w @prism3/studio check:live-css-accept`. That is the real accept with `--dry-run --suites test:smoke,test:verdict,test:start`, so it writes nothing. It rebuilds both bundles, rides the three suites under the sweep, and fails by name when a suite opens no frame the sweep recognizes, when one of the four corners (web and figma, light and dark) drew no frame, when the sweep would forget a live rule, or when it would hold fewer live rules than `MIN_LIVE` (150), the floor `lint:live-css` holds the baseline to. That last refusal is new in `accept()` itself (#4920 review): a sweep that recognized every frame but recorded no hit passed the dry run with "would hold 0 live", and a real accept would have written that baseline. It fires before the dry-run pass and before any write, and reuses the one `MIN_LIVE` constant. It runs in the `surfaces` job, where both builds and Chromium already are. It is registered in `verify.ts` (after both builds, limit 1800 s), `CONTRIBUTING.md` §3, the PR template and `CLAUDE.md`.

### Why these three suites
- `test:chrome`, the fourth suite a real accept rides, is left out for time: CI shards it three ways, 677 to 1229 s a shard.
- `test:smoke` plus `test:start` alone also reaches all four corners and holds the same 324 live, 97 dead (474 s here, against 739 s for three). `test:verdict` stays in because `surfaces` is off the critical path: 332 s on the last main run, against `plugin`'s 1961 s and `chrome (3)`'s 1229 s. It adds runner minutes, not wall time, and keeps verdict's frames recognized.
- Cost, measured in a 4-CPU cloud container: 739 s for the step, exit 0, `✓ live-css --accept --dry-run: would hold 324 live, 97 drawn by no page. Nothing written.` On CI the suites alone took smoke 268 s, verdict 257 s and start 97 s on the last main run, so `surfaces` should land near 1050 s, still under `plugin`.

### Mutations
- #4894's original bug put back: `sweepFingerprint()` reads the source text instead of `minifyCss()`'s output. The new step fails by name with `✗ live-css --accept: test:smoke opened no frame carrying apps/studio/src/styles.css; the sweep cannot see that suite.`
- The sweep records no hits (`live-css-sweep.mjs` never calls `__liveCssHit`). Before the floor this passed with "would hold 0 live"; now it fails by name with `✗ live-css --accept: the sweep found 0 live rules, under the floor of 150; it drew too little to be a baseline.`

### Limits
- `test:chrome`'s frames are not swept here. A defect that breaks the sweep only inside that suite would still pass.
- The step checks that the accept CAN run and refuses what it should. It does not check that the committed `live-css.json` equals a fresh sweep. The baseline legitimately lags new rules until someone accepts, and `lint:live-css` prints that count every run.
