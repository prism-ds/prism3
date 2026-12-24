## (2026-12-24) — Segment's page says a label too long for its option means a select (#6199)

**What changed.** One sentence on `segmented-control-segment`'s label guidance, from the owner's answer to Q6199.2 (A, 2026-12-24). The label stays on one line in Figma.

**Why no redraw.** Code already renders a select when labels stop fitting. In Figma, wrapping inside the option would move an icon to the option's edge, away from its label, and a fixed limit would wrap too early in a wide control and still spill in a narrow one. A label that spills shows the problem.
