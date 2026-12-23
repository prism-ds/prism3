---
engine: minor
---
Menu.Item's action variants are 44px tall in Figma as built, not 124px, so a Menu's three items sit one under the other with no gaps (#6198). The cell that holds the shortcut hid nothing: with its shortcut off it was an empty frame that hugs, and Figma keeps such a frame at 100 by 100. The `shortcut` switch now shows and hides the cell with the shortcut in it, and the submenu arrow sits beside the cell in the row, at the same place. No prop, Figma property, variant or token moves. Updating a file changes the variants in place and keeps typed text and switches; the arrow of each submenu variant is a new layer, so a change made by hand to the arrow of a placed item goes back to the default. A variant whose shortcut cell was edited by hand keeps its cell shown, and stays tall until that edit is overwritten.

Reader summary:
- `menu-item`: An item with no shortcut is 44px tall, not 124px.
- `menu`: Its items sit one under the other, with no large gaps between them.
