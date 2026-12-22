## (2026-12-22) — The preview's glide is off in tests that aren't about it, and the NonBlockingCommit A/B stops (#4465, #3775)

The owner decided 2A and 1A on #4465 (2026-12-22). Studio's own behavior doesn't change, and this isn't a fix for the stall: a compositor commit sometimes never finishes, and why is still unknown. An edit in a test now needs one scroll's commit in place of a glide's 12 to 18.

**2A, the glide.**
- **No hook was added to the app.** `easedScrollTo` already jumps when `--p3-scroll-dur` isn't above zero. `GLIDE_DUR` and `settleMotion` (`test-hooks.mjs`) set that variable to 0s before the app boots, as #3150's three durations are set. Reduced motion was the other choice. It also moves a palette edit's reveal into the edit itself and changes the page's own transitions, so it would have changed what other tests cover.
- **Three `test:chrome` sections keep the glide**, by opening their page with `liveGlide: true`:
  - 15 (Q4): the reveal is eased and stepped.
  - 21, its first case (QA-B9 and QA-B17): the duration, the curve and the in-between positions. Section 21's #2832 cases are about where a reveal lands, so they don't keep it.
  - 4465: no glide step scrolls inside a frame callback.
- **No `test:smoke` arm keeps it**, because none tests it. Arm 39 no longer emulates reduced motion (#5463): the suite's own setting now does that work, and the arm's scroll count is the suite's guard on it.
- **The guard is in section 4465.** It makes three moves (a status color switched to Custom, a Border step, a jump link) on a page opened as every other section opens one, and again on a page with no override. Counted: 1 scroll each with the glide off, 14 each on the normal page. It also reads which sections ask for the glide and holds that to 15, 21 and 4465.

**What is no longer covered:** clicking and typing while the preview glides. Other sections did that by accident, and nothing does it now.

**1A, the A/B.** Chromium 151.0.7922.34, the build CI runs, has no `NonBlockingCommit` feature, so the two arms were the same browser. All six nightly lanes run the normal browser again. The flag, `STALL_STRESS_ARM`, the command-line read-back and the readout rule are gone, and so are the checks that existed only for them. The tally stays, as one row over all six lanes. This supersedes the readout rule in the 2026-12-12 entry (three lanes without NonBlockingCommit) and the hold on the glide in the 2026-12-16 entry (smoke arm 39): no decision waits on a readout now.

**How the rate will be judged:** stalls per `chrome` job in CI, against the counts on #4465 (comment 7954104944): 4 in 2,650 jobs before #5765, 2 in 135 after it. The nightly counts can't be compared across this change, because of the sections it loops only 21 still glides. #4465 and #3775 stay open for that reading.
