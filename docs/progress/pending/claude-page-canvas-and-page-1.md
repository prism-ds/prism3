## (2026-12-27) — Prism3's Figma pages are #F7F7F7, and the empty "Page 1" goes (#6692, #6686)

**What changed.** `file-setup.ts` gives every page it makes a #F7F7F7 canvas. Update file moves the pages that still have the earlier white (`pagesOnWhite`, `setPageCanvas`). Set up file removes Figma's own empty "Page 1" last (`removeFirstPage`), and so does a component build in a file with no Cover, the agent's pasted scripts included.

**What a diff cannot show.**
- **White has no owner in the paint.** A person's white and Prism3's earlier white are the same fill, so each page carries a mark (`pageCanvas` in its shared plugin data) once it is made or an update has been over it, and a marked page is never recolored. The update marks pages it doesn't recolor too: otherwise one that was gray at the update and set to white later would still be painted over. White set by hand in an older file before its first update can't be told apart.
- **The canvas is a value, not a variable.** Figma's docs list no page among the nodes that take a variable. Set up file also runs before the theme, so a color read from the theme would give one file two canvases. For a brand with a tinted page it would be white again.
- **"Page 1" is covered in English only.** Figma documents no other name for it. In a language that names it otherwise, the page stays.
- **Removal is the last step on purpose.** A run stopped earlier leaves "Page 1", and the next one removes it. The page is read again after the person is moved, because someone else in the file can draw on it meanwhile.
- **The canvas rides an update, as the page order does.** It is listed whenever a check runs, but on its own it doesn't put a file in the Queue.
- **What reads less well on the new canvas** (4,053 members measured in light): the selected Segment on its own, whose fill is the same #F7F7F7. In the finished Segmented control it sits on its gray track and reads as before. The purple canvas labels go from 4.51:1 to 4.21:1. `_Headings` in light, the style guide's groups and the quiet Badge and Banner keep only their outline. Inverse members sit on their own dark backdrop, so nothing there changes.
