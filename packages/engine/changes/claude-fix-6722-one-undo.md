---
engine: patch
---
In the Figma plugin, one press of Update file is one undo step (#6722). One undo takes back everything the press wrote: the theme, components added and updated, style guides, usage, specs and the cover, with the run's History row. Before, each part was a step of its own. The same holds for a run that was stopped, that failed partway, or that was cut short by closing Prism3. An edit made by hand while the run is going still splits it in two, and an agent's commands are still a step each. No token, component or committed file changes.
