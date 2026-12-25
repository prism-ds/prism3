/**
 * Tab — one trigger in a tab list (#2416).
 *
 * KB brief: `components/tabs.md`
 *
 * Shape (owner Q177.2, the nested shape): `selection` [unselected, selected] × `size` [small, medium, large]
 * × five states = 30 members. Line tabs only (Q177.4); a contained style waits for the segmented control.
 *
 * THE SELECTED CUE (Q178.1 A, revised by Q226 A on 2026-10-10): the primary text ink, the label in the EMPHASIS
 * weight (regular when unselected), and a 2px bar in the primary selection-mark role (`border-width.thick`), sitting on the
 * list's 1px `color.border.primary` baseline, overlapping it with bottom edges aligned (#3344). The weight moves, the width does not: a zero-height, clipping
 * `reserve` holds a bold copy of the label (`labelReserve`, driven by the same Label property), so the label box is
 * always as wide as the bold label and selecting a tab never moves its box or its neighbors (the footprint rule
 * for a runtime axis, kept by reserving the bold width rather than by one weight).
 *
 * HOVER (Q178.2 B): NO overlay wash. An unselected tab at hover and pressed shows a 2px NEUTRAL bar where the
 * selected bar would go. The role is `color.border.secondary`, a technical pick the owner delegated. It was
 * contracted at 3:1 when picked (#1745); since #2569 (owner Q259 C) it is a DECORATIVE rung at ~2:1 with no
 * floor, and the bar stays on it on purpose: the hover bar is a pointer-only preview, not the selected state,
 * and reading lighter than the selected bar sharpens the difference Q224/Q225 asked for. The accessible
 * neutral edge is now `border.tertiary`; the hover bar does not need it.
 * A selected tab's hover and pressed step its primary bar and label, also with no wash.
 *
 * THE BAR'S COLOR (#3346, owner Q1 revised A, 2026-11-03): `color.interactive.primary.indicator.*`, the selection
 * mark, which matches the label's color as resolved, overrides included. It was `interactive.primary.border.*`, which
 * a brand may tune for outline buttons: the reference brand's light-grey outline edge made a light-grey bar under a
 * near-black label. A shape never binds the text role, even where the values match, so the bar has its own. The
 * hover bar stays on `border.secondary` as a named exception (Q2 A), and pressed leaves the bar as it is (Q3 A).
 *
 * The bar is ONE always-present box, its height the bar's 2px, drawn as a 2px stroke on its bottom side, inside
 * (`strokeEdges`, #5564 T1): a line takes a border role, and a border role is offered for strokes only. It paints its
 * `border` slot, keyed per selection. `border` is structural, so at `disabled` it paints only where a REST key exists (`anatomy-figma.ts` `paintKeyOf`): a disabled selected
 * tab keeps a disabled bar, and a disabled unselected tab has none — its hover bar is keyed at hover and
 * pressed only, never at rest.
 */
import { ComponentDef } from '../component-schema';
import { TILE_GLYPHS } from '../tile-glyphs';

export const tab: ComponentDef = {
  id: 'tab-item',
  name: 'Tab.Item',
  aliases: ['tab-trigger', 'tab-item'],
  category: 'navigation',
  status: 'draft',
  tileGlyph: TILE_GLYPHS['tab'],
  summary: 'One trigger in a tab list. Selected, it shows an underline and switches the panel below.',
  description:
    'One trigger in a tab list. Selecting a tab shows its panel in place and hides the others; the page and the address do not change. A selected tab carries a 2px underline in the color of its label, and the label is set in the emphasis weight, so the state never rests on color alone. Every tab keeps the width of its bold label, so selecting a tab never moves the tabs beside it. At hover, an unselected tab shows a neutral bar where the selected underline would be. A tab can carry a leading icon and a count.',

  props: [
    { name: 'label', type: 'string', required: true, description: 'The tab text: a short noun, one or two words. One line; a tab list that runs out of room scrolls first, and a label wraps only when its one tab is still wider than the list.' },
    { name: 'value', type: 'string', required: true, description: 'The key that ties this tab to its panel. The tab list selects by key, never by position.' },
    { name: 'selected', type: 'boolean', default: false, required: false, description: 'Whether this tab is the selected one. Set by the tab list from its value; do not set it on a tab inside a list.' },
    { name: 'leadingIcon', type: 'slot', required: false, description: 'An icon before the label. Decorative when a label is present.' },
    { name: 'count', type: 'number', required: false, description: 'A count after the label, drawn as a count badge and read as part of the tab name, such as "Reviews, 12".' },
    { name: 'size', type: "enum: 'small' | 'medium' | 'large'", values: ['small', 'medium', 'large'], default: 'medium', required: false, description: 'Tab height, padding and label type. Medium clears 44px on comfortable and spacious density.' },
    { name: 'disabled', type: 'boolean', default: false, required: false, description: 'Dims the tab and skips it during arrow-key movement. A click on it selects nothing, with aria-disabled too, which blocks nothing by itself.' },
  ],

  states: ['rest', 'hover', 'pressed', 'focus-visible', 'disabled'],
  variants: {
    selection: ['unselected', 'selected'],
    size: ['medium', 'small', 'large'],
  },
  axisKinds: { selection: 'runtime', size: 'authoring' },

  paintKeys: ['{selection}.{slot}.{state}', '{selection}.{slot}'],
  densitySpacing: ['size.{size}.padding-x', 'size.{size}.gap'],

  tokens: {
    'pad-y': 'space.0',
    // THE BOLD RESERVE (Q226 A): a zero-height, clipping frame holding the label in the selected weight, so the
    // label box is always as wide as the bold label and selecting a tab never moves its neighbors.
    'reserve-height': 'space.0',
    'indicator-height': 'border-width.thick',
    // The bar's other three sides (#5564): the line is its bottom stroke only, at `indicator-height`.
    'indicator-none': 'border-width.none',
    // Drawn INSIDE the edge (owner decision 9 A on #5483), as Accordion's and Nav item's rings are: offset 0, and no stroke
    // compensation. Outside, it covered part of the next tab, and a list that scrolls cut it off (#6036).
    'ring-offset': 'focus.ring.offset-field',

    // The leading icon is 16 / 18 / 20, as Button's is (#4017, owner Q-FG3 A): small → icon.size.2xs, medium → xs,
    // large → sm. A label already carries the control, so the glyph beside it reads better smaller (owner Q337 A, #2725).
    // `lint-rung-names.ts` holds each size in px (`ICON_PX_LADDERS`).
    'size.small.height': 'size.sm.height',
    'size.small.padding-x': 'space.150',
    // 6px, under Button's 8 (#5483): the sides are 12px, tighter than Button's 16.
    'size.small.gap': 'space.075',
    'size.small.icon': 'icon.size.2xs',
    'size.small.type.selected': 'type.label.sm.emphasis',
    'size.small.type.unselected': 'type.label.sm.default',
    'size.medium.height': 'size.md.height',
    'size.medium.padding-x': 'space.200',
    'size.medium.gap': 'space.100',
    'size.medium.icon': 'icon.size.xs',
    'size.medium.type.selected': 'type.label.md.emphasis',
    'size.medium.type.unselected': 'type.label.md.default',
    'size.large.height': 'size.lg.height',
    'size.large.padding-x': 'space.250',
    // 8px, under Button's 12 (#5483): the sides are 20px, tighter than Button's 24, and options share a row.
    'size.large.gap': 'space.100',
    'size.large.icon': 'icon.size.sm',
    'size.large.type.selected': 'type.label.lg.emphasis',
    'size.large.type.unselected': 'type.label.lg.default',

    // UNSELECTED — neutral ink. No wash (Q178.2 B): hover and pressed show the neutral bar instead. No rest
    // key for the bar, on purpose — that is what keeps it off at rest, at focus-visible and at disabled.
    'unselected.border.hover': 'color.border.secondary',
    'unselected.border.pressed': 'color.border.secondary',
    'unselected.label': 'color.interactive.neutral.text.rest',
    'unselected.label.hover': 'color.interactive.neutral.text.hover',
    'unselected.label.pressed': 'color.interactive.neutral.text.pressed',
    'unselected.icon': 'color.interactive.neutral.icon.rest',
    'unselected.icon.hover': 'color.interactive.neutral.icon.hover',
    'unselected.icon.pressed': 'color.interactive.neutral.icon.pressed',

    // SELECTED — the primary ink and a 2px bar in the primary selection mark, which step with interaction. No wash.
    'selected.label': 'color.interactive.primary.text.rest',
    'selected.label.hover': 'color.interactive.primary.text.hover',
    'selected.label.pressed': 'color.interactive.primary.text.pressed',
    'selected.icon': 'color.interactive.primary.icon.rest',
    'selected.icon.hover': 'color.interactive.primary.icon.hover',
    'selected.icon.pressed': 'color.interactive.primary.icon.pressed',
    // The bar paints its `border` slot: `border` is structural, so the disabled branch paints it only where a rest
    // key exists — a disabled selected tab keeps a disabled bar, a disabled unselected one has none.
    'selected.border': 'color.interactive.primary.indicator.rest',
    'selected.border.hover': 'color.interactive.primary.indicator.hover',
    'selected.border.pressed': 'color.interactive.primary.indicator.pressed',

    'disabled.label': 'color.disabled.text',
    'disabled.icon': 'color.disabled.icon',
    'disabled.border': 'color.disabled.border',
  },

  anatomy: {
    root: 'container',
    parts: {
      container: {
        kind: 'box',
        role: 'target',
        children: ['content', 'indicator', 'focusRing'],
        // CENTERED, AND `content` HUGS (#1758): nothing grows down this column. A child grown down a hugging column with a bound
        // minimum froze it in real Figma, at the minimum, with a five-line label cut off (`lint-fill-under-hug.ts`).
        layout: { direction: 'column', align: 'center', justify: 'center', sizing: { x: 'hug', y: 'hug' } },
        minHeight: 'size.{size}.height',
        // THE BAR'S ROW (#2928): the indicator is pinned across the foot (`foot`), out of the flow, so this bottom inset
        // keeps its 2px clear and the label row sits where it did when the bar took a cell.
        padding: { block: 'pad-y', inlineLabel: 'pad-y', blockEnd: 'indicator-height' },
        note: 'The tab body: a column with a minimum height, holding the label row above the underline. It hugs its label and paints nothing itself: no wash at hover or pressed.',
      },
      content: {
        kind: 'box', mirror: 'reverses',
        role: 'presentation',
        children: ['leadingVisual', 'labelBox', 'count'],
        layout: { direction: 'row', align: 'center', justify: 'center', sizing: { x: 'hug', y: 'hug' } },
        padding: { block: 'pad-y', inlineLabel: 'size.{size}.padding-x' },
        gap: 'size.{size}.gap',
        note: 'The label row: the optional leading icon, the label and the optional count, centered in the space above the underline.',
      },
      leadingVisual: {
        kind: 'slot', mirror: 'per-glyph',
        optional: true,
        size: 'size.{size}.icon',
        nesting: { kind: 'swap' },
        note: 'An optional icon before the label.',
      },
      labelBox: {
        kind: 'box',
        role: 'presentation',
        children: ['reserve', 'label'],
        layout: { direction: 'column', align: 'center', justify: 'start', sizing: { x: 'hug', y: 'hug' } },
        note: 'Holds the label at the width of its selected weight: as wide as the widest of the bold reserve and the label, with the label centered.',
      },
      reserve: {
        kind: 'box',
        role: 'presentation',
        children: ['labelReserve'],
        height: 'reserve-height',
        clipsContent: true,
        layout: { direction: 'column', align: 'center', justify: 'start', sizing: { x: 'hug', y: 'fixed' } },
        note: 'A zero-height frame that clips the bold copy of the label: it takes the bold width and shows nothing.',
      },
      labelReserve: {
        kind: 'text',
        type: 'size.{size}.type.selected',
        // Maintainer detail, out of the reader caption (#3610): The label again, in the selected weight, never seen:
        // it holds every tab at its bold width (Q226 A).
        note: 'A hidden copy of the label in the selected weight, which holds each tab at its selected width so the tabs don\'t shift when the selection moves.',
      },
      label: {
        kind: 'text',
        type: 'size.{size}.type.{selection}',
        note: 'The tab text, one line: regular when unselected, in the emphasis weight when selected.',
      },
      count: {
        kind: 'nest',
        nests: 'badge',
        optional: true,
        // `size: 'medium'` since badge gained a size axis (#2983): the count exists at medium only, and the coordinate
        // must name one badge member. `style: 'contained'` since badge gained a style axis (#3199), for the same reason.
        nesting: { kind: 'nest-fixed', variant: { type: 'count', style: 'contained', size: 'medium', emphasis: 'bold', tone: 'neutral' } },
        note: 'An optional count after the label, the shared count badge.',
      },
      indicator: {
        kind: 'box',
        role: 'presentation',
        paintSlots: ['border'],
        height: 'indicator-height',
        strokeEdges: { top: 'indicator-none', right: 'indicator-none', bottom: 'indicator-height', left: 'indicator-none' },
        // PINNED ACROSS THE FOOT, NOT STRETCHED (#2928, the shape Q537 found in Pagination): the host does not let a
        // column hug a child that fills it, so a stretch here turned the tab's width FIXED at the width it had when the
        // stretch was written, and a longer label on an instance kept the old width. Out of the flow and constrained
        // `STRETCH`, the bar follows the tab's width; `lint-fill-under-hug.ts` refuses the old shape in every def.
        foot: true,
        note: 'The 2px bar along the tab\'s bottom edge. It is always there, so the label sits in the same place in both states. A selected tab paints it in its label\'s color; an unselected tab paints it in a neutral border color at hover and pressed only, a lighter preview of where the selected bar would go.',
      },
      focusRing: {
        kind: 'absolute',
        when: 'focus-visible',
        nests: 'focus-ring',
        inset: 'ring-offset',
        drawnInside: true,
        nesting: { kind: 'nest-fixed', variant: { surface: 'default' } },
        note: 'The shared focus ring, drawn inside the whole tab\'s edge while it has keyboard focus, so it never covers the next tab and stays whole when the list scrolls. It can sit on a different tab from the selected one.',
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
          'The tab in code — a <button role="tab"> with aria-selected (true or false, on every tab) and aria-controls naming its panel. The tab list owns roving tabindex: the selected tab is tabindex="0", the rest -1.',
      },
      {
        class: 'visual-treatment',
        disposition: 'unsupported',
        description:
          'The label weight in code — the selected tab sets its label in the emphasis weight, the others in the default weight, and every tab reserves its bold width so selecting never shifts the list: a hidden bold copy of the label (for example ::after { content: attr(data-label); font-weight: <emphasis>; height: 0; visibility: hidden; overflow: hidden }) in a column with the label.',
      },
      {
        class: 'visual-treatment',
        disposition: 'unsupported',
        description:
          'The hover bar — an unselected tab under the pointer or pressed shows a 2px bar in color.border.secondary where the selected bar sits; no background wash. A pointer-only cue: keyboard focus shows the focus ring instead.',
      },
      {
        class: 'motion',
        disposition: 'refused',
        description:
          'The underline slide — in code the selected underline is one element owned by the tab list that moves and resizes to the selected tab, on `motion.duration.normal` with `motion.easing-role.default`. Figma draws it per tab. Under prefers-reduced-motion it snaps.',
      },
      {
        class: 'semantics',
        disposition: 'refused',
        description:
          'The count — read as part of the tab name ("Reviews, 12 items") through visually hidden text, never as a lone number.',
      },
      {
        class: 'right-to-left',
        disposition: 'unsupported',
        description:
          'RTL — logical properties mirror the row: the leading icon moves to the right of the label and the count to its left. A leading icon flips only if it points a direction, such as an arrow; any other icon stays as drawn.',
      },
      {
        class: 'localization',
        disposition: 'unsupported',
        description:
          'text expansion — in a horizontal list the label stays on one line and the list scrolls first, at 320 CSS px and at 200% text alike. A label wraps only when its one tab is still wider than the list, and it never truncates.',
      },
      {
        class: 'responsive-layout',
        disposition: 'carried',
        // DRAFT (#1758): the floor line #5692 wrote for the other fixed-height controls.
        description:
          'The height — in code the size\'s height is a floor (`min-block-size`), never a fixed `height`: a wrapped label, larger text or wider text spacing makes the tab taller, and nothing is clipped (WCAG 1.4.4, 1.4.12). Figma binds the same height as the frame\'s minimum.',
      },
      {
        class: 'hit-target',
        disposition: 'unsupported',
        description:
          'The hit-target expansion — a small tab is 36px tall on comfortable density; reaching 44px there is a code-side hit area larger than the visible box.',
      },
    ],
  },

  figmaProperties: {
    variantAxes: ['selection', 'size'],
    stateAxis: { name: 'state', values: ['rest', 'hover', 'pressed', 'focus-visible', 'disabled'] },
    gridAxis: 'state',
    texts: { label: { part: 'label', default: 'Tab', also: ['labelReserve'] } },
    booleans: {
      leadingIcon: { part: 'leadingVisual', figmaName: 'leading icon', default: false },
      count: { part: 'count', figmaName: 'count', default: false },
    },
    swaps: { leadingIcon: { part: 'leadingVisual', figmaName: '↳ swap leading icon' } },
  },

  accessibility: {
    role: 'tab (a <button role="tab">) inside a role="tablist"; aria-selected on every tab and aria-controls naming its panel',
    wcag: [
      '4.1.2 Name, Role, Value (the tab role and its selected state)',
      '1.4.1 Use of Color (selected is the underline as well as the text color)',
      '1.4.11 Non-text Contrast (targets 3:1 for the underline against the page)',
      '2.4.13 Focus Appearance (the shared focus ring, as intent)',
      '2.5.8 Target Size (Minimum) (24×24 — small is 36px tall, 28px at compact density)',
      '2.5.5 Target Size (Enhanced) (44×44, as intent — medium clears 44px at comfortable and spacious density and misses it at compact; small clears it only at spacious)',
    ],
    keyboard: 'Owned by the tab list: arrow keys move between tabs, Home and End go to the first and last, and Tab moves on into the panel.',
    focus: 'The focus ring is drawn inside the focused tab\'s edge. It marks the focused tab, which can differ from the selected tab when activation is manual.',
    aria: 'aria-selected="true" or "false" on every tab, and aria-controls pointing at its panel. An icon-only tab needs a Tooltip in label mode, which names it. A count is part of the accessible name.',
  },

  content: {
    labelPattern: 'A short noun, one or two words, parallel with the other tabs ("Overview", "Reviews", "Shipping"). Not a verb phrase.',
  },

  // #822 (shape C). The 2-word budget is the label's own "one or two words"; one line, never truncated; the list scrolls first.
  contentModel: {
    label: { kind: 'text', budget: { unit: 'words', target: 2 }, overflow: 'grow' },
    count: { kind: 'number' },
  },

  docs: {
    usage: 'Use inside Tabs only. A tab names one panel of related content; selecting it shows that panel in place.',
    do: ['Keep labels short, parallel nouns', 'Use nouns, not verbs ("Activity", not "View activity")'],
    implementation: ['Let the tab list set selected from its value', 'Set the height as a minimum, so a label that wraps is not cut off'],
    dont: ['Use a tab to go to another page; that is a link in PageNav', 'Set selected on a tab inside a list by hand', 'Wrap a label onto a second line to make room; shorten it, or reconsider how many tabs the list needs'],
    contentGuidelines: 'One or two words, a noun, sentence case.',
  },

  ai: {
    primaryPurpose: 'Show one panel in place when selected, as one trigger inside Tabs.',
    whenToUse: 'Only inside Tabs. Use Tabs, which adds one tab per panel and sets the selected one.',
    avoidWhen: 'Changing the page or the address (a NavItem inside PageNav), or switching a value within the current view (SegmentedControl).',
    commonPartners: ['tabs', 'icon', 'badge'],
    triggerKeywords: ['tab', 'tab trigger', 'tab item'],
    generationPriority: 9,
  },

  composition: {
    composesWith: ['badge', 'focus-ring'],
    alternativeTo: [],
    replacesPatterns: ['a styled button that shows and hides a div with no tab semantics'],
    supersededBy: [],
    planned: [],
  },

  motion: {
    enter: 'None. On selection the underline slides from the previous tab to this one, on motion.preset.move.',
    exit: 'None.',
    reduceMotion: 'Under prefers-reduced-motion the underline snaps to the selected tab, and the incoming panel fades in on motion.preset.crossfade.duration-reduced.',
  },

  notes: {
    contested: [],
    unverified: [],
    evolution: [
      '2026-12 (#5564, owner decision T1): the bar is drawn as a 2px stroke on the bottom side of its box, inside, where it was a filled box. Same roles, same thickness, same place: a border role paints a stroke, never a fill.',
      '2026-11 (#3346): the selected bar binds `interactive.primary.indicator.*`, the selection mark, which matches the label\'s color, so a brand\'s outline-edge setting never reaches it. The hover preview stays on `border.secondary` by decision (Q2 A), and pressed on an unselected tab shows the same bar as hover, with only the label ink stepping (Q3 A); both were held as contested items.',
      '2026-10-10 (Q225 A, Q226 A): the selected label in the emphasis weight and the unselected in the default weight, with every tab held at its bold width by a hidden bold copy of the label, so selecting still never moves the neighbors. Revises Q178.1 A\'s one weight; its goal stands.',
      '2026-10-09 (#2416): owner decisions Q177 (the nested Tab + Tabs shape, line tabs only, its own page), Q178.1 A (primary label plus a 2px primary bar on a 1px border.primary baseline, one weight), Q178.2 B (no hover wash; a 2px neutral bar previews the selected bar), Q179 A (names Tab and Tabs, S/M/L, the count as a nested Badge, automatic activation). The hover bar\'s role, border.secondary, was the build PR\'s technical pick: contracted at 3:1 against the page when picked (#1745), and a decorative ~2:1 rung since #2569 (owner Q259 C), which the bar keeps: a pointer-only preview reads lighter than the selected bar.',
    ],
  },
};
