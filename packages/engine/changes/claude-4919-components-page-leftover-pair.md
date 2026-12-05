---
engine: patch
---
Plugin: Set up file moves the stacked `_Headings` off `_Section-header` in a file set up before their placement was fixed (#4917, #4919). It moves only that pair, once, and only while both still sit at 0,0, where Set up file put them. `_Headings` goes right of everything on the page, 160 clear. A pair someone has already moved, and every other set, stay where they are. No committed artifact moves.
