---
engine: minor
---
A motion pattern's track can start after another (#1756). A brand sets `after` on a track, `stagger` or a duration step
such as `duration.normal`, never a number. The Figma animation style binds that step's variable as the entry's delay, in
place of its preset's delay; the agent file names it; Studio's track settings and preview take it; a style's description
says it. Reduced motion does not wait. No built-in pattern sets one, so no brand's output changes until it does.
