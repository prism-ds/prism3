---
engine: patch
---
Update file keeps a placed page navigation item's label when it becomes a Nav item (#5094). The re-point to NavItem kept each item's node and current state, but every label read the default "Nav item": PageNav.Item held its label on a nested Link, and NavItem holds it as its own `label`. A new `nest-text` entry in `COMPONENT_RENAMES` names that pairing, and the update carries each placed item's label across. Anything else set on the nested Link, such as the trailing icon used as a has-children chevron, has no place on a horizontal Nav item, so the update names it before and after, and the set reads as one to check.
