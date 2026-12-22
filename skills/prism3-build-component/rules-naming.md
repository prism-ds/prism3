## 6. Naming canon — settled, not yours to re-decide

### part-names

- **Must:** give one job one name across every def, from the table below. Part keys are the layer names a designer reads in Figma.
- **Mistake:** naming a layer for its def or inventing a second word for a job: a root called `divider`, a main text called `text`, a success glyph called `checkCircleGlyph`.
- **Settled by:** Q350 on #2706; Q365 on #2759; Q-CC27 on #3554

| Job | Name | Examples |
|---|---|---|
| Root part | named for its role, from this list: `container`, `row`, `control`, `track`, `message`, `ring`, `glyph`, `frame`, `wash`, `surface`, `panel`. Never the component's own id | Divider's root is `container`, not `divider` |
| Main text | `label` | Button, Tag and the Rows already use it |
| Glyph layer (a non-root `vector` part) | picked by an axis: `<value>Glyph`, the axis value it shows; fixed: `<shape>Glyph` | `successGlyph` and `warningGlyph` (FieldMessage and Toast pick them by status or intent); `toneGlyph` (Banner: one part templated on the tone, `status-{tone}-solid`, #2797); `checkGlyph`, `chevronGlyph`, `closeGlyph` |
| A Row's control cell (the box holding a nested `*-control`) | `controlCell` | Checkbox, Radio and Switch rows |

`packages/engine/lint-naming.ts` checks this file's rules except the main-text row, which is a judgment
(a dialog has a title and a description). Its rules are literals in the gate, never read off a def,
and the gate reads the root list, prefixed set, slot items and exempt controls back and fails if they
differ from its literals.
Breaches the gate already knows about are listed as `PENDING` in `packages/engine/lint-naming.ts`, and
leave it as their renames land. Never add one: a new def follows the table.

### private-prefix

- **Must:** give a component that should not be used outside its parent the `_` prefix on its id, and open its `ai.whenToUse` with "Only as a child of …" or "Never directly …". Figma reads the prefix as a building block and leaves it out of a published library.
- **Mistake:** prefixing a native slot's preferred item. A designer inserts it from the assets panel, which works only for a published set, so it stays unprefixed even where its `ai.whenToUse` says "Only as a child of …".
- **Settled by:** Q349 on #2706; Q394 on #2783

The prefixed set is `_accordion-indicator`, `_breadcrumb-separator` and `_slider-thumb`. The slot items are `tab-item`,
`list-item`, `segmented-control-segment`, `breadcrumb-item`, `pagination-item`, `nav-item`,
`step-item`, `code-input-cell`, `radio-row`, `menu-item` and `choice-tile`. The checkbox and radio controls (`checkbox-control`,
`radio-control`) stay unprefixed because they may be used on their own.

### figma-names-lowercase

- **Must:** make every name a designer reads in the properties panel lowercase: each `figmaName` (or the key, when there is none), and each variant axis under its display name. So `check icon`, `card mark`, `marker`, `label`.
- **Mistake:** `Check icon`, or renaming a property a placed instance already uses without a record. That is a rename for the instance, so it rides `COMPONENT_RENAMES` in `packages/engine/component-renames.ts` and an update carries the instance across in place.
- **Settled by:** Q345 on #2706

### boolean-prop-names

- **Must:** leave a DOM-backed boolean bare and prefix a synthetic-state boolean with `is`. Switch-row carries `readOnly` and `checked` beside `isPending`; button and icon-button carry `disabled` beside `isPending` and `isInactive`.
- **Mistake:** `isReadOnly`, `isDisabled` or `pending`. Those older prop names no longer exist; do not reintroduce them.
- **Settled by:** docs/28 §5.7.2

### selection-axis-words

- **Must:** spell a switch's selection axis `[off, on]`, and a checkbox's or radio's `[unchecked, checked]`, checkbox adding `indeterminate`. Match the family your component joins.
- **Mistake:** a switch whose axis reads `[unchecked, checked]`. It says checkbox, and the switch's own spelling was decided, not inherited.
- **Settled by:** docs/28 §5.7.1

### icon-property-names

- **Must:** give a leading or trailing icon two Figma properties, its presence (is the glyph there?) and its content (which glyph). Content is always a swap: `figmaName` `↳ swap leading icon` / `↳ swap trailing icon`, whose `↳ ` prefix (U+21B3 + space) makes Figma nest it beneath the presence toggle. The key stays the idiomatic code prop (`leadingIcon`, validated against `props`).
- **Mistake:** a `↳` on a required single icon, which has no toggle to nest under: its swap is `figmaName: 'swap icon'` (icon-button). Or a text property that isn't first in the panel.
- **Settled by:** #1380

The component's text property (`label` / `entered text`) projects first, at the top of the panel. A text or a
slot that a switch shows also takes the `↳ ` and sits under its switch, and a text is named `<switch> text`
(`body`, then `↳ body text`). A text that only a variant shows takes the `↳ ` where the owner has decided it
(Textarea's `↳ count`).

`slotAxes`, `swaps`, `texts` and `booleans` each take an optional `figmaName`, the label a designer reads in the
Figma properties panel, separate from the code prop. The key stays the idiomatic code prop (`leadingVisual`, `label`) and
is still validated against `props[].name`; `figmaName` need not be a declared prop. Absent, the key is the panel name.
A variant axis whose code name is not the panel name takes its display name in `figmaProperties.variantAxisNames`
(Accordion's `iconPosition` reads `icon position`).
