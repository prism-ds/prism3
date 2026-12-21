## (2026-12-21) — Button's isInactive and disabled prop rows reuse the do-line's definition (#4377)

Follow-up to #4204 decision 2 a (owner decision on #4363, 2026-11-20, "rows → A"). Button's do-line is the one
definition of the pair; the two prop rows still defined it in the old words ("blocked by satisfiable app state",
"fundamentally irrelevant to the current view"), so the page carried two definitions.

### The change

- **Rows.** `isInactive` now opens "For a control the user can still unblock, such as Submit on an unfinished form; it
  stays focusable and says why", keeping the muted look, the tab order and the reason on focus. `disabled` now reads
  "only when the control doesn't apply right now; removes it from the tab order", and points at `isInactive` for a
  control the user can still unblock. The "removes it from the tab order" clause is kept as it was; #4372's separate
  accessibility-tree claim is not in the row today, so nothing is dropped.
- **Gate.** A `test.ts` arm beside the #4204 Button arm holds both rows to the key phrase ("the user can still
  unblock"), typed in the arm and also required in the do-line, and fails on the old words.
- **Regenerated.** `out/components/button*.md`, `components.ai.json` and `out/specs/button.supplement.yaml`.
  No `EXECUTOR_REVISION`, token name or `CONTRACT_VERSION` moves.
