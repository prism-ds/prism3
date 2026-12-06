---
engine: patch
---
The paste shell, which turns a component plan into plugin code for the agent's paste path (`planToPluginJs`, `planSetToPluginJs`, `planSetChunks` and their templates), now lives in its own module, `anatomy-paste.ts`, reached through a new `@prism3/engine/paste` entry (#5000). The plugin never imports it, so none of that text ships in a plugin build: the release main thread is 54,479 bytes smaller and the release UI 58,192 bytes smaller. Every paste payload is byte-identical. No emission changes.
