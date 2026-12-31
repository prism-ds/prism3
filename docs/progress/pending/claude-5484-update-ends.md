## (2026-12-30) — A run that fails, or leaves something to look at, says so on a card, and the Updates button only counts (#5484 step 8, #5866)

**What changed.** The card half of the owner's answer A on Q5866.10. The Updates button no longer reads "Failed", "Stopped" or "Done". A failure, and a run that left something to look at, is a Warning card with a button that opens the result; any other write that fails, an agent's included, is one that opens History. Finished and stopped stay the toast's. The words are DRAFT.

**Why / what a diff cannot show.**
- **A card shows exactly when the button had a word,** and goes when the result is seen: the receipt in the Queue, or the History tab. A new run takes the last one's card away as it starts.
- **"See the result", not "Run Update file again".** The drawing had the second. A press on a card that writes to the file would pass over the check and the choices on edited sets, so the button opens the drawer, where the run is started as always. Asked on the PR.
- **The next failure in the same words is a new card.** The cards leave a dismissed message away while its words are the same, so each result carries a number of its own.
- **Read once.** The status line already says a failure and its reason, so those cards are silent (`heard`). The card for something to look at is read, as the status line says only that the run finished.
- **A read-back that fails after the file's brand couldn't be opened gets no card.** The brand's own card says what to do. History keeps the row, and its tab the mark.
- **An agent's run is named by the row it has in History,** such as "Build set" for its Update file.
