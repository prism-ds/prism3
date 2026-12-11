---
engine: minor
---
Button, ToggleButton and Spinner bind the motion presets their patterns name (#4625, #2857). Button and ToggleButton bind the state change and the release to `motion.preset.state` and the press to `motion.preset.press`, as the `hover`, `pressed` and `pressed/release` patterns state. A new `motion.press-reduced` binding gives the press's color change its own preset's reduced duration. By default the press now takes the `instant` step instead of `fast`. Spinner's enter fade binds `motion.preset.pop`, with the same default values as before. The prism3-motion skill's "Spinner, delayed show" recipe names the same preset.
