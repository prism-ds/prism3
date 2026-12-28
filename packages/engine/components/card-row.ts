/**
 * Card row — cards of one kind in equal columns, under an optional title and "View all" link (#2934).
 *
 * No KB brief: the catalogue has none for a row of cards, and nothing below cites one. Category `layout`, the category of
 * the grid and card briefs beside it. The research, the drawings and every answer are on #2934.
 *
 * Owner decisions, all on #2934: Q571 A (2026-10-22), the space between cards is a brand setting that starts at the layout
 * gutter; Q-CR2 A and Q-CR3 A, 2, 3 or 4 across from 1024 and 2 from 768, with a title and "View all", both optional; Q-CA1
 * to Q-CA8 A and Q-CR5 and Q-CR6 A (2026-12-27), below. Every name and word here is DRAFT until the owner has seen it.
 *
 * TWO COMPONENTS (Q-CA1 A). This one is a grid and a stack. It has no scroll, paging or carousel setting, draws no
 * previous, next, dots or count, clips nothing and sets no most cards. The end of the title line is a box of its own
 * (`end`), so it can hold more than "View all" later.
 *
 * COLUMNS IS SET ON THE GRID (Q-CA7 A). Figma refuses a grid on a native slot, so the slot holds one, and a designer types
 * the number on that layer. A Columns variant would be a trap: once a slot is filled, switching it from 3 to 2 changes
 * nothing. The layer's name says where to look, because Figma shows the field only once the grid is selected.
 *
 * THE PLACEHOLDER CARDS ARE THREE IMAGES, already set to Fill, since Prism3 has no Card yet. A card swapped in or duplicated
 * keeps Fill; one dragged in from Assets keeps its own width.
 *
 * ONE VARIANT ON A ONE-VALUE AXIS, as Popover is: a set can hold a switch and a text, and a lone component can't today.
 */
import { ComponentDef, PartDef } from '../component-schema';
import { TILE_GLYPHS } from '../tile-glyphs';

const placeholder = (note: string): PartDef => ({
  kind: 'nest',
  nests: 'image',
  nesting: { kind: 'nest-fixed', variant: { ratio: '4:3', status: 'empty' } },
  note,
});

/** The grid's layer name, which is where a designer finds Columns. DRAFT, from the Figma check on #2934. */
const GRID = 'Card grid: set Columns here';

export const cardRow: ComponentDef = {
  id: 'card-row',
  name: 'CardRow',
  aliases: ['card-group', 'card-grid', 'card-collection', 'product-row', 'product-grid'],
  category: 'layout',
  status: 'draft',
  tileGlyph: TILE_GLYPHS['image'],
  summary: 'Cards of any kind in equal columns, with an optional title and a View all link.',
  description:
    'A row of cards in equal columns: products, articles, places. It takes any card, as many as you give it, and a full row starts a new one, so a short last row keeps its size. The cards grow with the page: two, three or four across on a desktop and never more, two on a tablet, and one or two on a phone. A title and a View all link sit above it, both optional. The space between the cards is the brand\'s own setting.',

  props: [
    { name: 'items', type: 'node', required: true, description: 'The cards, in order. Any card, all of one kind. There is no maximum.' },
    { name: 'columns', type: "enum: '2' | '3' | '4'", values: ['2', '3', '4'], default: '3', required: false, description: 'Cards across once the row has 1024px of space or more. A row with 768px or more shows two.' },
    { name: 'smallColumns', type: "enum: '1' | '2'", values: ['1', '2'], default: '1', required: false, description: 'Cards across while the row has less than 768px of space, as on a phone. One gives text room; two suits product images.' },
    { name: 'title', type: 'string | node', required: false, description: 'The title above the cards. It names the list for assistive technology.' },
    { name: 'headingLevel', type: "enum: 2 | 3 | 4 | 5 | 6", values: ['2', '3', '4', '5', '6'], default: '2', required: false, description: 'The heading level of the title, matched to where the row sits in the page outline.' },
    { name: 'viewAll', type: '{ href: string; label?: string }', required: false, description: 'A link at the end of the title line, to the full collection. Its label is View all, and assistive technology also reads the title after it. It needs a title.' },
    { name: 'aria-label', type: 'string', required: false, description: 'The name of the list when there is no title.' },
  ],

  // `[]` — the row takes no hover, press or focus of its own. Each card and the link carry theirs.
  states: [],
  variants: { layout: ['grid'] },
  axisKinds: { layout: 'authoring' },

  // The title line follows the brand's density. The space between cards does not: the brand picked it.
  densitySpacing: ['title-gap', 'gap'],

  // The title at the heaviest title weight the brand ships.
  typeWeight: { group: 'title', intent: 'bold' },
  paintKeys: ['{slot}'],

  tokens: {
    'label': 'color.text.primary',
    'title-type': 'type.title.lg.strong',
    // THE SPACE BETWEEN CARDS (Q571 A): the brand's setting, the page's gutter until it is set. One path per breakpoint in
    // code, one variable in Figma, so the gap moves with the page's own mode.
    'card-gap': 'grid.md.card-gap',
    // The title line, as drawn: 20 between the title and what ends the line, 16 down to the cards.
    'title-gap': 'space.250',
    'gap': 'space.200',
  },

  anatomy: {
    root: 'container',
    parts: {
      container: {
        kind: 'box',
        role: 'target',
        layout: { direction: 'column', align: 'start', justify: 'start', sizing: { x: 'fill', y: 'hug' } },
        // The width the Figma check on #2934 used; a designer stretches a placed row across the page's columns.
        placementWidth: 960,
        gap: 'gap',
        children: ['titleRow', 'items'],
        note: 'The row: the title line over the cards. It fills the width it is given and never clips, so a focus ring or a shadow on a card shows whole.',
      },
      titleRow: {
        kind: 'box', mirror: 'reverses',
        role: 'presentation',
        optional: true,
        layout: { direction: 'row', align: 'center', justify: 'start', sizing: { x: 'fill', y: 'hug' } },
        crossAxisFill: true,
        gap: 'title-gap',
        children: ['title', 'end'],
        note: 'The title line: the title, then the link at the end edge. Shown by default.',
      },
      title: {
        kind: 'text',
        type: 'title-type',
        paintSlot: 'label',
        wrap: true,
        note: 'The title of the row. It wraps.',
      },
      end: {
        kind: 'box', mirror: 'reverses',
        role: 'presentation',
        optional: true,
        layout: { direction: 'row', align: 'center', justify: 'start', sizing: { x: 'hug', y: 'hug' } },
        gap: 'title-gap',
        children: ['viewAll'],
        note: 'The end of the title line. It holds the View all link. Off by default.',
      },
      viewAll: {
        kind: 'nest',
        nests: 'link',
        nesting: { kind: 'nest-fixed', variant: { style: 'inline', weight: 'default', size: 'medium', surface: 'default', tone: 'interactive', state: 'rest' } },
        overrides: { texts: { label: 'View all' } },
        note: 'The link to the full collection: a Link, always underlined.',
      },
      items: {
        kind: 'box', mirror: 'reverses',
        role: 'presentation',
        contentSlot: true,
        layout: { direction: 'column', align: 'start', justify: 'start', sizing: { x: 'fill', y: 'hug' } },
        crossAxisFill: true,
        children: [GRID],
        note: 'The cards: a slot that holds the card grid. Emptying the slot removes the grid too; resetting it brings the grid back.',
      },
      [GRID]: {
        kind: 'box', mirror: 'reverses',
        role: 'presentation',
        layout: { direction: 'row', align: 'start', justify: 'start', sizing: { x: 'fill', y: 'hug' } },
        crossAxisFill: true,
        grid: { columns: 3 },
        gap: 'card-gap',
        rowGap: 'card-gap',
        children: ['firstCard', 'secondCard', 'thirdCard'],
        note: 'The card grid. Set Columns here: 2, 3 or 4 on a desktop, 2 on a tablet, 1 or 2 on a phone. A new row appears as cards are added.',
      },
      firstCard: placeholder('A placeholder for a card. Swap it for your own card, or duplicate it: either one keeps filling its column.'),
      secondCard: placeholder('The second placeholder card.'),
      thirdCard: placeholder('The third placeholder card.'),
    },
    codeOnly: [
      {
        class: 'semantics',
        disposition: 'refused',
        description:
          'the element — a `<ul>` of cards, one `<li>` each, so a screen reader hears how many there are. The title is a real heading at `headingLevel`, and names the list through `aria-labelledby`; with no title, `aria-label` does. Set `role="list"` where the bullets are styled off, since some browsers then drop the list.',
      },
      {
        class: 'responsive-layout',
        disposition: 'lowered',
        description:
          'the number across — Figma can\'t make a slot a grid, and a Columns variant changes nothing once the slot is filled, so a designer sets Columns on the card grid. In code it is `grid-template-columns: repeat(var(--columns), minmax(0, 1fr))` at the largest step, never more than 4 however wide the row gets: the cards grow.',
      },
      {
        class: 'responsive-layout',
        disposition: 'unsupported',
        description:
          'the steps — the 768 and 1024 steps are container queries on the space the row sits in, not the viewport, so a row in a narrow area shows fewer cards. That space includes the page margins: the query container is the full-width box, with no padding of its own, and the title line and the grid are inset inside it by `grid.<breakpoint>.margin`. A container that starts inside the margins is 720 wide on a 768 page and would step late.',
      },
      {
        class: 'responsive-layout',
        disposition: 'unsupported',
        description:
          'the short last row — it keeps its size, as every row has the same columns, and the cards in one row are as tall as the tallest.',
      },
      {
        class: 'brand-setting',
        disposition: 'carried',
        description:
          'Space between cards — the brand\'s `layout.cardGap`, across and down: `grid.<breakpoint>.card-gap` in code, one variable with a mode per breakpoint in Figma. It is the page gutter until the brand sets it, which keeps every card edge on the page columns; a tighter space moves the inner edges into the gutter and never into a column.',
      },
      {
        class: 'static-placeholder',
        disposition: 'lowered',
        description:
          'the cards — Figma draws three empty Images as stand-ins, already set to Fill; code takes `items`, any card, with no maximum.',
      },
      {
        class: 'localization',
        disposition: 'unsupported',
        description:
          'text expansion — the title wraps and the link stays whole beside it; a link too long for the line drops under the title (`flex-wrap: wrap`).',
      },
      {
        class: 'right-to-left',
        disposition: 'unsupported',
        description:
          'right-to-left — the row mirrors through logical properties: the first card is on the right, the cards run to the left, and View all sits at the left end of the title line.',
      },
    ],
  },

  figmaProperties: {
    variantAxes: ['layout'],
    texts: { title: { part: 'title', default: 'Card row title', figmaName: '↳ title text' } },
    booleans: {
      title: { part: 'titleRow', default: true },
      viewAll: { part: 'end', default: false, figmaName: '↳ view all' },
    },
  },

  accessibility: {
    role: 'A list (`<ul>`) named by its title. Each card is a list item with its own content and link.',
    wcag: [
      '1.3.1 Info and Relationships (the cards are a list, and the title is a real heading that names it)',
      '1.3.2 Meaningful Sequence (the cards read in the order they are given, across and then down)',
      '1.4.10 Reflow (targets: at 320px the row is one or two columns and never scrolls sideways)',
      '2.4.3 Focus Order (focus moves to View all, then through the cards in order)',
      '2.4.4 Link Purpose (View all is read with the title after it)',
    ],
    keyboard: 'Tab moves to View all, then through the cards in order. The row adds no keys of its own.',
    focus: 'None of its own. The link and each card show their own focus ring, which the row never clips.',
    aria: '`aria-labelledby` on the list points at the title; with no title, `aria-label` names it. View all carries the title as visually hidden text, so it reads "View all new arrivals".',
  },

  content: {
    labelPattern: 'A title that names what the cards have in common, in a few words and sentence case: "New arrivals", "More like this".',
  },
  contentModel: {
    title: { kind: 'text', overflow: 'wrap' },
    items: { kind: 'region', part: 'items', overflow: 'grow' },
  },

  docs: {
    usage: 'Use it for a set of cards people browse: products, articles, places. To change how many cards sit side by side, select the card grid inside the row and set Columns: 2, 3 or 4 on a desktop, 2 on a tablet, 1 or 2 on a phone. To add a card, swap a placeholder for your own or duplicate one, so it keeps filling its column. Use a List for plain text items, and ChoiceTile.Group to pick one of several.',
    do: [
      'Swap a placeholder for your card, or duplicate a card for more',
      'Select the card grid and set Columns again for each screen size you draw',
      'Use one kind of card in a row',
      'Choose a number of cards that fills the last row where you can',
    ],
    dont: [
      'Drag a card in from Assets and leave it. It keeps its own width until you set it to Fill.',
      'Put more than four cards across. On a wide screen the cards grow.',
      'Mix cards with different jobs in one row. People compare what sits side by side.',
      'Put View all on a row that already shows everything. The link would lead to the same cards.',
    ],
    implementation: [
      'Render a `<ul>` as a CSS grid of equal columns that can shrink below their content, and take the gap across and down from `grid.md.card-gap` and its twin at each breakpoint',
      'Set the 768 and 1024 steps with container queries on the space the row sits in, page margins included, never on the viewport',
      'Let the row fill the page between its margins with no maximum width, and keep the same number of columns as it grows',
      'Give the media in a card an `aspect-ratio`, so the cards scale with their columns',
      'Never clip the row, so a card\'s focus ring and shadow show whole',
    ],
    contentGuidelines: 'Keep the title short. Write "View all" in full and let the hidden text add what: "View all new arrivals".',
  },

  ai: {
    primaryPurpose: 'Lay out cards of one kind in equal columns that adapt to the space, under an optional title and a View all link.',
    whenToUse: 'A set of cards to browse, such as products, articles or places, where every card should be in view.',
    avoidWhen: 'Plain text items (list), one choice among options (choice-tile-group), a group of images with nothing to read or open (image), or rows of data to compare.',
    commonPartners: ['image', 'link', 'badge', 'button', 'skeleton'],
    triggerKeywords: ['card row', 'card grid', 'product grid', 'product row', 'collection', 'related products', 'article cards', 'featured cards'],
    generationPriority: 2,
  },

  composition: {
    composesWith: ['image', 'link'],
    alternativeTo: [],
    replacesPatterns: ['a frame of cards with a typed width each', 'a wrapping row whose last cards stretch'],
    supersededBy: [],
    planned: ['card'],
  },

  motion: {
    enter: 'None of its own.',
    exit: 'None of its own.',
    reduceMotion: 'Nothing moves.',
  },

  notes: {
    contested: [
      'HELD FOR THE OWNER (#2934): every name and line of copy, the grid\'s layer name, `smallColumns` as a setting on each row, the title style, the empty Image as the placeholder card, the built width (960) and the borrowed tile drawing.',
    ],
    unverified: [
      'In Figma, not yet tried: a space between cards that differs from the page gutter, two across on a phone, and an Image placeholder, which is locked to its ratio, filling a column.',
      'Whether a card dropped straight on the grid by hand can be made to fill without a step.',
    ],
    evolution: [
      'Owner decisions Q-CA1 to Q-CA8, Q-CR5 and Q-CR6, all A (2026-12-27, #2934): two components, this one first; Columns set on a grid inside the slot; one or two across on phones, starting at one; two on tablets; two, three or four on desktops and never more. The peek is Carousel\'s.',
      'Owner decision Q571 A (2026-10-22, #2934): the space between cards is a brand setting whose default is the layout gutter.',
    ],
    projection: [
      'The grid is Figma\'s own grid auto layout, one level inside the slot, because Figma refuses a grid on a slot. Its rows are set to Hug on the component: without that, cards overlap from the second row on (checked in Figma, 2026-12-27).',
    ],
  },
};
