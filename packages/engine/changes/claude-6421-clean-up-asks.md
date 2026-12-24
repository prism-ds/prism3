---
engine: patch
---
Figma plugin: Clean up starts every stale style, variable and mode unticked, and any style-guide table somebody changed, and says why: Edited, Published or Not checked (#6140, #6415). An agent's `prune` never removes those. Removing style-guide tables saves a named version first (#6421).
