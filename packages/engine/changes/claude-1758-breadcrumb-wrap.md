---
engine: minor
---
The current page's label in Breadcrumbs wraps, and the row grows taller, so the full page name stays visible at 200% text (#1758). It stopped at 240px with an ellipsis before, with no way to read the rest from the trail. In the component docs and the definitions export, BreadcrumbItem's `label` now states the overflow `wrap` in place of `truncate`. Ancestor labels are unchanged: they stay on one line, and a long trail collapses whole steps. The Figma components are drawn as before. Their stamps move, because each carries the code guidance, so an update of an existing file lists the BreadcrumbItem and Breadcrumbs sets again.
