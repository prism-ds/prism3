---
engine: patch
---
In the Figma plugin, a panel that was already open no longer writes its old brand over one a teammate or an agent wrote since. Update file stops before writing and offers to load the file's brand or replace it. It compares the file's variables as well as its saved brand, so it also asks when only the variables show a change, including one made by hand. An agent's `apply-theme` is refused while the panel has brand changes that aren't in the file yet, and the panel shows the agent's brand once it is written.
