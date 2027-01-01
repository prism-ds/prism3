---
engine: minor
---
Reduced motion now drops delays and spring curves (#1756). For a brand that gives a preset a delay, the reduced output
starts it at once (a `hold` delay stays); for a preset on a spring, it plays that preset's default curve role instead. This covers the reduced
stylesheet, the Tailwind and shadcn themes, and Figma's reduced animation styles. A brand that sets neither gets the same
output as before. A saved brand with a typed motion distance also opens again (#7066): the distance becomes the nearest
space step, and one line says what it became.
