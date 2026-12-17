---
engine: minor
---
A component set's properties panel now reads as a tree (#5476). A property that a switch shows or hides is listed
right under that switch, and its name starts with `↳ `: on Dialog, `header` is followed by `↳ show title`, `↳ title`,
`↳ description`, `↳ description text` and `↳ close`. Lone texts come first, then each switch with its children, then
the rest. 29 properties on 11 sets take the prefix: Field label, Checkbox.Row, Radio.Row, Switch.Row, Dialog,
Progress, Banner, Slider, Popover, Menu.Item and Menu.Group, and Search field reorders. An update renames each
property in place, so every placed instance keeps its values. It does not reorder an existing set, because Figma has
no way to move a property; a set built fresh takes the new order. A new gate, `lint-property-order.ts`, holds the
prefix and the order against each def's parts tree.
