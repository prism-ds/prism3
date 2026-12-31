## (2026-12-31) — The Palettes ramps mark your added colors (#5484)

The Palettes preview already showed every step's hex and marked the step a ramp's own color landed
on. A color added to a ramp (#5534) landed on a step with nothing to say so. It now has a dashed edge
and a dot, where the ramp's own color keeps its solid edge and diamond, and a legend over the strips
names the shapes that ramp carries.

- **Marks move in `recolor`, not in the block key**, so editing a color repaints the ramp it is on
  instead of rebuilding it. The pinned steps are in the `data-hexes` stamp, so an added color that
  moves without changing any hex still repaints.
- **When both land on one step, the ramp's own mark wins** and the legend doesn't name the other.
- **Pressing a step to copy its hex is not in this change.** The drawing has it; it needs one tab
  stop per ramp and an announcement, and is its own PR.
