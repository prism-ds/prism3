---
engine: patch
---
Plugin: Docs' adds are confirmed with Figma's own notice (#4864). After Style guides' "Add N tables to file" or Usage panels' "Add N panels to file" is kept in the file, Figma shows "Added for the next file update." for 5 seconds with a View updates button, which opens Update file. Adding what is already queued shows "Already in the next file update." with the same button. A second add replaces the first add's notice rather than queuing behind it, and the agent's and the run's notices are left alone. A save that changes a setting, or one the file refuses, shows nothing. The web Studio has no file to add to, so nothing changes there. No committed artifact moves.
