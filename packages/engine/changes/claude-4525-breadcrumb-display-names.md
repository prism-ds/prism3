---
engine: minor
---
The two parts of Breadcrumbs are named in the dotted form every other child component uses: BreadcrumbItem is now `Breadcrumb.Item`, and BreadcrumbSeparator is now `Breadcrumb.Separator` (#4525). Only the display name moves, in the component pages, the metadata sidecar and the definitions export. The ids `breadcrumb-item` and `_breadcrumb-separator`, the Figma set names, every prop and every variant are unchanged. A display name is part of the component contract, so `COMPONENT_CONTRACT_VERSION` goes to 8.0.0.
