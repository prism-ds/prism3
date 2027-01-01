---
engine: minor
token-contract: additive
---
Five general motion patterns: `step`, `reveal`, `draw/in`, `draw/out` and `settle` (#1756). `draw` now has a closing
half, `motion.preset.draw.exit`, for a line that leaves by its other end. In Figma, `reveal` is written as animation
styles; the others are rows in the style guide. The agent file lists all five, its format moves to
`prism3-ai-metadata/0.13`, and a track's `transform` may be `draw`.
