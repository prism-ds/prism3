## (2026-12-24) — The Figma file's conventions have a page (#5983)

**What changed.** `/docs/reference/figma-conventions.html` shows how a Prism3 Figma file is laid out and named: its pages, each component set's name, page and variant properties, the icons, the native slots, the variable collections and the canvas furniture. It is in the rail under Reference, and drawn from `figma-conventions.json`, which agents still fetch.

**What a diff cannot show.** The test finds the file's rules by walking it, so a rule added in a part the page doesn't draw fails by name. Source paths, tags and plugin keys stay in the JSON: they are for a tool, not a reader.
