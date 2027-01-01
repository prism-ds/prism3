---
engine: minor
token-contract: additive
---
Motion gains three things (#1756). A duration step one past the longest, `motion.duration.slowest` (1500ms at Standard,
scaled by tempo like every step), with its reduced twin. A delay step, `motion.delay.hold` (2000ms), for how long a
swapped label stays before the first one returns. And `expand` takes a closing half, `motion.preset.expand.exit`, which
the accordion's closing pattern now names. It is timed like the opening until a brand sets it, so nothing changes speed.
