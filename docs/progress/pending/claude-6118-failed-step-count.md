## (2026-12-24) — A failed step is not counted as done in the Updates receipt (#6118)

**What changed.** The line under a run's result counts only the steps that finished, so a run whose one step failed reads "0 of 1 done" where it read "1 of 1 done". A step that finished with problems still counts. History's receipt for the same run says the same.

**Why / what a diff cannot show.** The count was "every row the run reached", and it was written twice: once for the receipt on the Queue tab and once for the one History keeps, from the rows it saved. Fixing the first alone would have left the two receipts of one run disagreeing. While a run goes, its bar still moves on past a failed row: that count is how far it has got, not how it went.

Studio's web page doesn't grow.
