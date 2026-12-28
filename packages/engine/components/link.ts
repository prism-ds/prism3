/**
 * Link — text that goes somewhere: another page, a place on the page, a file (#2580).
 *
 * KB brief: `components/link.md`
 *
 * Shape (owner decisions Q289, 2026-10-14; D-A5 A, 2026-10-30; #4981 D3, 2026-12-05): `style` [standalone, inline] ×
 * `weight` [emphasis, default] × `size` [medium, x-small, small, large] × `surface` [default, inverse] × `tone`
 * [interactive, neutral] × four states (rest, hover, pressed, focus-visible) = 256 members.
 *
 *   - Q289.1 A — the standalone link plus an inline look. A link inside a paragraph stays a text range in Figma with
 *     the existing `-link` text styles: Figma cannot place an instance inside a run of text.
 *   - Q289.2 A — `standalone` sets the plain label at rest and its underlined twin at hover, pressed and
 *     focus-visible; `inline` is underlined at every state. No `quiet` for now.
 *   - Q289.3 B, worded by Q297.3 — two weights, `emphasis` (the starting value) and `default` (lighter).
 *   - Q297.1 (revising Q289.3's label tier) — the BODY tier, 14 / 16 / 18px, for both styles, so a Link matches the
 *     body text and the text-range link (`type.body.*.default-link`) in the same paragraph. No 12px link then
 *     (revised by D-A5 A, below). `default` binds `type.body.<rung>.default[-link]`; `emphasis` binds the heaviest
 *     body weight the brand ships, through `weightIntent` (#1602): `strong[-link]` in a default brand,
 *     `emphasis[-link]` in one whose body weights are `[default, emphasis]`. The body tier has no `emphasis` role in a default brand, so a fixed binding would name a
 *     style some brand does not emit (the #1601 miss).
 *   - Q289.4 A — one text line tall in Figma; code expands the hit area to at least 24px.
 *   - Q297.2 — icons are trailing only and standalone only (Carbon's model): no leading icon, and the trailing slot is
 *     absent from every inline member (`presentWhen`). 16px with the 14px and 16px text, 20px with the 18px text, so
 *     the icon fits inside the body line (21 / 24 / 27px at the 1.5 line height).
 *   - Q289.5 A — visited and current are code only (`STATES` has neither). Reversed for current by Q507 (#2872), below.
 *   - Q289.6 A — Button takes `href` and renders `<a>`; no LinkButton def.
 *
 * THE EXTRA-SMALL SIZE (#3179, owner decision D-A5 A). `x-small` sets `type.body.xs.*` (12 / 18px) for dense metadata:
 * an order number's row, a legal line. Not for running body text. The word is Icon's and Spinner's for the rung below
 * `small` (Q3179.1 A). The icon stays `icon.size.2xs` (16px), small and medium's rule: it is the smallest icon rung there
 * is, and it fits inside the 18px line. The 18px line is below SC 2.5.8's 24px, so a standalone x-small link meets it
 * through the code-side hit area (as small's 21px line already does); `lint-hit-target.ts` holds the sizes whose line
 * is under 24px to that `codeOnly` entry by name. It lands after `medium` and before `small` in the axis (medium first,
 * then the ladder, #2752); an Update adds the 48 x-small members and leaves the 144 in place.
 *
 * THE UNDERLINE MOVES WITH THE STATE, THE BOX DOES NOT. The label's type key names `{state}` (the type-only
 * extension in `component-schema.ts`, #2580), so a standalone member at hover binds the `-link` twin of the style it
 * binds at rest. The two differ only in `textDecoration`, so the width is the same and the footprint rule holds.
 *
 * NO CURRENT PAGE (#4981, owner decision D3, 2026-12-05). Link carried a current-page state for navigation rows from
 * #2872 (Q507): a `selection` axis on standalone links and a 2px bar at the foot of the line box. Drawn there it crowded
 * the text (#4980), and the field never asks the body link to do it. Navigation rows are NavItem now, which draws the
 * bar on its own box; the axis, the bar and the `current` prop are gone (`COMPONENT_RENAMES`: the axis dropped, so an
 * update keeps a placed current link as a deprecated member until it is replaced with a Nav item), and the brand's
 * Current page indicator setting reaches NavItem instead.
 *
 * TONE (#4981 D3; the 2026-12-06 confirmation 4). `tone` [interactive, neutral], chosen per instance, interactive by
 * default. Interactive is the link role, `color.text.link.*` and `color.icon.link.*` (an icon role for glyphs, #1471),
 * stepped by state, with `focus-visible` on the `focused` rung; the brand's `linkPalette` setting still picks its color.
 * Neutral is the neutral interactive ink, `color.interactive.neutral.text.*` / `.icon.*` (Menu.Item's and Tab's),
 * stepped by state, with `focus-visible` on rest. The underline rule does not change with the tone: inline is
 * underlined at every state, so a neutral inline link keeps its underline at rest (it cannot reach 3:1 against neutral
 * body text, so the underline is its cue); standalone shows it at hover, pressed and focus. Link's quiet look, for a
 * footer list, is `tone=neutral` with `style=standalone`, not a style of its own. `tone` is the LAST axis, so an
 * update gives every placed member `tone=interactive`, its look today. `surface=inverse` takes the inverse twins through the projector's
 * one inverse rewrite, as Button does. Lowest measured against `background.primary` across brand and mode cells:
 * 4.94:1 at rest (proposal, from the committed emission).
 */
import { ComponentDef } from '../component-schema';
import { TILE_GLYPHS } from '../tile-glyphs';
import { INVERSE_BAND, NOT_ON_BRAND } from '../contrast-rules';

const SIZES = ['x-small', 'small', 'medium', 'large'] as const;
const RUNG: Record<(typeof SIZES)[number], string> = { 'x-small': 'xs', small: 'sm', medium: 'md', large: 'lg' };
const WEIGHTS = ['emphasis', 'default'] as const;
/** The default-brand body role per weight; `weightIntent` repoints `emphasis` per brand. */
const ROLE: Record<(typeof WEIGHTS)[number], string> = { emphasis: 'strong', default: 'default' };
const STYLES = ['standalone', 'inline'] as const;
const STATES = ['rest', 'hover', 'pressed', 'focus-visible'] as const;

/** The label's text style per (size, weight, style, state): the `-link` twin wherever the link is underlined. Inline is
 *  underlined at every state, standalone at every state but rest. The tone does not enter: a neutral inline link keeps
 *  its underline at rest (#4981 D3). */
const typeKeys: Record<string, string> = Object.fromEntries(
  SIZES.flatMap((size) => WEIGHTS.flatMap((weight) => STYLES.flatMap((style) => STATES.map((state) => {
    const underlined = style === 'inline' || state !== 'rest';
    return [`size.${size}.type.${weight}.${style}.${state}`, `type.body.${RUNG[size]}.${ROLE[weight]}${underlined ? '-link' : ''}`];
  })))),
);

export const link: ComponentDef = {
  id: 'link',
  name: 'Link',
  aliases: ['text-link', 'anchor', 'hyperlink'],
  category: 'navigation',
  status: 'draft',
  tileGlyph: TILE_GLYPHS['link'],
  summary: 'Text that goes to another page, a place on the page or a file. Underlined in running text.',
  description:
    'Text that goes to another page, a place on the page, a file or another site. A link is always a real anchor with an href; an action in place is a button, however light it looks. The standalone style sits on its own line, below a form, in a footer or beside a control, and shows its underline at hover, pressed and keyboard focus. The inline style is underlined at every state, for a link that sits in body copy, so it is never told apart by color alone. Both come in two weights: emphasis, the starting value, and default, which is lighter, and two tones: interactive, the link color and the starting value, and neutral, the text color, for a quiet link such as a footer list. A neutral inline link keeps its underline at rest. A row in a navigation is a Nav item, not a link. A link inside a paragraph is a text range with that text\'s own link style rather than this component.',

  props: [
    { name: 'label', type: 'string', required: true, description: 'The link text. It names the destination and makes sense read on its own, without the sentence around it.' },
    { name: 'href', type: 'string', required: true, description: 'The destination: a URL, a fragment such as "#main", or a file. With no href, render plain text rather than a link.' },
    { name: 'style', type: "enum: 'standalone' | 'inline'", values: ['standalone', 'inline'], default: 'standalone', required: false, description: 'Standalone shows its underline at hover, pressed and focus; inline is underlined at every state, for a link in body copy.' },
    { name: 'weight', type: "enum: 'emphasis' | 'default'", values: ['emphasis', 'default'], default: 'emphasis', required: false, description: 'Emphasis is the starting value; choose Default for a lighter weight link.' },
    { name: 'size', type: "enum: 'x-small' | 'small' | 'medium' | 'large'", values: ['x-small', 'small', 'medium', 'large'], default: 'medium', required: false, description: 'The body type size: 12, 14, 16 or 18px. The box is one text line tall; the icon (16px at x-small, small and medium, 20px at large) sits inside it.' },
    { name: 'tone', type: "enum: 'interactive' | 'neutral'", values: ['interactive', 'neutral'], default: 'interactive', required: false, description: 'Interactive takes the link color; neutral takes the text color, for a quiet link such as a footer list. A neutral inline link keeps its underline at rest.' },
    { name: 'surface', type: "enum: 'default' | 'inverse'", values: ['default', 'inverse'], default: 'default', required: false, description: `The ground the link sits on: default for the page, inverse for ${INVERSE_BAND}. ${NOT_ON_BRAND}` },
    { name: 'isExternal', type: 'boolean', default: false, required: false, description: 'Opens in a new tab: adds the trailing external icon, visually hidden "(opens in new tab)" text and rel="noopener noreferrer". Keep it for narrow cases.' },
    { name: 'asChild', type: 'boolean', default: false, required: false, description: 'Merges the link\'s styling and accessibility onto a router\'s link child, so one anchor renders and the component depends on no router.' },
    { name: 'trailingIcon', type: 'slot', required: false, description: 'An icon after the label, such as an arrow or the external icon. Not for inline links.' },
  ],

  states: ['rest', 'hover', 'pressed', 'focus-visible'],
  variants: {
    style: ['standalone', 'inline'],
    weight: ['emphasis', 'default'],
    // Medium first, then the ladder (#2752). x-small (#3179) joins below small; an Update adds its members in place.
    size: ['medium', 'x-small', 'small', 'large'],
    surface: ['default', 'inverse'],
    // `interactive` first: an update gives every placed member an added axis at the set's first value, its look today.
    tone: ['interactive', 'neutral'],
  },
  axisKinds: { style: 'authoring', weight: 'authoring', size: 'authoring', surface: 'authoring', tone: 'authoring' },
  // Emphasis resolves to the heaviest body weight the brand ships, default to its reading weight (Q297.1, #1602).
  weightIntent: { axis: 'weight', group: 'body', intents: { emphasis: 'bold', default: 'regular' } },

  // The ink is keyed by tone (#4981): three segments with the state, two at rest.
  paintKeys: ['{tone}.{slot}.{state}', '{tone}.{slot}'],
  densitySpacing: ['size.{size}.gap'],

  tokens: {
    'ring-width': 'focus.ring.width',
    'ring-offset': 'focus.ring.offset',

    'size.x-small.gap': 'space.050',
    'size.x-small.icon': 'icon.size.2xs',
    'size.small.gap': 'space.050',
    'size.small.icon': 'icon.size.2xs',
    'size.medium.gap': 'space.050',
    'size.medium.icon': 'icon.size.2xs',
    'size.large.gap': 'space.100',
    'size.large.icon': 'icon.size.sm',
    ...typeKeys,

    // INTERACTIVE: the link ink, stepped by state. `focus-visible` takes the `focused` rung.
    'interactive.label': 'color.text.link.rest',
    'interactive.label.hover': 'color.text.link.hover',
    'interactive.label.pressed': 'color.text.link.pressed',
    'interactive.label.focus-visible': 'color.text.link.focused',
    'interactive.icon': 'color.icon.link.rest',
    'interactive.icon.hover': 'color.icon.link.hover',
    'interactive.icon.pressed': 'color.icon.link.pressed',
    'interactive.icon.focus-visible': 'color.icon.link.focused',
    // NEUTRAL (#4981 D3): the neutral interactive ink, stepped by state; `focus-visible` keeps the rest ink.
    'neutral.label': 'color.interactive.neutral.text.rest',
    'neutral.label.hover': 'color.interactive.neutral.text.hover',
    'neutral.label.pressed': 'color.interactive.neutral.text.pressed',
    'neutral.icon': 'color.interactive.neutral.icon.rest',
    'neutral.icon.hover': 'color.interactive.neutral.icon.hover',
    'neutral.icon.pressed': 'color.interactive.neutral.icon.pressed',
  },

  anatomy: {
    root: 'container',
    parts: {
      container: {
        kind: 'box', mirror: 'reverses',
        role: 'target',
        children: ['label', 'trailingVisual', 'focusRing'],
        layout: { direction: 'row', align: 'center', justify: 'start', sizing: { x: 'hug', y: 'hug' } },
        gap: 'size.{size}.gap',
        note: 'The link: a row that hugs its label and any icon, with no padding and no fill.',
      },
      label: {
        kind: 'text',
        type: 'size.{size}.type.{weight}.{style}.{state}',
        note: 'The link text, in the link color or, at the neutral tone, the text color. Standalone: plain at rest, underlined at hover, pressed and focus. Inline: underlined at every state, at either tone.',
      },
      trailingVisual: {
        kind: 'slot', mirror: 'mirrors',
        optional: true,
        presentWhen: { style: ['standalone'] },
        size: 'size.{size}.icon',
        nesting: { kind: 'swap' },
        note: 'An optional icon after the label, in the link color, such as an arrow or the external icon for a link that opens a new tab. Standalone links only; an inline link carries none.',
      },
      focusRing: {
        kind: 'absolute',
        when: 'focus-visible',
        nests: 'focus-ring',
        inset: 'ring-offset',
        strokeInset: 'ring-width',
        nesting: { kind: 'nest-fixed', variant: { surface: 'default' }, follow: ['surface'] },
        note: 'The shared focus ring, around the whole link while it has keyboard focus. It follows the surface, so an inverse link keeps a ring that reads on the inverse band.',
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
          'The anchor — always a real <a href> with the label text inside it; Enter activates and Space scrolls the page. With no href, render plain text: never an <a> without one, href="#", javascript:void(0) or a click handler on a div.',
      },
      {
        class: 'runtime-behavior',
        disposition: 'refused',
        description:
          'Router integration — asChild merges the link\'s classes, ref and handlers onto the router\'s own link child, so one <a href> renders and the design system depends on no router.',
      },
      {
        class: 'runtime-behavior',
        disposition: 'refused',
        description:
          'The external link — isExternal adds target="_blank", rel="noopener noreferrer", the trailing external icon and visually hidden "(opens in new tab)" text.',
      },
      {
        class: 'visual-treatment',
        disposition: 'unsupported',
        description:
          'The visited color — :visited uses color.text.link.visited on the label and color.icon.link.visited on a standalone link\'s trailing icon, for content and docs links, usually omitted in app navigation. Browsers allow only color properties under :visited, fill among them, so the icon takes its color there too. Figma carries no visited member.',
      },
      {
        class: 'visual-treatment',
        disposition: 'unsupported',
        description:
          'The tone in code — tone="neutral" swaps the link color for the neutral interactive ink (color.interactive.neutral.text.* on the label, .icon.* on the trailing icon), stepped at :hover and :active; the underline rule stays the same, so a neutral inline link is underlined at rest. A neutral link takes no visited color.',
      },
      {
        class: 'visual-treatment',
        disposition: 'unsupported',
        description:
          'The underline — text-decoration-skip-ink: auto, text-decoration-thickness: calc(var(--<root>-core-font-underline-thickness) * 1em) and text-underline-offset: calc(var(--<root>-core-font-underline-offset) * 1em), so the line clears descenders. core.font.underline.thickness and .offset are shares of the font size, emitted only when the brand sets them; unset, the var() is invalid at computed-value time and both properties fall back to auto, the same as Figma\'s AUTO. Standalone shows it at :hover, :active and :focus-visible; inline at every state.',
      },
      {
        class: 'hit-target',
        disposition: 'unsupported',
        description:
          'The hit-target expansion — the box is one text line tall; where the line is under 24px (x-small, 18px, and small, 21px, at the 1.5 line height), a code-side hit area (padding with a matching negative margin, or a pseudo-element) reaches 24px on both axes without moving the text around it, so a standalone link meets the 24px target. An inline link in a sentence is exempt.',
      },
      {
        class: 'runtime-behavior',
        disposition: 'refused',
        description:
          'The skip link — "Skip to main content", the first focusable element, href="#main", visually hidden by clipping until it has focus. A pattern built from Link, not a separate component.',
      },
      {
        class: 'motion',
        disposition: 'refused',
        description:
          'The color transition — on motion.duration.fast with motion.easing-role.default, on color and the underline at hover and focus; under prefers-reduced-motion it runs on motion.duration-reduced.fast.',
      },
      {
        class: 'right-to-left',
        disposition: 'unsupported',
        description:
          'RTL — logical properties move the trailing icon to the leading edge, and directional glyphs (the arrow, the external icon) mirror.',
      },
      {
        class: 'localization',
        disposition: 'lowered',
        description:
          'text expansion — links wrap across lines and keep the underline, and the trailing icon stays inline with the last word rather than centered on the wrapped block (Figma shows one line, so it centers there); never white-space: nowrap on a link.',
      },
    ],
  },

  figmaProperties: {
    variantAxes: ['style', 'weight', 'size', 'surface', 'tone'],
    stateAxis: { name: 'state', values: ['rest', 'hover', 'pressed', 'focus-visible'] },
    gridAxis: 'state',
    texts: { label: { part: 'label', default: 'Link text' } },
    booleans: {
      trailingIcon: { part: 'trailingVisual', figmaName: 'trailing icon', default: false },
    },
    swaps: {
      trailingIcon: { part: 'trailingVisual', figmaName: '↳ swap trailing icon' },
    },
  },

  accessibility: {
    role: 'link (a real `<a href>`, with the label text inside the anchor)',
    wcag: [
      '1.4.1 Use of Color (an inline link is underlined at every state, never told apart by color alone)',
      '2.4.4 Link Purpose (the link text names the destination)',
      '4.1.2 Name, Role, Value (the link role from a real anchor)',
      '1.4.3 Contrast (targets 4.5:1 for the link text against the page)',
      '1.4.11 Non-text Contrast (targets 3:1 for an icon against the page)',
      '2.4.7 Focus Visible and 2.4.13 Focus Appearance (the shared focus ring, as intent)',
      '2.5.8 Target Size (Minimum) (targets 24px through a code-side hit area at x-small and small, whose line is shorter; an inline link in a sentence is exempt)',
      '3.2.5 Change on Request (a link that opens a new tab says so)',
      '2.4.1 Bypass Blocks (the skip link)',
    ],
    keyboard: 'Tab moves to the link; Enter follows it. Space does not activate a link: it scrolls the page.',
    focus: 'The shared focus ring at `:focus-visible`, so a mouse click leaves no ring behind.',
    aria: 'Usually none: the anchor and its text carry the role and the name. A link that opens a new tab adds visually hidden "(opens in new tab)" text; the icons are aria-hidden. Where space forces generic text such as "Read more", an aria-label starts with the visible text, then names the destination. It replaces the hidden text, so on a link that opens a new tab, end it with "(opens in new tab)". The hidden text and any aria-label are translated; in right-to-left text the trailing icon moves to the leading edge and directional icons mirror.',
  },

  content: {
    labelPattern: 'Names the destination and makes sense on its own: "Shipping and returns", "Annual report (PDF, 2 MB)". Link the noun phrase, not the whole sentence. Never a bare "click here" or "learn more", and never a raw URL.',
  },

  // #5072 (batch 3; names approved 2026-12-07 on #5078). The text wraps across lines (codeOnly: text expansion). No length is
  // stated, so no budget.
  contentModel: {
    label: { kind: 'text', overflow: 'wrap' },
    href: { kind: 'url' },
  },

  docs: {
    usage: 'Use a link to go somewhere: another page, a place on the page, a file or another site. Use standalone on its own line and inline in body copy. Use the neutral tone for a quiet link, such as a footer list: neutral and standalone. A row in a header, side navigation, drawer or page navigation is a Nav item, not a link. For an action in place, such as submit, open a dialog or toggle, use Button. Keep x-small for dense metadata, such as an order row or a legal line, not running body text. A link inside small print is a text range with that text\'s own link style. A social follow link, such as a footer row of networks, is a link too, not a sign-in or wallet button: a standalone Link around the network\'s one-color mark (ProviderLogo at 24px: the -mono mark on a light page, such as social/github-mono, and the -white mark on a dark one, such as social/github-white) with a 44 by 44 target. On a dark page, where a network has no white mark, show its name as text. The link carries the name in aria-label ("Instagram", plus "opens in new tab" when it does), and the mark is aria-hidden. The link\'s color, hover and focus ring are the theme\'s; the mark keeps the provider\'s drawing.',
    do: [
      'Write link text that names the destination',
      'State the format and size of a file link',
      'Keep opening in a new tab for narrow cases, and say so',
      'Use the inline style for a link in body copy, so it is underlined at rest',
      'Use x-small only for dense metadata, such as an order row or a legal line',
      'Use the neutral tone and the standalone style for a footer list of links',
    ],
    dont: [
      'Use a link for an action that does not change the address; that is a button',
      'Make a disabled link; render plain text instead',
      'Add an icon to an inline link — it interrupts the sentence the link sits in',
      'Set running body text in x-small — it is too small to read at length',
      'Tell a link in running text apart by color alone — a reader who does not see the color difference misses the link',
      'Build a navigation row from a link; use a Nav item, which marks the current page',
    ],
    contentGuidelines: 'Descriptive text that stands alone, sentence case. Front-load the words that name the destination. File links state format and size.',
  },

  ai: {
    primaryPurpose: 'Navigate from text to a URL, a fragment or a file, rendered as a real `<a href>`.',
    whenToUse: 'The interaction changes the address or the place on the page: a page, an in-page anchor, a document, another site. Standalone for a link on its own line (below a form, in a footer, beside a control); inline for a link that sits in body copy.',
    avoidWhen: 'The interaction acts in place without changing the address: submit, open a dialog, toggle, show a password (use Button, or Button.Neutral for a light look). A navigation that needs a button\'s weight, such as "Continue to checkout", is a Button given an `href`, which renders an `<a>`. A row in a navigation that marks the current page is NavItem. Switching panels in place is Tabs.',
    commonPartners: ['icon', 'button', 'text-field', 'breadcrumbs', 'breadcrumb-item', 'banner', 'step-item', 'card-row'],
    triggerKeywords: ['link', 'text link', 'hyperlink', 'anchor', 'inline link', 'standalone link', 'skip link', 'external link', 'neutral link', 'quiet link', 'footer link'],
    generationPriority: 2,
  },

  composition: {
    composesWith: ['focus-ring'],
    alternativeTo: ['button', 'breadcrumbs', 'nav-item'],
    replacesPatterns: ['a click handler on a div or span styled as a link', 'an `<a>` with no `href`, `href="#"` or `javascript:void(0)`', '`a[role=button]` used for navigation'],
    supersededBy: [],
    planned: [],
  },

  motion: {
    enter: 'None. At hover and focus the color changes on motion.duration.fast, and a standalone link shows its underline.',
    exit: 'None.',
    reduceMotion: 'The color and underline change on motion.duration-reduced.fast.',
  },

  notes: {
    contested: [
      'The brief lists an inverse static-color style. Inverse is the `surface` axis, which takes the theme\'s inverse link roles rather than forced white or black.',
      'The brief lists a link-button alias. Q289.6 A: Button takes href and renders <a>, so link-button is not an alias of this component.',
    ],
    unverified: [
      'The contrast floors (4.94:1 lowest at rest on background.primary, 4.56:1 on background.secondary) were measured for the proposal from the committed emission; no gate holds Link\'s ink to them beyond the shared link roles\' own contracts.',
    ],
    evolution: [
      '2026-12-06 (#4981, owner decisions D3 and the 2026-12-06 confirmation 4): the `selection` axis, the current-page bar and the `current` prop retired (navigation rows are NavItem, which draws the bar on its own box; #4980\'s crowding); a `tone` axis, interactive (the default) or neutral, per instance. A neutral inline link keeps its underline at rest. The quiet look is neutral + standalone, which closes Q289.2 A\'s "no quiet for now". 192 → 256 members. The Current page indicator setting moved to NavItem.',
      '2026-11-05 (#3438, Q-TC1 B): a standalone link\'s trailing icon takes the visited icon color at :visited, beside the label\'s visited text color. Code only, as visited is; Figma carries no visited member.',
      '2026-10-30 (#3179, owner decision D-A5 A): an x-small size at 12px, bound to type.body.xs.*, for dense metadata (the reference brand sets an order number and its Track order link at about 12px). 144 → 192 members. Revises Q297.1\'s "no 12px link". The icon stays 16px (icon.size.2xs, the smallest rung, inside the 18px line). The word is x-small, Icon\'s and Spinner\'s (Q3179.1 A). The 18px line meets SC 2.5.8 through the code-side hit area, which lint-hit-target now holds by size.',
      '2026-10-21 (#2872, owner decisions Q507): a current state for navigation rows. The runtime selection axis (unselected | selected, as Tab and Tag) on standalone links only, 96 → 144 members (2 A, 3 A); a 2px bar at the foot of the line box in the link icon color (1 C); hover on the current item changes the color only, with no underline (4). The code prop is current, rendering aria-current="page". Reverses Q289.5 A for current; visited stays code only.',
      '2026-10-14 (#2580, owner decisions Q289): a standalone Link plus an inline look (1 A); style standalone | inline, standalone underlined at hover, pressed and focus, inline always (2 A); two weights, emphasis first and the default (3 B); one line tall with a code-side 24px hit area (4 A); visited and current code only (5 A); Button takes href, no LinkButton (6 A); Link / link, navigation, aliases text-link, anchor, hyperlink (7 A); the wording "Link text", "(opens in new tab)" and the summary (8 A).',
      '2026-10-14 (#2580, owner decisions Q297): the body type tier for both styles, 14 / 16 / 18px, with no 12px link (1); a trailing icon only, on standalone links only, 16px with 14px and 16px text and 20px with 18px text (2); the weight wording, with the values kept as emphasis | default (3).',
    ],
  },
};
