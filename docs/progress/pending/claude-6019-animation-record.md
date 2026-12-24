## (2026-12-23) — An animation style left part-written by a close is written whole by the next run (#6019)

**What changed.** `write-animation-styles.ts` clears a style's record of what Prism3 last wrote just before it removes the old entries. The record is written again once the new entries are in.

**What a diff cannot show.** Nothing else moved because the rule was already there: a marked style with no record is Prism3's to rewrite. The order was the fault. The record outlived the entries it described, so a close in between looked like a hand edit. The cost is narrow: an edit made to a style between a close and the next run is overwritten, since nothing then says what Prism3 wrote. A style an earlier build already emptied is not repaired, because it can't be told from one a designer cleared.

**For whoever checks it in Figma.** The test's close is an addition that never finishes. Figma's docs don't say whether changes made just before a close are kept. If Figma keeps the removals but not the cleared record, the fault would remain, and only a live check shows that.
