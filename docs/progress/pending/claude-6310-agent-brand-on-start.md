## (2026-12-30) — Start says what an agent did, and keeps what was typed or picked there (#6310, #6614)

**What changed.** In the plugin, an agent's brand that lands on an untouched Start opens with a card that says so. With
something typed on Start, the person stays and the card has **Open it**. A brand picked on Start and not in the file is
replaced, and the card offers it back (Undo reset's own way back, so Update file asks before writing it). While the agent's
command runs, Start's choices wait. **Why / what a diff cannot show.** The saved branch (`claude/start-agent-brand-saved`)
drew these in the old strip; the messages moved to cards since, so it was ported by hand. A restore with a `sent` number is
the only signal that an agent wrote it: both `sendBrand` posts of `restore-input` are agent paths. The hold decision must be
read before `bootRestoreSeen` is set, or the #3697 boot hold is lost.
