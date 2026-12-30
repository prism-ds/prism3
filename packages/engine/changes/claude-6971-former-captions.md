---
engine: patch
---
Figma plugin: updating Flush icon button no longer draws new canvas labels over the old ones (#6971). A file built before the neutral set became `flush-icon-button` kept that set's labels and dark backdrop under the new ones. Update file now removes them. A label you retyped or moved, or a copy you set elsewhere, stays.

For people using the library: Flush icon button shows each canvas label once.
