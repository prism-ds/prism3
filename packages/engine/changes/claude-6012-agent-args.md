---
engine: patch
---
Plugin: an agent command refuses an argument it doesn't take, by name, before anything is read or written (#6012). It says what the command does take and suggests the closest name. Before, the argument was dropped and the command ran without it: `set-properties` with `confirm: false` changed the layers, and `build-components` with `component` in place of `def` built Button. An argument sent beside `args`, and a key `figma_run` doesn't know, are refused the same way.
