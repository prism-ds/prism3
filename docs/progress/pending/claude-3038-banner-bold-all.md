## (2026-12-31) — Banner Bold, Counter's surface and the neutral icon land as one PR (#3038)

**What changed.** The five reviewed PRs on #3038 (#6954, #6956, #6961, #6962, #6963) land together, on the owner's word that they no longer wait for the real Figma file. All five raise `EXECUTOR_REVISION`, and three build on each other, so landing them one by one would have meant a new number and a full CI run each time. Their own entries say what each one does and why.

**What had to be settled by hand.** The executor revision and its reach row, on every merge. In `banner.ts`, the container's children come from the neutral icon and its note from Bold. Banner's surface digest is regenerated. #6882 had added a variable of the same name and meaning, `nestedMain`, to the Figma writer, so the two are one.

**Trap: the revision number can't skip.** While `main` was at 132, this branch first took 134, because an open PR held 133. `reaches` (`apps/plugin/src/executor-reach.ts`) reads a missing row as a change to every set, so every set in an older file read as due an update. `lint-executor-revision` accepts the gap; `test-first-line.ts` is what fails. Take the next number after `main`, and raise it again if another PR lands first.
