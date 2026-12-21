## (2026-12-21) — `score-consumption` skips names built in code and reports an empty check plainly (#5600)

**The defect.** Review of #5597 found two follow-ups. `var(--pds3-color-${x})` in a `.js` file was read as the reference `--pds3-color-` (the pattern stops at `$`), scored invented, and the run exited 1, so a script gating on the exit code failed on a consumer's dynamic names. And a folder with no reference printed "No token references found, so nothing was checked." followed by "No invented token names.", which contradict each other.

**The fix.** In `scanSource`, a captured `var(--…)` name that ends in `-` or is followed by `${` is skipped, and so is a brace ref preceded by `$` (`${hds.x}`, a placeholder over a variable). The report states the limit in one line. When `score.total` is 0 the closing "No invented token names." line is not printed. The exit code is unchanged (option A, the owner's pre-approved reading): 0 for no reference, so a script still cannot tell "clean" from "checked nothing" by exit code alone; it can by the report text or by `--json` `total`. All new wording is DRAFT (#5600).

**Held by.** Two `test.ts` arms in the `score-consumption` block, expectations typed from the fixtures they write (docs/34): the templated arm (a `.js` with three templated spellings plus one real `.css` reference → exit 0, one reference counted, no invented name) and the empty arm (a folder with no reference → exit 0, "nothing was checked." present, "No invented token names." absent).

**Mutations (each from a `wip:` commit).** The `endsWith('-')`/`${` skip removed fails `score-consumption: a templated name … (the templated arm)`. The closing line made unconditional again fails `score-consumption: a folder with no reference exits 0 and … (the empty arm)`.
