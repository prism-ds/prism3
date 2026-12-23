---
engine: patch
---
A change note can say what a reader will see (#2875, owner decision Q479.4 B). A note may end with a `Reader summary:` block, one sentence for each changed component set or group of sets. The release notes show that sentence in place of "builds differently", and so do the About this library frame, each set's "Last changed in" line and the publish description, once a version is folded. A set without one reads as before. This note carries the sentences for sets that changed since 0.240.0, the icon and field size changes (#5833, #5881, #5885) among them. Each covers what shows on that set since then.

Reader summary:
- `button`, `button-destructive`, `button-neutral`: Icons are 16, 18 and 20px by size, not 16, 20 and 24px. A border adds to the width, as in code. Larger text makes a button taller.
- `text-field`, `password-field`, `search-field`, `card-number-field`: Icons are 16, 18 and 20px by size. Small is as tall as a small Button, large has 16px side padding, and larger text grows a field.
- `select`: Icons are 16, 18 and 20px by size, and the arrow is 18, 20 and 24px. Large has 16px side padding. A small Select is as tall as a small Button.
- `textarea`: Side padding at large is 16px, down from 24px. With no message or count, no empty space is left under the box.
- `avatar`: The backdrop takes the tertiary foreground color, and the presence dot is 2px smaller. The 16px icon size is now named `icon/size/2xs`.
- `_breadcrumb-separator`, `breadcrumbs`: The separator takes the primary icon color. The 16px icon size is now named `icon/size/2xs`. Nothing changes size.
- `field-message`: An error now shows a circle and a warning a triangle. The 16px icon size is now named `icon/size/2xs`. Nothing changes size.
- `segmented-control-segment`: The selected pill takes the primary foreground color. The 16px icon size is now named `icon/size/2xs`. Nothing changes size.
- `step-item`: The line takes the tertiary border color, and current and complete markers take the brand color. Nothing changes size.
- `tab-item`: The count badge is 2px smaller, and the tab's bar is drawn as a stroke in the same color. The 16px icon size is now named `icon/size/2xs`.
- `pagination-item`: A wide cell is 2px wider for its border, as in code, and larger text makes a cell taller. The 16px icon size is now named `icon/size/2xs`.
- `sign-in-button`, `toggle-button`: A border adds to the width, as in code, and larger text makes a button taller. The 16px icon size is now named `icon/size/2xs`.
- `tag`: A bordered tag is 2px wider, as in code. The 16px icon size is now named `icon/size/2xs`.
- `_accordion-indicator`, `code-input-cell`, `link`, `list-item`: The 16px icon size is now named `icon/size/2xs`. Nothing changes size.
