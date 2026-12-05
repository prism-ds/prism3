---
engine: minor
---
Popover and Dialog gain a `header` switch in the design file, on by default. Turning it off hides the whole header row, so a menu or drawer panel starts at the panel's top padding with no blank band. Turning off the title and close alone still leaves that space, because the row stays. In code, an empty header is not rendered: on Popover with no title and no close button, on Dialog with a hidden title, no description and no close button, where the visually hidden title stays outside it and still names the dialog (#4974).
