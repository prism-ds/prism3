---
engine: minor
---
On a highlighted Menu item, every word clears 4.5:1 (#6035). The shortcut and the description take the label's color at hover, pressed and keyboard focus, where secondary text was as low as 3.65:1 at hover and 2.86:1 pressed. A destructive item takes its hover color with keyboard focus too. That holds for the label, description and shortcut in every example brand and mode, and the component's page says so. At rest and disabled nothing changes. Update file repaints the hover, pressed and focus members.

Reader summary:
- `menu-item`: On the highlighted row the shortcut and description take the label's color, and a destructive item turns its hover red with keyboard focus too.
