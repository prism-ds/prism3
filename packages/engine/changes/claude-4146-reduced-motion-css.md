---
engine: minor
---
Every brand now emits a reduced-motion overlay, `out/<brand>.reduced-motion.media.tokens.json` (#4146). It re-points each duration role, except the `spin` and `sweep` loops, and each preset duration at its existing reduced twin, and holds nothing else. Its `.media.` suffix marks an overlay applied by a media query rather than a theme, so no theme-mode reader picks it up. The shippable token CSS builds it as `prism3/reduced-motion.css`, under `@media (prefers-reduced-motion: reduce)`, and joins it last into `prism3.css`. No token is added and no name moves.
