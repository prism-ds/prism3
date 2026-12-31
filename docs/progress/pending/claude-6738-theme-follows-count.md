## (2026-12-31) — Updates' Theme row follows the newest count, after Load the file's brand and after an agent's write (#6738, #6725)

**What changed.** The drawer is told each time the brand or the file's theme moves, so a count it holds from before is taken as owed even when it never drew the wait. An agent's write is such a move, so Theme reads neither way until the count that covers the write is in.

**Why / what a diff cannot show.**
- **#6738 was not the cause the issue guessed.** A run's result doesn't stop `takeCount`; only a run does. The drawer learned a count was owed only by repainting while it was out, and after Load no repaint need come between the brand changing and the answer.
- **Taking every new count was tried and is wrong.** An open Queue holds Theme as it opened unless the brand or the file moved (#3422 Q44 A); section 4992-S2 holds that, and failed.
- **A test that presses Load at once passes without the fix:** the refused run's own count is still out, and marks the next one owed. The #6738 case waits for that count first.
- **Not changed:** "The last update stopped at Theme" after Load is #6615.
