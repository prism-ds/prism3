---
engine: minor
---
Component pages name what ships and mark what doesn't (#4530). Checkbox row and Switch row send an action with a pressed state to ToggleButton, which they called "not built yet". List sends a choice to Select, a command to Menu and a navigation link to NavItem, and List item sends a navigation link to NavItem. An alternative that isn't built says "not built yet" each time: a combobox on Select and Search field, a tree on Accordion, a table on List, a rich-text editor and a code editor on Textarea, a listbox component on Select, an illustration on Icon, a toolbar on Button group, and a carousel indicator and the table pager on Pagination. Wording only: no prop, token, part or drawing changes.
