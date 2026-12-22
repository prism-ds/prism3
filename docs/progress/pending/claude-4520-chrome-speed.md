## (2026-12-22) — Each chrome shard runs as two processes in its CI job (#4520)

**What changed.** CI's three chrome jobs each start the suite twice, side by side, on half the shard's sections. The
halves are named in `chrome-shards.mjs` (`LANES`), `chrome-lanes.mjs` starts them, and each writes its own record.
`test:chrome-shards` reads those records as it read the shards', so a section in no lane, or in two, fails by name. No
section, assertion, job or requirement of `gates` changes, and `npm run verify` still runs three processes.

**Why this and not the issue's three speedups.** #4520 lists `load` for `networkidle`, a fake clock for the drawer, and
`need()` only when a click fails. Measured on 2026-12-22, the first and last are worth about a minute a shard together,
and the second is gone: #4992 S4 removed the drawer's timed collapse. The suite waits on one browser at a time, so it
kept about one of the runner's four CPUs busy. Two sections run together took no longer than each did alone.

**Two lanes, not more shards.** Six shards would mean three more jobs, each with about a minute of setup, in a queue
that already makes jobs wait, and six browsers at once in a local `npm run verify`.

**For a new section.** Add its id to the lane with the least measured time, which `test:chrome-shards` prints.
