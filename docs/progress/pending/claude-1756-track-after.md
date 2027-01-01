## (2027-01-01) — A motion track can start after another (#1756)

Q-MH1 A: a pattern's track names what it waits for, `stagger` or a duration step, never a number. No built-in pattern
sets one, so no brand's output changes.

- **It takes the place of the preset's delay on that track.** Figma binds one variable to an entry's delay, so the two
  can't add up there.
- **Reduced motion doesn't wait**, in the Figma reduced style, the words and Studio's preview.
- **The agent file's format moves to 0.14** for `after` on a track.
- **Executor revision 146,** shared with the three PRs it lands with.
