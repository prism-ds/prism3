---
engine: patch
---
The paste shell, which turns a component plan into plugin code for the agent's paste path (`planToPluginJs`, `planSetToPluginJs`, `planSetChunks` and their templates), now lives in its own module, `anatomy-paste.ts`, reached through a new `@prism3/engine/paste` entry (#5000). The plugin never imports it, so its templates stay out of every plugin build without the annotations that kept them out before, and a template added later is covered too. Every paste payload is byte-identical, and the plugin builds are the same size. No emission changes.
