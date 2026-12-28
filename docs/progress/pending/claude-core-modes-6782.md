## (2026-12-28) — Theme leaves a person's own values alone in a mode they added to `core` (#6782)

**What changed.** Theme used to write every palette color and dimension into every mode `core` has. It now fills only the modes an apply is known to have written. In a person's mode it writes only as it makes a new variable, so that variable doesn't read as blank. Update file and the agent paste share the writer, so both are fixed, and so is the paste with a ledger.

**Why / what a diff cannot show.**
- **The stamp alone wasn't proof.** The first stamp on an older file lists every mode the collection holds (#1581), so a person's mode from before it read as Prism3's from then on. Dropping that seed would have stopped Clean up offering real leftovers in those files. Instead the modes no apply wrote are also listed under `modes:presumed`: Clean up still offers them, and nothing writes over them. The cost is that a real leftover in such a file is no longer refreshed.
- **A file stamped before this change can't be told apart.** If its first stamp took in a person's mode, that mode still counts as Prism3's.
- **The same doubt applied to a planned name.** A `dark` mode on `size` from before the stamp now steps aside once Prism3 writes one, as #5279 does for a mode added later.
- **That can catch Prism3's own mode.** In a file with no stamp, a breakpoint taken off and put back steps aside as `lg-2`, and layers set to it stop following the theme (from review). Claiming it could destroy hand-made values, so it stays the safer guess. The run log used to say "modes you made" for it. It now says it can't tell who made them (DRAFT).
- **The paste's own report read by position too.** With a person's mode first on `core`, it called their red a mismatch, which could have sent an agent to "repair" it. It now checks the mode the theme plans.
- **The palette wrote its first value by position.** With a person's mode moved to the front of the list, that would have been their mode. It now goes to the first mode Prism3 wrote.
- **Font variables were blank, not overwritten.** The font pass never wrote a mode it didn't plan, so a new font size or weight had no value in any extra mode. It has one now, a weight role's alias included.
- **A font weight the brand drops** is deleted on re-apply (#4474), and took a person's value with it. One they changed is kept; a 0, which is the blank an older run left, doesn't count as changed.
- **A person's mode no longer follows the brand**, even for the values they never touched. Nothing in the file says which ones those are.
- **The other collections** already wrote only the modes they plan. A new variable there is still blank in a person's mode: #6793.
