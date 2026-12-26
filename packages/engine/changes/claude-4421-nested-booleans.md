---
engine: minor
---
A component definition can turn a part of a component it nests on or off: `overrides.booleans`, beside `texts` and `swaps`, names one of the nested component's own switches (#4421). Steps uses it, so the last of its three default steps has no line after it. In the plugin, an update keeps the line on every Steps already placed in the file and says how many it kept. A step number typed over in the Steps set itself is now kept too, where an update used to put it back.

Reader summary:
- `steps`: The last step no longer has a line after it. Steps already placed in the library's own file keep it.
