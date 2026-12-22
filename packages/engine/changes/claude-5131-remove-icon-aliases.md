---
engine: minor
---
The 23 icon names that the role rename replaced (#5123) no longer work (#5131). This ends the grace period the rename's own note describes: an old name no longer resolves to its successor. A brand input or a component definition that still uses one now fails, and the message names the icon to use. `COMPONENT_CONTRACT_VERSION` is 7.0.0. `CONTRACT_VERSION` is unchanged.

To migrate, replace each old name in your brand's `icons` block, in the keys and values of `map` and in the keys of `glyphs`, and anywhere your code or notes name an icon:

- `close-filled` is `clear`
- `info-circle` is `status-info`
- `info-circle-filled` is `status-info-solid`
- `check-circle` is `status-success`
- `check-circle-filled` is `status-success-solid`
- `warning-triangle` is `status-warning`
- `warning-triangle-filled` is `status-warning-solid`
- `error-circle` is `status-danger`
- `error-circle-filled` is `status-danger-solid`
- `eye` is `show`
- `eye-off` is `hide`
- `more-horizontal-filled` is `more-horizontal`
- `more-vertical-filled` is `more-vertical`
- `external-link-filled` is `external-link`
- `play-circle` is `play`
- `pause-circle` is `pause`
- `FPO-default-icon` is `placeholder`
- `minus-filled` is retired; use `minus`
- `plus-filled` is retired; use `plus`
- `plus-circle` is retired; use `plus`
- `plus-circle-filled` is retired; use `plus`
- `eye-filled` is retired; use `show`
- `eye-off-filled` is retired; use `hide`

If the block already maps the new name, delete the old entry. A brand can't give an icon of its own one of these names. Figma files need no change: Update file still renames the first 17 icon components in place and keeps the six retired ones, marked deprecated. If the brand saved in a Figma file uses an old name, correct it and apply the brand again before you update the file.
