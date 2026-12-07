---
engine: patch
---
In the plugin, Apply Theme keeps a designer's edits to Prism3's animation styles and never takes over a style someone else named the same (#2857, owner decision Q-MF4 A). Each write records the style's entries as Figma reads them back. On a later run, a style whose entries no longer match that record is left as the designer made it, and the run's summary names it. A style under one of Prism3's names without Prism3's mark is left alone and named too. A style Prism3 wrote before the record existed is still Prism3's to rewrite. No emitted artifact changes.
