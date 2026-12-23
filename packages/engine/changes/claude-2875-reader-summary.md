---
engine: patch
---
A change note can say what a reader will see (#2875, owner decision Q479.4 B). A note may end with a `Reader summary:` block, one sentence for each changed component set or group of sets. The release notes show that sentence in place of "builds differently", and so do the About this library frame, each set's "Last changed in" line and the publish description, once a version is folded. A set without one reads as before. This note carries the sentences for the three icon and field size changes that merged before it (#5833, #5881, #5885).

Reader summary:
- `button`, `button-destructive`, `button-neutral`: Icons are 16, 18 and 20px at small, medium and large. They were 16, 20 and 24px.
- `text-field`, `password-field`, `search-field`, `card-number-field`: Icons are 16, 18 and 20px at small, medium and large. A small field is as tall as a small Button.
- `select`: Icons are 16, 18 and 20px by size, and the arrow is 18, 20 and 24px. Large has 16px side padding. A small Select is as tall as a small Button.
- `textarea`: Side padding at large is 16px, down from 24px.
- `_accordion-indicator`, `_breadcrumb-separator`, `avatar`, `breadcrumbs`, `code-input-cell`, `field-message`, `link`, `list-item`, `pagination-item`, `segmented-control-segment`, `sign-in-button`, `step-item`, `tab-item`, `tag`, `toggle-button`: The 16px icon size is now named `icon/size/2xs`. Nothing changes size.
