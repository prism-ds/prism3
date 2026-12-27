## (2026-12-27) — In high contrast, a pressed label goes the same way as hover (#6264)

**What was wrong.** #6202 sends an outline or text button's hover and pressed labels the same way from rest. Then
`settlePressedLabels` moves a pressed label that is too faint on its wash to the nearest step that clears, and that step can
be past rest. For `primary: { l: 0.84, c: 0.02, h: 15 }` in high contrast light, the label went 150, 250, 100.

**What changed.** When that happens in a high contrast mode, hover takes the first step past rest that clears its own wash, and
pressed the next one that clears its own: 150, 100, 50. Its border and mark go with it. Light, dark and a custom mode are left alone.

**What is left, and why.** A label stays split where the ramp has one step past rest, where the move would change the tinted
wash, and in dark, whose base values don't move for high contrast.

**The traps.** `settlePressedLabels` runs in dark too, so the hover move checks for a high contrast mode itself. Without that check
a brand with a stronger wash than the default moved in plain dark, and a sweep over default washes shows nothing.
With the tinted wash (`solid-tint`), the wash is one step in every mode, as strong as its hover label can take.
A high contrast label moved to more contrast can take more, so settling the wash again strengthened light and dark's wash too.
The owner's rule is that nothing in the base modes changes to make room for high contrast, so a trial on copies finds those
washes and holds their hover (`held`, in `resolveAllModes`). No example brand shows this: compare made-up light brand colors
with the tinted wash, not the examples.
