## (2026-12-05) — Animation styles: a travel's style says the travel is not carried (#4765)

Three `change`-half styles land on Figma's `Position`: the Tabs underline, the Switch thumb and the Segmented pill. #4755
left them writing no `type`, behind a HELD arm, so each plays the host's default (`slide_in`, RESULT 112). Owner decision
B (2026-12-04, comment 7429616234): keep it that way for now, and have the style record that the travel is not carried,
the same way an unwritten edge or distance is recorded. `custom` gets another look once a Mac check shows whether it
reads as a travel.

- **The fix.** `NOT_CARRIED` gains `travel`, and a `travel` entry adds it. The style's `animation-not-carried` list holds
  it, so the style guide's row reads `Position (not carried yet: where it travels from and to)`. Apply Theme's report
  names it as a miss. Still no `type` is written.
- **The miss gives its own reason.** The existing line ends `because Figma's property for it is not named (#2857)`.
  That is false for a travel: RESULT 112 recorded the property, and decision B holds it. So each `NOT_CARRIED` key has
  its own reason (`NOT_CARRIED_WHY`), and the travel's is `because how Figma plays a travel is not settled (#4765)`.
- **Copy held for the owner.** The phrase and the reason are DRAFT, asked as Q-4765-1 and Q-4765-2 on the issue
  (comment 7439120245), each answered A by default. Another answer changes one constant and one string.
- **No change note.** Only the plugin's executor moves. No emission or committed artifact changes, as in #4755 and
  #4768. `EXECUTOR_REVISION` does not move either: it covers the component executor, not this adapter.

Tests: `test-write-animation-styles.ts`. The HELD arm becomes a #4765 decided arm: no `type`, a Position entry, and
the stamp, each typed by hand for the three styles. The not-carried arms add the three travels: seven stamped styles,
seven misses, each matched whole with its reason. The no-silent-drop walk now covers `travel`. A new arm checks that
each of the three style-guide rows says it. Each of these mutations fails by name: writing `slide_in` on a travel,
dropping the note, and reusing the #2857 reason.

Still owed: the Mac check. Apply Theme, open the style guide's animation table, and read the three travel rows.
