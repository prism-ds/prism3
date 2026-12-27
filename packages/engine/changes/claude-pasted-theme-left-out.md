---
engine: patch
---
A theme an agent pastes into a Figma file now remembers what its scripts skipped or were refused, as Apply Theme does. The plugin's Theme row stays due after a refused value, and names a missing font. A brand too large to store is refused before there is a script to run. Building or updating components stops with the reason when the file's saved brand can't be used, where it used to build from default weights, sizes and density. A font Figma listed but couldn't load makes Theme due once it loads.
