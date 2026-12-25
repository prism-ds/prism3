## (2026-12-24) — Update file keeps every edit in a set, past the 500th too (#6462)

**What changed.** With more than 500 hand edits in one set, Keep wrote over the rest and said ✓. On Button's 576 variants, 76 changed gaps and 326 added layers went. All of them now stay.

**Why / what a diff cannot show.**
- **One list did two jobs.** The check cut each list at 500 so an agent's answer stays small, and the update read the same list to decide what to keep. The check's own lists are whole now. Only the copy sent to an agent is cut (`sentOf`), and it says by how many, as before.
- **It wasn't only edits.** Replaced, dropped and renamed variants, and ones Prism3 didn't build, were cut the same way and are whole too. Replacements do pass 500: one test's update lists 696.
- **The check's hash covers the whole lists**, so a check from before this is refused once and run again.
- **Why nothing caught it.** Every test of a kept edit edits one variant. The new one edits all 576.
