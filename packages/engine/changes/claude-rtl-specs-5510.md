---
engine: patch
---
A component's sheet (Docs › Specs) has a "Right to left" section in a file whose brand has Arabic (#5510, Q-RC17 to Q-RC19 A): what moves, what flips, and where typing goes on. 70 components have one. `rtlSpec` reads it from the same mirrored plan the right-to-left sets are built from, and `@prism3/engine/components` exports it. A brand without Arabic has the sheet it had, to the byte, and no committed output changes.
