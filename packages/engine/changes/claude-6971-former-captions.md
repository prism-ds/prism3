---
engine: patch
---
Figma plugin: updating Flush icon button no longer draws new canvas labels over the old ones (#6971). A file built before the neutral set became `flush-icon-button` kept that set's labels and dark backdrop under the new ones. Update file now hides each one that is still as Prism3 drew it and drops its Prism3 tag, so nothing is deleted, and says how many it hid. That includes after a theme changed the variants' size in the same update. One you retyped, moved, resized, restyled, renamed, locked or hid stays as it is, and so does a copy set apart or laid on top. Where nothing can tell, it stays, and a second copy of the captions can remain.

For people using the library: Flush icon button shows each canvas label once.
