---
engine: minor
component-contract: breaking
---
Flush icon button is one component with a `tone` setting, neutral (the default) or primary, in place of three (#5629, owner decision C). `flush-icon-button-neutral` and `flush-icon-button-destructive` are gone, and `flush-icon-button`, which was the primary one, is now neutral unless `tone` says primary. Nothing it draws changes: each tone keeps the colors, sizes and hit area its component had. A destructive flush button has no replacement here; use the neutral tone with a trash icon and confirm the action, or IconButton.Destructive. Banner, Toast, Dialog, Popover, Breadcrumb item and Counter nest the neutral tone and look the same. No token name moves.

Update file carries existing files across, by a new `combine` entry in `COMPONENT_RENAMES`. The neutral set is renamed in place, so every placed and nested neutral button stays linked. Placed primary buttons move to the primary tone, with the icon and overrides set on them. One that has no variant to move to (its size turned off, its variant edited by hand or added by a designer) stays and is named in the result. Adding a component that nests the button to a file that still holds it under its earlier name asks for Update file first. The old primary set, renamed `flush-icon-button-primary`, and the destructive set stay in the file, marked deprecated, so files that use the library keep working. Nothing is deleted.

The Sizes setting has one rule for it: small and large can be turned off, and a size another component nests stays in the neutral tone alone. A list saved under the old names still reads.
