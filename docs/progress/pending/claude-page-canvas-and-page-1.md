## (2026-12-27) — Prism3's Figma pages are #F7F7F7, and the empty "Page 1" goes (#6692, #6686)

**What changed.** `file-setup.ts` gives every page it makes a #F7F7F7 canvas. Update file moves the pages that still have the earlier white (`pagesOnWhite`, `setPageCanvas`). Set up file removes Figma's own empty "Page 1" last (`removeFirstPage`), and so does a component build in a file with no Cover, the agent's pasted scripts included.

**What a diff cannot show.**
- **The canvas is a value, not a variable.** Figma's docs list no page among the nodes that take a variable. Set up file also runs before the theme, so a color read from the theme would give one file two canvases. For a brand with a tinted page it would be white again.
- **"Page 1" is covered in English only.** Figma documents no other name for it. In a language that names it otherwise, the page stays.
- **Removal is the last step on purpose.** A run stopped earlier leaves "Page 1", and the next one removes it. The page is read again after the person is moved, because someone else in the file can draw on it meanwhile.
- **The canvas rides an update, as the page order does.** It is listed whenever a check runs, but on its own it doesn't put a file in the Queue.
- **What reads less well on the new canvas** (4,053 members measured in light): the selected Segment on its own, whose fill is the same #F7F7F7. In the finished Segmented control it sits on its gray track and reads as before. The purple canvas labels go from 4.51:1 to 4.21:1. `_Headings` in light, the style guide's groups and the quiet Badge and Banner keep only their outline. Inverse members sit on their own dark backdrop, so nothing there changes.
