## (2026-12-06) — A temporary nightly stress run of the Type-page sections, to catch the stall with the kernel reading on (#4465)

About 1% of chrome shard runs stall: a page draws no frame for a minute or more. From 2026-11-15 to 2026-12-06, 53 of
the 76 hits were on the Type page. #5017 made every located stall carry `nativeReading`, what the kernel saw each
browser process doing. At CI's rate, a reading would take weeks to arrive by itself. So, on the owner's option B
(2026-12-06), a scheduled workflow runs only the sections that stalled, over and over, on CI's own setup. It is
temporary and never gates anything.

### The change

- **`.github/workflows/stall-stress.yml`**, nightly at 02:17 UTC and by hand (`workflow_dispatch`, with `minutes` and
  `sections` inputs). It runs three lanes side by side. Each lane sets up exactly as `ci.yml`'s `chrome` job does: the
  same runner image, Node, `npm ci`, both builds, and the same cached Chromium installed by `install-chromium.sh`. Its actions are on the node24 majors #5071 moves `ci.yml` to (`checkout@v7`, `setup-node@v7`, `cache@v6`,
  `upload-artifact@v7`).
  Then it repeats the suite for 60 minutes. That costs about 70 minutes of wall clock and about 200 runner minutes a
  night. It runs on no pull request and no merge group, and `gates` does not need it. `ci.yml` is unchanged.
- **`.github/scripts/stall-stress.mjs`.** `run` starts `test-chrome.mjs` once per repetition, a fresh process and
  browser each time, as a CI shard starts it. It stamps every line of output with the UTC time and keeps a failed
  repetition's log and record for the artifact. `summary` writes one row per stall to the job summary: the section,
  the time, each renderer's main-thread state, the busiest thread and the host's load, or "no kernel reading". It
  exits 1 on a hit, so a hit shows red in the run list.
- **`CHROME_SECTIONS=<id>,<id>`** in `apps/studio/test-chrome.mjs` runs only the sections named, the way a shard runs
  its own. It skips the end-of-run checks and writes `sections.json`, which `--merge` and `test:chrome-shards` never
  read. Setting it with `CHROME_SHARD` is refused. Section 3044's watchdog child clears it, as it clears the shard.

The sections are 20, 20b (S6.3 Type edits), 21 (QA-B9), 30b (#2192), 3117, 35 (#2183 type-fluid) and 43 (§43). One
repetition takes about 6 minutes of suite time (CI's records, 2026-12-06), so a night runs about 30 repetitions.
That is about 30 times the Type-page exposure of one gates run.

- **`stopped()` keeps the kernel reading whole** (the #5067 review). A case that catches a stall reports it through
  `stopped(e)`, which caps each line at 200 characters. The reading comes after a stall prefix about that long, so it
  was always cut: 16 of the 17 catch sites in the looped sections lost it, and only #2183's catch, which reads the page
  again, kept one. `stopped()` now takes the `; the kernel, over …` part off its line and keeps it whole and last, as it
  keeps #4679's `why`. A section 21 arm holds it: the held stall's own error, thrown through a case's catch, keeps
  `the kernel, over 1s` in its reported line.
- **The `minutes` input is capped at 60.** With the 25-minute repetition limit, a lane ends by 85 minutes, inside the
  loop step's 90.

### Traps

- **A section watchdog line carries no kernel reading.** The watchdog fires after 600 s and stops the process without
  calling `nativeReading`. 22 of the 53 Type hits (§43, section 21 and section 20) ended on it. A bounded wait that
  failed earlier in the same stall carries a reading on its own line; a stall with no such line gets "no kernel
  reading" in the summary rather than a guess. If the first hits are all of that kind, the next step is a reading in
  the watchdog itself.
- **Three looped sections don't watch their page:** 30b, 3117 and 43. A stall there carries no location and no
  reading until #5064 lands, which reads the kernel on an unwatched page too.
- **Delete the workflow and the script once the cause is fixed.** Both headers say so, dated.
