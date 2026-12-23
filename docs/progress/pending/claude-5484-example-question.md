## (2026-12-23) — "Explore an example" says what choosing one does, and Start's question opens by the button pressed (Q5484.6 A, #5484)

**What changed.** The line under "Explore an example" said an example opens in a new project and leaves the file alone, then
Start asked whether to replace the brand. It now reads "Replaces the brand open here. The Figma file changes only when you
update it." The question about replacing a brand opens under the row of the button that raised it, for a color, a blank, an
example and a design.md alike. It used to open above every source, under another card.

**What a diff cannot show.** Each sentence is said only where it is true. With no brand open yet there is none to replace, so
the first is left out; the web has no Figma file, so the second is. On a first run on the web nothing is said. "Add a brand to
this file" keeps its own line, which already names the open brand. Read against #6051 (what a replace asks, and Undo load) and
#6129 (what Start keeps while it asks): neither changes what an example does to the brand or the file.
