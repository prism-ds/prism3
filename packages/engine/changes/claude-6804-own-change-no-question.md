---
engine: patch
---
In the Figma plugin, a file last themed by an earlier Prism3 no longer asks "The file may have changed" at its first Update file when nobody changed it. Such a file has no stamp of what Theme wrote, so Prism3 works out what Theme would change in it and compares those places with the record of values Theme has left since December 11, 2026. It still asks if a value or a style is not what that record says, if a style has a setting Theme never writes, if someone added a mode, or if the file has no whole record. After **Replace it**, Update file goes on with the rest of what was ticked, and its result covers the whole run. A theme that was written is no longer called "not applied" afterwards.
