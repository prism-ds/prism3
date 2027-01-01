## (2027-01-01) — The chrome shards are balanced by measured time again (#7215)

**What changed.** `chrome (2)` ran 23 to 31 minutes against a 30-minute step limit. Every one of the suite's 225 sections
is now listed in `chrome-shards.mjs`, placed longest first by its median over ten CI runs that day: six lanes of about
1,077 s each. No fourth shard, no test skipped or loosened, and the limit stays 30. Its note in `ci.yml` is corrected.

**Looked at, not changed.** `5484-small` (220 s at the median) has no timed waits: its time is four host and theme pairs
times many window heights and cases.
