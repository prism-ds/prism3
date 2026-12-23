## (2026-12-23) — Hover and pressed go the same way when a ramp runs out (#5976)

**What changed.** `statePair` in `modes.ts` picks a button's hover and pressed colors together, for the fill and the outline or text label, on the page and the inverse band. Before, each state's `walk` turned round on its own at the end of a ramp, so a near-black button got darker on hover and much lighter when pressed. Owner decisions Q-R10.11 B and Q-BL2.7 A; the first of four fixes from the brand stress test.

**Why / what a diff cannot show.** A pair already on one side of rest is returned untouched, so nothing else can move: 13 of 150 made-up brands and one of six example brands (the reference redesign's strong gray button) change, and no committed artifact does. The pair also covers two states on one color, which high contrast light had on near-black fills: the 7:1 bar blocks the way back, so they take the two steps left in front.

**For whoever re-verifies.** Links turn round for the same reason and are left out on purpose: they space three states by eye (#1486), and theirs is a follow-up (Q-BL2.6 A). #6021 gives dark's main and destructive fills their own rule, and its fixed-step branch should call `statePair` once both are in.
