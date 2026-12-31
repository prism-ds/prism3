## (2026-12-29) — The motion skill: flick and drag, a slide that becomes a fade, distance and two layers (#1756, #6308)

The first of section 4's builds on #1756 (Q-MH6, Q-MH9, Q-MH12, all A), skill text only, no token or engine change.
R3 now names a change in place as playing one preset both ways, which closes #6308: it disagreed with the Accordion
recipe. R12's flick rule stopped a fling where the finger left, which strands a carousel between two slides; it now
lands on the nearest resting place. New: R14 (a length that follows distance), the reduced-motion slide-to-fade CSS,
and the two-layer rule in choreography. `lint-skills` holds each sentence.

Trap: Q-MH3 A gives `expand` its own closing half later. When it lands, R3's accordion example and the Accordion
recipe change with it.
