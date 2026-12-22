---
engine: minor
---
**A horizontal Nav item's leading icon is 16px, not 20px, so the item stays 48px tall** (#5696). With its icon on, a horizontal item was 52px tall beside 48px plain items, and the current-page bars sat 2px apart. The icon now fits inside the label's line, as the menu arrow does. Vertical items keep their 20px icon at 44px. The 24 horizontal members of Nav item come due. An item already placed with its icon on takes the smaller icon and the 48px height on Update, and keeps its label, its icon choice and its switches. An item with no icon looks the same. No token, variant or prop is added or renamed.
