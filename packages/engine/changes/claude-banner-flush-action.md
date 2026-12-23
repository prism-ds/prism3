---
engine: minor
---
Banner's icon and close button now line up with the first line of its text, in Figma and in the notes for code. On a one-line banner with an action, the icon, the text, the action and the close button share one center; before, the text sat 2, 6 or 10px below the icon by density. On a longer banner the icon and the close button stay beside the first line. In Figma the icon and the close button each sit in a small cell with an invisible letter, because Figma lines a row up by its text.

Banner's action has no side padding. When the action moves under the text, its label now lines up with the text instead of starting about 17px in. Beside the text, the label sits closer to the close button, and the action stays beside the text on a narrower banner, because the button is 32px narrower at the default density. The action is Button's flush setting, as Text field's action is, so it never fills on hover, even for a brand that fills text buttons. The note on the action's touch area in code says where its width now comes from; it is still at least 44 by 44px where the banner leaves room.

The set keeps its 10 variants, and no property changes. A component can now state an invisible line of text in its anatomy (`strut`), and center a nested icon button over it. The paste script leaves out three steps a chunk doesn't use, so Banner's largest chunk stays under its pinned size.

Reader summary:
- `banner`: On one line, the icon, text, action and close button share one center. When the banner is narrow, the action sits under the text and lines up with it.
