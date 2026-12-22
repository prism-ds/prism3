---
engine: minor
---
**The Breadcrumbs separator uses the primary icon color** (#5519). The chevron and the slash bind `color.icon.primary` in place of `color.icon.secondary`, so they match the current page's text: near-black in light and near-white in dark. Both members of `_breadcrumb-separator` come due, and every Breadcrumbs and Breadcrumb item shows the new color through them once that set is updated. A placed Breadcrumbs keeps its separator choice, its labels and its layout. The mark is still 16px and still decorative. No token, variant or prop is added or renamed.
