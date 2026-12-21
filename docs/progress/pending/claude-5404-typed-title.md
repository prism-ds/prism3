## (2026-12-21) — Adding style-guide tables by typed title is gone, and an up-to-date set can turn its updates off (#5404, #5405)

Both halves are owner decisions of 2026-12-14 (Q1 A, Q2 A on #5404).

- **Removed:** the "Draw by table title" disclosure, `byTitles`, the saved record's `titles` field, and two bridge args:
  `style-guide`'s `tables` and `style-guide-select`'s `titles`. #5405 (the field's text off center) goes with the field.
- **Refused, not ignored.** An unknown arg is otherwise dropped in silence, and a dropped `tables` filter would draw every
  table where a caller asked for one. Both old args answer `bad-args` by name.
- **What stays:** the panel's own Draw still sends table keys, and the run's filter (`narrow`) is unchanged.
  `style-guide-select`'s `tables` (keys) stays. An old saved record that holds `titles` reads as before without it.
- **Turn off updates** on an up-to-date row is the due row's menu item, from one builder (`turnOffMenu`), with the same
  exclusion for a single-component def.
- **Test retired:** chrome §44 A12 (focus and open state of the titles disclosure through a repaint). Its subject is gone.
