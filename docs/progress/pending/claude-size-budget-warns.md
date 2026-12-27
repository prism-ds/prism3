## (2026-12-27) — The size numbers warn, and only a big jump or a slower open stops a PR (#5041, #4233)

**What changed.** The numbers in `apps/plugin/size-budget.json` are warnings now (owner decision, 2026-12-26, [on #5041](https://github.com/prism-ds/prism3/issues/5041#issuecomment-8110401469)). A PR fails when it adds more than 50,000 bytes to one shipped file by itself (`test-size-budget.ts`), or makes the plugin over 10% slower to open (`test-open-speed.ts`, new, gate `plugin-open-speed`). This replaces Q5565.3 A and the rule never to raise a ceiling; older entries that state either are records of their day.

**Main is built again, not remembered.** `base-tree.ts` unpacks the commit a PR started from into a new folder, installs it and builds it: about 5 s to unpack and install and 6 s a plugin build in a cloud container, side by side with this tree's own builds. A number kept in the repo would be stale from the next merge, and would blame each PR for the ones before it. The base is the PR's merge base, a queue entry's parent (each entry sampled held one PR) or, on main, the commit before. A shallow clone, a missing base or a main that doesn't build fails as `cannot run`. The folder installs its own packages: with this checkout's `node_modules` it would build main with this PR's engine and see no growth.

**The main thread has a steady count, and the panel doesn't have a true one.** Eight launches of one `main.js` in QuickJS under valgrind ran 2,185,328,113 to 2,185,328,617 instructions, and two builds of the same code differ by 0.03%, so 10% is far outside the noise. In the panel the script run before the first paint is just as steady and doesn't follow the time, because V8 compiles hot code: builds from a few weeks earlier ran 55% more and painted at the same moment, and 25% more in a regular expression cost 56 ms. So on the panel a count over 10% only starts a timing of both builds, 15 opens each, turn about. Two copies of one panel read up to 7% apart with every core busy. A panel that does no more work is never timed, so a slow runner can't fail it.

**The first paint isn't the panel.** A first version read both halves at the first paint of anything, so a `<p>Loading</p>` in `#app` was all it measured: seconds of work behind it passed as 98% less script, and once on main it would have hidden the panel from every later PR. It now reads at the first paint with the app view visible (`[data-p3="frame"]`), and checks itself on a page with a loading line. A panel that never shows, or a reading of 0 on either side, is `cannot run`. It still doesn't see what is filled into the app view after it is first drawn.

**Why 10%.** On #5041 the panel opened in 596 ms, 602 ms with 200 KB more and 654 ms with 1 MB more. The 6 ms nobody feels is 1%, and the 58 ms is 10%.

**Past 50,000 bytes on purpose.** The file's entry takes a `jump`: the most the PR may add and a link to the owner's comment. The check holds its shape, its bytes and that main doesn't already hold the link, so it works once. A reviewer opens the link; nothing in CI can tell whether the comment says yes. There is no such way past the 10%, which the owner hasn't been asked about.

**The numbers' history, moved here from `size-budget.json`.**

- `studio-site-main` (gzip): 470,000 at first. 476,000 for #5198 slice 5 and #5533. 477,447 B measured in #5345 PR 1a, and 477,000 after PR 1b. 479,000 for #5534. 480,000 by the owner on 2026-12-19 (#5576), 481,000 and 481,500 on 2026-12-20 (#5345). 439,500 since #5589 took the plugin-only views out (435,075 B, plus 1%).
- `plugin-release-main`: 2,350,000 at first. 2,500,000 on 2026-12-06 (#4233), after #4995 trimmed 66 KB. 2,510,000 on 2026-12-19 (#5546, #5559).
- `plugin-release-ui` and `plugin-offline-ui`: 2,650,000 at first. 2,700,000 for #2075 S2 on 2026-12-11. 2,800,000 for #5198 slice 4 on 2026-12-14.
- `chrome-css`: 290,000 from the start.
