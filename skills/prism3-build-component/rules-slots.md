## Slot rules

### repeat-in-an-items-slot

- **Must:** hold a variable run of like children (the rows of a group, the tabs of Tabs, the items of a List, the segments of a Segmented control) in a native Figma slot named `items`.
- **Mistake:** a boolean per child. Never declare a toggle per child (`Option 3`, `Tab 4`): those are Figma-only booleans with no code prop behind them, and the slot replaced them.
- **Settled by:** Q307 on #2649

The slot is a `box` part with `contentSlot: true`, its children the default content. Give it `preferred` naming the
child def, and `slotSettings` with `minChildren`, `maxChildren` where the component has a limit, and
`allowPreferredValuesOnly`, so the slot offers that child only.
The default content is three items. In code it is a prop named `items` of type `slot`, with `anyOf`
naming the child def and `minItems`/`maxItems` matching the slot. `children` stays the name for open
content of any kind (Accordion's body).

A boolean is for one optional piece of content: an icon, a message, a label. A Figma-only toggle that does not stand
for a child is still fine where the component needs one (the Segmented control's label toggle): mark it
`figmaOnly: true` and give it a `figmaName`, since it has no prop to take its panel name from.

### icon-presence

- **Must:** show or hide a part with a Figma boolean in `figmaProperties.booleans`. The node is emitted at every member and the switch flips `visible` in place, so presence does not multiply the projected set.
- **Mistake:** a true/false variant axis for a glyph that sits inside the content row. Presence is a variant axis only when it drives edge-hugging asymmetric padding, which is Button alone.
- **Settled by:** #1331; #1380

One question splits the two: does the glyph's presence move the container's geometry? Check which case a new component
is in against the actual defs before wiring it.

- **Node-visibility boolean (the default).** `select` and `text-field` use booleans for their icons (and text-field for
  `showMessage`): see `packages/engine/components/select.ts` and `packages/engine/components/text-field.ts`.
- **A boolean over variant-gated parts.** A boolean's part may also carry a `presentWhen` gate on variant
  axes: the gate decides which members build the node, and the boolean toggles it there. `part` takes a list
  when one toggle governs nodes that never coexist — `tooltip`'s `arrow` is `{ part: ['topGlyph',
  'bottomGlyph', 'startGlyph', 'endGlyph'], default: true, figmaName: 'arrow' }`, one arrow per `placement`
  value. One part is enough when the node belongs to some members only — Tag's `check icon` is
  present only on a selected select tag. `figmaPropertyErrors` refuses three shapes: a `when`-gated part or a
  `presentWhen` on `state` that leaves out the resting state, so the switch would do nothing on the member a designer
  inserts (one that keeps it is fine: Number input's steppers, which only read-only leaves out); two targeted parts that both build
  at one member, including an ungated part beside a gated one (the gates must be disjoint, so the boolean
  drives one node per member); and gates that no member of the set builds (`excludeCoordinates` removed every
  such member). The gates need not cover an axis: a member with no node has nothing to toggle. See
  `packages/engine/components/tooltip.ts` and `packages/engine/components/tag.ts`.
- **Variant axis (Button only).** Presence is a true/false variant axis (`figmaProperties.slotAxes`, with
  `booleans` stated-empty). On Button the #326 slot-aware
  inset sets the container's `paddingLeft = leading ? inlineVisual : inlineLabel` per side, and a boolean's
  single-node `visible` cannot touch the container above it — so Button keeps `leading` / `trailing` as
  variant axes with `figmaName` `leading icon` / `trailing icon` (see `packages/engine/components/button.ts`).
