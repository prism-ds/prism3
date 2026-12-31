---
engine: patch
---
Figma plugin: updating Flush icon button no longer draws new canvas labels over the old ones (#6971). A file built before the neutral set became `flush-icon-button` kept that set's labels and dark backdrop under the new ones. Update file now removes each one that is still where and what Prism3 drew: the same words, place and size, and the backdrop behind the set. One you retyped, moved or resized stays, and so does a copy left beside it. A label or backdrop you only restyled is removed.

For people using the library: Flush icon button shows each canvas label once.
