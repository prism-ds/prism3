## (2026-12-30) — An untouched Dialog isn't read as edited once Flush icon button is updated (#6950)

**Seen in real Figma, on `main` at `85dcb860`,** in a file built by 0.238.0: after the run that updated Flush icon button, the check named the 8 small and large
Dialogs at `header/close`, and Dialog waited.

**The cause.** Those are the variants that merge into medium. Before a merge, a nested part that reads the same in both variants is no reason to wait. `sameNested` took each
variant's own size out of the nested component's name before it compared, so a part that follows its host's size matches. **Dialog's close button is medium in every Dialog, so the size came
out of the medium one's name only, and two identical buttons read as different.** That was so since #5896, and did no harm while the record said nothing had changed. #6904 also asks a
record with no `held` what it leaves open. That record can't say, once an update of Flush icon button has changed the layer under it, so the answer rested on `sameNested`.

**What changed.** Where the record itself shows no change, two parts that are the very same component with the same things set on them are no reason to wait
(`identicalNested`). **Not in `sameNested`,** where I put it first: a part somebody switched to the size the other variant nests is the same there too, and `test-merged-edits-each`
and `test-merged-edits-nested` hold that such a set waits. There the record shows the change, so it is still named.

**What a diff can't show.** Built from the plans of 0.238.0's own commit, `main` gives the report's 8 of 12, and `3f3436d0`, before #6904, gives 0. The test builds that shape from today's plans,
so it needs no archive. Two traps for whoever repeats it: records of that time already hold `inst` (#4070 landed before 0.239.0), and the file's component names are cached for two seconds, so a check right after the update still finds the old set.

**No `EXECUTOR_REVISION`:** only the check's reading changed, and no set is drawn differently.
