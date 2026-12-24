## (2026-12-23) — The fold runs once a day and opens its own pull request (#5986)

**What changed.** `fold.yml` runs at 08:37 UTC every day and opens the fold pull request when anything is pending. It
merges nothing (owner decision, 2026-12-23, choice 1 A on #5976).

- With a fold already open, nothing pending, or no `FOLD_TOKEN` secret, a scheduled run says so once and ends green. A
  run started by hand with no secret, or with a fold open, still fails by name.
- The plan is cut at 60,000 bytes in the pull request's text. Today's plan is 100,751 bytes and GitHub takes 65,536
  characters, so the first run would have pushed a branch and then failed to open its pull request, every day.
- "Nothing to fold" is read from the plan's own line now. Any entry with those words in its title would have ended the
  run with no pull request.

**Checked by running it.** `lint-doc-gates.ts` runs the workflow's shell steps with a stand-in `gh` and compares what
each exits with, says and hands on with typed answers.

**Left.** The secret, which only the owner can add. Until then the daily run is green and opens nothing.
