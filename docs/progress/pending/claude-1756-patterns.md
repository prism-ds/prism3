## (2026-12-29) — Motion patterns for step, reveal, draw and settle (#1756)

Q-MH2 A, with the names the owner approved: `step`, `reveal`, `draw/in`, `draw/out`, `settle`. The answer named the
patterns, not what each moves, so the tracks are a recommendation, asked on the PR: `step` travels a slide; `reveal`
fades and slides up by `distance.nudge`; `draw` draws a line on and off; `settle` travels an element to rest.

"Give draw a leaving half" made `draw` an arriving preset, which adds the `motion.preset.draw.exit.*` names. A new
`draw` transform kind keeps a draw apart from a size change, which Figma would write as a Size animation.

Two traps. No component plays these patterns, so Studio's "No component uses these yet" now leaves them out of what
counts as used (`PATTERNS_WITHOUT_COMPONENT`): without that, the four presets would read as in use. #6777 took
`prism3-ai-metadata/0.12` while this was open, so this one is 0.13.

**The agent paste path.** With the new preset the one "motion presets" script came within 2,000 characters of its 45,000 ceiling (`test-mcp-paste.ts`, the headroom arms: 1,885 to 1,961 left). The pass is now sliced like the other packed passes, labeled `motion presets i/n`. Putting it back into one script fails those arms by name.

**A saved exit on `draw` opens.** `draw` became an arriving preset, so an exit track saved on `preset.draw` is repaired
to `preset.draw.exit` at load, and the load says so, since that half is shorter.
