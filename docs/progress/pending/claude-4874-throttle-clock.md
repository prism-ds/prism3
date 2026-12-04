## (2026-12-04) — The throttled-update test counts only its own run's waits (#4874)

`apps/plugin/test-run-progress.ts`'s `throttle/update` failed in a merge group on a PR that did not touch it: it waited
210 s for 5.7 s of work against a bound of about 203 s, after a 12-minute gap in the job log. The test already ran on
its own clock (`Date.now` stepping as work, every timer at the next whole minute), so the runner's clock was not read
directly. What came in was a timer the run under test never set.

### Diagnosis

The Tag build before the update starts its settle probe (`measureSettle`) after its verdict, and does not wait for it
(#908). The probe ticks on the global `setTimeout` until the host's lag is calm, measured on the real clock. When it
was still ticking as the update's throttled window opened, the test counted its ticks as the update's minutes: 2 waits
became 4, and 90 s became 210 s. On a quiet machine the probe usually ends first. A runner that stalls between the two
runs keeps it going. Locally it reproduced in 1 of 3 plain runs, at exactly the CI figures.

### Fix (test only)

Before each throttled window opens, the test waits until every build it ran has printed the telemetry line that
`main.ts` writes after its probe ends. It counts verdicts against those lines and fails as a premise if a probe never
ends. This waits for an event, not for a time. The bound and the clock are unchanged, and each label now also states
the number of waits. A closing premise checks that every probe ended (4 of 4).

### Verified by mutation

- A host held between the build and the update (a 2 s freeze, then 30 ms in every timer callback) leaves the test
  green. The same hold fails `main`'s copy at 210 s for 5.7 s of work.
- `stretch = PACE_MS` in `pace.ts` (the stretch never grows while throttled) fails `throttle/build` and `throttle/update`.
  Capping the stretch at 150 ms fails both too.
- The header's own mutation, the update's `breathe` back to a bare `setTimeout(0)`, fails `throttle/update` (19 waits).
- Not caught: an extra two minutes on each hand-back taken while already throttled. Under the minute-aligned model the
  update reads as throttled only at its last hand-back, so no wait ever takes that path. Adding the time to every
  hand-back instead breaks the unthrottled arms through `send`'s real deadline, so it fails no arm by name.
