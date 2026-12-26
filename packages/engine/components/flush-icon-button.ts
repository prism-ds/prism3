/**
 * FlushIconButton — a glyph-only action with no padding, no fill and no edge, made to be nested (#2457).
 * KB brief: `components/button.md` (the Button brief's icon-only case, as for IconButton; there is no separate brief).
 *
 * ── THE SHAPE (owner decision Q283.3 A on #2427, 2026-10-14) ────────────────────────────────────────────────
 *
 * "Its own small def: ghost only, no padding, color-only hover, code-side 44×44 hit area." So this is NOT an
 * `inset` axis on IconButton (Q283.3 B would have grown the three icon-button sets): the three IconButton sets
 * stay exactly as they are, and this def is the whole of the flush icon-only control.
 *
 *   · GHOST ONLY — no `appearance` axis. The glyph is the only thing painted. The paint is IconButton.Neutral's
 *     ghost glyph ink (`color.interactive.neutral.icon.*`), the role the quantity-stepper proposal named for its
 *     − and + (#2427, Oct 9 §4). No new token. (Per tone since #5629: see the foot.)
 *   · NO PADDING — the box IS the glyph square, bound to the `icon.size.*` rung, so the glyph's artboard sits on
 *     the content edge. The glyph's own artboard margin stays as drawn (Q283.11 A, "optical flush").
 *   · COLOR-ONLY HOVER — hover and pressed walk the glyph ink (`icon.{hover,pressed}`), and the box paints
 *     NOTHING at any state: no overlay wash, no fill. The flush text button's rule (#2350, Q143 item 2 / Q145 A):
 *     with no padding a wash would hug the glyph.
 *   · CODE-SIDE 44×44 HIT AREA — the box is 20 or 24px, so the target is extended in code by an invisible
 *     overlay, and Figma draws only the glyph square (it has no hit areas). `lint-hit-target.ts` requires the
 *     def to state it, in `codeOnly` and in the shipped `docs.do`, as literals it holds (CODE_SIDE_TARGETS).
 *
 * SIZES (Q283.13 A, "glyphs 20/20/24"): small and medium on `icon.size.sm`, large on `icon.size.md`. Axis order is
 * small, medium, large (the #2509 rule; this is not a field), with medium the code default.
 *
 * NESTING: a host nests it `nest-exposed` with `expose: ['state']`, so the designer can set one side to
 * `disabled` at a limit (Q283.7 note). `apps/plugin/test-roundtrip.ts` builds a fixture host nesting it twice that
 * way, the shape the Counter will take, and reads both exposures back off the shim.
 *
 * REACTIONS: the `state` axis carries rest, hover and pressed, so the built set carries Rest → Hover → Pressed
 * (#2574, Q238 A) with nothing authored here: `apps/plugin/src/reactions.ts` derives scope from the member names.
 *
 * ── THE SECOND SHAPE (owner decision Q287 A on #2457, 2026-10-14) ───────────────────────────────────────────
 *
 * "One component with two shapes": a `shape` axis, `flush | round`, flush first because it is the shape built
 * first and the code default. The Counter's outlined appearance nests `flush`, its ghost appearance `round`
 * (the wireframe's treatment B: a circle with a light edge and a hover fill).
 *
 *   · FLUSH IS UNCHANGED — the same glyph-square box, the same roles, the same paint: nothing at any state. Its
 *     box key is renamed (`size.{size}.side` → `size.{size}.flush`, resolving to the same `icon.size.*` rung) and
 *     it gains `radius.none`, a 0 corner, because the shape axis now keys the corner. Neither changes a pixel.
 *   · ROUND — a circle whose diameter IS the Counter's height at that size, `size.{sm,md,lg}.height` (36 / 44 /
 *     56), so a ghost Counter's row is the circle and needs no height of its own; the medium default lands on
 *     the `md` rung, so no rung-name exception is needed. The glyph inside stays 20 / 20 / 24 (Q283.13 A).
 *   · ROUND'S EDGE IS DECORATIVE — `color.border.secondary`, the decorative rung of the edge ladder (#2569, Q259
 *     C; about 2:1 against the page, no floor). The glyph is the control and carries the 3:1, as it does on the
 *     flush shape; the edge only draws the circle. At disabled it takes `color.disabled.border`.
 *   · ROUND'S HOVER AND PRESSED — the neutral overlay wash, `color.interactive.neutral.overlay.{hover,pressed}`,
 *     IconButton.Neutral's ghost wash, on top of the glyph's ink walk. Rest paints no fill. (Per tone since #5629.)
 *
 * The paint grammar carries `{shape}`, and every box paint key names `round`, so the flush members resolve
 * none of them: `test.ts` holds, per member, that flush paints nothing and round paints exactly its edge plus the
 * wash at hover and pressed, against literals.
 *
 * ── ONE COMPONENT, A `tone` AXIS (owner decision C on #5629, 2026-12-22) ─────────────────────────────────────
 *
 * Neutral (the default) and primary are one component with a `tone` setting, as Link's is (#4981 D3). This replaces
 * the three components of Q295.2 B (2026-10-14: the bare id primary, `-destructive` and `-neutral` siblings), which
 * followed IconButton's family split. The split's reason, variant count (#1223), does not hold here: the two tones
 * are 120 members. Every host nests the neutral tone. Destructive is left out: nothing nested it.
 *
 *   · THE TONE IS THE GHOST INK of the IconButton of that color: the glyph `interactive.<tone>.icon.*` and, on round,
 *     the wash `interactive.<tone>.overlay.{hover,pressed}`. The round edge is the decorative
 *     `color.border.secondary` on both (Q305.1 A). `test.ts` holds each against literals.
 *   · `tone` IS THE LAST AXIS and neutral its first value, so an update gives every member of the old neutral set
 *     `tone=neutral`, its look today, and every host's nested button stays linked.
 *   · A FILE THAT HOLDS THE OLD SETS moves through `COMPONENT_RENAMES`'s `combine` entry (`component-renames.ts`).
 */
import { ComponentDef } from '../component-schema';
import { TILE_GLYPHS } from '../tile-glyphs';
import { INACTIVE_IN_CONTRAST_THEMES, INVERSE_BAND, NOT_ON_BRAND } from '../contrast-rules';

type Tone = 'neutral' | 'primary';

/** One tone's paint: the IconButton ghost's glyph ink, the same on both shapes, and on round its wash and the edge. */
const tonePaint = (tone: Tone): Record<string, string> => ({
  // THE GLYPH INK, walking state (#1427, #2324). On flush this is the whole of the hover and pressed treatment.
  ...Object.fromEntries(['flush', 'round'].flatMap((shape) => [
    [`${tone}.${shape}.icon`, `color.interactive.${tone}.icon.rest`],
    [`${tone}.${shape}.icon.hover`, `color.interactive.${tone}.icon.hover`],
    [`${tone}.${shape}.icon.pressed`, `color.interactive.${tone}.icon.pressed`],
  ])),
  // ROUND ONLY (Q287 A).
  [`${tone}.round.overlay.hover`]: `color.interactive.${tone}.overlay.hover`,
  [`${tone}.round.overlay.pressed`]: `color.interactive.${tone}.overlay.pressed`,
  // The edge is DECORATIVE: the decorative rung of the edge ladder (#2569, Q259 C), not a 3:1 border, because the glyph
  // carries the control. The same at both tones: IconButton's ghost draws no edge to take a color from (Q305.1 A).
  [`${tone}.round.border`]: 'color.border.secondary',
});

export const flushIconButton: ComponentDef = {
  id: 'flush-icon-button',
  name: 'FlushIconButton',
  aliases: ['flush-icon-btn', 'bare-icon-button'],
  category: 'form',
  status: 'draft',
  tileGlyph: TILE_GLYPHS['flush-icon-button'],
  summary: 'Icon-only action inside another component: a bare glyph or a light circle. Needs an accessible name.',
  description:
    'An icon-only button made to sit inside another component, such as the minus and plus of a counter or the close on a card. It has two shapes. Flush has no padding, no fill and no border: the glyph is the whole visible control, so it lines up with the content edge around it, and hover and press change the glyph color only. Round draws a circle around the glyph with a light edge, and hover and press add a soft fill; its diameter matches the height of a counter at the same size. The tone sets the color: neutral, the default, or primary for an action that carries the brand. The flush box is the glyph, 20 or 24px, so in code the hit area extends past it to at least 44×44px. Because there is no visible text, an accessible name is required.',

  inherits: 'icon-button-neutral',

  props: [
    { name: 'icon', type: 'slot', required: true, description: 'The single icon. Rendered aria-hidden: the button owns the name.' },
    { name: 'aria-label', type: 'string', requiredOneOf: 'name', description: 'The accessible name when no Tooltip names the button, a verb naming the action ("Close", "Increase quantity"). There is no visible text, so a name is required at the type level: this or aria-labelledby, never both.' },
    { name: 'aria-labelledby', type: 'string', requiredOneOf: 'name', description: 'The id of a Tooltip in label mode that names the button, so the name is announced once. Set this or aria-label, never both.' },
    { name: 'onClick', type: 'function', required: false, description: 'Action handler, not called while disabled or inactive. isInactive sets aria-disabled, which blocks nothing by itself: cancel the click with event.preventDefault(), so a submit button doesn\'t submit.' },
    { name: 'type', type: "enum: 'button' | 'submit' | 'reset'", values: ['button', 'submit', 'reset'], default: 'button', required: false, description: "Defaults to 'button', as Button does. The platform default is 'submit', so a flush icon button inside a form would submit it." },
    { name: 'shape', type: "enum: 'flush' | 'round'", values: ['flush', 'round'], default: 'flush', required: false, description: 'flush is the bare glyph, with no padding, fill or border, for a glyph that lines up with the content edge. round is a circle around the glyph with a light edge and a soft fill on hover and press, for a counter whose buttons stand on their own.' },
    { name: 'size', type: "enum: 'small' | 'medium' | 'large'", values: ['small', 'medium', 'large'], default: 'medium', required: false, description: 'The glyph size: 20px at small and medium, 24px at large. A flush box is the glyph, with no padding. A round circle is 36, 44 or 56px across at the default density. The hit area in code is at least 44×44px at every size.' },
    { name: 'surface', type: "enum: 'default' | 'inverse'", values: ['default', 'inverse'], default: 'default', required: false, description: `The ground the button sits on, following IconButton. default for a normal page; inverse for ${INVERSE_BAND}; the glyph binds its color.inverse counterpart there, so it keeps contrast. ${NOT_ON_BRAND} Flush has no fill, so the glyph color is all the axis changes. A host that cannot know its ground picks default, and the designer sets inverse on the instance, the same answer the nested focus ring gives.` },
    { name: 'tone', type: "enum: 'neutral' | 'primary'", values: ['neutral', 'primary'], default: 'neutral', required: false, description: 'Neutral takes the neutral icon color, for a close, an overflow menu or a counter\'s minus and plus. Primary takes the brand\'s, for an action that carries the brand, such as the add on a list row.' },
    // Owner decision Q-CC22 A (#3554): a code-only `isInactive`, as IconButton carries, so a host that blocks the
    // button at a limit has a prop for it instead of advice on `disabled`. Pending stays out.
    { name: 'isInactive', type: 'boolean', default: false, required: false, description: 'Focusable disabled for a relevant but blocked action, such as a counter at its minimum. It keeps its place in the tab order and the accessibility tree, and carries aria-disabled rather than the native attribute. Put the reason in visible text near the button and point aria-describedby at it; a tooltip may repeat it.' },
    { name: 'disabled', type: 'boolean', default: false, required: false, description: 'Native disabled, reserved for a button irrelevant to the view; it leaves the tab order.' },
  ],

  states: ['rest', 'hover', 'pressed', 'focus-visible', 'disabled', 'inactive'],
  variants: {
    // Q287 A: flush first, the shape built first and the code default, so Figma's inserted member is flush.
    shape: ['flush', 'round'],
    size: ['medium', 'small', 'large'],
    // Q386 (#2668): appended last, as IconButton's was (#1427), so a file built before it keeps its variant order. The
    // Toast's close is the first inverse host: a flush glyph on the dark card needs the inverse ink.
    surface: ['default', 'inverse'],
    // #5629: appended last, as `surface` was, so a file built before it keeps its variant order.
    tone: ['neutral', 'primary'],
  },
  axisKinds: { shape: 'authoring', size: 'authoring', surface: 'authoring', tone: 'authoring' },

  // Every box paint key names `round`, so a flush member resolves no box paint.
  paintKeys: ['{tone}.{shape}.{slot}.{state}', '{tone}.{shape}.{slot}'],

  // The brand style settings that reach this def, and where (#3698 R5: `ComponentLevers` in `component-schema.ts`).
  // #576 Q6 (owner decision 2026-11-19): "Outline button border" reaches the round shape's edge, as it does IconButton's
  // outline edge. Flush members bind the key and draw no stroke, so they don't move.
  levers: { outlineInteraction: { opaqueFill: true }, buttonBorderWeight: { edge: true } },

  tokens: {
    // THE GLYPH, both shapes. Q283.13 A: 20 / 20 / 24.
    'size.small.icon': 'icon.size.sm',
    'size.medium.icon': 'icon.size.sm',
    'size.large.icon': 'icon.size.md',
    // THE BOX, per shape. A flush box IS the glyph square, the same rung as the glyph, so nothing is left over to
    // pad. A round box is the Counter's height at that size (Q287 A: "sizes fit the Counter's 36/44/56").
    'size.small.flush': 'icon.size.sm',
    'size.medium.flush': 'icon.size.sm',
    'size.large.flush': 'icon.size.md',
    'size.small.round': 'size.sm.height',
    'size.medium.round': 'size.md.height',
    'size.large.round': 'size.lg.height',
    // The corner, per shape: none on the glyph square, full-round on the circle (IconButton's `circular` rung).
    'radius.flush': 'radius.none',
    'radius.round': 'radius.round',
    'border-width': 'border-width.hairline',
    'ring-width': 'focus.ring.width',
    'ring-offset': 'focus.ring.offset',
    // The state change and the press, bound as Button binds them (#5967, #4625): see `button.ts`. Timing only: the
    // press does not shrink here.
    'motion.state': 'motion.preset.state.duration',
    'motion.state-easing': 'motion.preset.state.easing',
    'motion.state-reduced': 'motion.preset.state.duration-reduced',
    'motion.press': 'motion.preset.press.duration',
    'motion.press-easing': 'motion.preset.press.easing',
    'motion.press-reduced': 'motion.preset.press.duration-reduced',
    // THE PAINT, PER TONE (#5629): the glyph ink on both shapes, and the round wash and edge.
    ...tonePaint('neutral'),
    ...tonePaint('primary'),
    'disabled.icon': 'color.disabled.icon',
    // The disabled edge. The cross-cutting `disabled.*` branch applies a structural paint only where the shape has
    // it at rest, so flush (no edge key) still draws no edge at disabled.
    'disabled.border': 'color.disabled.border',
  },

  anatomy: {
    root: 'container',
    parts: {
      container: {
        kind: 'box',
        // The round shape's edge and wash. Every key these slots resolve names `round` (or `disabled.border`, gated on
        // a rest edge), so a flush member's box paints nothing at any state. `test.ts` holds both shapes, per member.
        paintSlots: ['overlay', 'border'],
        role: 'target',
        children: ['icon', 'focusRing'],
        layout: { direction: 'row', align: 'center', justify: 'center', sizing: { x: 'fixed', y: 'fixed' } },
        // One key, both axes, per shape: the glyph's own rung on flush, the Counter's height on round. No padding
        // is bound on either: flush has none, and round centers its glyph in a fixed circle.
        size: 'size.{size}.{shape}',
        radius: 'radius.{shape}',
        strokeWidth: 'border-width',
        note: 'Flush: the glyph square, with no padding, fill or border; in code, an invisible overlay extends the hit area to at least 44×44px around it. Round: a circle with a light edge, the glyph centered in it.',
      },
      icon: {
        kind: 'slot', mirror: 'per-glyph',
        size: 'size.{size}.icon',
        nesting: { kind: 'swap' },
        note: 'The single icon, and the entire visible control. Rendered aria-hidden; the button owns the accessible name.',
      },
      focusRing: {
        kind: 'absolute',
        when: 'focus-visible',
        nests: 'focus-ring',
        inset: 'ring-offset',
        strokeInset: 'ring-width',
        nesting: { kind: 'nest-fixed', variant: { surface: 'default' }, follow: ['surface'] },
        note: 'The shared focus ring, offset from the glyph square or the circle as on IconButton.',
      },
    },
    codeOnly: [
      {
        class: 'hit-target',
        disposition: 'unsupported',
        description:
          'touch-target-expansion — the visible box is the glyph square (20px at small and medium, 24px at large) and carries no padding, so the hit area is at least 44×44px at every size in code: an invisible extension, such as a transparent `::before` inset outward and centered on the glyph, reaches past the glyph into the space around it, while the box stays glyph-sized so the glyph still lines up with the content edge. Figma has no hit areas, so it draws the glyph square only. A host must leave the extension room: two flush icon buttons closer than 44px apart, center to center, overlap their hit areas.',
      },
      {
        class: 'focus-ring',
        disposition: 'lowered',
        description:
          'focus-ring-offset — the ring geometry projects (an absolute sibling nesting the shared `focus-ring`), and its position is frozen at paste, as on IconButton: Figma\'s x and y accept no variable binding, so the build writes the sum of `focus.ring.offset` and `focus.ring.width`.',
      },
      {
        class: 'semantics',
        disposition: 'refused',
        description:
          'aria-label or aria-labelledby — the required accessible name, exactly one of the two, held at the type level in code. Figma cannot hold "required", and a text property named for it would read as a name already given.',
      },
      {
        class: 'composition',
        disposition: 'refused',
        description:
          'Exposed state in a host — a host such as a counter nests this button with its `state` exposed, so the designer can show one side disabled at a limit. In code the host sets isInactive on that button at the limit rather than native disabled.',
      },
      {
        class: 'not-projected',
        disposition: 'refused',
        description:
          'inactive — not projected: as on IconButton, its whole delta from `disabled` is behavioral, so a variant has nothing to encode, and the emitter special-cases `state === \'disabled\'` only, so an `inactive` column would read as a normal enabled control. In code (isInactive) it retains tab order, keeps the control in the a11y tree, carries aria-disabled rather than the native attribute, and surfaces the blockage reason on focus.',
      },
      {
        class: 'right-to-left',
        disposition: 'unsupported',
        description:
          'RTL mirroring — only a directional glyph flips under RTL (a back or forward chevron); close, minus and plus stay as drawn.',
      },
      {
        class: 'focus-ring',
        disposition: 'unsupported',
        description:
          'the round focus ring — on the circle, the ring is round too: its radius is the host radius plus the ring offset, derived in code as on IconButton\'s circular shape, since the shared ring binds no radius of its own.',
      },
    ],
  },

  figmaProperties: {
    variantAxes: ['shape', 'size', 'surface', 'tone'],
    stateAxis: { name: 'state', values: ['rest', 'hover', 'pressed', 'focus-visible', 'disabled'] },
    gridAxis: 'state',
    booleans: {},
    swaps: { icon: { part: 'icon', figmaName: 'swap icon' } },
  },

  accessibility: {
    role: 'button (native `<button>`)',
    wcag: [
      '4.1.2 Name, Role, Value (the required accessible name)',
      '1.4.11 Non-text Contrast (the glyph and the focus ring at 3:1 against the page; the round edge is decorative and is not held to it, since the glyph identifies the control)',
      '2.4.7 Focus Visible (a :focus-visible ring, offset from the glyph square)',
      '2.5.8 Target Size (Minimum) (24×24, as intent — through the code-side hit area, since the flush glyph box alone is 20 or 24px)',
      '2.5.5 Target Size (Enhanced) (44×44, as intent — through the code-side hit area at every size; the flush glyph box alone is 20 or 24px, and the small round circle 36px)',
    ],
    keyboard: 'Native `<button>`: Enter on keydown, Space on keyup. A host may take it out of the tab order (`tabindex="-1"`) where its own keys do the same job, as a counter\'s arrow keys do.',
    focus: 'An offset `:focus-visible` ring around the glyph square, or around the circle on the round shape.',
    aria: 'The accessible name is required, a verb naming the action, from exactly one source: aria-label, or aria-labelledby pointing at a Tooltip in label mode, never both. Inside a host that blocks it at a limit, set isInactive, which carries aria-disabled="true", so it stays in the accessibility tree. Never nest it inside another interactive element, such as an accordion header or a tab: a button inside a button is invalid HTML and breaks assistive technology. Under RTL, only a directional glyph flips.',
  },

  content: {
    labelPattern: 'The accessible name is a verb naming the action ("Close", "Increase quantity"), never the glyph\'s shape ("X", "plus"). A Tooltip in label mode is the name, through `aria-labelledby`, and the button then carries no `aria-label`.',
  },

  docs: {
    usage: 'Use inside another component where the icon is itself the control: the minus and plus of a counter, or the close on a card. Use flush where the glyph must line up with the content edge, such as inside a counter that draws its own box. Use round where the buttons stand on their own beside a value, such as a counter with no box. Keep the neutral tone unless the action carries the brand, such as the add on a list row. For an icon action with its own padded box in a toolbar, use the IconButton of the same color.',
    do: [
      'Always give it an accessible name (a verb)',
      'Space two flush icon buttons at least 44px apart, center to center, so their tap areas don\'t overlap',
      'For a delete or remove action, use the neutral tone with a trash icon and confirm the action, or use IconButton.Destructive, which has a visible box',
    ],
    implementation: [
      'Extend its hit area in code to at least 44×44px at every size, with a transparent `::before` inset outward and centered on the glyph, so the target clears 44px while the box stays glyph-sized',
      INACTIVE_IN_CONTRAST_THEMES,
    ],
    dont: [
      'Nest it inside a control whose whole row is already a button, such as an accordion header or a tab',
      'Add a fill or a wash to the flush shape on hover or press; only the glyph color changes. Use the round shape for a fill',
      'Use it on its own in a toolbar, where the IconButton of the same color gives the action a visible box',
    ],
    contentGuidelines: 'The accessible name is a verb naming the action ("Close", "Increase quantity"), never the glyph\'s shape. A Tooltip in label mode is the name, and the button then carries no `aria-label`.',
  },

  ai: {
    primaryPurpose: 'Trigger an action inside another component, with a bare glyph that sits flush with the content edge or a glyph in a light circle.',
    whenToUse: 'The minus and plus of a counter, a card\'s close, or any icon action inside a component. `shape=flush` where the glyph must line up with the content edge; `shape=round` where the buttons stand on their own beside a value. `tone=neutral` for most; `tone=primary` where the action carries the brand.',
    avoidWhen: 'It stands on its own in a toolbar or a header (use IconButton or IconButton.Neutral, which has a visible box). The action needs the destructive color (use IconButton.Destructive). It would sit inside an element that is already a button, such as an accordion header or a tab. You cannot supply an accessible name.',
    commonPartners: ['icon', 'focus-ring', 'counter', 'number-input', 'dialog', 'toast', 'breadcrumb-item', 'banner', 'popover'],
    triggerKeywords: ['flush icon button', 'bare icon button', 'round icon button in a counter', 'counter plus minus', 'card close icon', 'stepper button', 'primary flush icon button', 'inline add button'],
    generationPriority: 4,
  },

  composition: {
    composesWith: ['focus-ring'],
    alternativeTo: ['icon-button-neutral', 'icon-button'],
    planned: ['card'],
    replacesPatterns: ['an `<svg>` with a click handler and no button', 'an IconButton with its padding overridden to zero'],
  },

  motion: {
    enter: 'none (present on mount)',
    exit: 'none',
    reduceMotion: 'The glyph color change, and the round shape\'s fill, run on the motion.preset.state preset. A press runs its color change on the motion.preset.press preset, and the release runs on motion.preset.state. Under prefers-reduced-motion the color change stays, on motion.preset.press.duration-reduced into the press and motion.preset.state.duration-reduced otherwise.',
  },

  notes: {
    contested: [
      'TWO NESTS EXPOSING `state` ON ONE HOST are built and exposed on the shim (`test-roundtrip.ts`), but untested on a real host, where Figma lists each exposed instance\'s properties under its layer name.',
    ],
    evolution: [
      'Q283.3 A (2026-10-14): its own small def rather than an `inset` axis on IconButton\'s ghost appearance, so the three IconButton sets stay as they are.',
      'Q287 A (2026-10-14): one component with two shapes, `flush` and `round`, rather than a second def. The Counter\'s outlined appearance nests flush and its ghost appearance nests round.',
      'Q295 (2026-10-14): the name `FlushIconButton` / `flush-icon-button` (A); a 44×44 code-side hit area at every size, small included (A); sizes small, medium, large (A); `shape: flush | round` (A); round 36 / 44 / 56 (A); the glyph 20 / 20 / 24 on both shapes (A); the neutral roles as built (A).',
      'Q295.2 B (2026-10-14): primary and destructive beside neutral, on both shapes, as IconButton\'s three components: the bare id is primary, the siblings `-destructive` and `-neutral`, and each takes its IconButton\'s ghost ink and wash.',
      '2026-12-22 (#5629, owner decision C): one component with a `tone` axis, neutral (the default) and primary, replacing the three components of Q295.2 B. Destructive is left out; it can return as a third tone. It stays separate from IconButton (Q283.3 A, Q386 A).',
      'Q296 A (2026-10-14): the 44px spacing between two flush icon buttons is center to center, so their 44×44 hit areas touch without overlapping.',
      'Q305.1 A (2026-10-14): the round edge stays the decorative color.border.secondary (color.disabled.border at disabled) at every color; the glyph carries it.',
    ],
    unverified: [
      'The focus ring clears 3:1 against the page (gated, focus-ring.ts); against a host\'s fill it is not measured.',
      'The round edge, `color.border.secondary`, is about 2:1 against the page by design (decorative, no floor). The glyph ink clears 3:1 against the page at each tone (gated, `test.ts` #2457); on the round shape\'s hover and pressed wash it keeps its contrast through the overlay contract (`interactive.<tone>.overlay.*` against that color\'s text ink), which is gated for text ink, not the icon ink. Under `outlineInteraction: opaque-fill` (#3071) the round hover and pressed fill is the opaque `interactive.<tone>.hover-fill.*` instead, and the icon ink is measured on it as its second pair.',
    ],
  },
};
