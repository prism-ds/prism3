---
engine: patch
---
The plugin says a run ended in a toast, and the Updates button only counts what waits (#5866, owner decision Q5866.10 A). A finished run reads "File updated · 3 sets · 0:48" and a stopped one "Stopped after Button, as you asked · 1 of 3 updated", for six seconds, waiting while it is pointed at or has focus. Minimized, Figma's own toast says the same words. A stopped run never reads "Done". A failure, or a run that left something to look at, stays on the button until it is seen. An update's answer carries `look` when it kept edits over changes or changed what other files use. No token, component or generated file changes.
