---
engine: minor
---
Plugin: Apply Theme's run log names every leftover mode on `core` (#5642, owner decision Q4 A). A mode an earlier theme gave `core` that this theme doesn't write, such as a removed custom mode's, was named only where it matched a brand in the file. Each one is now named, with a pointer to Update file › Clean up, and none is removed without a confirm. An old brand mode keeps its own line and is not named twice. A mode a designer added is not named, as Clean up doesn't offer it. The executor is unchanged, and no emitted token or projected component surface moves.
