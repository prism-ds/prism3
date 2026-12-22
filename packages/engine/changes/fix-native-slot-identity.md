---
engine: patch
---
In the plugin, Update file keeps a component's content slot when Figma has named the slot's layer for its property (#5753, #5047). Banner's slot is named that way, so each update replaced it with a new one in all 10 variants, and both a build and an update listed 10 notes about a slot that was fine. The slot now keeps its layer, its content and its link to `rich body`, in files built by this version and by earlier ones, and those notes are gone. A frame an update adds also goes into the component before existing layers move into it, so an update that stops part-way leaves that switch working. The pasted build script reads the slot the same way. No component is drawn differently, and no emitted artifact changes.
