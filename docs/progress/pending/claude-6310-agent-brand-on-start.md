## (2026-12-30) — Start says what an agent did, and keeps what was typed or picked there (#6310, #6614)

**What changed.** In the plugin, an agent's brand that lands on an untouched Start opens with a card that says so. With
something typed on Start, the person stays and the card has **Open it**. A brand picked on Start and not in the file is
replaced, and the card offers it back (Undo reset's own way back, so Update file asks before writing it). While the agent's
command runs, Start's choices wait. **Why / what a diff cannot show.** The saved branch (`claude/start-agent-brand-saved`)
drew these in the old strip; the messages moved to cards since, so it was ported by hand. A restore with a `sent` number is
the only signal that an agent wrote it: both `sendBrand` posts of `restore-input` are agent paths. The hold decision must be
read before `bootRestoreSeen` is set, or the #3697 boot hold is lost.

Q-SA1 B (the owner, 2026-12-31): the two cards with a button (`agent-brand-waits`, `agent-brand-replaced`) stay until pressed or dismissed. The message list says so (`stays`), and the ten-second timer skips them. The plain card still goes by itself. `test-start-screen.mjs` waits past ten seconds on both, and fails by name with the flag ignored.

Review fix (2026-12-31): after Bring back (or the bar's Undo reset on the same offer), Start's steps said the file had the pick, since the agent's write had themed the file. The restored pick now counts as loaded on Start, so Start says the file already has a theme.

Merged main with #7059 (all messages on cards). Its rule, an Info card with a button stays (Q-MS30), covers Q-SA1 B, so the `stays` flag this branch added is gone. The held file brand's card waits out of the way while the agent's "Open it" card stands.

Review fix (2026-12-31): the agent's offer uses Reset's Undo, so it now clears what an earlier reset left behind: the right-to-left sets it took from the queue (#6776), which Bring back queued again, and a file brand that didn't open, which Bring back would have reported again.
