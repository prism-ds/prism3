---
engine: minor
component-contract: breaking
---
The two parts of Breadcrumbs are named in the dotted form other child components use: BreadcrumbItem is now `Breadcrumb.Item`, and BreadcrumbSeparator is now `Breadcrumb.Separator` (#4525). Only the display name moves, in the component pages, the metadata sidecar and the definitions export. The ids `breadcrumb-item` and `_breadcrumb-separator`, the Figma set names, every prop and every variant are unchanged. In Figma no set is redrawn. The separator set's description names its parent, so Update file lists that set once, to update the description. A display name is part of the component contract, so this is a breaking change to it.
