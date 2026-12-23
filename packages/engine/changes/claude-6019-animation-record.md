---
engine: patch
---
In the plugin, closing Prism3 while it rewrites an animation style no longer leaves that style empty for good (#6019). The next Apply Theme writes it whole. Before, the part-written style read as the designer's own edit, so every later run kept it and said so. A style the designer did edit is still kept. No emitted artifact changes.
