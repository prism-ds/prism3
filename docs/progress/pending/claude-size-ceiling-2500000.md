## (2026-12-06) — The plugin main thread's size ceiling rises to 2,500,000 bytes (#4233)

The owner confirmed one ceiling in `apps/plugin/size-budget.json` on 2026-12-06, on #4233. `plugin-release-main`
(`apps/plugin/release/main.js`, raw bytes) goes from 2,350,000 to 2,500,000. The other four ceilings, and the
file-wide `"status": "draft"`, stay as they were. The entry's `why` names the decision, and so does the header of
`test-size-budget.ts`.

### Why it moved

The budget exists to catch a large jump nobody meant. Before #4995, the release main thread had about 2.4 KB of
headroom, so ordinary plugin PRs were about to fail it with no accidental growth to point at. #4995 trimmed 66 KB
first, with no change in behavior, so the raise doesn't hide anything that could have been cut. #5000 tracks making
that trim structural. Measured on this branch: 2,281,574 B, which leaves 218,426 B (91% of the ceiling).

### The gate still bites

A 300 KB string constant exported from a module the plugin's main thread imports fails
`plugin-release-main: apps/plugin/release/main.js is within its ceiling` by name, with the reading over 2,500,000 B.
