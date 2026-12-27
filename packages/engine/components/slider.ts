/**
 * Slider and Slider.Thumb (#2669).
 *
 * KB brief: `components/slider.md`
 *
 * Owner decision (2026-10-16, on #2669): the proposal approved with every numbered call at its recommendation (A):
 *   1 A  One `Slider`; range comes from a two-value `value` (`[40, 120]`), the price-filter case. No RangeSlider.
 *   2 A  `type` [single, range] × five states. (Q550 e adds the size axis: 30 members.)
 *   3 A  One size. (Superseded by Q550 e.)
 *   4 A  The value readout is header text, always visible. No bubble (it would need a Tooltip).
 *   5 A  A 2px rail and a 4px primary fill. (Superseded by Q550 a.)
 *   6 A  A 24px filled disc with a 2px page-colored ring; 44×44 hit area in code. (Ring removed by Q550 b.)
 *   7 A  Paired inputs behind an `inputs` boolean, off by default, nesting TextField.
 *   8 A  Thumbs stop at each other, by pointer and keyboard.
 *   9 A  `Slider` / `slider`, category `form`, aliases `range-slider`, `range-input`, `range`; its own page.
 *  10 A  The wording as listed ("Label", "Minimum", "Maximum", "Minimum {label}", "Maximum {label}", the summary).
 *
 * Owner decision Q550 (2026-10-22, A on Q536 a–f, on the Q536 wireframe):
 *   a  One track thickness, in `color.field.border.rest` (`color.track.fill` since #5196); the selected part and the thumb in neutral ink
 *      (`color.interactive.neutral.border.*`). With one thickness, color alone tells the selected part apart, and
 *      ink clears 3:1 against the track where the primary fill does not.
 *   b  No gap: the thumb sits on the track, with no page-colored ring.
 *   c  A 0px gap under the header; the 44px control row stays.
 *   d  Milestones off by default; one opt-in, labeled milestones, which replace the end labels. No tick marks.
 *   e  A `size` axis, small / medium / large: thumb 18 / 24 / 30px (`control.size.{sm,md,lg}.thumb`; 22 / 28 / 36 since
 *      #5185 moved the switch's thumb, which the slider shares; 20 / 28 / 36 since #5471), track 2 / 4 /
 *      6px (`border-width.thick`, `heavy`, `x-heavy`, the last new for this). Medium first.
 *   f  A halo around the thumb, 4px at hover and 8px pressed (since #5185, owner Option A 2026-12-09, the disc's own
 *      ink as a see-through wash, `color.interactive.neutral.indicator.halo.*`); focus-visible is the shared
 *      2px ring at a 2px offset, with no halo; disabled dims the thumb and the selected part together.
 *
 * Owner decision on #5196 (2026-12-19, family A from the track tokens report; Q1 A, Q2 B, Q3 A, Q4):
 *   The rail binds its own role, `color.track.fill`, in a new `track` group built like `field`. It was
 *   `color.field.border.rest`, a border token in a fill slot, gated on `background.secondary` only, so it fell under 3:1
 *   on `background.tertiary` in every light and dark mode. The track clears 3:1 against every `background.*` step and
 *   under the thumb and bar's ink (`color.interactive.neutral.indicator.rest`) at rest. HOVER AND PRESSED ARE MOMENTARY
 *   (Q3 A, the 12-18 switch ruling extended to the slider): the thumb's hover and pressed inks carry no 3:1 floor on the
 *   track, and no gate holds them there. The Switch and Progress keep their own bindings.
 *
 * Owner rules this build follows (#2706, 2026-10-15/16): Rest carries While hovering and While pressing, Hover
 * carries While pressing (Q344, the plugin's reaction map, nothing to author here); a border never binds an icon or
 * text role, and a disabled border binds `color.disabled.border` (Q346); the Figma first member is the code default
 * (Q347: `type=single, size=medium, state=rest`); property names are lowercase (Q345); a part used only inside its
 * parent takes the `_` prefix (Q349), which is why the thumb is `_slider-thumb`.
 *
 * ── WHY THE THUMB IS ITS OWN COMPONENT ───────────────────────────────────────────────────────────────────
 * A range member shows its state on the maximum thumb while the minimum thumb stays at rest (call 2). `paintOf` is
 * part-blind, so two boxes in one def that take the same slot paint the same variable at a coordinate: the two thumbs
 * could not differ. Nesting one Thumb component twice, each `nest-fixed` at rest and moved by `variantWhen`, lets the
 * maximum thumb follow every host state and the minimum one follow only `disabled`. The focus ring and the halo sit
 * inside the Thumb, so they land on the thumb and never on the track. Both thumbs follow the Slider's size.
 *
 * ── THE TRACK IS FLOW, NOT OFFSETS ───────────────────────────────────────────────────────────────────────
 * Figma auto layout has no per-child main-axis offset, and `positionWhen` is three positions only. So the track is
 * a flow of growing segments around fixed thumbs: single is [bar, thumb, spaceEnd], range is [spaceStart, thumbMin,
 * bar, thumb, spaceEnd]. The growing segments share the track equally, so a single thumb sits at the middle and the
 * two range thumbs near a third and two thirds. The bar is square-ended, so it meets the ink disc with no visible
 * gap. Code draws one rail and positions the fill and thumbs by value; see `codeOnly`.
 *
 * ── THE HALO STAYS OUT OF THE FLOW ───────────────────────────────────────────────────────────────────────
 * The thumb's frame is exactly the disc's size, so the track segments never move with state. The halo boxes around
 * the disc are larger than the frame and overflow it on every side (centered, unclipped), as a box-shadow does.
 *
 * ── PAINT ────────────────────────────────────────────────────────────────────────────────────────────────
 * Slider: the track takes `fill` (`color.track.fill`, the control track, #5196), the selected bar takes `indicator`
 * (`color.interactive.neutral.indicator.rest`, a mark like the disc it meets, #3398), the value readout takes `label` (`color.text.primary`) and the
 * milestones take `body` (`color.text.secondary`). None moves with hover or press: the state is on the thumb.
 * Thumb: the disc's `indicator` steps rest / hover / pressed on the neutral selection mark
 * (`color.interactive.neutral.indicator.*`, #3346), the bar's ink at rest; the inner halo is a 4px `border`
 * stroke at hover only, in `color.interactive.neutral.indicator.halo.hover` (the disc's ink at 10%), and the outer
 * halo a `fill` at pressed only, in `color.interactive.neutral.indicator.halo.pressed` (the disc's ink at 20%), across
 * both bands (#5185, owner Option A 2026-12-09). Both are emitted for every brand and every outline method, so the
 * halo never depends on an `overlay.*` wash a brand can turn off. Focus-visible shows the shared ring and no halo.
 * Disabled: the track `color.disabled.fill`; the bar and the disc together `color.disabled.on-fill` (#5564 D4); text
 * `color.disabled.text`; no halo.
 */
import { ComponentDef } from '../component-schema';
import { TILE_GLYPHS } from '../tile-glyphs';
import { BAR_IN_CONTRAST_THEMES, LONG_WORDS_BREAK } from '../shared-rules';

export const sliderThumb: ComponentDef = {
  id: '_slider-thumb',
  name: 'Slider.Thumb',
  aliases: ['slider-handle', 'slider-knob'],
  category: 'form',
  status: 'draft',
  tileGlyph: TILE_GLYPHS['slider'],
  summary: 'The thumb a slider moves: a solid disc in the text color, on the track. Used only inside a slider.',
  description:
    'The handle a Slider moves along its track: a solid disc in the neutral text color that sits on the track with no gap. A light halo grows around it at hover and wider while pressed, and it shows the focus ring while it has keyboard focus. It comes in the Slider\'s three sizes. It lives inside a Slider, which places one thumb for a single value and two for a range, and is never placed on its own. It is left out of the published library, so it cannot be placed from the library.',

  props: [
    { name: 'aria-label', type: 'string', required: false, description: 'The thumb\'s accessible name. Set by the Slider: the label for a single value, "Minimum {label}" and "Maximum {label}" for a range, with ", required" added when the slider is required.' },
    { name: 'size', type: "enum: 'small' | 'medium' | 'large'", values: ['small', 'medium', 'large'], default: 'medium', required: false, description: 'The disc\'s diameter: 20, 28 or 36px at the default density, from control.size.*.thumb. Set by the Slider.' },
    { name: 'disabled', type: 'boolean', default: false, required: false, description: 'The disabled look. Set by the Slider when the whole control is disabled.' },
  ],

  states: ['rest', 'hover', 'pressed', 'focus-visible', 'disabled'],
  // Medium first (Q347): the code default is the first member.
  variants: { size: ['medium', 'small', 'large'] },
  axisKinds: { size: 'authoring' },

  paintKeys: ['{slot}.{state}', '{slot}'],

  tokens: {
    // The disc: `control.size.{sm,md,lg}.thumb` (20 / 28 / 36px at the default density, the switch's thumb: 22 / 28 / 36 from #5185 until #5471 moved the 24px track's inset to 2), round.
    'size.small.thumb': 'control.size.sm.thumb',
    'size.medium.thumb': 'control.size.md.thumb',
    'size.large.thumb': 'control.size.lg.thumb',
    'radius': 'radius.round',
    // THE HALO (Q550 f): two 4px bands around the disc. The inner band is a 4px stroke, drawn at hover; the outer
    // band is a fill padded 4px around it, drawn only pressed and showing through the inner band, so the halo is 4px
    // at hover and 8px pressed.
    'halo-step': 'space.050',
    'halo-width': 'border-width.heavy',
    // THE HALO'S COLOR (#5185, owner Option A, 2026-12-09): the disc's own ink as a see-through wash, 10% at hover (the
    // inner band, a stroke) and 20% pressed (one fill across both bands, no stroke). Its own role pair, emitted for
    // every brand and outline method; never an `overlay.*`, which `none` drops. No `focus-visible` or `disabled` entry:
    // the focus ring stands alone and a disabled thumb draws no halo. It replaces the `border.primary` hover ring and
    // the `interactive.neutral.overlay.pressed` wash.
    'border.hover': 'color.interactive.neutral.indicator.halo.hover',
    'fill.pressed': 'color.interactive.neutral.indicator.halo.pressed',
    // THE DISC (Q550 a): the neutral selection mark (#3346), stepping at hover and press. It matches the label's
    // color, so a brand that quiets its outline edges never reaches the disc.
    'indicator': 'color.interactive.neutral.indicator.rest',
    'indicator.hover': 'color.interactive.neutral.indicator.hover',
    'indicator.pressed': 'color.interactive.neutral.indicator.pressed',
    // Disabled (contrast-exempt): the disc dims with the Slider's selected bar, in the ink for a mark on the disabled
    // track, as the Switch's disabled thumb does (owner, #5564 D4); no halo.
    'disabled.indicator': 'color.disabled.on-fill',
    'ring-width': 'focus.ring.width',
    'ring-offset': 'focus.ring.offset',
  },

  anatomy: {
    root: 'frame',
    parts: {
      frame: {
        kind: 'box',
        role: 'target',
        size: 'size.{size}.thumb',
        radius: 'radius',
        layout: { direction: 'row', align: 'center', justify: 'center', sizing: { x: 'fixed', y: 'fixed' } },
        children: ['pressHalo', 'focusRing'],
        note: 'The thumb, exactly the disc\'s size, so the track never moves with state. The halo overflows it.',
      },
      pressHalo: {
        kind: 'box',
        role: 'presentation',
        paintSlots: ['fill'],
        radius: 'radius',
        padding: { block: 'halo-step', inlineLabel: 'halo-step' },
        layout: { direction: 'row', align: 'center', justify: 'center', sizing: { x: 'hug', y: 'hug' } },
        children: ['hoverHalo'],
        note: 'The outer 4px of the halo, painted only while pressed. Centered on the frame and larger than it, so it overflows on every side.',
      },
      hoverHalo: {
        kind: 'box',
        role: 'presentation',
        paintSlots: ['border'],
        strokeWidth: 'halo-width',
        radius: 'radius',
        padding: { block: 'halo-step', inlineLabel: 'halo-step' },
        layout: { direction: 'row', align: 'center', justify: 'center', sizing: { x: 'hug', y: 'hug' } },
        children: ['disc'],
        note: 'The inner 4px of the halo: a stroke inside its own edge, at hover. While pressed it paints nothing, and the fill behind it shows through.',
      },
      disc: {
        kind: 'box',
        role: 'presentation',
        paintSlots: ['indicator'],
        size: 'size.{size}.thumb',
        radius: 'radius',
        layout: { direction: 'row', align: 'center', justify: 'center', sizing: { x: 'fixed', y: 'fixed' } },
        note: 'The disc in the neutral text color. It steps darker or lighter at hover and press.',
      },
      focusRing: {
        kind: 'absolute',
        when: 'focus-visible',
        nests: 'focus-ring',
        inset: 'ring-offset',
        strokeInset: 'ring-width',
        nesting: { kind: 'nest-fixed', variant: { surface: 'default' } },
        note: 'The shared focus ring, 2px at a 2px offset around the disc while it has keyboard focus. On the thumb, never the track.',
      },
    },
    codeOnly: [
      {
        class: 'semantics',
        disposition: 'refused',
        description:
          'The thumb in code — a visually hidden native <input type="range"> under the drawn disc supplies focus, the keyboard, form submission and role="slider". The disc is aria-hidden drawing.',
      },
      {
        class: 'hit-target',
        disposition: 'unsupported',
        description:
          'touch-target-expansion — the visible disc is 20, 28 or 36px; its hit area is at least 44×44px at every size and density in code, never under 24×24px: a transparent ::before inset outward and centered on the thumb. The small 20px disc relies on it most.',
      },
      {
        class: 'visual-treatment',
        disposition: 'unsupported',
        description:
          'The halo — a box-shadow on the disc in its own ink as a see-through wash: 0 0 0 4px at hover in color.interactive.neutral.indicator.halo.hover (10%) and 0 0 0 8px while pressed in color.interactive.neutral.indicator.halo.pressed (20%). It is hidden while the thumb is :focus-visible, so the shared focus ring stands alone, and a disabled thumb draws none. It does not move the thumb or change its hit area. Under forced-colors the halo is dropped.',
      },
      {
        class: 'keyboard-and-focus',
        disposition: 'refused',
        description:
          'Pointer capture — on pointerdown call setPointerCapture(pointerId) on the thumb so a drag survives the pointer leaving the track; release on pointerup and pointercancel.',
      },
      {
        class: 'motion',
        disposition: 'refused',
        description:
          'Motion — while dragging, the thumb follows the pointer 1:1 with transition: none (a data-dragging attribute), so it never lags the cursor. The halo grows on motion.duration.fast; under reduced motion it changes at once.',
      },
      {
        class: 'forced-colors',
        disposition: 'unsupported',
        description:
          'forced-colors — the halo is dropped and the disc keeps a system-color fill, so the thumb still shows; on hover and press the disc goes to Highlight. The focus ring is an outline.',
      },
    ],
  },

  figmaProperties: {
    variantAxes: ['size'],
    stateAxis: { name: 'state', values: ['rest', 'hover', 'pressed', 'focus-visible', 'disabled'] },
    booleans: {},
  },

  accessibility: {
    role: 'slider, from a visually hidden native <input type="range">; the Slider wires its name, value and range',
    wcag: [
      '1.4.11 Non-text Contrast (the disc targets 3:1 against the page in every state, and against the track at rest)',
      '2.4.7 Focus Visible / 2.4.13 Focus Appearance (the shared focus ring, as intent)',
      '2.5.8 Target Size (Minimum) (24×24 — met at every size through a code-side hit area beyond the visible disc)',
      '2.5.5 Target Size (Enhanced) (44×44, as intent — a 44×44px hit area in code at every size, beyond the visible disc)',
    ],
    keyboard: 'Set by the Slider: arrow keys move one step, Page Up and Page Down one large step, Home and End to the ends of the thumb\'s range.',
    focus: 'A focus ring around the thumb on :focus-visible, never around the track.',
    aria: 'aria-valuenow, aria-valuemin and aria-valuemax from the native input; aria-valuetext whenever the value is not a bare number. Set by the Slider.',
  },

  content: {
    labelPattern: 'None of its own. The Slider names each thumb: its label for a single value, "Minimum {label}" and "Maximum {label}" for a range.',
  },

  docs: {
    usage: 'Part of a Slider. The Slider places one thumb for a single value and two for a range, and sets each thumb\'s name, value, size and state.',
    do: [
    ],
    implementation: [
      'Extend its hit area in code to at least 44×44px at every size, with a transparent ::before inset outward',
      'Let the Slider name each thumb, so a range announces "Minimum" and "Maximum", not "slider, slider"',
      'Capture the pointer when a drag starts (`setPointerCapture`), so the thumb keeps following when the pointer leaves the track',
    ],
    dont: ['Place a thumb outside a Slider — the Slider gives it its name, value and size', 'Put the focus ring on the track instead of the thumb — the thumb is what the arrow keys move'],
    contentGuidelines: 'No copy of its own.',
  },

  ai: {
    primaryPurpose: 'Give a Slider the handle the user moves.',
    whenToUse: 'Only inside a Slider. Use the Slider, which adds one thumb for a single value and two for a range, and sets their size and state.',
    avoidWhen: 'Anywhere outside a Slider. A switch handle is Switch.Control; a value chosen by dragging is a Slider.',
    commonPartners: ['slider', 'focus-ring'],
    triggerKeywords: ['slider thumb', 'slider handle', 'slider knob'],
    generationPriority: 9,
  },

  composition: {
    composesWith: ['focus-ring'],
    alternativeTo: [],
    replacesPatterns: ['the browser\'s own range thumb, restyled per engine'],
    supersededBy: [],
  },

  motion: {
    enter: 'None.',
    exit: 'None.',
    reduceMotion: 'While dragging the thumb follows the pointer with no transition. After a track click or a key step it slides on the fast duration, and the halo grows on the same duration; under reduced motion both change at once.',
  },

  notes: {
    contested: [],
    unverified: [
      'The halo overflows the thumb\'s frame in Figma: two boxes larger than the frame, centered on it and unclipped, so the track segments do not move with state. Code draws it as a box-shadow. The halo is pointer feedback and carries no contrast floor (1.4.11 asks it of the disc, not the halo).',
    ],
    evolution: [
      '2026-10-16 (#2669): built with the Slider to the approved proposal (all calls A). A nested component, not a part of the Slider, so the minimum thumb of a range can stay at rest while the maximum thumb shows the state (Q349 `_` prefix).',
      '2026-10-22 (#2669, owner Q550): an ink disc on the track with no ring, a size axis (18 / 24 / 30px), and a halo in color.border.primary, 4px at hover and 8px pressed. 15 members.',
      '2026-11 (#3346): the disc follows `interactive.neutral.indicator.*`, the selection mark, which matches the label\'s color, so a brand\'s outline-edge setting never reaches it. It bound `interactive.neutral.border.*`.',
      '2026-12-08 (#5185, owner; pressed decided 2026-12-09): the pressed halo is one fill with no stroke, in the neutral see-through wash color.interactive.neutral.overlay.pressed. The first build filled it with the opaque color.border.primary, which drew the same solid ring as before. The hover halo keeps its 4px color.border.primary stroke. The disc follows the switch\'s thumb, so it is 22 / 28 / 36px since the switch inset moved (1 / 2px); the owner accepted the shared size on 2026-12-09.',
      '2026-12-09 (#5185, owner Option A, after field research across Material, MUI, Spectrum, Atlassian, Fluent, Carbon, Polaris, Radix, shadcn and Ant): the halo draws in the disc\'s own ink as a see-through wash, 4px at 10% at hover and 8px at 20% pressed, in its own role pair, color.interactive.neutral.indicator.halo.{hover,pressed}, emitted for every brand and every outline method. It replaces the color.border.primary hover ring and the color.interactive.neutral.overlay.pressed wash, which a brand on outline interaction none never emitted, so its pressed thumb lost the halo. The halo is hidden under focus-visible, where the shared ring stands alone, which removes the hover and focus overlap and its 1.9 to 2.1:1 high-contrast reading. The disc was always visible on its own, so the halo is feedback only and has no WCAG floor.',
    ],
  },
};

// Each thumb nests the Thumb at rest and follows the Slider's size; `variantWhen` moves it with the host. The maximum
// thumb follows every state; the minimum thumb of a range follows only `disabled`, so the state shows on one thumb
// (call 2 A).
const thumbNest = (states: readonly string[]) => ({
  kind: 'nest' as const,
  nests: '_slider-thumb',
  nesting: {
    kind: 'nest-fixed' as const,
    variant: { size: 'medium', state: 'rest' },
    follow: ['size'],
    variantWhen: { state: Object.fromEntries(states.map((s) => [s, { state: s }])) },
  },
});

// A segment of the track: it grows along the rail, so the segments share it equally. One thickness (Q550 a): every
// segment is the track's own height. Structure only, unless a part gives it a paint slot (the selected bar).
const segment = () => ({
  kind: 'box' as const,
  role: 'presentation' as const,
  height: 'size.{size}.thickness',
  layout: { direction: 'row' as const, align: 'center' as const, justify: 'start' as const, sizing: { x: 'hug' as const, y: 'fixed' as const } },
  grow: true,
});

// A nested TextField in the inputs row, filled with a value (call 7 A), at the Slider's size (#5483). It grows, so two
// share the row equally.
// A range's two say which end each is, on the label inside the field (#2781; the words are call 10 A).
const inputNest = (value: string, label?: string) => ({
  kind: 'nest' as const,
  nests: 'text-field',
  nesting: { kind: 'nest-fixed' as const, variant: { size: 'medium', status: 'default', state: 'filled' }, follow: ['size'], variantWhen: { state: { disabled: { state: 'disabled' } } } },
  overrides: { texts: { value, ...(label ? { 'label/label': label } : {}) } },
  grow: true,
});

export const slider: ComponentDef = {
  id: 'slider',
  name: 'Slider',
  aliases: ['range-slider', 'range-input', 'range'],
  category: 'form',
  status: 'draft',
  tileGlyph: TILE_GLYPHS['slider'],
  summary: 'Choose a value, or a range, by moving a thumb along a track. Works with arrow keys too.',
  description:
    'A slider picks an approximate value, or a range between two values, by moving a thumb along a track: a price filter, a text size, a volume. It suits a value where the position within the range matters more than the exact number. One thumb sets a single value; two thumbs set a minimum and a maximum. The current value shows as text above the track. For an exact number, turn on the paired inputs, or use NumberInput.',

  props: [
    { name: 'label', type: 'string | node', required: true, description: 'Names the dimension being set, such as "Price" or "Volume". Required, even when hidden: it is the accessible name of a single thumb. Shown above the track when hideLabel is false.' },
    // Q-CC7 A (#3554): the hidden label is one code prop across Search, Counter and Slider. Figma's `header` axis stands
    // for it with `showValue` (#5441), so code can hide what Figma can.
    { name: 'hideLabel', type: 'boolean', default: true, required: false, description: 'Hides the label visually and keeps it in the accessibility tree, so the slider keeps its name. On by default: what sits around a slider usually names it. Set it to false to show the label above the track. Never display: none.' },
    { name: 'value', type: 'number | [number, number]', required: false, description: 'The value. A number sets one thumb; a pair of numbers, such as [40, 120], sets a range with two thumbs. Controlled; pair it with onChange.' },
    { name: 'defaultValue', type: 'number | [number, number]', required: false, description: 'The starting value when the slider manages its own state. A pair starts a range.' },
    { name: 'onChange', type: 'function', required: false, description: 'Called on every change while dragging or stepping, for a live preview.' },
    { name: 'onChangeEnd', type: 'function', required: false, description: 'Called once when the pointer is released or a key step ends. Bind costly work here, such as a network filter, so a drag does not call it for every pixel.' },
    { name: 'min', type: 'number', default: 0, required: false, description: 'The lowest value.' },
    { name: 'max', type: 'number', default: 100, required: false, description: 'The highest value.' },
    { name: 'step', type: 'number', default: 1, required: false, description: 'The amount one arrow key or one snap moves. Before onChange, every value is rounded to the nearest step counted from min, and never goes past the last step at or below max.' },
    { name: 'largeStep', type: 'number', required: false, description: 'The amount Page Up and Page Down move. Ten steps when not set.' },
    { name: 'minStepsBetweenThumbs', type: 'number', default: 0, required: false, description: 'For a range, how many steps the two thumbs must stay apart. A thumb stops there and never crosses the other. When both share a value, a click below it moves the minimum and a click above it moves the maximum; a press on the stack waits for the first movement and takes the thumb that can go that way.' },
    { name: 'formatOptions', type: 'Intl.NumberFormatOptions', required: false, description: 'How the value reads: a currency, a percent, a unit. Drives the visible value text and each thumb\'s aria-valuetext from one formatter, so what is seen and what is heard match.' },
    { name: 'thumbLabels', type: '[string, string]', required: false, description: 'For a range, the two thumb names, "Minimum {label}" and "Maximum {label}" when not set, with ", required" added when the slider is required.' },
    { name: 'type', type: "enum: 'single' | 'range'", values: ['single', 'range'], default: 'single', required: false, description: 'Read from value: a number is single, a pair is range. Not set on its own; listed so the two looks have a name.' },
    { name: 'size', type: "enum: 'small' | 'medium' | 'large'", values: ['small', 'medium', 'large'], default: 'medium', required: false, description: 'The thumb and the track: a 20px thumb on a 2px track, 28 on 4, or 36 on 6. The label, the value text and the number inputs follow it. The 44px hit area stays the same at every size.' },
    { name: 'showValue', type: 'boolean', default: true, required: false, description: 'Shows the value text above the track. Turn it off only when the paired inputs show the value instead.' },
    { name: 'showMilestones', type: 'boolean', default: false, required: false, description: 'Shows labeled milestones under the track: the minimum and the maximum at its ends, and any values in milestones between them, each under its own position.' },
    { name: 'milestones', type: 'Array<number | { value: number; label: string }>', required: false, description: 'The values labeled under the track when showMilestones is on, such as [500, 1000]. A plain number is formatted like the value text; an object gives its own label. The minimum and the maximum are always labeled.' },
    { name: 'showInputs', type: 'boolean', default: false, required: false, description: 'Shows paired number inputs under the track: one for a single value, "Minimum" and "Maximum" for a range. Typing moves the thumb once the entry is in range; dragging updates the input. Never rewrite the field while it has focus: an out-of-range entry stays and shows the error. With inputs on, turn the value text off.' },
    { name: 'helpText', type: 'string | node', required: false, description: 'Helper text, read by assistive tech through aria-describedby. Shown under the slider, in a field message.' },
    { name: 'showMessage', type: 'boolean', default: false, required: false, description: 'Whether the field message is shown under the slider. Off by default; turn it on to show the help or error text. Never hides a message the slider needs: turn it on wherever there is help text or an error.' },
    { name: 'validation', type: "enum: 'default' | 'error'", values: ['default', 'error'], default: 'default', required: false, description: 'error marks the slider invalid: the field message shows the error status and each thumb carries aria-invalid. A slider\'s own value is always in range, so an error comes from a paired input or from validation elsewhere in the form.' },
    { name: 'validationMessage', type: 'string', required: false, description: 'The error text, shown in the field message and added to aria-describedby. Say what is wrong and how to fix it.' },
    // Q-FL2 A (#3554): the nested FieldLabel shows a required marker, so the slider takes the field family's `required`,
    // as CodeInput did under Q-CC8 A. Q-FL2.1 A (#3699): ARIA 1.2 does not support aria-required on role="slider", so
    // the semantics ride in each thumb's accessible name instead, and the family's "Sets required / aria-required"
    // wording does not apply here.
    { name: 'required', type: 'boolean', default: false, required: false, description: 'Turns on the FieldLabel\'s required marker and adds "required" to each thumb\'s accessible name, such as "Price range, required". Sets no aria-required, which the slider role does not support.' },
    { name: 'disabled', type: 'boolean', default: false, required: false, description: 'Takes the slider out of interaction and out of the form payload, and dims it.' },
    { name: 'readOnly', type: 'boolean', default: false, required: false, description: 'The thumbs stay focusable and the value is still submitted, but it cannot change. Set aria-readonly="true", ignore keys and pointer in script, and say "Read only" in the help text, because it looks like rest.' },
    { name: 'name', type: 'string', required: false, description: 'The form field name. A range submits two values.' },
  ],

  states: ['rest', 'hover', 'pressed', 'focus-visible', 'disabled'],
  // Medium first (Q347, Q550 e): the code default is the first member.
  // The header (owner decision of 2026-12-16, #5441): what shows above the track. Figma only, the projection of
  // `hideLabel` and `showValue`, as Textarea's `footer` is (#5424). `value` first, the code default: the label hidden and the value on (#5577, owner
  // decision 2026-12-22; `both` led before it).
  variants: { size: ['medium', 'small', 'large'], type: ['single', 'range'], header: ['value', 'both', 'label', 'none'] },
  axisKinds: { size: 'authoring', type: 'authoring', header: 'authoring' },

  paintKeys: ['{slot}'],

  tokens: {
    'gap': 'space.100',
    // Q550 c: no gap under the header. The 44px control row already sets the label 10px above a medium thumb.
    'header-gap': 'space.0',
    'inputs-gap': 'space.150',
    // The control row: the target height, `size.md.min-height` (44px at comfortable and spacious density), at every
    // size, so the hit area never shrinks with the thumb.
    'control-height': 'size.md.min-height',
    // Q550 a / e: one track thickness per size, round-ended.
    'size.small.thickness': 'border-width.thick',
    'size.medium.thickness': 'border-width.heavy',
    'size.large.thickness': 'border-width.x-heavy',
    'radius': 'radius.round',
    // THE SELECTED BAR'S ENDS (#5185, owner 2026-12-08: one end treatment for single and range). The track's ends are
    // round. A single bar begins the track, so its start takes the track's round end; a range bar begins at the minimum
    // thumb. Every bar end that meets a thumb stays square, so it meets the disc with no gap.
    'single.bar-start': 'radius.round',
    'range.bar-start': 'radius.none',
    'bar-end': 'radius.none',
    // The value text steps with the label beside it, FieldLabel's own type at each size (12, 14 and 16px, #5483). It was
    // 14px at every size, larger than a small slider's label.
    'size.small.value-type': 'type.body.xs.default',
    'size.medium.value-type': 'type.body.sm.default',
    'size.large.value-type': 'type.body.md.default',
    'milestone-type': 'type.body.xs.default',

    // The track (3:1 against every page surface step, #5196) and the selected bar, in ink (3:1 against the page and
    // against the track at rest; the thumb's hover and pressed inks are momentary and carry no floor on it, Q3 A).
    // Neither moves with state: the state is on the thumb. The bar is a mark, the thumb's own neutral selection mark
    // (owner, #3398 A), so a brand's outline-edge setting never splits it from the disc it meets.
    'fill': 'color.track.fill',
    'indicator': 'color.interactive.neutral.indicator.rest',
    // The value readout and the milestones (4.5:1 against the page).
    'label': 'color.text.primary',
    'body': 'color.text.secondary',

    // Q550 f: disabled dims the selected bar with the thumb. Both take `color.disabled.on-fill`, the ink measured on the
    // disabled track they lie on (owner, #5564 D4); `color.disabled.icon` left the bar under 3:1 on that track.
    'disabled.fill': 'color.disabled.fill',
    'disabled.indicator': 'color.disabled.on-fill',
    'disabled.label': 'color.disabled.text',
    'disabled.body': 'color.disabled.text',
  },

  anatomy: {
    root: 'container',
    parts: {
      container: {
        kind: 'box',
        role: 'presentation',
        children: ['field', 'inputs', 'message'],
        layout: { direction: 'column', align: 'start', justify: 'start', sizing: { x: 'fill', y: 'hug' } },
        gap: 'gap',
        // BUILT AT 320 (the fields' width) and fills its column; the control row stretches across it, so the growing
        // track segments have a bounded width to share.
        placementWidth: 320,
        note: 'The slider: the field (label, value, track and milestones), then the optional inputs and message. It fills its column.',
      },
      field: {
        kind: 'box',
        role: 'presentation',
        children: ['header', 'control', 'milestones'],
        layout: { direction: 'column', align: 'start', justify: 'start', sizing: { x: 'hug', y: 'hug' } },
        gap: 'header-gap',
        crossAxisFill: true,
        // Maintainer detail, out of the reader caption (#3610): The header, the track and the milestones, with no gap
        // between them (Q550 c).
        note: 'The header, the track and the milestones, with no space between them.',
      },
      // THE HEADER (owner decision of 2026-12-16, #5441): built only at a `header` value that draws something, and
      // holding only what that value draws, so `none` leaves no empty band above the track (on the host a frame whose
      // children are all hidden keeps its size, #5424). Justified to the END: the label grows into the row, so with
      // it the value still trails, and without it the value stays at the end edge rather than moving to the start.
      header: {
        kind: 'box', mirror: 'reverses',
        role: 'presentation',
        children: ['label', 'valueSingle', 'valueRange'],
        layout: { direction: 'row', align: 'center', justify: 'end', sizing: { x: 'hug', y: 'hug' } },
        crossAxisFill: true,
        presentWhen: { header: ['both', 'label', 'value'] },
        note: 'The label at the start and the value text at the end.',
      },
      label: {
        kind: 'nest',
        nests: 'field-label',
        // Nested as the fields nest it (Q-CC5 A, #3554; Q399 A, the Counter's precedent): `emphasis` and `weight` EXPOSED,
        // starting primary and regular; `size` follows the slider's, so the label stays one body step below the field's
        // type at every size; it dims with a disabled slider.
        nesting: { kind: 'nest-exposed', variant: { size: 'medium', emphasis: 'primary', weight: 'regular', state: 'rest' }, expose: ['emphasis', 'weight'], follow: ['size'], variantWhen: { state: { disabled: { state: 'disabled' } } } },
        presentWhen: { header: ['both', 'label'] },
        // The nested FieldLabel is built at its own 320, so left to hug it fills the header and pushes the value out of the
        // component to the right. It grows into what the value leaves instead, so the value sits at the header's end.
        grow: true,
        note: 'The visible label, naming the dimension being set; it fills the room the value leaves. Its label text, required marker, emphasis and weight surface on the slider. Starts primary and regular, and follows the slider\'s size.',
      },
      valueSingle: {
        kind: 'text',
        type: 'size.{size}.value-type',
        presentWhen: { type: ['single'], header: ['both', 'value'] },
        note: 'The current value, formatted as the thumb announces it.',
      },
      valueRange: {
        kind: 'text',
        type: 'size.{size}.value-type',
        presentWhen: { type: ['range'], header: ['both', 'value'] },
        note: 'The current range, the minimum and the maximum, formatted as the thumbs announce them.',
      },
      control: {
        kind: 'box',
        role: 'target',
        children: ['track'],
        layout: { direction: 'row', align: 'center', justify: 'start', sizing: { x: 'hug', y: 'fixed' } },
        height: 'control-height',
        crossAxisFill: true,
        note: 'The hit area around the track, as tall as the hit target. A click anywhere on it moves the nearer thumb there.',
      },
      track: {
        kind: 'box', mirror: 'reverses',
        role: 'presentation',
        paintSlots: ['fill'],
        children: ['spaceStart', 'thumbMin', 'bar', 'thumb', 'spaceEnd'],
        layout: { direction: 'row', align: 'center', justify: 'start', sizing: { x: 'hug', y: 'fixed' } },
        height: 'size.{size}.thickness',
        radius: 'radius',
        grow: true,
        note: 'The track: one thickness (2, 4 or 6px by size), the full range, across the control. The selected bar runs along it and the thumbs sit on it.',
      },
      spaceStart: {
        ...segment(),
        presentWhen: { type: ['range'] },
        note: 'The track before the minimum thumb of a range, outside the selected range. Paints nothing: the track shows through.',
      },
      thumbMin: {
        ...thumbNest(['disabled']),
        presentWhen: { type: ['range'] },
        note: 'The minimum thumb of a range. It stays at rest while the maximum thumb shows the state.',
      },
      bar: {
        ...segment(), mirror: 'reverses',
        paintSlots: ['indicator'],
        radiusEdges: { start: '{type}.bar-start', end: 'bar-end' },
        note: 'The selected part of the track, in the neutral text color at the track\'s own thickness: from the start to the thumb, or between the two thumbs of a range. Round where it begins the track, like the track\'s own ends, and square where it meets a thumb, so it meets the disc with no gap.',
      },
      thumb: {
        ...thumbNest(['hover', 'pressed', 'focus-visible', 'disabled']),
        note: 'The thumb of a single value, or the maximum thumb of a range. It shows the state.',
      },
      spaceEnd: {
        ...segment(),
        note: 'The track after the thumb, outside the selected value or range. Paints nothing: the track shows through.',
      },
      milestones: {
        kind: 'box', mirror: 'reverses',
        role: 'presentation',
        children: ['minLabel', 'milestone', 'maxLabel'],
        layout: { direction: 'row', align: 'center', justify: 'space-between', sizing: { x: 'hug', y: 'hug' } },
        crossAxisFill: true,
        optional: true,
        // Maintainer detail, out of the reader caption (#3610): Labeled milestones under the track (Q550 d): the
        // minimum, a value between, and the maximum, spaced evenly. Off by default. No tick marks.
        note: 'Labels under the track for the minimum, a value between and the maximum, evenly spaced; off by default, with no tick marks.',
      },
      minLabel: { kind: 'text', type: 'milestone-type', paintSlot: 'body', note: 'The minimum value, under the start of the track.' },
      // Maintainer detail, out of the reader caption (#3610): A milestone between the ends, halfway along in Figma.
      milestone: { kind: 'text', type: 'milestone-type', paintSlot: 'body', note: 'A milestone between the ends, halfway along the track.' },
      maxLabel: { kind: 'text', type: 'milestone-type', paintSlot: 'body', note: 'The maximum value, under the end of the track.' },
      inputs: {
        kind: 'box', mirror: 'reverses',
        role: 'presentation',
        children: ['inputSingle', 'inputMin', 'inputMax'],
        layout: { direction: 'row', align: 'start', justify: 'start', sizing: { x: 'hug', y: 'hug' } },
        gap: 'inputs-gap',
        crossAxisFill: true,
        optional: true,
        note: 'Paired number inputs for exact entry: one for a single value, two for a range. Off by default.',
      },
      inputSingle: { ...inputNest('50'), presentWhen: { type: ['single'] }, note: 'The number input of a single value.' },
      inputMin: { ...inputNest('30', 'Minimum'), presentWhen: { type: ['range'] }, note: 'The minimum input of a range.' },
      inputMax: { ...inputNest('70', 'Maximum'), presentWhen: { type: ['range'] }, note: 'The maximum input of a range.' },
      message: {
        kind: 'nest',
        nests: 'field-message',
        nesting: { kind: 'nest-fixed', variant: { status: 'default' } },
        crossAxisFill: true,
        optional: true,
        note: 'Help or error text under the slider. Off by default.',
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
        class: 'implementation',
        disposition: 'refused',
        description:
          'The track in code — one rail across the control, with the fill and the thumbs positioned by value over it; the fill runs under the thumb to its center, so the two meet with no gap. Figma draws the same picture as growing segments around the thumbs, because auto layout has no per-child offset.',
      },
      {
        class: 'live-geometry',
        disposition: 'lowered',
        description:
          'Size — small, medium and large set the thumb (control.size.sm/md/lg.thumb: 20, 28, 36px) and the track (border-width.thick, heavy, x-heavy: 2, 4, 6px). The control row stays size.md.min-height and each thumb\'s hit area stays at least 44×44px at every size, so the small 20px thumb keeps a target well over 24×24px.',
      },
      {
        class: 'runtime-behavior',
        disposition: 'lowered',
        description:
          'Milestones — with showMilestones on, the minimum and the maximum are labeled under the ends of the track and each value in milestones under its own position (left: the value\'s fraction of the range, centered on it; the end labels align to the track\'s edges). Figma draws three labels, the ends and one between, spaced evenly; code draws one label per value in milestones. The labels are text, not ticks, and are aria-hidden: each thumb\'s aria-valuetext already carries the value.',
      },
      {
        class: 'semantics',
        disposition: 'refused',
        description:
          'Each thumb is a visually hidden native <input type="range"> under the drawn disc: focus, the keyboard, form submission and role="slider" come from it. A range has two, each with its own name ("Minimum {label}", "Maximum {label}") and its own aria-valuemin and aria-valuemax: the other thumb\'s value, less minStepsBetweenThumbs.',
      },
      {
        class: 'semantics',
        disposition: 'refused',
        description:
          'aria-valuetext — set whenever the value is not a bare number ("$40", "120%"), from the same Intl.NumberFormat formatter as the visible value text.',
      },
      {
        class: 'keyboard-and-focus',
        disposition: 'refused',
        description:
          'Keyboard — Right and Up raise one step; Left and Down lower one step; Page Up and Page Down move one largeStep (ten steps by default); Home and End go to the ends of the thumb\'s own range; Tab moves from the minimum thumb to the maximum thumb.',
      },
      {
        class: 'runtime-behavior',
        disposition: 'refused',
        description:
          'Thumb collision — a thumb stops at the other thumb (less minStepsBetweenThumbs), by pointer and by keyboard; it never pushes or crosses it.',
      },
      {
        class: 'keyboard-and-focus',
        disposition: 'refused',
        description:
          'Click to jump — a pointerdown on the rail moves the nearer thumb there and starts a drag, so a user does not have to grab the thumb.',
      },
      {
        class: 'runtime-behavior',
        disposition: 'refused',
        description:
          'Rounding — each value snaps to the nearest exact multiple of step before onChange (0.1 + 0.2 is not 0.3 in floating point).',
      },
      {
        class: 'live-geometry',
        disposition: 'lowered',
        description:
          'Edge alignment — at the minimum and maximum the thumb\'s outer edge stays inside the control: its translate runs from 0% to -100% of its own width across the range, so it never causes a horizontal scroll.',
      },
      {
        class: 'live-geometry',
        disposition: 'lowered',
        description:
          'Geometry — value to pixel from the control\'s measured getBoundingClientRect, recomputed on resize (ResizeObserver) and when the direction changes.',
      },
      {
        class: 'motion',
        disposition: 'refused',
        description:
          'Motion — while dragging, the thumb and the fill follow the pointer 1:1 with no transition. A rail click or a key step slides the thumb on motion.duration.fast with motion.easing-role.default. Under prefers-reduced-motion the thumb moves at once; motion.duration-reduced.fast still slides, so the slider turns the transition off itself.',
      },
      {
        class: 'composition',
        disposition: 'refused',
        description:
          'Paired inputs — one shared value; typing in an input moves its thumb and dragging updates the input. An incoming value is applied only if it differs, which stops an update loop. With inputs on, the value text is off.',
      },
      {
        class: 'runtime-behavior',
        disposition: 'refused',
        description:
          'readOnly and disabled — readOnly keeps the hidden inputs focusable and submitted, with the value unchangeable; disabled drops them from the form payload.',
      },
      {
        class: 'static-placeholder',
        disposition: 'lowered',
        description:
          'The Figma value text, inputs and milestones are placeholders: "50" for a single value, "30 – 70" and 30 and 70 for a range, near where the growing segments put the thumbs, and 0, 50 and 100 under the track.',
      },
      {
        class: 'right-to-left',
        disposition: 'unsupported',
        description:
          'RTL — the minimum sits at the right on the track, the milestones and the inputs, and the fill grows leftward. The label sits at the right and the value at the left. A range\'s value text follows the text direction, so the minimum reads first, from the right. Right Arrow lowers and Left Arrow raises, while Up and Down do not change. Logical properties and the measured dir handle it.',
      },
      {
        class: 'localization',
        disposition: 'unsupported',
        description:
          'text expansion — the label and the value text share the header row; a long translated label wraps above the value rather than truncating it.',
      },
    ],
  },

  figmaProperties: {
    // The header (#5441) is a variant axis, not two switches, because what it shows changes the layout: the set is
    // size(3) × type(2) × header(4) × state(5) = 120 members.
    variantAxes: ['size', 'type', 'header'],
    stateAxis: { name: 'state', values: ['rest', 'hover', 'pressed', 'focus-visible', 'disabled'] },
    gridAxis: 'state',
    texts: {
      // Keyed by the code prop each text reads from (a texts key must be a declared prop): the readout of a single
      // value and of a range are two properties, because a set carries ONE default per text property and the two
      // members need different placeholders ("50", "30 – 70"). The `header` variant shows them, so each takes `↳ ` (#5577). The first and last milestones read `min` and `max`.
      value: { part: 'valueSingle', default: '50', figmaName: '↳ value text' },
      defaultValue: { part: 'valueRange', default: '30 – 70', figmaName: '↳ range text' },
      min: { part: 'minLabel', default: '0', figmaName: '↳ min label' },
      // The milestone between the ends: one Figma placeholder for the `milestones` list, which code draws one label
      // per value.
      milestones: { part: 'milestone', default: '50', figmaName: '↳ milestone' },
      max: { part: 'maxLabel', default: '100', figmaName: '↳ max label' },
    },
    booleans: {
      // The label and the value are no switches since #5441: the `header` axis draws them.
      showMilestones: { part: 'milestones', default: false, figmaName: 'milestones' },
      showInputs: { part: 'inputs', default: false, figmaName: 'inputs' },
      showMessage: { part: 'message', default: false, figmaName: 'message' },
    },
    // The header changes the slider's height: each value draws what it shows, in the flow (#5441).
    footprintVaries: ['header'],
  },

  accessibility: {
    role: 'slider, once per thumb, from a visually hidden native `<input type="range">`; a range is two sliders in a group named by the label',
    wcag: [
      '4.1.2 Name, Role, Value (each thumb named, with aria-valuetext for a formatted value)',
      '2.1.1 Keyboard (arrow, Page and Home and End keys on every thumb)',
      '1.4.11 Non-text Contrast (the track, the selected part and the thumb target 3:1 against the page, and the selected part 3:1 against the track)',
      '1.4.1 Use of Color (the selected part is bounded by the thumbs, and the value text states it, so it is not told apart by color alone)',
      '2.4.7 Focus Visible / 2.4.13 Focus Appearance (the focus ring on the thumb, as intent)',
      '2.5.7 Dragging Movements (a click on the rail moves a thumb without dragging)',
      '2.5.8 Target Size (Minimum) (24×24 — met on each thumb through a code-side hit area)',
      '2.5.5 Target Size (Enhanced) (44×44, as intent — a 44×44px hit area on each thumb in code)',
      '3.3.2 Labels or Instructions (a label names the dimension, shown where nothing around the slider does)',
    ],
    keyboard: 'Right and Up raise one step; Left and Down lower one step; Page Up and Page Down move ten steps; Home and End go to the minimum and maximum, or for a range thumb to the other thumb. Tab moves from the minimum thumb to the maximum thumb. In right-to-left text, Right lowers and Left raises.',
    focus: 'A focus ring around the focused thumb on `:focus-visible`, never around the track.',
    aria: 'Each thumb carries aria-valuenow, aria-valuemin, aria-valuemax and, for a formatted value, aria-valuetext from the same formatter as the visible text. A range names its thumbs "Minimum {label}" and "Maximum {label}", which are translatable. Help and error text join aria-describedby, and an error sets aria-invalid on each thumb. A required slider adds "required" to each thumb\'s accessible name, such as "Price range, required", and sets no aria-required, which the slider role does not support. The layout mirrors right to left.',
  },

  content: {
    labelPattern: 'Name the dimension, in sentence case: "Price", "Volume", "Text size". The value text carries the unit, currency or percent, formatted for the locale ("$40 – $120", "120%").',
    errorPattern: 'Say what is wrong and how to fix it, in the field message: "Enter a maximum of 200 or less."',
  },

  // #5072 (batch 5; names approved 2026-12-07 on #5078). The numbers under and beside the track. `milestones` is a list
  // of numbers, which no kind fits; it is admitted by name in `test.ts`. The label and message are the nested field parts'.
  contentModel: {
    value: { kind: 'number' },
    defaultValue: { kind: 'number' },
    min: { kind: 'number' },
    max: { kind: 'number' },
  },

  docs: {
    usage: 'Use a slider for an approximate value, or a range, where seeing the position within the bounds helps more than the exact number: a price filter, a text size, a volume. Use two thumbs for a minimum and a maximum. For an exact number the user already knows, use TextField, or turn on the paired inputs. The label is hidden by default and still names the slider; show it in a form, beside other sliders, or where nothing around it names the dimension. Don\'t use a slider for a few named options (use SegmentedControl or Radio.Group) or for on and off (use Switch.Row).',
    do: [
      'Give every slider a label, and show it where nothing around the slider names the dimension',
      'Format the value with its unit or currency, and use the same text for `aria-valuetext`',
      'Turn on the paired inputs when an exact value matters',
    ],
    implementation: [
      'Bind costly work, such as a network filter, to `onChangeEnd`',
      LONG_WORDS_BREAK,
      BAR_IN_CONTRAST_THEMES,
    ],
    dont: [
      'Use a slider for a precise value over a wide range; a 300px track cannot reach every value',
      'Leave the thumbs of a range unnamed — a screen reader user could not tell the minimum from the maximum',
      'Show the value only in a bubble during a drag; it is gone when the drag ends',
      'Animate the thumb while it is dragged — it would lag behind the pointer',
    ],
    contentGuidelines: 'The label names the dimension. The value text shows the value with its unit; a range shows both ends, "$40 – $120".',
  },

  ai: {
    primaryPurpose: 'Choose an approximate value, or a minimum and maximum, by moving a thumb along a track.',
    whenToUse: 'An approximate value where the position within the range matters more than the exact number, such as a volume, a text size or a price filter window.',
    avoidWhen: 'The user knows the exact number (use TextField, or turn on the paired inputs), there are a few named options (use SegmentedControl or Radio.Group), it is on or off (use Switch.Row), or the range is too wide for the track to reach each value.',
    commonPartners: ['_slider-thumb', 'field-label', 'field-message', 'text-field'],
    triggerKeywords: ['slider', 'range slider', 'price filter', 'volume control', 'range input', 'min max slider'],
    generationPriority: 2,
  },

  composition: {
    composesWith: ['field-label', '_slider-thumb', 'text-field', 'field-message'],
    alternativeTo: ['text-field', 'number-input', 'segmented-control', 'radio-group', 'switch-row'],
    replacesPatterns: ['a native `<input type="range">` styled per browser engine', 'a drag-only custom slider with no keyboard support', 'two separate sliders for a minimum and a maximum'],
    supersededBy: [],
  },

  motion: {
    enter: 'None.',
    exit: 'None.',
    reduceMotion: 'While dragging, the thumb and the fill follow the pointer with no transition. After a click on the rail or a key step the thumb slides on the fast duration with the default easing; under reduced motion it moves at once.',
  },

  notes: {
    // #2967: how the readout's text property is keyed, for a projector (docs/19) — maintainer-only.
    projection: [
      'The range text key (#2967) — the Figma text property range text is keyed to defaultValue only because a texts key must be a declared prop and the two readouts need different placeholders. It is mechanical, not a prop mapping: range text is the readout of the current range, and defaultValue is only the starting value, so a Code Connect projection does not map defaultValue to it.',
    ],
    contested: [
      'NO ERROR MEMBERS IN FIGMA. Q354 puts every control that can be invalid on the fields\' `status` axis. The approved proposal (call 2 A, 10 members) holds that a slider\'s own value is always in range, so an error comes from a paired input or outside validation, and the field message carries it; there is no error skin on the track. So the set has no `status` axis, and code carries `validation` (default, error) onto the nested message. Held for the owner: a `status` axis would make 20 members.',
    ],
    unverified: [
      'Figma draws three milestone labels (the ends and one between) spaced evenly, so a middle value sits exactly only at the halfway point; code places one label under each value in milestones (Q550 d). A file that needs more labels between the ends has none to turn on.',
    ],
    evolution: [
      '2026-12-27 (#2781): a range\'s two inputs read "Minimum" and "Maximum" in Figma, the wording of call 10 A. They read "Label", because a host could not set a text two levels down.',
      '2026-12-22 (#5577, owner decision): the label is hidden by default, so `hideLabel` defaults to true and the `header` axis leads with `value`. It led with `both`.',
      '2026-10-16 (#2669): owner decision, every call A on the proposal and wireframe. One Slider with a type axis (single, range) × five states = 10 members, one size, header value text, a 2px rail and 4px fill, a 24px ringed thumb nested as Slider.Thumb, optional end labels, inputs and message.',
      '2026-10-22 (#2669): owner decision Q550, A on Q536 a–f. One track thickness in field.border.rest with the selected part and the thumb in neutral ink; the thumb on the track with no ring; a 0px header gap; labeled milestones in place of the end labels, off by default; a size axis (small, medium, large) for 30 members; a halo at hover and press.',
      '2026-11 (#3398): the selected bar follows `interactive.neutral.indicator.rest`, the thumb\'s selection mark, so a brand\'s outline-edge setting never reaches it. It bound `interactive.neutral.border.rest`.',
      '2026-12-08 (#5185, owner: one end treatment for range and single handles): a single bar rounds its start, where it begins the track, so its start matches the track\'s round end and a range\'s; every bar end that meets a thumb stays square. The rounded treatment was the owner\'s default; the def gave no reason for the square one. Built with `radiusEdges` start and end.',
      '2026-12-19 (#5196): the track binds `track.fill`, 3:1 on every page surface, in place of `field.border.rest`.',
    ],
  },
};
