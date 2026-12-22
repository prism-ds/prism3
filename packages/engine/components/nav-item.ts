/**
 * NavItem — one destination in a navigation: a header row, a page nav, a side nav or a mobile drawer (#4981).
 *
 * KB brief: `components/nav-item.md`
 *
 * Navigation gets its own component, separate from Link (owner decisions on #4981, 2026-12-05 D1–D4, the 2026-12-06
 * confirmations and the 2026-12-06 indicator decisions Q1–Q6, all the recommendations). Link goes back to being the
 * body-copy primitive and loses its current-page bar (#4980: the bar crowded the text). This def re-points the retired
 * PageNav.Item (`page-nav-item`, #3345): the brief supersedes the page-nav item brief, and PageNav is now a horizontal
 * group of Nav items (`COMPONENT_RENAMES`: the def renamed in place, its `size` axis merged into medium).
 *
 * Shape: `orientation` [horizontal, vertical] × `selection` [unselected, selected] (the code prop is `current`) ×
 * `expansion` [none, collapsed, expanded] × four states (rest, hover, pressed, focus-visible), less the horizontal ×
 * {collapsed, expanded} coordinates = 32 members. One size: the 44px floor, the 16px inline inset and
 * `type.label.md.*`, the #4975 measurement, so a plain row and an expandable row line up by construction.
 *
 *   - D1 — one item, two orientations. Both hug as built; a vertical item (side nav, drawer) is stretched to its
 *     column, and `space-between` carries the chevron to the row's end. (`builtSize` cannot leave the horizontal member
 *     hugging: it names a width for every value of its axis.)
 *   - NEUTRAL AT REST (2026-12-06 confirmation 2): `color.interactive.neutral.text.*`, Menu.Item's and Tab's unselected
 *     ink. The current item keeps the same ink: the bar and the bold label carry it (Q4), never color alone.
 *   - HOVER (Q5): a text color step only — `interactive.neutral.text.hover` — with no fill and no bar preview. That is
 *     the difference from Tab, whose unselected hover previews a neutral bar.
 *   - THE INDICATOR'S COLOR (Q1): `color.interactive.primary.indicator.*`, Tab's selected bar, so the two read as one
 *     family. A shape binds the indicator role, never a text role (#3346).
 *   - THICKNESS (Q2): 2px (`border-width.thick`), because the current item always pairs the bar with the bold label.
 *     The 3px form (bar as the only cue) has no member: no brand setting drops the bold today.
 *   - LENGTH (Q3): the item's full width. The bar is a `foot` bar across the item box, and the brand's
 *     `currentIndicator` setting now reaches it, with Full as its default (Partial is still offered).
 *   - EXTRA CUE (Q4): the label in the emphasis weight, with a zero-height clipping copy of the label in that weight
 *     holding the bold width at rest (Tab's `labelReserve`), so a current item never moves its neighbors.
 *   - VERTICAL (Q6): a 2px inline-start edge (`strokeEdges`, drawn inside, no layout space) plus the selection tint,
 *     `interactive.primary.subtle-fill.selected` (Tag's tint; a brand with outline interaction `none` has no tint, and
 *     the edge and the bold carry the state there).
 *   - THE GAP (2026-12-06 confirmation 3): the horizontal bar sits 14px under the label — the 16px bottom padding
 *     (`space.200`) less the 2px bar — inside the 10–14px the owner asked for. It is padding, so it is there at rest
 *     too and the box never moves. Out of density on purpose: the gap is the decision, not a density step.
 *   - EXPANDABLE (D1, #4975): vertical only. A chevron at the row's end, down when collapsed and up when expanded;
 *     disclosure semantics in code, never `role=menu`.
 *   - No visited, no disabled, no tone (the brief's §3).
 */
import { ComponentDef } from '../component-schema';
import { TILE_GLYPHS } from '../tile-glyphs';

export const navItem: ComponentDef = {
  id: 'nav-item',
  name: 'NavItem',
  aliases: ['nav-link', 'navigation-item', 'header-menu-item', 'side-nav-link', 'tab-nav'],
  category: 'navigation',
  status: 'draft',
  tileGlyph: TILE_GLYPHS['nav-item'],
  summary: 'One destination in a navigation, neutral at rest, with a bar on the item for the current page.',
  description:
    'One destination in a navigation: a header, a page navigation, a side navigation or a mobile drawer. The whole item is the link. It is neutral at rest and steps its text color at hover. The current page carries a 2px bar on the item and a bold label, never color alone, and every item keeps the width of its bold label, so marking one current never moves its neighbors. Horizontal items sit in a row with the bar along the bottom edge, a clear gap below the label. Vertical items fill their column, with the bar along the start edge and a light tint behind the current one. A vertical item can open a second level: it shows a chevron and expands in place. Every item in a list shares one height, inset and type, so plain and expandable rows line up.',

  props: [
    { name: 'label', type: 'string', required: true, description: 'The destination\'s name, as its page titles itself. One to three words.' },
    { name: 'href', type: 'string', required: true, description: 'The destination\'s address. The current item keeps its href, so it stays a link. A row that only opens a second level is a button and has none.' },
    { name: 'current', type: 'boolean', default: false, required: false, description: 'Marks the page the user is on: the bar, the bold label and aria-current="page". Usually set from the route by the navigation that holds the item.' },
    { name: 'orientation', type: "enum: 'horizontal' | 'vertical'", values: ['horizontal', 'vertical'], default: 'horizontal', required: false, description: 'Horizontal for a header or a page navigation, vertical for a side navigation or a drawer. Set by the navigation that holds the item.' },
    { name: 'expanded', type: 'boolean', required: false, description: 'For a vertical item with a second level: whether the level is open. Leave it unset on an item with no second level.' },
    { name: 'defaultExpanded', type: 'boolean', default: false, required: false, description: 'Whether a vertical item\'s second level starts open, when the item manages its own state.' },
    { name: 'onExpandedChange', type: 'function', required: false, description: 'Called with the new value when a person opens or closes the second level.' },
    { name: 'children', type: 'slot', required: false, description: 'The second level: further Nav items, revealed when the item expands. Vertical items only.' },
    { name: 'leadingIcon', type: 'slot', required: false, description: 'An icon before the label. Decorative: the label carries the meaning. Common in a side navigation.' },
    { name: 'count', type: 'number', required: false, description: 'A count after the label, drawn as a count badge and read as part of the item\'s name, such as "Inbox, 3 unread".' },
    { name: 'asChild', type: 'boolean', default: false, required: false, description: 'Merges the item\'s styling and accessibility onto a router\'s link child, so one anchor renders and the component depends on no router.' },
  ],

  states: ['rest', 'hover', 'pressed', 'focus-visible'],
  variants: {
    // Horizontal first: the inserted item is a header or page navigation item, the code default.
    orientation: ['horizontal', 'vertical'],
    // `unselected` first, as Link's and Tab's: the inserted item links to another page.
    selection: ['unselected', 'selected'],
    // `none` first: an item with no second level, the code default.
    expansion: ['none', 'collapsed', 'expanded'],
  },
  axisKinds: { orientation: 'authoring', selection: 'runtime', expansion: 'runtime' },

  // Four segments for the vertical edge and tint, three for the horizontal bar, two and one for the ink: no two
  // templates share an arity, so neither can read the other's keys.
  paintKeys: ['{orientation}.{selection}.{slot}.{state}', '{selection}.{slot}.{state}', '{slot}.{state}', '{slot}'],
  densitySpacing: ['padding-x', 'gap'],

  // The brand's Current page indicator reaches the horizontal bar (Full, the default, or Partial).
  levers: { currentIndicator: { bar: 'bar' } },

  tokens: {
    // ── GEOMETRY. One size: the 44px floor, the 16px inline inset, the medium label type (#4975).
    'min-height': 'size.md.min-height',
    'padding-x': 'space.200',
    // The block padding per orientation. Horizontal: 16px, so the 2px bar at the foot sits 14px under the label.
    // Vertical: 12px, under the 44px floor (Accordion's and Menu.Item's row).
    'orientation.horizontal.padding-y': 'space.200',
    'orientation.vertical.padding-y': 'space.150',
    'gap': 'space.100',
    'reserve-height': 'space.0',
    'icon-size': 'icon.size.sm',
    'type.unselected': 'type.label.md.default',
    'type.selected': 'type.label.md.emphasis',
    'bar-height': 'border-width.thick',
    // The vertical current item's start edge: 2px there, none on every other side and member.
    'edge-none': 'border-width.none',
    'edge-start.horizontal.unselected': 'border-width.none',
    'edge-start.horizontal.selected': 'border-width.none',
    'edge-start.vertical.unselected': 'border-width.none',
    'edge-start.vertical.selected': 'border-width.thick',
    'ring-offset': 'focus.ring.offset-field',

    // ── INK: neutral at rest, a text color step at hover and pressed. The current item keeps the same ink.
    'label': 'color.interactive.neutral.text.rest',
    'label.hover': 'color.interactive.neutral.text.hover',
    'label.pressed': 'color.interactive.neutral.text.pressed',
    'icon.rest': 'color.interactive.neutral.icon.rest',
    'icon.hover': 'color.interactive.neutral.icon.hover',
    'icon.pressed': 'color.interactive.neutral.icon.pressed',
    'icon.focus-visible': 'color.interactive.neutral.icon.rest',

    // ── THE HORIZONTAL BAR (Q1–Q3): the selection mark, stepped with the label. Present on current members only.
    'selected.fill.rest': 'color.interactive.primary.indicator.rest',
    'selected.fill.hover': 'color.interactive.primary.indicator.hover',
    'selected.fill.pressed': 'color.interactive.primary.indicator.pressed',
    'selected.fill.focus-visible': 'color.interactive.primary.indicator.rest',

    // ── THE VERTICAL CURRENT ITEM (Q6): the start edge in the selection mark, over the selection tint.
    'vertical.selected.border.rest': 'color.interactive.primary.indicator.rest',
    'vertical.selected.border.hover': 'color.interactive.primary.indicator.hover',
    'vertical.selected.border.pressed': 'color.interactive.primary.indicator.pressed',
    'vertical.selected.border.focus-visible': 'color.interactive.primary.indicator.rest',
    'vertical.selected.overlay.rest': 'color.interactive.primary.subtle-fill.selected',
    'vertical.selected.overlay.hover': 'color.interactive.primary.subtle-fill.selected',
    'vertical.selected.overlay.pressed': 'color.interactive.primary.subtle-fill.selected',
    'vertical.selected.overlay.focus-visible': 'color.interactive.primary.subtle-fill.selected',
  },

  anatomy: {
    root: 'container',
    parts: {
      container: {
        kind: 'box', mirror: 'reverses',
        role: 'target',
        paintSlots: ['overlay', 'border'],
        // Both orientations hug their content as built. A vertical item placed in a column is stretched to the column's
        // width, and `space-between` then carries the chevron to the row's end.
        layout: { direction: 'row', align: 'center', justify: 'space-between', sizing: { x: 'hug', y: 'hug' } },
        minHeight: 'min-height',
        padding: { block: 'orientation.{orientation}.padding-y', inlineLabel: 'padding-x' },
        gap: 'gap',
        strokeEdges: { top: 'edge-none', right: 'edge-none', bottom: 'edge-none', left: 'edge-start.{orientation}.{selection}' },
        children: ['content', 'collapsedGlyph', 'expandedGlyph', 'bar', 'focusRing'],
        note: 'The item: the whole box is the link. Horizontal items hug their label; vertical items stretch to their column, the chevron at the end. A current vertical item shows a 2px edge at its start and a light tint.',
      },
      content: {
        kind: 'box', mirror: 'reverses',
        role: 'presentation',
        children: ['leadingVisual', 'labelBox', 'count'],
        layout: { direction: 'row', align: 'center', justify: 'start', sizing: { x: 'hug', y: 'hug' } },
        gap: 'gap',
        note: 'The optional leading icon, the label and the optional count.',
      },
      leadingVisual: {
        kind: 'slot',
        optional: true,
        size: 'icon-size',
        nesting: { kind: 'swap' },
        note: 'An optional icon before the label.',
      },
      labelBox: {
        kind: 'box',
        role: 'presentation',
        children: ['reserve', 'label'],
        layout: { direction: 'column', align: 'start', justify: 'start', sizing: { x: 'hug', y: 'hug' } },
        note: 'Holds the label at the width of its bold weight, so marking an item current never moves the items beside it.',
      },
      reserve: {
        kind: 'box',
        role: 'presentation',
        children: ['labelReserve'],
        height: 'reserve-height',
        clipsContent: true,
        layout: { direction: 'column', align: 'start', justify: 'start', sizing: { x: 'hug', y: 'fixed' } },
        note: 'A zero-height frame that clips the bold copy of the label: it takes the bold width and shows nothing.',
      },
      labelReserve: {
        kind: 'text',
        type: 'type.selected',
        note: 'A hidden copy of the label in the bold weight, which holds each item at its current width.',
      },
      label: {
        kind: 'text',
        type: 'type.{selection}',
        note: 'The destination\'s name in the neutral ink: regular, or bold on the current item.',
      },
      count: {
        kind: 'nest',
        nests: 'badge',
        optional: true,
        nesting: { kind: 'nest-fixed', variant: { type: 'count', style: 'contained', size: 'medium', emphasis: 'bold', tone: 'neutral' } },
        note: 'An optional count after the label, the shared count badge.',
      },
      collapsedGlyph: {
        kind: 'vector',
        glyph: 'chevron-down',
        size: 'icon-size',
        presentWhen: { expansion: ['collapsed'] },
        note: 'The chevron of a closed vertical item that has a second level, at the end of the row.',
      },
      expandedGlyph: {
        kind: 'vector',
        glyph: 'chevron-up',
        size: 'icon-size',
        presentWhen: { expansion: ['expanded'] },
        note: 'The chevron of an open vertical item, at the end of the row.',
      },
      bar: {
        kind: 'box',
        role: 'presentation',
        paintSlots: ['fill'],
        height: 'bar-height',
        foot: true,
        presentWhen: { orientation: ['horizontal'], selection: ['selected'] },
        note: 'The current page\'s 2px bar along the bottom edge of a horizontal item, a clear gap below the label. Out of the flow, so the item keeps its size.',
      },
      focusRing: {
        kind: 'absolute',
        when: 'focus-visible',
        nests: 'focus-ring',
        inset: 'ring-offset',
        drawnInside: true,
        nesting: { kind: 'nest-fixed', variant: { surface: 'default' } },
        note: 'The shared focus ring, drawn inside the item\'s edge on keyboard focus, so items that touch never clip it. It is a ring, not a bar, so it never reads as the current page.',
      },
    },
    codeOnly: [
      {
        class: 'deferred',
        disposition: 'refused',
        description:
          'Plain HTML/CSS: wire this behavior contract up in your framework. The web component includes it.',
      },
      {
        class: 'semantics',
        disposition: 'refused',
        description:
          'The element — an <li> in the host\'s <ul>, inside a <nav aria-label>, holding one <a href> that fills the item edge to edge, so the whole row is the hit target. The label text sits inside the anchor. Enter follows it.',
      },
      {
        class: 'semantics',
        disposition: 'refused',
        description:
          'The current page in code — current renders aria-current="page" on the <a>, never on the <li> and never as a class alone. Style off the attribute ([aria-current="page"]), so the look and the state cannot drift apart. It stays a real link with its href, in the Tab order. The item for the section the current page sits inside takes aria-current="true" and the same look.',
      },
      {
        class: 'visual-treatment',
        disposition: 'unsupported',
        description:
          'The indicator in code — a positioned pseudo-element on the item box, taking no layout space: horizontal at inset-block-end: 0 across the item\'s width, 2px tall, inside the 16px bottom padding, so it sits 14px under the label at rest and when current; vertical at inset-inline-start: 0, 2px wide, over the selection tint. The bar\'s width is the brand\'s Current page indicator: the item\'s width (the default), or half of it centered (inset-inline: 25%).',
      },
      {
        class: 'visual-treatment',
        disposition: 'unsupported',
        description:
          'The bold label in code — the current item sets its label in the emphasis weight, and every item reserves its bold width: a hidden bold copy of the label (for example ::after { content: attr(data-label); font-weight: <emphasis>; block-size: 0; visibility: hidden; overflow: hidden }) in a column with the label, computed from the translated label.',
      },
      {
        class: 'semantics',
        disposition: 'refused',
        description:
          'The second level — a disclosure, never role=menu: a <button aria-expanded aria-controls> pointing at a nested <ul> of Nav items. A row that only groups is the button as a whole and never carries aria-current; a row that is also a page is the link plus an adjacent chevron button. Space or Enter toggles. Level-two items sit one inset step in from the row above.',
      },
      {
        class: 'keyboard-and-focus',
        disposition: 'refused',
        description:
          'Keyboard — tabbed, not roving: Tab moves through the links and disclosure buttons in order, Enter follows a link, Space or Enter toggles a second level. No arrow keys.',
      },
      {
        class: 'runtime-behavior',
        disposition: 'refused',
        description:
          'Router integration — asChild merges the item\'s classes, ref and handlers onto the router\'s own link child, so one <a href> renders; the host derives current from the route (an exact match is page, an ancestor of the route is true).',
      },
      {
        class: 'motion',
        disposition: 'refused',
        description:
          'The color and the chevron — the text color step on motion.duration.fast; the second level opens with Accordion\'s height animation and the chevron turns with it. A page-to-page change does not slide the bar. Under prefers-reduced-motion both snap.',
      },
      {
        class: 'semantics',
        disposition: 'refused',
        description:
          'The count — read as part of the item\'s name ("Inbox, 3 unread") through visually hidden text, never as a lone number.',
      },
      {
        class: 'right-to-left',
        disposition: 'unsupported',
        description:
          'RTL — logical properties move the vertical edge to the right of the row, the leading icon to the right of the label and the chevron to the left; the horizontal bar is unaffected.',
      },
      {
        class: 'localization',
        disposition: 'unsupported',
        description:
          'text expansion — a horizontal item stays on one line: the host first moves items that do not fit into a More disclosure (PageNav wraps whole items onto a second line instead), at 320 CSS px and at 200% text alike. A horizontal label wraps only when its one item is still wider than the row. A vertical item wraps to two lines at most, then the label is rewritten.',
      },
    ],
  },

  figmaProperties: {
    variantAxes: ['orientation', 'selection', 'expansion'],
    // A second level is a vertical item's; a horizontal item that opens a panel is not this component's yet.
    excludeCoordinates: [{ orientation: ['horizontal'], expansion: ['collapsed', 'expanded'] }],
    // An expandable row carries the chevron in the flow, so it is one glyph and one gap wider than a plain row as built;
    // stretched to its column (the case it is drawn for) the two are the same width.
    footprintVaries: ['expansion'],
    stateAxis: { name: 'state', values: ['rest', 'hover', 'pressed', 'focus-visible'] },
    gridAxis: 'state',
    texts: { label: { part: 'label', default: 'Nav item', also: ['labelReserve'] } },
    booleans: {
      leadingIcon: { part: 'leadingVisual', figmaName: 'leading icon', default: false },
      count: { part: 'count', figmaName: 'count', default: false },
    },
    swaps: { leadingIcon: { part: 'leadingVisual', figmaName: '↳ swap leading icon' } },
  },

  accessibility: {
    role: 'listitem holding a link (a real `<a href>` that fills the item); a row that only opens a second level is a button with `aria-expanded`',
    wcag: [
      '1.3.1 Info and Relationships (each destination is a list item in a named navigation)',
      '1.4.1 Use of Color (the current page carries a bar and a bold label, not only a color)',
      '1.4.3 Contrast (targets 4.5:1 for the label against the page, at rest and when current)',
      '1.4.11 Non-text Contrast (targets 3:1 for the current-page line, horizontal and vertical, on background.primary, background.secondary, background.tertiary, foreground.primary, foreground.secondary, foreground.tertiary and foreground.raised; the vertical line is measured against its selection tint on each)',
      '2.4.4 Link Purpose (the label is the destination\'s name)',
      '2.4.7 Focus Visible (the shared focus ring, distinct from the bar)',
      '2.4.8 Location (the current page is marked)',
      '2.5.8 Target Size (Minimum) (the whole item is the target, at least 44px tall on comfortable and spacious density)',
      '4.1.2 Name, Role, Value (the link role, and the expanded state of a second level)',
    ],
    keyboard: 'Tab moves through the items in order; Enter follows a link. Space or Enter opens or closes a second level. No arrow keys.',
    focus: 'The shared focus ring, drawn inside the item\'s edge at `:focus-visible`. It is a ring, not a bar, so it never reads as the current page.',
    aria: 'aria-current="page" on the current page\'s link, never on the list item; aria-current="true" for the section the current page sits inside. A second level is a button with aria-expanded and aria-controls naming the nested list, never role=menu. A count is part of the item\'s name. The chevron and icons are aria-hidden. The label is translated; in right-to-left text the vertical edge moves to the right and the chevron and icon swap sides.',
  },

  content: {
    labelPattern: 'One to three words, noun-led, matching the destination\'s page title, in sentence case: "Orders", "Account settings". Never write "current" or "you are here" into the label.',
  },

  docs: {
    usage: 'Use Nav items for every destination in a navigation that marks the current page: a header, a page navigation, a side navigation or a mobile drawer. Use horizontal items in a row and vertical items in a column. Build every row of a drawer from vertical Nav items, plain and expandable alike, so they line up. Use Link for a link in running text, a standalone link on its own line or a footer list with no current page, Tabs to switch panels in place, and Menu for commands.',
    do: [
      'Mark the page the user is on as the current item',
      'Use each destination\'s page title as its label',
      'Build every row of a drawer from vertical Nav items',
      'Move items that do not fit in a horizontal row into a More disclosure',
    ],
    implementation: [
      'Put aria-current on the link, not the list item',
      'Use a disclosure button for a second level, not a menu',
    ],
    dont: [
      'Mix Accordion headers and Link rows in one drawer; they do not line up',
      'Disable an item; leave the destination out instead',
      'Make more than one item current at the page level',
      'Use a Nav item for an action in place; that is a button',
    ],
    contentGuidelines: 'Page titles, one to three words, sentence case. Horizontal labels stay on one line; vertical labels wrap to two lines at most.',
  },

  ai: {
    primaryPurpose: 'Show one destination in a navigation, with the current page marked by a bar on the item, a bold label and `aria-current="page"`.',
    whenToUse: 'A row of a navigation that has a current location: a header item (horizontal), a page navigation item (horizontal, usually through PageNav), or a side navigation or mobile drawer row (vertical), including a row that expands to a second level.',
    avoidWhen: 'A link in running text, a standalone link or a footer list with no current page (use Link), a breadcrumb ancestor (use Breadcrumbs), a panel that switches in place (use Tabs), a command (use Menu), or an action in a navigation column (use Button). For a row of sibling pages, generate PageNav, which places the items.',
    commonPartners: ['page-nav', 'icon', 'badge', 'link', 'tabs'],
    triggerKeywords: ['nav item', 'navigation item', 'header navigation', 'header menu item', 'side navigation item', 'side nav link', 'drawer navigation row', 'mobile menu row', 'current page indicator', 'expandable navigation row'],
    generationPriority: 2,
  },

  composition: {
    composesWith: ['badge', 'focus-ring'],
    alternativeTo: ['link'],
    replacesPatterns: ['a body link reused as a navigation row with a current state', 'a drawer built from Accordion headers and Link rows', 'role="menu" or roving tabindex on a site navigation', 'a current page told apart by color alone'],
    supersededBy: [],
    planned: [],
  },

  motion: {
    enter: 'None. At hover and press the text color steps on motion.duration.fast. A second level opens with Accordion\'s height motion and the chevron turns with it.',
    exit: 'None. A second level closes with Accordion\'s height motion.',
    reduceMotion: 'The color changes on motion.duration-reduced.fast, and a second level opens and closes without the height motion.',
  },

  notes: {
    contested: [
      'One item for both orientations (owner D1): the brief records Carbon and Primer splitting the horizontal and vertical items and GOV.UK keeping one. Split when orientation-only props outnumber shared ones.',
      'The brief lists a horizontal item that opens a panel of destinations as a disclosure button; this build has a second level on vertical items only (the brief\'s has-children is vertical only), so the header dropdown is not projected yet.',
      'Level-two indentation: the brief indents level-two items one inset step. No `level` axis exists; the host (or the designer, with a frame) indents the nested list. Held for the owner.',
      'A surface axis for an item on an inverse band (#4871 gap 3) is not built: held with the page-nav surface question.',
    ],
    unverified: [
      'The vertical tint is `interactive.primary.subtle-fill.selected`, which brands with outline interaction `none` do not emit: there the vertical current item is the edge and the bold label only, as a selected Tag is the outline and the check.',
      'A client-routed horizontal row may slide its bar (the brief leaves it allowed, not required); code only, not projected.',
    ],
    evolution: [
      '2026-12-06 (#4981, owner decisions D1–D4, the 2026-12-06 confirmations and indicator Q1–Q6): built as its own component, separate from Link; re-points the retired PageNav.Item, so a placed page navigation item becomes a horizontal Nav item in place.',
    ],
  },
};
