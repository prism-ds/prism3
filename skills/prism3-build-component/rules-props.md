## Props rules

### consumer-state-has-a-prop

- **Must:** give each state a consumer sets (disabled, read-only, pending) a prop on the component the consumer places. Hover, pressed and focus come from the user and need none.
- **Mistake:** leaving `disabled` and `readOnly` to the control a Row nests. A consumer disables a labeled checkbox, not its box, so the Row restates both.
- **Settled by:** Q351 on #2706; #1339

The same holds for any declared state with no prop behind it (Textarea's `disabled` and `readOnly`). The one
exception is a part that is never placed on its own: field-label dims through its `disabled` state alone,
because its host sets that state, so it takes the state and no duplicating prop.

### error-is-a-status

- **Must:** give every control that can be invalid the fields' `status` axis and the fields' `validation` prop. Error is a `status` axis, never a state: an errored box still hovers and focuses.
- **Mistake:** an `error` state on a new def, or a family that departs from this without its reason stated in the PR.
- **Settled by:** Q354 on #2706

A choice control carries the first two values, `[default, error]`, because it has no warning or success look.
The error look is a danger border on the box, track or ring, bound per selection and per non-disabled state under a
status template one segment longer than the selection template (`{status}.{selection}.{slot}.{state}`), so the two
grammars cannot read each other's keys. Who sets it depends on whether the choice stands alone:

- **A standalone choice sets its own.** A lone Checkbox.Row (a consent line) or a Switch.Row takes `status`
  itself; the host shows the message.
- **A set's group sets it, and passes it down.** Checkbox.Group and Radio.Group carry `status`, `follow` it into
  every row (each row into its control), and nest a FieldMessage under the options, present only at `error`. A
  radio is never invalid alone, so Radio.Row and Radio.Control carry the axis only to receive the group's value;
  their docs say so.

A row or group paints nothing by `status` itself: it follows the axis to the part that draws it.
Moving an existing `error` state onto the axis is a `move` entry in `COMPONENT_RENAMES`, so an
update renames the error member in place and a placed error instance keeps showing it.

### variant-only-for-structure

- **Must:** add a variant axis only where layout or structure changes. Variant counts multiply: every axis in `figmaProperties.variantAxes` multiplies the projected set by its value count.
- **Mistake:** an axis for a shown part, a text, a nested choice or a width. Never name an axis for a viewport or a width (`desktop`/`mobile`, `wide`/`narrow`): the parent controls the width.
- **Settled by:** Q3 on #3383

| What differs | Declare it as |
|---|---|
| Layout or structure: stacked versus side by side, a part replaced, padding that moves with a part | A variant axis |
| One part shown or hidden | A `booleans` entry ([`icon-presence`](rules-slots.md#icon-presence)) |
| Text content | A `texts` entry |
| A choice the nested component already offers | `nest-exposed` on that part (§3), not an axis on the parent |
| Width only | No axis. The component fills its container; the parent, or the spacing inside it, sets the width |
| Color only, for a state or a status | A variant axis: Figma has no other way to repaint a member without an override |

Where the layout really changes between breakpoints, the axis names the layout (`stacked`/`inline`), and the
parent picks the member. Where the narrow member is the wide one at a smaller width, build one member and let the
container set the width. Button's `leading` and `trailing` slot axes hold to the rule rather than break it: the slot
moves the box's padding, which is layout. When a def you are writing seems to need an axis the table sends elsewhere,
flag it in the PR with the case for it; the exception is the owner's call.

### axis-order

- **Must:** order axis values so the first member carries the code default. A size axis leads with medium and the rest run small to large; a slot presence axis leads with `false`; states run in ladder order, for example rest, hover, pressed, pending, focus-visible, disabled (the full ladder is `STATE_LADDER` in `packages/engine/test.ts`).
- **Mistake:** a size axis that opens with small, so an inserted control is small where the code's is medium.
- **Settled by:** Q213 on #2501; Q347 on #2752; Q1 on #2752

There are two named exceptions: Field label, whose code default is small, leads with small, and Spinner keeps the icon
ladder from `x-small` up, because it builds one component per size and no set member is ever inserted as a default.
Figma's default member is the one at the top left of the set on the canvas, not the first child, so axis order does not
by itself pick the Figma default. The `#2501 <def>` test in `packages/engine/test.ts` fails a def that breaks the order,
and a size or state the order doesn't know fails as unplaced. The `#2752 <def>` test fails a def whose inserted member
does not carry the code default.

### label-visibility

- **Must:** show the label at all times on a field the user types a form entry into (Text field, Textarea, Password field, Card number field, Number input). A value control that can hide it takes the code prop `hideLabel` and a Figma-only `label` switch (Slider's `header` axis does the same job), and the hidden label stays as the accessible name.
- **Mistake:** a `showLabel` prop, a hidden label with no accessible name, or `hideLabel` on a typed field. Once the user types, the placeholder is gone and nothing else names the value.
- **Settled by:** #5577

Select, Code input and Segmented control show it by default. Search field, Counter and Slider hide it by default. A
default that moves on a set already in files needs a `keep` entry in `COMPONENT_RENAMES`, or an update changes how every
placed instance looks.

### flush-icon-button-axis

- **Declined:** a flush option on the icon buttons, as the text buttons' `inset` axis gives them.
- **Mistake:** adding `inset` to an icon button to line its glyph up with content. Nest a flush icon button instead; the component that needs the flush icon owns its edge.
- **Settled by:** Q143 on #2350

### flush-icon-button-tone

- **Must:** the flush icon button is one component with a `tone` axis, `neutral` first, then `primary`. A def that nests it names the tone, and it is `neutral`.
- **Mistake:** a sibling component per color, as Button and Icon button have, or a nest whose `variant` leaves `tone` out: a coordinate short of an axis matches no member, so nothing is nested.
- **Settled by:** docs/28 §5.7.39
