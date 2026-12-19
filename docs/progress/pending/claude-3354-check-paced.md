## (2026-12-18) — The Update check projects each set a member at a time (#3354)

**What changed.** `updateTargets` (`apps/plugin/src/main.ts`), which the Update check, the apply and the agent commands
call first, now projects each set's plans one member at a time. It hands Figma's main thread back once about
`PACE_MS` has run, as the read at open has done since #3301 (`figmaAnatomyMembers`, then `checkAnatomySet`, the same
plans `figmaAnatomySet` returns by construction). It already handed back between sets, but never inside one, so
Button's 576 members were one unbroken turn. The template-sized stand-in from #3312 spent 766 ms in Node in that stretch
(#3313 item 2).

**The hand-back is the run's, not a plain pacer.** The first cut used `pacer(breathe)`, as `updateTargets` already
did between sets, and it failed `test-run-progress.ts`'s `throttle/update`: 929 s of waiting in 16 waits for 6.5 s of
work. While a hidden window runs every timer at the next whole minute, a plain pacer waits a minute for each 50 ms of a
set's members. `updateTargets` now takes the hand-back as a parameter, defaulting to a fresh `handBack()` (#4476),
which paces as the pacer does while the window is visible and stretches while it's throttled. `updateComponents`
passes the run's one hand-back, so throttling read during the projection also spaces out the apply: the same test now
waits 90 s in 2 waits for 6.4 s of work.

**Test.** `test-open-large-file.ts`, `check/target-paced`, on the template stand-in. It runs one more check on the
test's clock (wall clock plus 0.25 ms per reading), so pacing doesn't depend on the machine's speed. Each set of 400
members or more (the Button family) must take at least two turns between the target before it and its own end. Turns
are counted by the test (`turnNo`). `main.ts` only logs which target it finished (`target`, under
`PRISM3_OPEN_TIMINGS`), as the read at open logs `print`. 400 is two `PACE_MS` of that clock, so two hand-backs are
certain whatever the set before left over. A set just over 200 members may cross `PACE_MS` only once, which is why
`open/print-paced`'s `BIG` wasn't reused. Mutation: the per-member tick dropped → `check/target-paced` ("button 0
turns").
