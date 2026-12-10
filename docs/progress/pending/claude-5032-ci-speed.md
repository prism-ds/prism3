## (2026-12-09) — CI speed: the installed tree cached under one held definition, and engine markdown off the site build (#5032)

The CI-speed PR of batch #5032. After review, the owner chose to trim it (decision A on #5222, 2026-12-09): runner-minutes
are the binding constraint. What lands: #4115's install cache, held to one definition, and #660. #3039 and #4108 are held.

### What changed

- **#4115: `node_modules` cached** (`actions/cache/restore` and `save`), keyed on the Node version, the lockfile and
  every manifest. A manifest edit misses, so `npm ci` still checks it against the lockfile. The tree is saved straight
  after `npm ci`, before anything can write into it, and the skip lives in the step's shell, because `lint-doc-gates`
  arm 10 allows no `if:` on a `run:` step.
- **`lint-doc-gates` arm 11 (#5222 review S2).** The key is copied into six jobs, and nothing held the copies. The
  review dropped the lockfile from one job's key and every gate passed. That job would then save its own entry and,
  after the next lockfile change, restore a stale `node_modules`. Arm 11 compares each installing job, field by field,
  with three steps typed in the gate (`INSTALL_STEPS`), and holds the key to every input `npm ci` reads
  (`INSTALL_KEY_INPUTS`). Mutated by dropping the lockfile from `chrome-shards`' key: fails by name.
- **#660: `packages/engine/*.md` joins `EXCLUDED_PATHS`** in `vercel-ignore.sh`. `vercel-ignore-check.mjs` holds it
  against every site input, and two literal arms pin it: the README skips, and markdown one level down still builds.

### What the measurement says, corrected

The first version of this PR measured the cache against main runs from before #5203. Since #5203, `setup-node`'s
download cache is warm, and `npm ci` takes 2-6 s a job (main runs 48299010202 and 48304971169), not 26-48 s. The restore
takes 1-4 s (run 48347784684), so a hit saves 0-3 s a job today. The cache earns more only when `npm ci` is slow again.
The first version's two-shard `plugin-test` job cut the wall clock to 26.6 min, against 28.2-28.4 min on those two
runs. But it raised runner-minutes to 126.2, against 111.1 and 117.0 (+8-14%), so it is dropped.

### Held

- **#3039, the plugin shim tests in shards.** Two shards each pay about a minute of setup and their own Chromium
  install, which costs runner-minutes for wall clock, and the owner decided runner-minutes win. The shim tests run in
  `plugin` again, as on main.
- **`chrome-shards` at depth 1.** Reverted to `fetch-depth: 0`, the owner's 2026-11-19 decision on #4115 ("keep
  full-depth checkouts in every job for now"). Every job's checkout is as on main.
- **#4108's fold of `chrome-shards` into `gates`.** It edits `all-gates.sh`'s `EXEMPT_JOBS` and puts a conditional
  step into the aggregator, which this lane's brief kept out of scope. Measured at 2-4 s a hop, it saves about nothing
  until runners are contended again.
