---
engine: minor
---
A brand takes up to three extra pinned colors per palette (#5534): `primaryPins`, `neutral.pins` and `brandColors[i].pins`, each in OKLCH or as hex colors. They reach `generateRamp`'s pin list, so each snaps to the step nearest its CIE L* and is pinned there exactly. A list the ramp cannot place is refused with the engine's message, led by the palette's name; nothing is moved. A brand with no pins builds exactly as before, and no token name changes. The schema, the design.md format (parse and write), the lever manifest and the `prism3-theme` skill carry the new fields.
