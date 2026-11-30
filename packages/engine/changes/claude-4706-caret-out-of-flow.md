---
engine: minor
---
In Figma, the focus caret in a text field, text area, search field, password field or card number field no longer takes layout space (#4706). It used to sit in the row before the placeholder, so at focus-visible the placeholder moved 1px to the right of where it sits at rest. The caret is now drawn out of the flow at the placeholder's start, where it was drawn before, and the placeholder stays where it is in every state. A new anatomy field, `atNextStart`, places a box over the start of its next sibling this way.
