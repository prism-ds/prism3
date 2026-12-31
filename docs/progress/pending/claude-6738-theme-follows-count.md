## (2026-12-31) — Updates' Theme row follows the newest count, after Load the file's brand and after an agent's write (#6738, #6725)

**What changed.** An open Queue takes each newer count as it lands, not only one it saw being waited for. An agent's write marks a count owed, so Theme reads neither way until the count that covers the write is in.

**Why / what a diff cannot show.**
- **#6738 was not the cause the issue guessed.** A run's result doesn't stop `takeCount`; only a run does. The drawer learned a count was owed only by repainting while it was out, and after Load no repaint need come between the brand changing and the answer. So the answer arrived and was passed over. The count's own number now says it is newer.
- **The file is read again only when Theme's state turns,** or for a count the Queue waited on: each read asks another count, so reading for every one would loop.
- **Check again after a failed count** needed its own flag (#6172). A newer count is now taken whatever came before, so the flag is gone.
- **A test that presses Load at once passes without the fix:** the refused run's own count is still out, and marks the next one owed. The #6738 case waits for that count first.
- **Not changed:** "The last update stopped at Theme" after Load is #6615.
