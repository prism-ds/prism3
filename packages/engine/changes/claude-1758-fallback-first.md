---
engine: minor
---
Component definitions whose labels stay on one line now state their overflow order (#1758). The existing fallback comes first: a tab list scrolls, a segmented control renders a select, the host of a horizontal navigation moves items into a More disclosure (PageNav wraps whole items onto a second line instead), a breadcrumb trail collapses whole steps, and a labeled divider shortens its lines. A label wraps only when its single item is still wider than its container, or, in a horizontal divider, when it no longer fits between the two gaps. Each states what happens at 320 CSS px and at 200% text. Wording only: no token, property or anatomy changes.
