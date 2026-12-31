## (2026-12-31) — Theme no longer makes Update file refuse a set with a hand-set size (#7012)

**What changed.** A set whose hand-set size is compared with a variable updates in the same run as the Theme step that writes that variable. Its edit stays and is named. A layer that only lost its variable isn't read as edited by Theme's write either.

**Why / what a diff cannot show.** The issue's reading was right, and it was reproduced through the real `main.ts` first: the check listed 6 dots, the check after Theme listed none, and the update refused the set. A size with no variable is a person's only when it differs from what the plan's variable comes to (`recorded-edits.ts`), and Theme moved that between the check and the update. The answer is now asked once a run and kept (`Judged`): a check outside a run starts it over, and the check again and the update inside a run read it.

**The trap.** Keeping that answer uncovered a gap. No record or hash holds a width or height set by hand, so a hand-set dot sized again during the run was caught only because Theme's write had moved the answer. The set's hash now holds each value that stands in place of a variable, so a second edit is caught by itself. A side set to fill or hug goes in by how it is sized, because Theme can move its measure.

**Not covered.** An agent's `apply-theme` and `update-components` are separate commands, and so is a Theme run with the set unticked. A check after either compares with the variable as it is then (#7042).
