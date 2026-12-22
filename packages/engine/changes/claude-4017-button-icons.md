---
engine: minor
---
Icons in Button, Button.Destructive and Button.Neutral are 16, 18 and 20px at small, medium and large, where they were
16, 20 and 24px (#4017, owner decision 2026-12-22), so a button's icon is the size of a field's icon beside it. Medium
binds `icon.size.xs` and large `icon.size.sm`; the spinner a pending button shows takes the same size. Heights, labels,
spacing and minimum widths do not change. A button with icons is 2px narrower per icon at medium and 4px at large,
unless its minimum width already holds it. Icon buttons keep their sizes, and no token or component name moves.
