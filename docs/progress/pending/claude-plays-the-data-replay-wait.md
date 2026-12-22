## (2026-12-22) — The motion stage's check counts only the asserted edit's play, and holds an added brand's refused edit still (#5372)

`test:plays-the-data` sometimes read 0 transitions for `dialog/enter` after a Motion edit, only in the default brand's
`brand-b-light` and `brand-b-dark` modes. It looked like a race under load. The 0 was the true count.

**Cause.** An added brand's modes hold the same non-color settings (docs/47 §2.16), and the engine refuses a brand whose modes
differ. The Studio writes only the mode in view, so a tempo edit there is refused and nothing replays: 12 of 12 round trips
on an idle machine. The check pressed Play, started its log, then made the edit, and Play's own four transitions often started
after the log did and were counted as the edit's. Under load they started before it, and the check read 0. So the red runs were
right and the green ones were not.

**What changed, in the check only.** The log starts just before the asserted edit and ignores the elements already drawn, which
that edit replaces. In an added brand's mode, read from the brief, the check now holds what is decided today: the edit is refused
in the engine's words, and the stage stays still. No wait was lengthened, and nothing is retried or skipped.

**Tried and taken out.** Writing the setting to every mode of the added brand made the edit land and play. That is option B of
PR #5571's call 1, where the owner chose A: leave it until #5345's steps 3 and 4. The smoke arm "a Theme edit targets that
brand's mode" holds the refusal too, and caught it in CI. Both steps have landed, so the choice is open again and is the owner's.
When it changes, the "is refused" arm fails by name, and those modes should take the "plays the stage" arm.
