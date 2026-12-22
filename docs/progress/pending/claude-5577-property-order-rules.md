## (2026-12-22) — The property gate holds text names, variant order and boxes that can keep an empty band (#5577)

**What changed.** `lint-property-order.ts` gains five rules, from Briefs 1 and 2 of the 2026-12-22 audit on #5577. No
component changes, and every def passes.

- A text only some variants draw is on one of two typed lists: marked with `↳ ` (5) or plain (23, across 15 sets).
- A text under a switch is named `↳ <switch> text`, with six typed exceptions.
- `variants` and `figmaProperties.variantAxes` list the axes they share in one order.
- A box with no switch of its own whose children can all be switched off fails, bar five typed rows.
- Every authored switch reaches the set.

**Why an arm and not a new gate.** The questions are about the same built plans and the same property list this gate
already reads, and the parents it derives decide which texts count as a variant's own.

**The fifth rule was not in the brief.** The brief's mutation removes Menu item's `leading` switch and expects the empty
box rule to name `leadCell`. It does not: `leadCell` is `optional`, so with no switch no member draws it at all, and the
three switches inside it vanish from the panel with nothing said. The lost-switch rule names `leadCell` there. With
`optional` dropped as well, the box is drawn and the empty box rule names it. Try both when re-checking.

**The owner's answers (2026-12-22).** Question 4 A keeps the 23 plain texts and the six names as #5652 built them. Question
2 A removes Progress's `label` switch, a change of its own: the Progress `header` row then goes stale and fails, which is
the reminder to remove it. Question 3 A settles Banner's order, also its own change.

**A def that builds no set now fails.** It used to be skipped without a word. None does today.
