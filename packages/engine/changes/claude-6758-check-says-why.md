---
engine: patch
---
Figma plugin: when Update file's check fails, the Queue says why at the top and names the ticked sets this update leaves out, and each of their rows says so too (#6758). They used to drop out of the run without a word. Stopping an update during its check now ends "Stopped after the check", not "Stopped at the update" in red. A set that waits for a hand edit, or because it can't be read, says so on its row, where it read "a reason Studio doesn't recognize". One set that can't be read when a run checks again no longer stops the others.
