## (2026-12-09) — CI speed: the plugin shim tests in shards, the installed tree cached, chrome-shards at depth 1 (#5032)

The CI-speed PR of batch #5032: #3039 and #4115 fixed, #660 scoped, #4108 held.

### What the measurement said first

Five main push runs (2026-12-09) took 28-40 minutes of wall clock, and the `plugin` job set every one of them:
1656-2391 s against 1126-1520 s for the slowest chrome shard. Queue time was 2-4 s per hop in all five, so #4108's
re-entries cost nothing in today's quiet regime. Inside `plugin`, the `Plugin shim tests` step took 1205-1782 s.

**A trap for whoever re-measures this.** The step log's line times seemed to give 1177-1738 s of it to
`test-write-components.ts`, and this PR's first draft sharded on that. It was wrong. The suites' output reaches the log
in bursts: the `▶` lines of `test-stroke-in-layout.ts`, `test-update-components.ts` and `test-update-apply.ts` were
stamped in the same millisecond, so the whole gap read as the first suite's. The first sharded CI run (48320263731) said
what each suite takes on its own: `test-write-components.ts` 131 s, and `test-update-apply.ts` **1509 s** of the other
shard's 1565 s. Time a suite by running it alone, never by subtracting log stamps.

`test-update-apply.ts` takes 126 s locally (90 s of CPU), so it runs about 12 times slower on CI. The step doubled
between 2026-11-20 (796 s) and 2026-11-28 (1547 s). That gap is not a CI-config question; it is #5221, under #5032.

### What changed

- **#3039: `plugin-test`, a matrix job beside `plugin`.** `run-suites.ts` reads `SUITE_SHARD` and an app's
  `suite-shards.json`: shard 1 is `test-update-apply.ts`, shard 2 every other suite (about 3 minutes on CI). `shardDefects`
  holds the map to `suites.json`, the chain `test` runs (never the map's own union), on every run whole or sharded, and
  fails by name on a suite in no shard, in two, or a shard naming a file that is not a suite. `verify.ts` runs the shards
  side by side, as it does chrome's, so `shardMapProblems` holds CI's matrix to the map. A bare
  `npm run -w @prism3/plugin test` still runs every suite once. The map is JSON, read synchronously: `test.ts`'s #4197
  arm runs a copy of `run-suites.ts` where it loads as CommonJS, and the first draft's `await import` of a `.mjs` map
  failed it there. The slow file itself is not split; #5221 is the lever.
- **#4115: `node_modules` cached** (`actions/cache/restore` and `save`), keyed on the Node version, the lockfile and every
  manifest, so a manifest edit misses and `npm ci` still checks it against the lockfile. Saved straight after `npm ci`,
  before anything can write into the tree. The skip lives in the step's shell, because `lint-doc-gates` arm 10 allows no
  `if:` on a `run:` step.
- **#4115: depth 1 in `chrome-shards` only.** The first draft also took `chrome` and `surfaces` shallow, on a reading of
  the code that said only the release build fetched. Logging every git call the three jobs' steps make (a `git` first on
  `PATH`) proved that wrong: the plugin's DEV build runs `git fetch origin main` and `rev-list --count` too (`behindCheck`,
  a warning that never fails the build). From a depth-1 clone that fetch pulls main's history down anyway, so the two jobs
  that build the plugin keep full depth and say why. `chrome-shards` made no git call at all. `studio`
  (`lint-shadcn-contrast.ts`), `plugin` (the release build's behind-count) and `plugin-test` (`test-loose-host.ts`) read
  history and stay at full depth, each comment naming the reader.
- **#660: `packages/engine/*.md` joins `EXCLUDED_PATHS`.** `vercel-ignore-check.mjs` holds it against every site input,
  and two literal arms pin it: the README skips, and markdown one level down still builds.

### Held

- **#4108's fold of `chrome-shards` into `gates`.** It edits `all-gates.sh`'s `EXEMPT_JOBS` and puts a conditional gate step
  into the aggregator (arm 10 refuses a step `if:`), and this lane's brief kept the merge rule out of scope. Measured at
  2-4 s a hop, it saves about nothing until runners are contended again. The `changes` hop is the docs-only exemption's,
  also out of scope.
- `plugin-test` is added to `EXEMPT_JOBS`: the exemption's rule (every browser job skips on a docs-only PR) is unchanged,
  and `lint-doc-gates` requires a new browser job carrying the `if:` to be listed.
