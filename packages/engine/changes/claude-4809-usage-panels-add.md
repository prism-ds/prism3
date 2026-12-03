---
engine: patch
---
Plugin: usage panels are added, not switched on (#4809). Docs › Usage panels has an add button in place of its switch. A new file starts with no panels added, so a build there draws no usage panel and builds no `_Doc-block` or the sets it is made from, from the panel and from an agent alike. Once panels are added, Update file lists each set without one, ticked, and builds draw them as before. In a file with no `_Doc-block`, that run builds `_Doc-block` and the sets it is made from first, then draws the panels. A file from before this change keeps its panels when it already holds some. A file that holds none, or whose panels were turned off, starts with none added. No committed artifact moves.
