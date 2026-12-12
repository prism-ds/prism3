## (2026-12-12) — Stall stress split into two arms: three lanes run without NonBlockingCommit (#4465)

The owner chose option A on #4465 (2026-12-12): split the six nightly stall-stress lanes now. Lanes 1, 3 and 5 run `control`, the browser as every other run starts it. Lanes 2, 4 and 6 run `no-nbc`, the same browser with Chromium's NonBlockingCommit feature disabled. Four fingerprinted hits read the stalled main thread in a frame callback's `Element.scrollTo` (the eased reveal's per-frame step), waiting on a commit that never completes. Without non-blocking commit, the main thread never enters that wait from a script. So the split tests whether the stall is a lost commit-completion signal. `easedScrollTo` is unchanged, as the owner decided (question 2, A).

### What changed

- **One channel.** The only channel is `STALL_STRESS_ARM`. `test-chrome.mjs` refuses it without `CHROME_SECTIONS`, so a shard or the whole suite cannot take it. Section 20 holds that no workflow but `stall-stress.yml` sets it, and that no browser code but `test-chrome.mjs`'s arm table names NonBlockingCommit. A planted flag in `test-smoke.mjs` fails that check by name.
- **Read back, not trusted.** After launch, `launchArm` reads the browser's real command line from `/proc` (`browserSwitches`, `test-bounded.mjs`). It stops the run by name unless NonBlockingCommit is disabled exactly in the `no-nbc` arm, with one `--disable-features` switch on the line.
- **Where the arm shows.** The arm is in each job's name (`stress 2 (no-nbc)`), in the run's first line and each repetition's `#4465 stall arm <arm>:` line, and in each lane's summary heading. A new `tally` job, with no browser and a few seconds long, writes hits per arm over all six lanes. `stall-stress.mjs` stops a lane whose repetition log does not confirm its arm, so a hit is never counted to the wrong arm.

### The trap this avoids

Chromium keeps only the **last** `--disable-features` switch. Playwright already passes its own list of 16 features, so passing `--disable-features=NonBlockingCommit` as an extra arg silently re-enabled all 16, among them PaintHolding. That would not have been a like-for-like arm. Measured here: a renderer under the naive flag read `--disable-features=NonBlockingCommit,PaintHolding` and nothing else. So `no-nbc` reads Playwright's list off a probe browser's command line, then launches with that list plus NonBlockingCommit in its place: 17 features in `no-nbc` and 16 in `control`, read back on each run.

### Readout rule (proposed; the owner may adjust N)

Count only hits that carry the `commit wait: a script scroll from a frame callback` fingerprint.
- **Supports** the hypothesis: at least 4 hits in `control` and none in `no-nbc`. With no real effect, each hit is a coin flip between the arms, so 4–0 comes by chance about 6% of the time.
- **Refutes** it: one such hit in `no-nbc`. Without non-blocking commit that wait should not happen from a script at all.
- **Inconclusive:** after N = 21 nights the counts reach neither.

N rests on the measured rate. There were 2 hits in 36 lane-nights (2026-12-07 to 12-12), about 0.17 a night over three control lanes, so 4–0 needs about three weeks. If the lanes drop back to 3 after 2026-12-14, N roughly doubles. How three lanes would split is the owner's call.

Removal: everything named in `stall-stress.mjs`'s DELETE note goes with the workflow.
