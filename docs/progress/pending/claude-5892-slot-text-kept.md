## (2026-12-22) — Update file keeps slot text Figma refuses, and leaves a slot changed since a close (#5892, #5893)

**What changed.** When Update file moves placed instances' rows into a slot, all of a slot's rows now go in or none do.
Anything Figma refuses leaves the slot at its defaults, keeps the saved copy on the set, and names the instance and its
labels in the result, so the next run tries again. A saved copy from an unfinished run is written only to an instance
still at its defaults. One changed since stays as it is, and the check and the result both name it with what wasn't put
back. The same two rules hold for Banner's body text and Nav item's label, which had the same two faults by reading.

**What a diff can't show.**

- **The two fixes need each other.** Keeping the copy after a refusal makes a later write from an old copy common, not
  rare, so #5892 alone would have made #5893 worse. And a half-filled slot would read as a designer's own on the next
  run, which is why the fill is all or none.
- **"At its defaults" is read against the instance's own main component's slot**, item by item, plus the instance's
  `overrides` for a change no property shows, such as a color. A slot that already holds the saved rows (closed between
  two fills) is left and isn't called changed. A slot that can't be read counts as changed.
- **Banner's text has two homes after a close or a refusal**, the new property and the slot it came from, so both are read
  before the saved text goes in. What a person left in the slot is carried from there: a lone body text by its current
  words, and anything else, or anything they have shown, in place. The fill clears only the exact text it carried, and only
  from a slot nobody has shown.
- **This reverses one earlier choice.** `kept/edges removed` held that a row whose component the host can't find is tried
  once and its copy dropped, so the miss isn't repeated. That dropped the labels too. The copy now stays, and the set
  stays due, until the rows go in or someone changes the slot by hand.
- **Two old arms modeled a close with an empty slot.** Figma shows the defaults there, so they now do. An empty slot is
  now a designer's own choice, and stays empty.
- **Not measured in real Figma:** whether it refuses these writes, and what `overrides` lists for a slot's default items
  right after an update. If it lists them unedited, a saved label would be named and not put back, never overwritten.
