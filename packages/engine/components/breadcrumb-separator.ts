/**
 * Breadcrumb.Separator — the mark between two steps of a Breadcrumbs trail: a chevron or a slash (#2666).
 *
 * KB brief: `components/breadcrumbs.md`
 *
 * Owner decision Q382 A (2026-10-16, after QA on the first build): a separate part, `_breadcrumb-separator`, with two
 * looks, `type: chevron | slash`. Breadcrumbs gets one `separator` setting that applies to every step, chevron by
 * default. It replaces the fixed `chevron-right` glyph each item drew
 * (call 6 A), keeping that glyph's size (16px, `icon.size.2xs`, at both item sizes).
 *
 * THE COLOR is the primary icon color, `color.icon.primary` (#5519, owner decision A, 2026-12-22, superseding Q382 A's
 * secondary): the same near-black or near-white as the current page's text, in every mode.
 *
 * A `_` BUILDING BLOCK (Q349): used only inside a Breadcrumb.Item, never placed on its own and never a slot's preferred
 * item, so the prefix costs nothing here (#2783 is about slot items).
 *
 * HOW THE SETTING REACHES IT. `follow` passes an axis by its own name, and Q382 names this axis `type` and the
 * Breadcrumbs setting `separator`. So Breadcrumbs and Breadcrumb.Item both carry a `separator` axis, Breadcrumbs passes
 * it to every item, and the item nests this set twice, the chevron at `separator=chevron` and the slash at
 * `separator=slash` (`presentWhen`). No engine change.
 *
 * THE SLASH GLYPH IS NOT REMIX'S. Remix has no plain slash, so `slash` is drawn for this project (`icon-set.ts`,
 * `icons/NOTICE.md`): a 2px stroke on the 24px grid, the chevron's weight. It is a permanent member of the icon set
 * (owner decision, 2026-10-22), so both glyph parts are instances of the Icon component, `icon/chevron-right` and
 * `icon/slash`, never a private drawing. Glyph layers are named `<shape>Glyph` (Q350).
 */
import { ComponentDef } from '../component-schema';
import { TILE_GLYPHS } from '../tile-glyphs';

export const breadcrumbSeparator: ComponentDef = {
  id: '_breadcrumb-separator',
  name: 'Breadcrumb.Separator',
  aliases: ['breadcrumb-divider', 'crumb-separator'],
  category: 'navigation',
  status: 'draft',
  tileGlyph: TILE_GLYPHS['breadcrumb-separator'],
  summary: 'The mark between two breadcrumb steps: a chevron or a slash, in the primary icon color.',
  description:
    'The mark between two steps of a Breadcrumbs trail, after every step but the current page. A chevron that points toward the current page, or a slash. Breadcrumbs chooses one for the whole trail. It is 16px at both breadcrumb sizes, in the primary icon color, and decorative: it is never read aloud or focused. It is left out of the published library, so it cannot be placed from the library.',

  props: [
    { name: 'type', type: "enum: 'chevron' | 'slash'", values: ['chevron', 'slash'], default: 'chevron', required: false, description: 'chevron: a chevron pointing toward the current page. slash: a forward slash. Set by the Breadcrumbs it sits in, for every step at once.' },
  ],

  // `[]` — the mark is decorative; it takes no pointer and no focus.
  states: [],
  variants: {
    type: ['chevron', 'slash'],
  },
  axisKinds: { type: 'authoring' },

  paintKeys: ['{slot}'],

  tokens: {
    // The primary icon role (#5519, owner decision A), a glyph role (#1471), never the text role of the same color (#3346).
    'icon': 'color.icon.primary',
    // 16px at both breadcrumb sizes (call 6 A).
    'glyph-size': 'icon.size.2xs',
  },

  anatomy: {
    root: 'frame',
    parts: {
      frame: {
        kind: 'box',
        // `target` because the schema requires exactly one — NOT an interaction claim (the accordion indicator makes the same).
        role: 'target',
        layout: { direction: 'row', align: 'center', justify: 'center', sizing: { x: 'fixed', y: 'fixed' } },
        size: 'glyph-size',
        children: ['chevronGlyph', 'slashGlyph'],
        note: 'The mark\'s box, one 16px icon square. Exactly one glyph shows in it.',
      },
      chevronGlyph: { kind: 'vector', mirror: 'mirrors', glyph: 'chevron-right', size: 'glyph-size', presentWhen: { type: ['chevron'] }, note: 'A chevron pointing toward the current page.' },
      slashGlyph: { kind: 'vector', mirror: 'never', glyph: 'slash', size: 'glyph-size', presentWhen: { type: ['slash'] }, note: 'A forward slash.' },
    },
    codeOnly: [
      {
        class: 'semantics',
        disposition: 'refused',
        description:
          'The separator in code — CSS ::after on every <li> but the last, with pointer-events: none: never text content, never a list item, never in the accessibility tree. In code it is part of Breadcrumbs, not a component of its own; Figma draws it as this glyph inside each ancestor and overflow item.',
      },
      {
        class: 'visual-treatment',
        disposition: 'unsupported',
        description:
          'The look in code — Breadcrumbs\' `separator` prop, chevron or slash, applied to every step.',
      },
      {
        class: 'right-to-left',
        disposition: 'unsupported',
        description:
          'RTL — the chevron flips to point left, toward the current page. The slash does not mirror.',
      },
    ],
  },

  figmaProperties: {
    variantAxes: ['type'],
    booleans: {},
  },

  accessibility: {
    role: 'none: decorative, drawn by CSS and never in the accessibility tree',
    wcag: [
      '1.3.1 Info and Relationships (the trail\'s order is the list\'s, not the separator\'s)',
    ],
    focus: 'None. The mark takes no focus.',
    aria: 'None. The mark is CSS generated content with empty alternative text (content: "/" / ""), so it is never announced.',
  },

  content: {
    labelPattern: 'The mark carries no text.',
  },

  docs: {
    usage: 'Part of a Breadcrumb.Item. Choose chevron or slash once, on Breadcrumbs; every step shows the same mark.',
    do: [
      'Choose the look once, on Breadcrumbs',
    ],
    dont: [
      'Place a separator on its own, or type one as text between links',
      'Mix chevrons and slashes in one trail',
    ],
    contentGuidelines: 'The separator holds no copy.',
  },

  ai: {
    primaryPurpose: 'Mark the break between two steps of a Breadcrumbs trail with a chevron or a slash.',
    whenToUse: 'Only inside a Breadcrumb.Item. Use the Breadcrumb.Item, which shows the separator in the look its Breadcrumbs sets.',
    avoidWhen: 'Always on its own. Use Breadcrumbs; for a plain icon, use an Icon.',
    commonPartners: ['breadcrumb-item', 'breadcrumbs'],
    triggerKeywords: ['breadcrumb separator', 'breadcrumb slash', 'breadcrumb chevron'],
    generationPriority: 9,
  },

  composition: {
    // Nests nothing: its glyphs are its own vector parts.
    composesWith: [],
    alternativeTo: [],
    replacesPatterns: ['a "/" or ">" typed as text between breadcrumb links'],
    supersededBy: [],
    planned: [],
  },

  motion: {
    enter: 'None.',
    exit: 'None.',
    reduceMotion: 'No motion to reduce.',
  },

  notes: {
    contested: [
      'The aliases are judgment calls.',
    ],
    unverified: [
      'The separator\'s contrast (lowest 15.98:1 on background.primary, 14.05:1 on background.secondary, measured on #5519) is decorative and held to no floor.',
    ],
    evolution: [
      '2026-10-16 (Q382 A): split out of BreadcrumbItem as its own part, with a slash beside the chevron.',
      '2026-10-22 (Q531 A): the slash is drawn for this project and the name stays BreadcrumbSeparator, matching BreadcrumbItem. The owner then made the slash a permanent icon in the set, which the part nests.',
      '2026-12-22 (#4525, owner decision A): shown as `Breadcrumb.Separator`, the dotted form other child components use. The id is unchanged.',
      '2026-12-22 (#5519, owner decision A): both looks take the primary icon color, color.icon.primary, in place of the secondary one. The separator now matches the current page\'s text and is stronger than the links before it. Size and spacing are unchanged.',
    ],
  },
};
