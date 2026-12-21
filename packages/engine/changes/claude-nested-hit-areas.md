---
engine: minor
---
Toast and Banner state a code-side hit area for their nested small text action (owner decision C1, #5047): at least 44×44 where the host leaves room, stopping at the midpoint of the gap to a neighboring target, and never less than 24. The close's hit area stops at the same midpoint and leans outward past the end edge, so on Toast it no longer reaches into the action's box. On a full-bleed Banner, whose end edge is the page's edge, the close's area stops at that edge instead: 42×44 at comfortable and 36×44 at compact. Each def gains an `action-hit-target` key; the Toast and Banner component pages, the component JSON and the maintainer schema move. Figma is unchanged, and no token value, component name or contract name moves. `CONTRACT_VERSION` is unchanged.
