---
engine: patch
---
In the Figma plugin, Docs keeps one choice each for specs and usage panels: None, All components or Chosen components. Update file draws the specs you keep, in a Specs row, and with None the Clean up tab removes the ones nobody has changed. A file from an older version keeps the specs and usage panels it had. A spec no longer needs a usage panel: with none, it takes the panel's place. The agent link has a new command, `docs-select`, which sets the same choice; `update-file` lists and draws the same specs as the panel; and `draw-specs` refuses a component the file keeps no spec for and says how to add it.
