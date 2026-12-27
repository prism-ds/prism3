## (2026-12-24) — ħ and ŋ keep their letter in a brand's file names (#6296)

**What changed.** `Ħal` gave the id `al`. The two letters don't split into a letter and an accent, so they join the list that
#6210 made, as `h` and `n`. The list was written twice, once as the letters to look for. Now it is read once, so a letter
can't be in one copy and not the other.

**The test.** It now holds a name for each letter in the list, and fails when any one of them is taken out. Before, `đ`, `ð`
and `þ` could each go with nothing failing. A saved brand keeps the id it has.
