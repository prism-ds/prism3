## (2026-12-27) — In high contrast, a pressed label goes the same way as hover (#6264)

**What was wrong.** #6202 sends an outline or text button's hover and pressed labels the same way from rest. Then
`settlePressedLabels` moves a pressed label that is too faint on its wash to the nearest step that clears, and that step can
be past rest. For `primary: { l: 0.84, c: 0.02, h: 15 }` in high contrast light, the label went 150, 250, 100.

**What changed.** When that happens, hover takes the first step past rest that clears its own wash, and pressed the next one
that clears its own: 150, 100, 50. A brand's own hover color is left where it is.

**What is left, and why.** A label stays split where the ramp has one step past rest, where the brand set the hover color,
and where the move would change the tinted wash.

**The trap.** With the tinted wash (`solid-tint`), the wash is one step in every mode, as strong as its hover label can take.
A high contrast label moved to more contrast can take more, so settling the wash again strengthened light and dark's wash too.
The owner's rule is that nothing in the base modes changes to make room for high contrast, so a trial on copies finds those
washes and holds their hover (`held`, in `resolveAllModes`). No example brand shows this: compare made-up light brand colors
with the tinted wash, not the examples.
