## (2026-12-26) — The docs hold still when Inter arrives (#6610)

**What changed.** While Inter is on its way, the docs set text in Arial or Liberation Sans sized to Inter's measurements, a
face for regular and one for bold (Q5983-F1 A).

**Why / what a diff cannot show.** One face for both weights makes the browser fake the bold from the regular, narrower
than Inter's: the feature list's title at 380 went from one line to two as Inter arrived (layout shift 0.043). The
bold face is sized apart (102.4% against 107.12%). The range on both faces is Inter's Latin one, so any other sign keeps
the face it had before.
