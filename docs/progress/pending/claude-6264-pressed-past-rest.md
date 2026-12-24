## (2026-12-24) — In high contrast, a pressed label goes the same way as hover (#6264)

**What was wrong.** #6202 sends an outline or text button's hover and pressed labels the same way from rest. Then
`settlePressedLabels` moves a pressed label that is too faint on its wash to the nearest step that clears, and that step can
be past rest. For `primary: { l: 0.84, c: 0.02, h: 15 }` in high contrast light, the label went 150, 250, 100.

**What changed.** When that happens, hover takes the first step past rest that clears its own wash, and pressed the next one
that clears its own: 150, 100, 50. A brand's own hover color is left where it is.

**What is left, and why.** Over the same 2,304 made-up builds, 769 labels were split and 460 still are. All rest one step from
the end of the ramp, so there is one step past them and two states to draw. Contrast wins there, as the issue says.

**The trap.** With the tinted wash (`solid-tint`), the wash is as strong as the hover label on it can take, in one step for every
mode. A hover label moved to more contrast can take more, so the wash is settled again after a move. `#1614 every subtle fill`
caught it. Prism3 uses the tinted wash, and none of its colors move.
