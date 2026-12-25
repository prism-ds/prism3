---
engine: patch
---
Plugin: Update file no longer offers a set when a newer Prism3 changed only words that no layer shows (#5918). It still offers one whose drawing, description or usage panel would change. A set with no usage panel is now recorded again after a write, so the plugin stops comparing it every time the file opens (#5919). The first time you open a file from an older version, a set can still be offered once for its usage panel.
