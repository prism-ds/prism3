---
engine: minor
---
A brand can set the focus ring's color in light, dark or a mode of its own, by pointing `border.focus`, or `inverse.border.focus` on an inverse surface, at a palette step under `overrides`. A step under 3:1 on a surface the ring is drawn on is now refused, where it was applied with a warning. The message names the surface and the nearest step that works. High contrast keeps the automatic ring, and a brand that sets nothing is unchanged. In Studio, both rings have a step picker beside Border on Surfaces & fills.
