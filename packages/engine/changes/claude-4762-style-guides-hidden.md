---
engine: patch
---
Plugin: Update file no longer offers Style guides on a new file (#4762, owner decision B). The row is listed once the file has chosen style guides, by a choice saved in Documentation › Style guides, and then only while a table the step would draw needs drawing: a chosen table the file does not hold yet, or one whose rows have changed since it was drawn. A file that already holds style guides drawn before Documentation kept its choices is offered them only when one of its tables has changed. The row is never ticked by default, so a first run never draws style guides unless someone ticks them. To tell, the plugin's list of the file's style-guide tables now says, for each, whether the file holds it and whether a run would redraw it. No committed artifact moves.
