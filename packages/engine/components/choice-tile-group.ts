/**
 * Choice tile group — a question above a grid of choice tiles, for picking one or several (#3102).
 *
 * No KB brief: see `choice-tile.ts`. Category `form`, as the two groups it follows are. The contract is Radio.Group's at `selectionMode: single` and Checkbox.Group's at
 * `multiple`: names, properties, keyboard and semantics are theirs (`radio-group.ts`, `checkbox-group.ts`).
 *
 * Owner decisions, 2026-12-22 (#3102): Q3102.1 A the names; Q3102.2 A `selectionMode`; Q3102.3 A it is set here only;
 * Q3102.7 A `columns` is a Figma variant, 3 by default; Q3102.9 A three sizes; and on a small screen the
 * columns follow the content, one with descriptions and two without. 2026-12-23 (#5905, question 3 B): one column joins 2, 3
 * and 4, so a phone screen has a variant of its own.
 *
 * EQUAL COLUMNS WITHOUT A GRID. The projector has rows and columns, not a grid. So the `items` slot is a column of
 * lines, and each line's tiles `grow` to equal widths (Segmented control's mechanism). One line is drawn, with as many
 * tiles as `columns`; a designer duplicates the line for more. The slot therefore holds lines, not tiles, and cannot set
 * `allowPreferredValuesOnly`: Figma would flag the line itself.
 *
 * ONE COLUMN HAS NO LINE. Its tiles sit in the slot itself, each stretched across it, so a designer adds a tile and it lands
 * under the last. Three are drawn, as Radio.Group and Checkbox.Group draw three rows. They are parts of their own because a
 * tile that grows along a line cannot grow down a column that hugs; Button group's stacked buttons are the precedent.
 *
 * AN OPTIONAL DESCRIPTION under the question (#6509, owner decision 12 A on #5905), off by default: Radio.Group's and
 * Checkbox.Group's (#5843), in the same place, type and ink. It is a switch, so it adds no members. Its space is its own box's
 * (`descriptionCell`), so a group already placed keeps its layout, and what someone changed on it by hand.
 *
 * MEMBERS: 4 columns × 2 modes × 3 sizes × 2 statuses = 48. The mode is an axis because the control is visible.
 */
import { ComponentDef, PartDef } from '../component-schema';
import { TILE_GLYPHS } from '../tile-glyphs';

const tile = (note: string, columns: string[]): PartDef => ({
  kind: 'nest',
  nests: 'choice-tile',
  nesting: {
    kind: 'nest-fixed',
    variant: { selection: 'unchecked', indicator: 'radio', size: 'medium', status: 'default', state: 'rest' },
    follow: ['size', 'status'],
    variantWhen: { selectionMode: { single: { indicator: 'radio' }, multiple: { indicator: 'checkbox' } } },
  },
  presentWhen: { columns },
  ...(columns.includes('1') ? { crossAxisFill: true } : { grow: true }),
  note,
});

export const choiceTileGroup: ComponentDef = {
  id: 'choice-tile-group',
  name: 'ChoiceTile.Group',
  aliases: ['choice-tiles', 'choice-cards', 'radio-cards', 'checkbox-cards', 'tile-group'],
  category: 'form',
  status: 'draft',
  tileGlyph: TILE_GLYPHS['radio-group'],
  summary: 'A question above equal-width tiles, for picking one or several. Duplicate a line to add more.',
  description:
    'A labeled set of ChoiceTile options in equal-width columns, for picking exactly one or any number. Its selectionMode decides which: single behaves as a Radio.Group, multiple as a Checkbox.Group. The group owns the value, the name, required and validation, announced once. Use for 2 to 6 options that need comparing or a large target. Past that, or for a plain form question, use Radio.Group, Checkbox.Group or Select.',

  props: [
    { name: 'label', type: 'string | node', required: true, description: 'The question, rendered as the nested FieldLabel and the group\'s accessible name through aria-labelledby.' },
    { name: 'description', type: 'node', required: false, description: 'Helper text for the whole group, shown under the question and read by assistive tech through aria-describedby, before any error. Use it for a detail that applies to every tile; a detail about one option goes on that tile.' },
    { name: 'items', type: 'slot', anyOf: ['choice-tile'], minItems: 1, required: true, description: 'The options, each a ChoiceTile, in order. They fill the columns and wrap onto further lines.' },
    { name: 'selectionMode', type: "enum: 'single' | 'multiple'", values: ['single', 'multiple'], default: 'single', required: false, description: 'Whether people pick one tile (radios) or any number (checkboxes). Set here only; every tile reads it.' },
    { name: 'columns', type: "enum: '1' | '2' | '3' | '4'", values: ['1', '2', '3', '4'], default: '3', required: false, description: 'Tiles across on a wide screen; 1 stacks them at every width. On a small screen 2, 3 and 4 become one column when tiles have descriptions, and two when they have labels only.' },
    { name: 'value', type: 'string | string[]', required: false, description: 'The controlled selection: one option value at single, an array at multiple. The group owns it, and each tile\'s checked look is derived from it. Pair with onChange.' },
    { name: 'defaultValue', type: 'string | string[]', required: false, description: 'Uncontrolled initial selection, in the same shape as value. Start empty to ask for a deliberate choice, and never pre-select a consent option.' },
    { name: 'onChange', type: '(value: string | string[], event) => void', required: false, description: 'Fires with the new value, one string at single and an array at multiple. A tile never owns its own. Keep it cheap at single, where selection follows focus.' },
    { name: 'required', type: 'boolean', default: false, required: false, description: 'Whether a choice must be made. Drives the FieldLabel\'s required marker and, at single, aria-required on the group. An optional single group needs a "None" option, because a radio cannot be deselected.' },
    { name: 'size', type: "enum: 'small' | 'medium' | 'large'", values: ['small', 'medium', 'large'], default: 'medium', required: false, description: 'Scales the label and every tile together.' },
    { name: 'name', type: 'string', required: false, description: 'The shared control name. Required at single, where it makes the options exclusive. Optional at multiple, where it submits the set as one field.' },
    { name: 'validation', type: "enum: 'default' | 'error'", values: ['default', 'error'], default: 'default', required: false, description: 'The group\'s validation status. error draws the danger border on every tile, shows validationMessage under them, and sets aria-invalid on the group. Set it here, never on one tile.' },
    { name: 'validationMessage', type: 'string | node', required: false, description: 'The error text under the tiles at error, added to the group\'s aria-describedby after the description. Say how to fix it: "Choose a delivery option", never "Invalid".' },
    { name: 'disabled', type: 'boolean', default: false, required: false, description: 'Disables the whole set. To take one option out of play, set disabled on its tile.' },
  ],

  states: [],

  variants: {
    columns: ['3', '1', '2', '4'],
    selectionMode: ['single', 'multiple'],
    size: ['medium', 'small', 'large'],
    status: ['default', 'error'],
  },
  axisKinds: { columns: 'authoring', selectionMode: 'authoring', size: 'authoring', status: 'runtime' },

  densitySpacing: ['tile-gap'],

  // The group paints one ink, its description's, as the two row groups do (#5843).
  paintKeys: ['{slot}'],

  tokens: {
    // Between the tiles, across and down: 12px, as drawn.
    'tile-gap': 'space.150',
    // Label to tiles to message. The two row groups bind 0 here because a row pads itself; a tile's edge does not.
    'gap': 'space.100',
    // No space above or below, so the question starts level with the label of a field or group beside it (8 A on #5483, 11 A on #5905).
    'pad-y': 'space.0',
    'pad-x': 'space.0',
    // The description (#6509): the two row groups' type and ink (#5843), one step under the question, floored at 12.
    'description.small.text': 'type.body.xs.default',
    'description.medium.text': 'type.body.xs.default',
    'description.large.text': 'type.body.sm.default',
    'indicator': 'color.text.secondary',
    // The 8px #5843 adds before the options, on top of the group's own 8px gap: 16 above the tiles.
    'description-end': 'space.100',
    // 4px UNDER THE QUESTION (#6509, owner decision B on 2026-12-26), where the group's own gap would put it at 8. Halving
    // that gap moves every placed group whose gap, padding or label someone changed by hand. So the box starts with a 4px
    // empty layer and overlaps by 8, which starts the text 4px above the box. Fixed: density does not move them.
    'description-lift': 'space.050',
    'description-overlap': 'space.100',
  },

  anatomy: {
    root: 'container',
    parts: {
      container: {
        kind: 'box', mirror: 'reverses',
        role: 'target',
        layout: { direction: 'column', align: 'start', justify: 'start', sizing: { x: 'fill', y: 'hug' } },
        gap: 'gap',
        padding: { block: 'pad-y', inlineLabel: 'pad-x' },
        // Wide enough for the placeholder label to stay on one line at four columns, medium and large.
        placementWidth: 800,
        minWidth: 120,
        children: ['label', 'descriptionCell', 'items', 'message'],
        note: 'The group: the question, the tiles, and the message at error. It fills the width it is given.',
      },
      label: {
        kind: 'nest',
        nests: 'field-label',
        nesting: { kind: 'nest-exposed', variant: { size: 'medium', emphasis: 'primary', weight: 'bold', state: 'rest' }, expose: ['emphasis', 'weight'], follow: ['size'] },
        crossAxisFill: true,
        note: 'The question and the group\'s accessible name. Its text, required marker, emphasis and weight are set on the group.',
      },
      // A box of its own, not one around the question and the description, which would move the nested label in every file
      // already built. Hiding it takes its space too, so a group without a description is unchanged (#5843, #6509).
      descriptionCell: {
        kind: 'box', mirror: 'reverses',
        role: 'presentation',
        optional: true,
        layout: { direction: 'column', align: 'start', justify: 'start', sizing: { x: 'fill', y: 'hug' } },
        overlap: 'description-overlap',
        padding: { block: 'pad-y', blockEnd: 'description-end', inlineLabel: 'pad-x' },
        crossAxisFill: true,
        children: ['descriptionLift', 'description'],
        note: 'Holds the optional description and the space around it, so both hide together. Hidden by default. The text starts 4px above this box, so it sits 4px under the question; in code, a negative top margin of 4px does the same.',
      },
      // Empty: the text overlaps it, and 4px more. No `note`, so the anatomy list names only what a reader sees.
      descriptionLift: {
        kind: 'box', mirror: 'reverses',
        role: 'presentation',
        height: 'description-lift',
        crossAxisFill: true,
      },
      description: {
        kind: 'text',
        type: 'description.{size}.text',
        paintSlot: 'indicator',
        wrap: true,
        note: 'The optional description under the question, in the secondary text color, one type step smaller. Fills the group\'s width, so a long one wraps.',
      },
      items: {
        kind: 'box', mirror: 'reverses',
        role: 'presentation',
        contentSlot: true,
        slotSettings: { minChildren: 1 },
        preferred: ['choice-tile'],
        layout: { direction: 'column', align: 'start', justify: 'start', sizing: { x: 'fill', y: 'hug' } },
        gap: 'tile-gap',
        crossAxisFill: true,
        children: ['line', 'stackedTile1', 'stackedTile2', 'stackedTile3'],
        note: 'The tiles: a native slot. At one column it holds the tiles, one under another. At two, three and four it holds one line of tiles; duplicate the line to add more.',
      },
      line: {
        kind: 'box', mirror: 'reverses',
        role: 'presentation',
        layout: { direction: 'row', align: 'start', justify: 'start', sizing: { x: 'fill', y: 'hug' } },
        gap: 'tile-gap',
        crossAxisFill: true,
        presentWhen: { columns: ['2', '3', '4'] },
        children: ['tile1', 'tile2', 'tile3', 'tile4'],
        note: 'One line of equal-width tiles, as many as the columns setting. One column has no line.',
      },
      tile1: tile('The first tile.', ['2', '3', '4']),
      tile2: tile('The second tile.', ['2', '3', '4']),
      tile3: tile('The third tile, at three and four columns.', ['3', '4']),
      tile4: tile('The fourth tile, at four columns.', ['4']),
      stackedTile1: tile('The first tile, at one column: full width, on top.', ['1']),
      stackedTile2: tile('The second tile, at one column.', ['1']),
      stackedTile3: tile('The third tile, at one column.', ['1']),
      message: {
        kind: 'nest',
        nests: 'field-message',
        nesting: { kind: 'nest-fixed', variant: { status: 'error' }, follow: ['status'] },
        presentWhen: { status: ['error'] },
        crossAxisFill: true,
        note: 'The group\'s error message under the tiles, present only at error.',
      },
    },
    codeOnly: [
      { class: 'runtime-behavior', disposition: 'refused', description: 'value / onChange — the group owns the selection, a string at single and an array at multiple, and each tile\'s checked look is derived from it. Figma shows every tile unchecked, and a designer sets each tile\'s selection in place.' },
      { class: 'runtime-behavior', disposition: 'refused', description: 'name — at single the shared name makes the radios exclusive, so a tile never sets its own.' },
      { class: 'keyboard-and-focus', disposition: 'refused', description: 'The keyboard model — single is one tab stop, arrows that move and select in reading order, and Home and End; native radios that share a name need no `tabindex`, and only Home and End are added; multiple is one tab stop per tile and Space. Arrows never follow the columns.' },
      { class: 'responsive-layout', disposition: 'lowered', description: 'Small screens — a CSS grid, repeat(columns, minmax(0, 1fr)), with one gap on both axes. Below breakpoint.sm (480px), 2, 3 and 4 become one column when any tile has a description and two when none does. Figma does not switch by itself: a designer sets columns to 1 or 2 on a phone screen.' },
      { class: 'static-placeholder', disposition: 'lowered', description: 'Further lines — code wraps the tiles by itself, and a short last line keeps its column width. At two, three and four columns Figma draws one line; a designer duplicates it, and the tiles of a line with fewer tiles grow wider. At one column a designer adds a tile.' },
      { class: 'not-projected', disposition: 'lowered', description: 'validationMessage — the text is the consumer\'s. Figma shows FieldMessage\'s placeholder at error, which a designer overrides.' },
      { class: 'composition', disposition: 'refused', description: 'The disabled group — every tile and the label dim from the group\'s context, and the description with them, to `color.disabled.text`. Figma has no disabled group; set the tiles\' own state.' },
      { class: 'composition', disposition: 'refused', description: 'The wiring — the host generates ids, ties the FieldLabel to the group with aria-labelledby, and lists the description, then the message, in aria-describedby.' },
      { class: 'right-to-left', disposition: 'unsupported', description: 'RTL — the group mirrors through logical properties: the grid fills from the reading start, so the first tile is at the right edge, and the question and the description start there too. Figma members are drawn left to right.' },
      { class: 'localization', disposition: 'lowered', description: 'text expansion — labels wrap inside equal columns, so a longer language needs fewer columns, not smaller type.' },
    ],
  },

  figmaProperties: {
    // The switch hides the box, so the space goes with the text. The placeholder is the row groups' (#5843).
    booleans: {
      description: { part: 'descriptionCell', default: false },
    },
    texts: {
      description: { part: 'description', default: 'Supporting text', figmaName: '↳ description text' },
    },
    variantAxes: ['columns', 'selectionMode', 'size', 'status'],
    variantAxisNames: { selectionMode: 'selection mode' },
    footprintVaries: ['status'],
  },

  accessibility: {
    role: 'radiogroup at single, group at multiple, on the container, with `aria-labelledby` pointing at the FieldLabel; each tile is a native radio or checkbox',
    wcag: [
      '1.3.1 Info and Relationships (the group role and the shared label)',
      '1.4.10 Reflow (the columns drop on a small screen and at 200% text)',
      '2.4.13 Focus Appearance (as intent, on each tile)',
      '2.5.8 Target Size (Minimum) (each tile is its own target)',
      '3.3.1 Error Identification / 3.3.3 Error Suggestion (one message for the group, saying how to fix it)',
      '3.3.2 Labels or Instructions (the question, announced once)',
      '4.1.2 Name, Role, Value (the group\'s name; each tile carries its own checked)',
    ],
    keyboard: 'Single works as Radio.Group: Tab enters the group once, at the checked tile or the first enabled one, and the next Tab leaves. Arrow keys move and select in reading order, wrapping at the ends, and Home and End go to the first and last that are not disabled. Multiple works as Checkbox.Group: every tile is its own tab stop and Space toggles it, with no arrow keys. Never override Enter, which submits the form.',
    focus: 'The group itself is not focusable. After a validation error, focus the checked tile, or the first enabled one.',
    aria: 'Put `role="radiogroup"` (single) or `role="group"` (multiple) on the container with `aria-labelledby`. The label is mandatory: without it a screen reader announces "radio button, 1 of 3" and never says what is being chosen. At single, the browser gives native radios that share a name their exclusivity and arrow keys, and Home and End are added in script. `aria-required` belongs on a radiogroup only; at multiple, say in the label or the message that a choice is needed. `aria-invalid` and the message sit on the group, never on a tile. The group\'s `aria-describedby` lists the description first, then the message, so a screen reader says the question, the description, the error, then the tile.',
  },

  content: {
    labelPattern: 'Ask the question or name the decision: "How should we send it?", "What are your interests?". Sentence case, no trailing colon.',
    errorPattern: 'One message for the group, saying what to do: "Choose a delivery option", "Choose at least one interest".',
    emptyPattern: 'Starts with nothing selected. At single a choice cannot be undone, so an optional group needs a "None" option.',
  },

  contentModel: {
    description: { kind: 'text', overflow: 'wrap' },
    items: { kind: 'items', overflow: 'wrap' },
  },

  docs: {
    usage: 'Use for 2 to 6 options that need comparing, or where a large target helps, such as an onboarding question or a delivery method. Set selectionMode to match the question, and choose the columns from the length of the labels: fewer columns for descriptions, more for short labels.',
    do: [
      'Word the question so it says whether to pick one or several',
      'Choose one or two columns when tiles have descriptions, and three or four for short labels',
      'Give an optional single group a "None" option, because a radio cannot be deselected',
    ],
    implementation: [
      'Let the group own the value, the name, required and validation; a tile never manages its own',
      'Lay the tiles out as a grid of equal columns that stretches each line to its tallest tile',
      'On a small screen use one column when any tile has a description, and two when none does',
      'Move the arrow keys in reading order, not by row and column',
    ],
    dont: [
      'Use past about six options; Radio.Group, Checkbox.Group or Select scans better',
      'Use for a choice that changes the view at once; that is a SegmentedControl',
      'Use to filter a list; that is a Tag.Group',
      'Pre-select a consent option — agreeing has to be the person\'s own choice',
    ],
    contentGuidelines: 'The label asks the question and the tiles answer it. Errors say what to choose.',
  },

  ai: {
    primaryPurpose: 'Ask for one choice or several from a small set of comparable options, drawn as equal-width pressable tiles with the group owning the value and validation.',
    whenToUse: 'Two to six options that carry a price, a wait, an icon or another fact to compare, or an onboarding question where a large target helps. Set selectionMode to single or multiple.',
    avoidWhen: 'The options are plain text in a form (Radio.Group for one, Checkbox.Group for several), there are more than about six (Select for one), the choice switches a view at once (SegmentedControl), it filters a list (Tag.Group), it is one yes-or-no setting (Switch.Row or Checkbox.Row), or each box opens a page or holds its own buttons.',
    commonPartners: ['choice-tile', 'field-label', 'field-message', 'icon'],
    triggerKeywords: ['choice tiles', 'choice cards', 'radio cards', 'checkbox cards', 'selectable cards', 'onboarding question', 'plan picker', 'delivery options', 'interests'],
    generationPriority: 3,
  },

  composition: {
    composesWith: ['choice-tile', 'field-label', 'field-message'],
    alternativeTo: ['radio-group', 'checkbox-group'],
    replacesPatterns: [
      'a grid of clickable div cards with a selected class and no group semantics',
      'cards that each repeat the same radio name with no shared label',
    ],
    supersededBy: [],
    planned: ['card'],
  },

  motion: {
    enter: 'None. Each tile and its control animate their own selection, on motion.duration.fast.',
    exit: 'None. Tiles do not animate in or out.',
    reduceMotion: 'No layout motion at any setting. Under prefers-reduced-motion, each tile fades its color change on motion.duration-reduced.fast.',
  },

  notes: {
    projection: [
      'The columns are lines of growing tiles, not a grid. A native grid, where a designer adds a tile and it lands in the next cell, needs the component executor to write Figma\'s grid layout.',
    ],
    unverified: [
      'THE DESCRIPTION STARTS ABOVE ITS OWN BOX (#6509), by a negative gap wider than the empty layer before it. Check on a real host that Figma draws the text 4px under the question and keeps 16px above the tiles.',
      'THE SLOT HOLDS A LINE at two, three and four columns, not tiles, which no other set does. Check on a real host that the line survives an update, that a duplicated line keeps its equal widths, and that the group follows size, mode and status into every tile.',
      'SWITCHING AN EDITED GROUP TO ONE COLUMN. The one-column tiles are layers of their own, outside a line, so check on a real host whether labels typed at three columns carry over.',
    ],
    evolution: [
      'THE GROUP `description` IS BUILT (#6509, owner decision 12 A on #5905), the one Radio.Group and Checkbox.Group gained in #5843.',
      'The proposal counted 18 members with no mode axis, because one and several looked the same. With the control visible (Q3102.6 B) they do not, so the mode is an axis, for 36 members. One column (question 3 B on #5905) makes it 48.',
    ],
  },
};
