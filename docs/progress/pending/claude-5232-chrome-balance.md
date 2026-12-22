## (2026-12-21) — The chrome suite's three shards are even again (#5232)

**What changed.** Eight sections move out of chrome shard 3: `20`, `24`, `30b` and `45` to shard 1, and `10`, `19b`,
`35` and `3129` to shard 2. Nothing else moves, and no section, assertion, gate or CI job changes.

**Why.** Shard 3 had gained most of the sections added since #2898 balanced the map. Over three green merge-queue runs
on 2026-12-21 (50872281317, 50894730902, 50895589638) its sections averaged 1648 s, against 638 s and 623 s for shards
1 and 2, and its test step was within three minutes of its 30-minute limit. The same readings put each shard at about
970 s after the move.

**Three shards cannot go lower.** The sections add up to 2908 s, so a third is 969 s, about 17 minutes a job with setup.
A fourth shard would hold about 727 s, about 13 minutes a job, but `surfaces` and `engine` take 12 to 19 minutes and
would then set the pace. The PR has the figures; the shard is not added here.

**For the next rebalance.** Shard 3 filled up because each new section was listed there. A new section belongs in the
shard with the least measured time, which `test:chrome-shards` prints for each run.
