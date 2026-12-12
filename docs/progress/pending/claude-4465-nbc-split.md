## (2026-12-12) — Stall stress split into two arms: three lanes run without NonBlockingCommit (#4465)

The owner chose option A on #4465 (2026-12-12): split the six nightly stall-stress lanes now. Lanes 1, 3 and 5 run `control`, the browser as every other run starts it. Lanes 2, 4 and 6 run `no-nbc`, the same browser with Chromium's NonBlockingCommit feature disabled. Four fingerprinted hits read the stalled main thread in a frame callback's `Element.scrollTo` (the eased reveal's per-frame step), waiting on a commit that never completes. Without non-blocking commit, the main thread never enters that wait from a script. So the split tests whether the stall is a lost commit-completion signal. `easedScrollTo` is unchanged, as the owner decided (question 2, A).

### What changed

- **One channel.** The only channel is `STALL_STRESS_ARM`. `test-chrome.mjs` refuses it without `CHROME_SECTIONS`, so a shard or the whole suite cannot take it. Section 20 holds that no workflow but `stall-stress.yml` sets it, and that no browser code but `test-chrome.mjs`'s arm table names NonBlockingCommit. A planted flag in `test-smoke.mjs` fails that check by name.
- **Read back, not trusted.** After launch, `launchArm` reads the browser's real command line from `/proc` (`browserSwitches`, `test-bounded.mjs`). It stops the run by name unless NonBlockingCommit is disabled exactly in the `no-nbc` arm, with one `--disable-features` switch on the line.
- **Where the arm shows.** The arm is in each job's name (`stress 2 (no-nbc)`), in the run's first line and each repetition's `#4465 stall arm <arm>:` line, and in each lane's summary heading.
- **Only NonBlockingCommit differs.** Both arms read Playwright's own `--disable-features` list from a probe browser, and after launch the real browser's list is read back from `/proc`. It must equal that list plus NonBlockingCommit in `no-nbc`, and exactly that list in `control`, or the run stops by name with the unexpected, missing and doubled features.
- **The tally.** A `tally` job, with no browser and a few seconds long, writes one row per arm over all six lanes. It reads the lanes to expect from `stall-stress.yml`'s matrix, the one place they are declared (three per arm), and fails by name for a lane that uploaded nothing, ran no repetition, or is not in the matrix. It runs under `always()`, so a failed or cancelled lane is a named gap and never a silent zero. Each repetition records an outcome: `pass`, `hit` (a failure line with the `commit wait: a script scroll from a frame callback` fingerprint), `other-fail` (any other nonzero exit, its own column) or `arm-unconfirmed` (the suite never confirmed its arm: counted in neither arm's hits). `stall-stress.mjs` also stops a lane whose repetition log does not confirm its arm.

### The trap this avoids

Chromium keeps only the **last** `--disable-features` switch. Playwright already passes its own list of 16 features, so passing `--disable-features=NonBlockingCommit` as an extra arg silently re-enabled all 16, among them PaintHolding. That would not have been a like-for-like arm. Measured here: a renderer under the naive flag read `--disable-features=NonBlockingCommit,PaintHolding` and nothing else. So `no-nbc` reads Playwright's list off a probe browser's command line, then launches with that list plus NonBlockingCommit in its place: 17 features in `no-nbc` and 16 in `control`, read back on each run.

### Readout rule (owner, 2026-12-12, comment 7662113833)

Count only hits that carry the `commit wait: a script scroll from a frame callback` fingerprint.
- **Refutes** the hypothesis, at any point: **one** such hit in `no-nbc`. Without non-blocking commit that wait should not happen from a script at all.
- **Supports** it: at least **4 hits in `control` and none in `no-nbc`**. With no real effect, each hit is a coin flip between the arms, so 4–0 comes by chance about 6% of the time.
- **First reading at 21 nights.** If the counts have reached neither, carry on to **42 nights** and read again.

Power, honestly: `control` expects about 3.5 hits in 21 nights (2 hits in 36 lane-nights, about 0.17 a night over three control lanes). If the hypothesis is true, the chance of reaching 4 control hits is about **46% by night 21** and about **92% by night 42** (Poisson). So an inconclusive first reading at 21 nights is likely even for a true effect, which is why the rule carries on to 42. If the lanes drop back to 3 after 2026-12-14, as the 12-07 decision says, the nights roughly double; how three lanes would split is the owner's call.

Removal: everything named in `stall-stress.mjs`'s DELETE note goes with the workflow.
