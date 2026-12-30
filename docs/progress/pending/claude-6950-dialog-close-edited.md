## (2026-12-30) — An untouched Dialog isn't read as edited once Flush icon button is updated, and a changed one is kept (#6950, #6957)

**Seen in real Figma, on `main` at `85dcb860`,** in a file built by 0.238.0: after the run that updated Flush icon button, the check named the 8 small and large
Dialogs at `header/close`, and Dialog waited.

**The cause.** Those are the variants that merge into medium. Before a merge, a nested part that reads the same in both variants is no reason to wait. `sameNested` took each
variant's own size out of the nested component's name before it compared, so a part that follows its host's size matches. **Dialog's close button is medium in every Dialog, so the size came
out of the medium one's name only, and two identical buttons read as different.** That was so since #5896, and did no harm while the record said nothing had changed. #6904 also asks a
record with no `held` what it leaves open. That record can't say, once an update of Flush icon button has changed the layer under it, so the answer rested on `sameNested`.

**The same line lost a real edit (#6957).** A close button made large by hand in the large Dialog read as following its Dialog's size, so nothing named it. On `main` the false names made
Dialog wait, which kept the button by accident; clearing them alone would have let the merge take it (review of #6958).

**What changed.** Whether a part follows its variant's size is a fact of the old plans, so it is written down and not guessed: `NESTS_OWN_SIZE`. Of the three sets that merged their sizes, every
part in Nav item and Page nav followed, and none in Dialog did, in each plan since the record's format. Only those two are compared with the size taken out.

**Tried and dropped:** excusing any part that is identical in both variants. A Link switched to the size the other variant nests is identical too, and `test-merged-edits-each` and
`test-merged-edits-nested` hold that such a set waits.

**What a diff can't show.** Built from the plans of 0.238.0's own commit, `main` gives the report's 8 of 12, and `3f3436d0`, before #6904, gives 0. The test builds that shape from today's plans,
so it needs no archive. Two traps for whoever repeats it: records of that time already hold `inst` (#4070 landed before 0.239.0), and the file's component names are cached for two seconds, so a check right after the update still finds the old set.

**No `EXECUTOR_REVISION`:** only the check's reading changed, and no set is drawn differently.
