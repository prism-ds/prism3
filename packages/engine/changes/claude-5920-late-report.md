---
engine: patch
---
Plugin: `set-properties`, `swap-instances` and `restyle-text` keep their report when a later layer can't be read (#5920). Before, the command failed and the agent never learned which layers it had changed. That layer is now refused as `unreadable` and the others are written and listed. A layer locked, protected or edited while the command waited for the version, an import or a font is refused too, and left as it is.
