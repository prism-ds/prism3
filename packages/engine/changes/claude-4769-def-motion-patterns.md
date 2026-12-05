---
engine: minor
---
Components: three defs' motion fields now name the tokens an owner decision binds them to, with no new number (#4769). The field message enters on the shared `fade/in` pattern, so under reduced motion it keeps a short fade on `motion.preset.fade.duration-reduced` instead of appearing at once. The tag enters on `motion.preset.pop` from the popover's 95% start scale, in place of its own 90%, and leaves on `motion.preset.fade.exit`, then collapses on `motion.preset.expand`. The tag group's reflow travels on `motion.preset.move`. The component catalog and pages move; no token name moves.
