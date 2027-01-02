## (2027-01-01) — Mirrored animation styles for right-to-left brands (#4823)

**Decision.** Q-MH11 A: a second, mirrored style for brands with a right-to-left script. The left-to-right style stays.

**Change.** `buildAnimationStylesPlan` adds an `rtl/` twin of each style that slides from the end, when `typography.scripts` is set. The writer gives a twin's end edge `direction: left`.

**Review.** A file themed before the twins reads as Theme due once (a mark in the emission print), and a twin's style-guide row keeps its reduced-motion words.

**Gate.** `apps/plugin/test-write-animation-styles.ts`: the two added names and both edges, typed. Mutation: the writer ignores the twin flag, and both `from the left` rows fail by name.

**Not checked.** Real Figma. The right-to-left Dialog component doesn't exist yet.
