/**
 * Choice tile — a radio or a checkbox drawn as a box, where the whole box is the target (#3102).
 *
 * No KB brief: a choice tile has none of its own yet (Q3102.11 A asks for one in the knowledge base). Behavior and
 * keyboard come from the radio and checkbox briefs, and the look from the card brief's selectable card, less its
 * screen-reader pattern: a tile is a real radio or checkbox (Q822 A). Category `form`, as both of those are.
 *
 * Owner decisions, 2026-12-22 (comments 7962069043, 7963968731 and 7969424863 on #3102): every recommendation on the
 * drawn page, with the icon and the description in the first version.
 *   · Q823 A: selected is the tint plus a 2px outline, Tag's selection look (`selected-in-place`).
 *   · Q3102.3 A: single or multiple is set on the group alone. The tile's `indicator` axis is what it draws for each,
 *     a radio or a checkbox, and the group picks it.
 *   · Q3102.4 A: `selection` is spelled as the radio and checkbox spell it.
 *   · Q3102.6 B: a visible Radio.Control or Checkbox.Control in each tile.
 *   · Q3102.10 A: `radius.md`, and the rows' label type.
 * And 2026-12-23, the ten questions on #5905 (comment 7994413278), all as recommended: 1 A the description's ink; 4 A the
 * spacing and the 20, 24 and 32px icons; 5 A no control shape; 9 B the control's hover color while pressed; 10 A `indicator`.
 *
 * MEMBERS: 2 selections × 2 indicators × 3 sizes × 2 statuses × 5 states = 120. The icon and the description are
 * switches, so neither multiplies the set.
 */
import { ComponentDef, PartDef } from '../component-schema';
import { TILE_GLYPHS } from '../tile-glyphs';

/** The nested control. It follows the tile, with two exceptions. At focus the ring is the tile's, so the control stays at
 *  rest. While pressed it keeps its hover color (question 9 B on #5905): a control has no pressed outline of its own, and
 *  the rest one drops to 1.95:1 on the pressed wash. `test.ts` #3102 "pressed control contrast" measures it. */
const control = (nests: 'radio-control' | 'checkbox-control', indicator: 'radio' | 'checkbox', note: string): PartDef => ({
  kind: 'nest',
  nests,
  size: 'size.{size}.control',
  presentWhen: { indicator: [indicator] },
  nesting: {
    kind: 'nest-fixed',
    variant: { selection: 'unchecked', size: 'medium', status: 'default', state: 'rest' },
    follow: ['selection', 'size', 'status'],
    variantWhen: { state: { hover: { state: 'hover' }, pressed: { state: 'hover' }, disabled: { state: 'disabled' } } },
  },
  note,
});

export const choiceTile: ComponentDef = {
  id: 'choice-tile',
  name: 'ChoiceTile',
  aliases: ['choice-card', 'radio-card', 'checkbox-card', 'radio-tile', 'checkbox-tile', 'selectable-card'],
  category: 'form',
  status: 'draft',
  tileGlyph: TILE_GLYPHS['radio-row'],
  summary: 'One option drawn as a box you press anywhere. A radio or a checkbox, set by its group.',
  description:
    'One option in a ChoiceTile.Group, drawn as a bordered box where the whole box is the hit target. It holds a visible radio or checkbox, a label, and an optional icon and description. The group decides whether people pick one or several, and the tile shows a radio or a checkbox to match. Selection comes from the group, never from the tile. Not a container with its own links or buttons, not a filter (Tag), and not a view switch (SegmentedControl).',

  // The rows' per-option props plus `icon`. `checked`, `onChange`, `name`, `required` and the mode are the group's.
  props: [
    { name: 'value', type: 'string', required: true, description: 'The option\'s identity in its group. Selection is derived from it: the tile is checked when the group\'s value is this value (single) or includes it (multiple).' },
    { name: 'label', type: 'node', required: true, description: 'The option\'s name, and the accessible name of its radio or checkbox. Keep labels parallel and brief across the group. A long label wraps.' },
    { name: 'description', type: 'node', required: false, description: 'Helper text under the label: the price, the wait, the caveat. Read by assistive tech through aria-describedby.' },
    { name: 'icon', type: 'slot', required: false, description: 'An optional icon above the label. Decorative: the label carries the name. Give every tile in a group an icon, or none.' },
    { name: 'validation', type: "enum: 'default' | 'error'", values: ['default', 'error'], default: 'default', required: false, description: 'Set by the group, never by one tile alone: the group passes its validation status to every tile, and error draws the danger border on each.' },
    { name: 'disabled', type: 'boolean', default: false, required: false, description: 'Native disabled: this option is out of play while the others work. It leaves the tab order and is not submitted.' },
    { name: 'readOnly', type: 'boolean', default: false, required: false, description: 'Shows the choice without letting it change. A native radio or checkbox has no working readonly, so it needs aria-readonly plus a prevented change, or static text instead.' },
    { name: 'size', type: "enum: 'small' | 'medium' | 'large'", values: ['small', 'medium', 'large'], default: 'medium', required: false, description: 'Scales the padding, the control, the icon and the type. Set by the group.' },
  ],

  states: ['rest', 'hover', 'pressed', 'focus-visible', 'disabled', 'read-only'],

  variants: {
    selection: ['unchecked', 'checked'],
    indicator: ['radio', 'checkbox'],
    size: ['medium', 'small', 'large'],
    status: ['default', 'error'],
  },
  axisKinds: { selection: 'runtime', indicator: 'authoring', size: 'authoring', status: 'runtime' },

  // The controls' grammar: the status-led key wins, then the selection's own state, then its rest key.
  paintKeys: ['{status}.{selection}.{slot}.{state}', '{selection}.{slot}.{state}', '{selection}.{slot}'],

  densitySpacing: ['size.{size}.pad-x', 'size.{size}.pad-y', 'size.{size}.gap'],

  tokens: {
    // Button's corner (Q3102.10 A).
    'radius': 'radius.md',
    // Drawn inside the box, so the thicker selected outline moves nothing (Q823 A).
    'unchecked.border-width': 'border-width.hairline',
    'checked.border-width': 'border-width.thick',
    'ring-width': 'focus.ring.width',
    'ring-offset': 'focus.ring.offset',

    // Tile padding and gap, as drawn: 8/12, 12/16 and 16/20. The gap is the rows' 8/12/12.
    'size.small.pad-x': 'space.150',
    'size.medium.pad-x': 'space.200',
    'size.large.pad-x': 'space.250',
    'size.small.pad-y': 'space.100',
    'size.medium.pad-y': 'space.150',
    'size.large.pad-y': 'space.200',
    'size.small.gap': 'space.100',
    'size.medium.gap': 'space.150',
    'size.large.gap': 'space.150',
    // The control-height ladder, a floor: the tile grows with its text. Medium takes the 44px-floored rung.
    'size.small.min-height': 'size.sm.height',
    'size.medium.min-height': 'size.md.min-height',
    'size.large.min-height': 'size.lg.height',

    // The control on the label's first line, and its own square: the rows' bindings (#1201, #3153).
    'size.small.control-box': 'type.body.xs.line-box',
    'size.medium.control-box': 'type.body.sm.line-box',
    'size.large.control-box': 'type.body.md.line-box',
    'size.small.control': 'control.size.sm.height',
    'size.medium.control': 'control.size.md.height',
    'size.large.control': 'control.size.lg.height',

    // The icon above the label: 24px at medium, as drawn, and one rung either side.
    'size.small.icon': 'icon.size.sm',
    'size.medium.icon': 'icon.size.md',
    'size.large.icon': 'icon.size.lg',
    'icon-gap': 'space.075',

    // The rows' label and description type (Q3102.10 A), and their fixed gap.
    'size.small.text': 'type.body.xs.default',
    'size.medium.text': 'type.body.sm.default',
    'size.large.text': 'type.body.md.default',
    'description.small.text': 'type.body.xs.default',
    'description.medium.text': 'type.body.xs.default',
    'description.large.text': 'type.body.sm.default',
    'description-gap': 'space.050',

    // UNCHECKED: Tag's outline and wash.
    'unchecked.border': 'color.interactive.neutral.border.rest',
    'unchecked.border.hover': 'color.interactive.neutral.border.hover',
    'unchecked.border.pressed': 'color.interactive.neutral.border.pressed',
    'unchecked.overlay.hover': 'color.interactive.neutral.overlay.hover',
    'unchecked.overlay.pressed': 'color.interactive.neutral.overlay.pressed',
    'unchecked.label': 'color.interactive.neutral.text.rest',
    'unchecked.label.hover': 'color.interactive.neutral.text.hover',
    'unchecked.label.pressed': 'color.interactive.neutral.text.pressed',
    'unchecked.icon': 'color.interactive.neutral.icon.rest',
    'unchecked.icon.hover': 'color.interactive.neutral.icon.hover',
    'unchecked.icon.pressed': 'color.interactive.neutral.icon.pressed',
    // THE DESCRIPTION, in the `indicator` slot as on the rows. The muted ink misses 4.5:1 on the wash (4.44:1 at hover
    // on the approved page, 2.77:1 at its lowest when pressed), so there it takes the label's ink. Type size still
    // sets the two apart. `test.ts` #3102 measures it on every brand.
    'unchecked.indicator': 'color.text.secondary',
    'unchecked.indicator.hover': 'color.interactive.neutral.text.hover',
    'unchecked.indicator.pressed': 'color.interactive.neutral.text.pressed',

    // CHECKED: the system selection look. The tint holds at every state and the outline steps. The description takes the
    // label's ink here too: on the tint the muted ink reads 3.86:1 on one corpus brand, though the page's brand clears it.
    'checked.border': 'color.interactive.primary.indicator.rest',
    'checked.border.hover': 'color.interactive.primary.indicator.hover',
    'checked.border.pressed': 'color.interactive.primary.indicator.pressed',
    'checked.overlay': 'color.interactive.primary.subtle-fill.selected',
    'checked.label': 'color.interactive.neutral.text.rest',
    'checked.label.hover': 'color.interactive.neutral.text.hover',
    'checked.label.pressed': 'color.interactive.neutral.text.pressed',
    'checked.icon': 'color.interactive.neutral.icon.rest',
    'checked.icon.hover': 'color.interactive.neutral.icon.hover',
    'checked.icon.pressed': 'color.interactive.neutral.icon.pressed',
    'checked.indicator': 'color.interactive.neutral.text.rest',
    'checked.indicator.hover': 'color.interactive.neutral.text.hover',
    'checked.indicator.pressed': 'color.interactive.neutral.text.pressed',

    // ERROR: the danger border at both selections and every state but disabled (owner Q354).
    'error.unchecked.border.rest': 'color.border.danger',
    'error.unchecked.border.hover': 'color.border.danger',
    'error.unchecked.border.pressed': 'color.border.danger',
    'error.unchecked.border.focus-visible': 'color.border.danger',
    'error.checked.border.rest': 'color.border.danger',
    'error.checked.border.hover': 'color.border.danger',
    'error.checked.border.pressed': 'color.border.danger',
    'error.checked.border.focus-visible': 'color.border.danger',

    'disabled.border': 'color.disabled.border',
    'disabled.label': 'color.disabled.text',
    'disabled.icon': 'color.disabled.icon',
    'disabled.indicator': 'color.disabled.text',
  },

  anatomy: {
    root: 'container',
    parts: {
      container: {
        kind: 'box', mirror: 'reverses',
        role: 'target',
        paintSlots: ['overlay', 'border'],
        layout: { direction: 'row', align: 'center', justify: 'start', sizing: { x: 'fill', y: 'hug' } },
        padding: { block: 'size.{size}.pad-y', inlineLabel: 'size.{size}.pad-x' },
        minHeight: 'size.{size}.min-height',
        radius: 'radius',
        strokeWidth: '{selection}.border-width',
        // The width a tile is built at on its own. In a group it takes an equal share of the line.
        placementWidth: 240,
        children: ['content', 'focusRing'],
        note: 'The box, and the whole hit target. A 1px outline when unchecked; a light tint and a 2px outline when checked, drawn inside so nothing moves.',
      },
      content: {
        kind: 'box', mirror: 'reverses',
        role: 'presentation',
        layout: { direction: 'row', align: 'start', justify: 'start', sizing: { x: 'fill', y: 'hug' } },
        gap: 'size.{size}.gap',
        grow: true,
        children: ['controlCell', 'textStack'],
        note: 'The control and the text, side by side and top-aligned.',
      },
      controlCell: {
        kind: 'box',
        role: 'presentation',
        minHeight: 'size.{size}.control-box',
        layout: { direction: 'row', align: 'center', justify: 'center', sizing: { x: 'hug', y: 'hug' } },
        children: ['radioControl', 'checkboxControl'],
        note: 'Holds the control on the first line of the text.',
      },
      radioControl: control('radio-control', 'radio', 'The radio, shown when the group takes one choice. It keeps its hover color while the tile is pressed.'),
      checkboxControl: control('checkbox-control', 'checkbox', 'The checkbox, shown when the group takes several choices. It keeps its hover color while the tile is pressed.'),
      textStack: {
        kind: 'box', mirror: 'reverses',
        role: 'presentation',
        layout: { direction: 'column', align: 'start', justify: 'start', sizing: { x: 'fill', y: 'hug' } },
        gap: 'icon-gap',
        grow: true,
        children: ['visual', 'texts'],
        note: 'The optional icon above the label and description.',
      },
      visual: {
        kind: 'slot', mirror: 'per-glyph',
        optional: true,
        size: 'size.{size}.icon',
        nesting: { kind: 'swap' },
        note: 'An optional, decorative icon above the label. Hidden by default.',
      },
      texts: {
        kind: 'box',
        role: 'presentation',
        layout: { direction: 'column', align: 'start', justify: 'start', sizing: { x: 'fill', y: 'hug' } },
        gap: 'description-gap',
        crossAxisFill: true,
        children: ['label', 'description'],
        note: 'The label and the description under it.',
      },
      label: {
        kind: 'text',
        type: 'size.{size}.text',
        wrap: true,
        note: 'The option\'s name, at the same weight checked or not. A long label wraps and the tile grows.',
      },
      description: {
        kind: 'text',
        type: 'description.{size}.text',
        paintSlot: 'indicator',
        optional: true,
        wrap: true,
        note: 'The optional helper text, in the muted text color at rest, and in the label\'s color on hover, on press and when checked, so it stays readable on the fill. Hidden by default.',
      },
      focusRing: {
        kind: 'absolute',
        when: 'focus-visible',
        nests: 'focus-ring',
        inset: 'ring-offset',
        strokeInset: 'ring-width',
        nesting: { kind: 'nest-fixed', variant: { surface: 'default' } },
        note: 'The shared focus ring, around the whole tile while its control has keyboard focus.',
      },
    },
    codeOnly: [
      { class: 'not-projected', disposition: 'refused', description: 'read-only — not projected: it paints as rest, so a member would repeat rest. In code (readOnly) the control takes aria-readonly and its change is prevented; it keeps full contrast and its place in the tab order.' },
      { class: 'semantics', disposition: 'refused', description: 'The native input — the tile is a <label> wrapping one real <input>, type="radio" or type="checkbox" by the group\'s selectionMode. The input\'s aria-labelledby points at the label text alone, and its aria-describedby at the description: without the first, the whole <label> becomes the name and the description is read twice. The drawn control is that input, never a second one, so nothing is announced twice.' },
      { class: 'keyboard-and-focus', disposition: 'lowered', description: 'The ring moves to the tile — the tile draws it with :has(:focus-visible), and the input\'s own ring is off. Figma draws the nested control at rest on a focused tile for the same reason.' },
      { class: 'live-geometry', disposition: 'unsupported', description: 'Height — the control-height rung is a min-block-size, never a height: a wrapped label, 200% text or the reader\'s own spacing grows the tile. Tiles on one line stretch to the tallest, which the grid does in code and a designer sets by hand in Figma.' },
      { class: 'visual-treatment', disposition: 'unsupported', description: 'The selected tint — `interactive.primary.subtle-fill.selected` over the page. A brand whose outline interaction is none has no tint, and the 2px outline and the control carry the state. Keep the 1px border at every selection and draw the second pixel inside it as an inset box-shadow, so nothing moves. A contrast theme removes the tint, the shadow and the control\'s fill, so the control needs the contrast-theme colors in Checkbox.Control and Radio.Control to show the state.' },
      { class: 'hit-target', disposition: 'unsupported', description: 'The small tile — 36px tall on comfortable density. Use medium where touch matters.' },
      { class: 'right-to-left', disposition: 'unsupported', description: 'RTL — the tile mirrors through logical properties, which put the control at the reading start and align the text to it. Neither control glyph mirrors. The icon flips only if it points a direction, such as an arrow; any other icon stays as drawn. Figma members are drawn left to right.' },
      { class: 'localization', disposition: 'lowered', description: 'text expansion — labels and descriptions wrap and the tile grows, in code and in Figma. In code a word longer than the line breaks (min-width: 0 and overflow-wrap: break-word on the text), or it runs past the tile in two columns on a phone. Translations run 30–50% longer, so check four columns first.' },
    ],
  },

  figmaProperties: {
    variantAxes: ['selection', 'indicator', 'size', 'status'],
    stateAxis: { name: 'state', values: ['rest', 'hover', 'pressed', 'focus-visible', 'disabled'] },
    gridAxis: 'state',
    texts: {
      label: { part: 'label', default: 'Choice option' },
      description: { part: 'description', default: 'Supporting text', figmaName: '↳ description text' },
    },
    booleans: {
      icon: { part: 'visual', default: false },
      description: { part: 'description', default: false },
    },
    swaps: { icon: { part: 'visual', figmaName: '↳ swap icon' } },
  },

  accessibility: {
    role: 'radio or checkbox, by the group\'s selectionMode: a native `<input type="radio">` sharing the group\'s name, or a native `<input type="checkbox">`',
    wcag: [
      '1.4.1 Use of Color (a checked tile fills its control and doubles its outline, so color is never the only cue)',
      '1.4.3 Contrast (Minimum) (the label and the description, at every state but disabled)',
      '1.4.11 Non-text Contrast / 2.4.13 Focus Appearance (the box, the control and the focus ring, as intent)',
      '2.5.8 Target Size (Minimum) (the whole tile is the target)',
      '3.3.1 Error Identification (the group\'s, announced once; the danger border is never the only signal)',
      '4.1.2 Name, Role, Value (the native input carries the role and checked)',
    ],
    keyboard: 'The group sets the model. Single: the group is one tab stop, and arrow keys move and select. Multiple: each tile is its own tab stop, and Space toggles it. Never override Enter, which submits the form.',
    focus: 'The ring draws around the whole tile while its input has `:focus-visible`, and appears instantly. The control inside draws no ring of its own.',
    aria: 'Wrap the native input in the tile\'s `<label>`, so pressing anywhere selects it. Point the input\'s `aria-labelledby` at the label text alone and its `aria-describedby` at the description. Without the first, the description is part of the name as well, and a screen reader reads it twice. Hide the icon from assistive tech with `aria-hidden="true"`. Put no links or buttons inside a tile. A tile never carries its own required or invalid state: the group does.',
  },

  content: {
    labelPattern: 'Parallel, brief and in sentence case, with no end punctuation: "Standard", "Express", "Pick up". Put the detail in the description.',
    errorPattern: 'Never on one tile. The group shows one message under the tiles.',
  },

  contentModel: {
    label: { kind: 'richText', overflow: 'wrap' },
    description: { kind: 'text', overflow: 'wrap' },
  },

  docs: {
    usage: 'Use inside a ChoiceTile.Group when options need comparing or a large target helps: a delivery method with a price and a wait, or a set of interests with icons. The tile takes more space than a row, so keep Radio.Row and Checkbox.Row for plain form questions.',
    do: [
      'Give every tile in a group the same parts: an icon on all or none, a description on all or none',
      'Put the fact that decides the choice in the description, such as the price or the wait',
    ],
    implementation: [
      'Render one native input per tile, inside the tile\'s `<label>`, named by the label text alone through `aria-labelledby`',
      'Let a long word break onto the next line inside the tile, and give the text no minimum width, or the word runs past the edge on a phone',
      'Derive the checked look from the group\'s value; never hold it on the tile',
      'Draw the thicker selected outline inside the box, so selecting a tile moves nothing',
      'Keep the radio or checkbox in its hover color while the tile is pressed; its resting outline is too faint on the pressed fill',
    ],
    dont: [
      'Place a tile outside a group; a lone opt-in is a Checkbox.Row',
      'Put a link, a button or another control inside a tile — the whole tile is one press, so a second control in it has nowhere to be pressed',
      'Use the icon alone to say what the option is — people read icons differently, and a screen reader skips this one',
    ],
    contentGuidelines: 'Labels are short and parallel. The description holds one or two facts, not a paragraph.',
  },

  ai: {
    primaryPurpose: 'Present one option of a choice group as a pressable box with a visible radio or checkbox, a label, and an optional icon and description.',
    whenToUse: 'Only inside a ChoiceTile.Group. Use the ChoiceTile.Group, which adds one tile per option and sets which are selected.',
    avoidWhen: 'The options are plain and need no comparing (Radio.Row or Checkbox.Row), it is one independent opt-in (Checkbox.Row), it filters a list (Tag), it switches a view at once (SegmentedControl), or the box holds its own links or buttons.',
    commonPartners: ['choice-tile-group', 'icon', 'radio-control', 'checkbox-control'],
    triggerKeywords: ['choice tile', 'selectable tile', 'selectable card', 'radio card', 'checkbox card', 'option tile', 'option card'],
    generationPriority: 9,
  },

  composition: {
    composesWith: ['radio-control', 'checkbox-control', 'focus-ring'],
    alternativeTo: [],
    replacesPatterns: ['a clickable div styled as a selected card with no radio or checkbox behind it'],
    supersededBy: [],
    planned: ['card'],
  },

  motion: {
    enter: 'None of its own on mount. The tint and outline change color on motion.duration.fast; the nested control draws its own mark.',
    exit: 'None of its own.',
    reduceMotion: 'No layout motion at any setting. Under prefers-reduced-motion, the color change fades on motion.duration-reduced.fast.',
  },

  notes: {
    projection: [
      'The slot cannot stretch tiles on one line to the same height: no measured host shape vouches for a nested instance filling a hugging row (`lint-fill-under-hug`), so a tile hugs its own text in Figma.',
    ],
    contested: [
      'NO KNOWLEDGE-BASE BRIEF YET (Q3102.11 A). The approved page asks for a choice tile brief first; the owner then asked for the build. The card brief lists SelectableTile as an alias and gives a selectable card another screen-reader pattern, so the new brief has to settle that overlap.',
      'THE ICON\'S SIZE at small and large is not on the page, which draws 24px. 20, 24 and 32 are the rungs beside it, and the owner kept them (question 4 A on #5905).',
      'CONTROL SHAPE does not reach the tile: a pill corner would cut into a tile of several lines (question 5 A on #5905).',
      'THE ERROR OUTLINE OF THE CONTROL stays under 3:1 on the hover and pressed fills. The tile\'s own danger outline and the group\'s message carry the error (question 9 B on #5905).',
    ],
    unverified: [
      'THE SET IS UNVERIFIED ON A REAL HOST. Look for a nested control that does not change with the tile at checked, hover or disabled, and for two focus rings on one tile.',
    ],
    evolution: [
      'The description takes the label\'s ink on every fill. The page measured the muted ink at 4.44:1 on the hover wash; pressed, and dark, were lower still, and the selected tint reads 3.86:1 on one corpus brand.',
    ],
  },
};
