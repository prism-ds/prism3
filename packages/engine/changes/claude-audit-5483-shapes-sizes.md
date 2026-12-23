---
engine: minor
---
Shapes and sizes from the design consistency audit (#5483). **Fields and Counter:** every field, Code input's cells and the outlined Counter now have the same corner as a button, 4px in most brands instead of 2px. Code input's largest cell keeps its 6px. A brand's control shape still changes the fields and still leaves Counter alone. **Badge:** a medium status badge is 22px tall instead of 30. Small, count, dot and inline badges don't change. **Checkbox group and Radio group:** no padding above or below, so their label lines up with the label of a field beside them, and each group is 16px shorter. **Textarea:** a large one has 12px above and below its text instead of 8, so its first line sits within 2px of a large Text field's, and it is 8px taller. **Image:** while it loads, its corners read as square, with no faint notches.

Reader summary:
- `text-field`, `select`, `search-field`, `password-field`, `card-number-field`, `code-input-cell`, `counter`: Corners match the button beside it, 4px in most brands.
- `textarea`: Corners match the button beside it, 4px in most brands. A large one has 12px above and below its text and is 8px taller.
- `badge`: A medium status badge is 22px tall, not 30.
- `checkbox-group`, `radio-group`: No padding above or below, so the label lines up with a field's and the group is 16px shorter.
- `image`: While it loads, its corners are square.
