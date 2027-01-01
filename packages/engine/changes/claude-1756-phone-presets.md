---
engine: minor
---
A motion preset can play another duration step or curve on phones (#1756). A brand sets
`motionPersonality.phonePresets`, such as `{ surface: { duration: duration.normal } }`, never a number, a delay or a spring.
Below 768px wide the token CSS, the Tailwind theme and the shadcn/ui theme point the preset's own names at it, and
`<brand>.mobile.media.tokens.json` carries it, so a component that binds a preset changes nothing. Reduced motion still wins.
The agent file says which presets switch. A brand that doesn't set it gets the same files as before. Figma doesn't show phone
motion yet.
