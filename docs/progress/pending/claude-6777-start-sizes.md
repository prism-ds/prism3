## (2027-01-01) — Start sizes come from a list (#6777)

Owner decision: 0.90, 0.95, 0.96 and 0.98, with no new token names. The built-in patterns already use three of them.

- **A size the engine once took** (above 0, at most 1) is repaired to the nearest; anything else was never valid and
  stays refused.
- **The agent file's schema keeps its range**, so its format doesn't move: every value it carries is in the list.
