---
engine: patch
---
The resumable file facts scan's three steps, `scanFactsPart`, `mergeFactsParts` and `assembleFacts`, are now exported from the `@prism3/engine/figma` entry, so the plugin's development build can run the scan a step at a time over the desktop bridge (#2853). No emission changes.
