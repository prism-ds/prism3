---
engine: patch
---
Plugin: the agent link answers `size-usage`, a read-only count of how many instances each size of each component set has
in the open file, and where the ones a person placed are (#5556). Use it before turning a size off with `componentSizes`.
A size it can't vouch for is marked `incomplete`. Files that use the library are not counted, because a plugin can only see the open file. Nothing in the file changes.
