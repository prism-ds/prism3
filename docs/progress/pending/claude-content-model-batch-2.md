## (2026-12-22) — Content model, second batch: the stacked rows and their lists (#5072)

**What changed.** Nine defs gain `contentModel`: checkbox-row, radio-row, switch-row, list-item, checkbox-group,
radio-group, list, menu-group and menu. They leave `NOT_YET_MODELED`; the ceiling falls from 34 to 25. No vocabulary is
new and no contract moves.

**Why this group.** One shape: a row of text beside a control or a marker, and the one-column list that holds such rows.
So one rule covers the texts (they wrap) and one covers the lists (an `items` entry over a native slot).

### What a diff cannot show

- **Menu item stays listed.** It has the same shape, but its `shortcut` is a text prop, a text entry must state an
  overflow, and the def does not say whether a long shortcut wraps or holds one line. A question on #5072, not a guess.
- **`richText` has its first users.** The three row labels call themselves rich content, and a list item allows an inline
  link. The descriptions are plain helper text, so `text`.
- **Three rows wrap in code and hug one line in the design file** (#4473), so their six texts are admitted by name in the
  overflow arm, as Button's label is. The label's wrap is stated in the def; the description's rests on #1758's rule that
  text wraps, since the defs state it for the label and the row only.
- **No overflow on four lists.** The words say what happens when the items do not fit, and these defs only say the items
  are a column. `stack` would read as a response to running out of room.
