## (2026-12-23) — A push to `main` relies on the merge-queue run that already passed on the same commit (#6147)

The merge queue moves `main` to the very commit its run tested, and the push run then ran every gate on it again: about
5,100 runner-minutes a day, 13% of all CI load. A push now looks for that run first.

- **`main-push.yml`** has three jobs: `lookup` finds the run, `all` calls `ci.yml` when there is none, and `gates` names the run
  relied on or reports this push's own result.
- **`push-relies.sh`** relies on a run only when it is `ci.yml`'s, for a merge group of `main`, green, on exactly this commit,
  over exactly this commit's first parent. The parent matters because the git-history gates compare against it (#2617).
- **Everything else runs every gate,** a failed lookup included.

**What only a push could prove.** Two arms read the event. `lint-progress-order.ts`'s "leaves nothing pending" ran on a push
because nothing else saw a fold on the `main` it landed on (#2663); a merge-group run reads the same parent and now does.
"Carries an entry" is skipped on a push already.

**Discarded: a first job inside `ci.yml`.** Every job would have to wait for it on every event, which is the hop #4108
removed. Calling `ci.yml` from a second file costs a pull request and a merge group nothing.
