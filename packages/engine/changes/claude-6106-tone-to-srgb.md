---
engine: minor
---
A brand color too strong for sRGB is toned down, not clipped (#6106). A color written in OKLCH can be stronger than sRGB can show. Each channel used to be cut to fit, which also moved the color's lightness and hue, so a ramp could run out of order beside it: with `{ l: 0.277, c: 0.2633, h: 268.87 }`, step 800 was lighter than step 750. The color now keeps the lightness and hue the brand wrote, and only its chroma comes down until sRGB can show it. The build says from what to what, and the step's description no longer calls that color exact. Only that step's color changes, and a mode may pick a different step where the new color reads differently. A color given as hex does not change, and no token name changes.
