## (2026-12-10) — Updates Queue: the "Hand-edited" badge steps down one type role (#5245)

The "Hand-edited" badge on a Kept edits row (`.p3-upd-badge`, #5200 option B) read too large beside the set names. The
owner chose option B of three on #5245 (2026-12-10): one type role down, `fs-11` (11px), with the pill's padding tightened
to `0 space-075` (6px). Ink, border, radius and line height are unchanged. Both are existing chrome roles, so no token is
added.

- **The ink still clears 4.5:1.** Only the size and padding move, so `text-2` on the drawer's body measures what #5200
  measured: 5.15:1 light, 4.64:1 dark. #5200's chrome arm still asserts it.
- **A new chrome arm holds the size.** `test-chrome.mjs`'s Kept edits read now records the badge's computed font size
  and padding, and asserts 11px and `0 6px 0 6px` at light 1280, dark 1280 and light 380. The numbers are the decision's,
  typed in the test, never read from `chrome.css`, so the check cannot agree with whatever the stylesheet says.
- **No change note.** The change is confined to the Studio's chrome and its test. No engine code, committed artifact or
  projected component surface moves, so no `ENGINE_VERSION` bump is owed (docs/30, "the bump follows where the change
  lives"), as with #5200 and #5213.
