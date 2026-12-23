## (2026-12-23) — A bad checkout or a bad mirror gets one more try, and a dropped merge group stops taking runners (#6152)

One failure outside a PR's own change threw away the green runs behind it, and the runs of a dropped merge group held
runners for up to two hours a night. Three changes, none of which passes anything that failed.

- **Checkout.** The action already tries its fetch three times inside about 40 seconds. On 2026-12-23 GitHub answered with
  a broken pack for longer than that, so a retry straight away would have failed too. Every job now clears the workspace,
  waits a minute and checks out once more. A second failure fails the job.
- **Chromium install.** It already had three attempts, but six of the seven failed installs in the last 300 failed runs
  spent all three within 20 seconds; the logs read show a mirror whose index was empty or refused. A fourth attempt follows after a minute.
- **A dropped merge group.** Each job asks, right after its checkout and before its later long suites, whether the group's
  `gh-readonly-queue/main/...` branch still exists (`queue-exit.sh`). A branch shown gone twice fails the job. Any doubt
  carries on.

**Why the missing branch is proof.** Every group still in the queue had its branch, including one that had finished green and
was waiting behind an unfinished one. Every canceled group had lost it. A merged group loses it too, but it merges only
after `gates`, the run's last job, so no job is left to stop.

**Discarded: canceling the whole run.** A workflow on the branch's deletion could cancel it at once, but that needs
`actions: write`, so it is a question in the PR. **Discarded: a watcher inside each job** that kills a suite midway; the
gain is part of one suite per job, and a wrong kill would be hard to read.

**A trap.** `continue-on-error` on a `uses:` step was outside every check, because `lint-doc-gates.ts` arm 10 reads only
steps with a `run:`. Arm 13 now allows it on the first checkout and nowhere else.
