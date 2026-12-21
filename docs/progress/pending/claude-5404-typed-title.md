## (2026-12-21) — Adding style-guide tables by typed title is gone, and an up-to-date set can turn its updates off (#5404, #5405)

Both halves are owner decisions of 2026-12-14 (Q1 A, Q2 A on #5404).

- **Removed:** the "Draw by table title" disclosure, `byTitles`, the saved record's `titles` field, and on the bridge,
  titles in `style-guide`'s `tables` and `style-guide-select`'s `titles`. #5405 (the field's text off center) goes with the field.
- **Refused, not ignored.** An unknown arg is otherwise dropped in silence, and a dropped `tables` filter would draw every
  table where a caller asked for one. Both old forms answer `bad-args` by name.
- **`style-guide`'s `tables` stays, as keys only.** The first build removed it whole, which was more than the owner decided:
  the bridge's `update-file` never draws style guides, so an agent could no longer draw one table. A title is refused, and
  the refusal says how to list the keys (`style-guide-select {"tables":["?"]}`, which saves nothing). A title is told from
  a key by shape at the protocol, because the run's own filter still matches both.
- **What stays:** the panel's own Draw still sends table keys, and the run's filter (`narrow`) is unchanged.
  `style-guide-select`'s `tables` (keys) stays. An old saved record that holds `titles` reads as before without it.
- **Turn off updates** on an up-to-date row is the due row's menu item, from one builder (`turnOffMenu`), with the same
  exclusion for a single-component def.
- **Test retired:** chrome §44 A12 (focus and open state of the titles disclosure through a repaint). Its subject is gone.
