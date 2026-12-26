## (2026-12-26) — Flush icon button's press takes Button's time (#5967)

**What changed.** `flush-icon-button` binds `motion.preset.state` and `motion.preset.press` with their reduced
durations, names them in its motion text, and joins the #3408 Q146 A motion test. **Why / what a diff cannot show.**
It was left out of the #5483 audit's motion fix, so it named one duration for every color change. Timing only: whether
it should also shrink like Button is the owner's question, so the test holds that its text claims no shrink. Motion is
code only, so no drawing change and no executor revision.
