## (2026-12-22) — A color can't lose its contrast minimum unnoticed, and small text can't take a large-text ink (#1063, #2305, #1081)

**What changed.** Three checks, no color. `lint-ratio-truth.ts` gains arm H: every role must carry at least the minimum a
table in the gate types for it, and a role in no row fails. `lint-paint.ts` gains arm 8: no text part below 24px (18.67px
bold) takes an ink contracted below 4.5:1. `lint-paint --accept` prints each def's old and new counts and paint hash before
it writes, and writes nothing when nothing moved. It refuses a baseline file that exists and can't be read, such as
one with a merge conflict in it, where it used to accept every def as new.

**Each hole, shown on `main` first.** With the `inverse.text.*` minimums set to 0, `lint-ratio-truth` read clean over 3,192
fewer ratios. With FieldMessage's caption rebound to `text.tertiary`, only the paint census failed, and `--accept` cleared
it. That accept printed `grid 4 coords / 7 assignments`, the same numbers as before the change.

**What the new arms found.** Nothing failing today. The only inks under 4.5:1 on small text are the disabled ones, which
WCAG 1.4.3 exempts.

**Wider than the issue, on purpose.** Arm F has the hole arm A had: it reads only roles that carry `alsoAgainst`, so
dropping the field dropped the check. Arm H holds those pairs too.

**The trap for whoever edits it.** Arm H's table is not a copy of `modes.ts` to keep in step. Lowering a number there, or
moving a row to `NO_FLOOR`, gives up a contrast promise, which is the owner's call. Icons are the one row a brand moves:
`iconContrast: '3:1'` is read from the brand's input. Arm 8 trusts each role's minimum, and arm H is what holds it.

**Not covered.** Text that only code draws, and a heavier or lighter weight that one mode sets on a text style. A paint hash
says that a def moved, not which binding, so the accept output points at the def's diff for that.
