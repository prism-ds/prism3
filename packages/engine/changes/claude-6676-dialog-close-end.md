---
engine: minor
---
Dialog's close button sits at the end edge of the header at every `title` value (#6676). At `title=none` it sat at the start, because nothing beside it pushed it across. The header row now packs at its end, in every placement and footer, and mirrors right to left. The other three `title` values look the same. In existing files Update moves the button in a Dialog no one has edited, and keeps a header someone changed by hand. The docs tell code to do the same, and now say that right to left the button stays at the end edge, which is the left. No token, prop or Figma property name moves.

Reader summary:
- `dialog`: With no title or description, the close button sits at the end of the header, not the start.
