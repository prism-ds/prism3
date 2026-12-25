## (2026-12-24) — Six CI checks: a green that nothing earned, and a log that timed the wrong suite (#6208, #6239, #6179, #5620, #6178, #5090)

**What changed.** `lint-doc-gates` requires `gates` to hand `all-gates.sh` every job's result, so a typed-in `NEEDS` fails by name. In `main-push.yml` it holds every key of `lookup` and `gates`, their steps and each script step's `env`, so `continue-on-error` or `PRISM3_API` there fails by name. The `CLAUDE.md` freshness battery covers a file `main` added. `run-suites.ts` refuses a shard that doesn't exist before it runs a suite, prints each suite's time, and writes a suite's output before the next one starts. The nightly stall run is back to three lanes, as the owner set for 2026-12-14.

**What a diff cannot show.** #6178's cause was a guess on the issue, and it held: with 400 KB printed by the first suite, the second suite's opening line arrived together with its end. Node queues what a full pipe can't take, and `spawnSync` keeps it from draining. A blocking pipe is no answer from inside a script, so `writeAll` waits out each EAGAIN. Times read off CI's stamps before this PR are wrong for every suite after a large one.

`stall-stress.yml` now says that it refills the caches every branch reads, since most pushes to `main` no longer run the jobs that did (#6147).
