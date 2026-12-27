/**
 * NumberInput (#2606) — a form field for typing any number, with a minus and a plus button inside its trailing end.
 *
 * KB brief: `components/text-field.md` (§3 names a separate number field and its reasons; the Slider brief draws the
 * boundary from the other side; there is no number-input brief, and the survey that would start one is on #2606).
 *
 * ── THE OWNER DECISIONS ───────────────────────────────────────────────────────────────────────────────────
 *
 *   Q286 A (#2427, 2026-10-14): a separate component from Counter, built from Text field. The name "Number input" and the
 *     wireframe's treatment D, the buttons inside the field at its trailing end.
 *   #2606 (2026-10-14): an out-of-range number shows the field's error; at a limit that side's button is disabled; the
 *     buttons are not Tab stops; the input is a spinbutton with the arrow, Page and Home/End keys.
 *   #2606 (2026-12-22), A on all seven questions of the proposal: 1 no line between the buttons; 2 no buttons on a
 *     read-only field; 3 a `showSteppers` switch, on, with the arrow keys working either way; 4 holding a button repeats;
 *     5 the first press in an empty field gives 0 or the limit nearest it; 6 a unit drawn beside the number, off, on this
 *     field only; 7 thousands separators when the field is left.
 *   #4017 (2026-12-22): 36, 44 and 56px heights, one start line, and button centers in line with the icons above and below.
 *
 * ONE CALL TO THE FIELD FACTORY. The token block, the seven projected states, `status`, the sizes, the label, message and
 * focus edge are `makeTextField`'s in `text-field.ts`. Its `steppers` edge is what this field adds there: the button pair,
 * the unit text and the 160px floor. Size (3) × status (4) × state (7) = 84 members, TextField's count: the buttons, the
 * units, the leading icon and the message are switches. A limit is no member either: a designer sets that one button's
 * exposed state to disabled, as on Counter.
 */
import { ComponentDef } from '../component-schema';
import { FOCUS_EDGE_DEFAULT_NOTE, FOCUS_EDGE_STATUS_NOTE, makeTextField } from './text-field';
import { withMirrors } from '../rtl-mirror';
import { TILE_GLYPHS } from '../tile-glyphs';
import { DIALOG_MESSAGE_REGION } from '../shared-rules';

export const numberInput: ComponentDef = withMirrors(makeTextField({
  id: 'number-input',
  // The Text field drawing until the owner approves one of its own (#2606).
  tileGlyph: TILE_GLYPHS['text-field'],
  levers: { controlShape: { squares: ['radius.md'] }, fieldStyle: { frame: 'control' } },
  name: 'NumberInput',
  aliases: ['number-field', 'numeric-input', 'numeric-stepper', 'spin-button'],
  summary: 'Number field: a typed number, with minus and plus buttons at its end to nudge it.',
  description:
    'A form field for typing any number: a weight, a budget, a room\'s width. The minus and plus buttons inside its trailing end change the number by one step, and can be turned off. A number outside the limits stays as typed and shows the field\'s error. A unit or currency symbol can sit beside the number. Not for a small count changed by one (Counter), a rough amount (Slider), or digits that are not an amount, such as a postal code (TextField).',

  props: [
    { name: 'label', type: 'string | node', required: true, description: 'The visible, persistent label (rendered as FieldLabel): what the number measures, such as "Weight". Required. Never the placeholder.' },
    { name: 'value', type: 'number | null', required: false, description: 'Controlled value; pair with onChange. The number itself, never the formatted text. null is an empty field, which is not 0.' },
    { name: 'defaultValue', type: 'number', required: false, description: 'The starting value when the field manages its own state. Empty when not set.' },
    { name: 'onChange', type: 'function', required: false, description: 'Called with the number, or null when the field is empty. Text that is not a number is kept as typed and shown as an error.' },
    { name: 'min', type: 'number', required: false, description: 'The lowest number. No limit when not set. At min the minus button is disabled; a lower number typed in stays and shows the error.' },
    { name: 'max', type: 'number', required: false, description: 'The highest number. No limit when not set. At max the plus button is disabled; a higher number typed in stays and shows the error.' },
    { name: 'step', type: 'number', default: 1, required: false, description: 'How far one press or one arrow key moves the number. It does not limit what can be typed: from a number between steps, the next press goes to the next whole step.' },
    { name: 'largeStep', type: 'number', required: false, description: 'The amount Page Up and Page Down move. Ten steps when not set.' },
    { name: 'showSteppers', type: 'boolean', default: true, required: false, description: 'Shows the minus and plus buttons. Turn it off where nobody would step to the number, such as a price. The arrow keys still step it.' },
    { name: 'prefix', type: 'string', required: false, description: 'A unit or currency symbol before the number, such as "$". Not part of the value. It is also part of the number\'s spoken value.' },
    { name: 'suffix', type: 'string', required: false, description: 'A unit after the number, such as "kg". Not part of the value. It is also part of the number\'s spoken value.' },
    { name: 'formatOptions', type: 'Intl.NumberFormatOptions', required: false, description: 'Decimal places and thousands separators. The number is formatted when the field is left, never while the user types. Turn grouping off for a number that takes no separators.' },
    { name: 'locale', type: 'string', required: false, description: 'The language whose decimal and thousands marks the field reads and writes. The page\'s language when not set.' },
    { name: 'placeholder', type: 'string', required: false, description: 'An example only; vanishes on input. Rarely needed. The limits belong in helper text, never here.' },
    { name: 'helpText', type: 'string | node', required: false, description: 'Helper text, read by assistive tech through aria-describedby. Shown under the field as a FieldMessage in its default status. State the limits here before anyone meets them.' },
    { name: 'validation', type: "enum: 'default' | 'error' | 'warning' | 'success'", values: ['default', 'error', 'warning', 'success'], default: 'default', required: false, description: 'The validation state, as on TextField: each non-default status swaps the input border and sets the nested message to the matching status; error also sets aria-invalid.' },
    { name: 'validationMessage', type: 'string | node', required: false, description: 'The validation text shown at error / warning / success, added to aria-describedby. Say what is wrong and how to fix it (SC 3.3.3), such as "Enter a number from 1 to 20".' },
    { name: 'showMessage', type: 'boolean', default: false, required: false, description: 'Whether the composed FieldMessage is shown. Off by default; turn it on to render the helper or validation message below the input. Never hides a message the field needs: turn it on wherever there is helper or validation text.' },
    { name: 'required', type: 'boolean', default: false, required: false, description: 'Sets required / aria-required, and turns on the FieldLabel\'s required marker. Where the form shows its own messages, put novalidate on the form and check every field in the submit handler, required checkboxes included.' },
    { name: 'disabled', type: 'boolean', default: false, required: false, description: 'Native disabled. Disables both buttons with the field.' },
    { name: 'readOnly', type: 'boolean', default: false, required: false, description: 'Focusable, copyable and submitted, and passes contrast. The buttons are not shown, because the number cannot change.' },
    { name: 'decrementLabel', type: 'string', required: false, description: 'The minus button\'s accessible name. Defaults to "Decrease" followed by the label, such as "Decrease weight".' },
    { name: 'incrementLabel', type: 'string', required: false, description: 'The plus button\'s accessible name. Defaults to "Increase" followed by the label.' },
    { name: 'leadingIcon', type: 'slot', required: false, description: 'An optional leading glyph before the number and its prefix, aria-hidden and never the accessible name. Hidden by default; the file nominates the swap target.' },
    { name: 'isPending', type: 'boolean', default: false, required: false, description: 'Async validation in progress; sets aria-busy; does not block typing.' },
    { name: 'size', type: "enum: 'small' | 'medium' | 'large'", values: ['small', 'medium', 'large'], default: 'medium', required: false, description: 'TextField\'s three tiers: the input type, the nested label and the padding scale with it, and the buttons\' glyphs are 20, 20 and 24px. Medium is as tall as a medium Button, and medium and large keep a 44px tap area: at compact density, where a medium one is drawn 36px, code extends it 4px above and below. Each button\'s hit area is 44px wide and as tall as the field\'s tap area, so 44×44px at medium. Small is as tall as a small Button (36px at the default density) and does not grow on touch screens, so medium is the size to use for touch. Where small is used on touch anyway, on a coarse pointer the code sets the small input to 16px, because iOS Safari zooms the page when it focuses an input under 16px.' },
    { name: 'id', type: 'string', required: false, description: 'Wiring + form submission; auto-generated with useId if omitted. Both buttons\' aria-controls name it.' },
    { name: 'name', type: 'string', required: false, description: 'The form field name. The form submits the plain number, never the formatted text, and nothing when the field is empty.' },
  ],

  edge: 'steppers',
  valueDefault: '1',
  placeholderDefault: '0',
  codeOnly: [
    {
      class: 'hit-target',
      disposition: 'unsupported',
      description:
        'the MEDIUM Field\'s TAP AREA (#5976, owner decision Q-BL3.2 A, 2026-12-23) — a medium field is drawn as tall as a medium Button, so 36px at compact density, and in code its tap area is at least 44px tall at every density (`size.md.min-height`). The input is that tall, transparent and centered on the box, and takes no extra room (a negative block margin), so at compact it reaches 4px past the box\'s top and bottom, inside the 8px gaps to the label and the message. Where the label is hidden, keep 4px clear above the box. The box keeps its drawn height, its fill, its border and its focus ring. At comfortable and spacious density the box is already 44 or 56px and nothing extends. A small field does not extend (#4017). Figma has no tap areas, so the member shows the drawn box.',
    },
    {
      class: 'responsive-layout',
      disposition: 'carried',
      description:
        'the HEIGHT — in code the input box\'s height is a floor (`min-block-size`), never a fixed `height`: larger text or wider text spacing makes the box taller, and the value is not clipped at its top or bottom (WCAG 1.4.4, 1.4.12). The value stays on one line. Figma binds the same height as the frame\'s minimum.',
    },
    {
      class: 'responsive-layout',
      disposition: 'unsupported',
      description:
        'the SMALL field on a COARSE POINTER (#2266, owner decision Q7 A) — iOS Safari zooms the page when it focuses an input whose text is under 16px, and the small field\'s input is 14px. So under `@media (pointer: coarse)` the code sets the small input\'s font size to 16px. The token (`type.body.sm`) and the Figma member stay at 14. The small field stays the small Button\'s height and does not grow (#4017, owner decision 2026-12-22), so medium is the size to use for touch. Never `maximum-scale=1` in the viewport meta: it blocks pinch zoom as well (WCAG 1.4.4).',
    },
    {
      class: 'hit-target',
      disposition: 'unsupported',
      description:
        'touch-target-expansion — each button draws a 20 or 24px glyph, and in code its hit area is 44px wide and as tall as the field\'s tap area, through a transparent `::before` inset outward and centered on the glyph: 44×36px at small, 44×44 at medium and 44×56 at large at the default density. At compact, where a medium field is drawn 36px, a medium button\'s area stays 44 tall with the field\'s. The two centers are 44px apart, so the areas meet and never overlap. Small is under 44px tall by the owner\'s decision that a small field does not grow on touch (#4017), and it clears the 24px of WCAG 2.5.8. This replaces the flush icon button\'s own 44×44 at small, which would reach past the field onto the label and the message.',
    },
    {
      class: 'responsive-layout',
      disposition: 'carried',
      description:
        'the BUTTONS\' PLACE (#4017, #2606) — the plus button\'s center is on the center line of a text field\'s trailing icon and a Select\'s chevron, and the minus button\'s center is 44px before it. In code give the plus button a cell as wide as the field\'s icon (16, 18 or 20px at small, medium and large) at the end of the row and center the 20, 20 or 24px button in it, so it reaches past the cell evenly. Figma draws the same cells.',
    },
    {
      class: 'not-projected',
      disposition: 'lowered',
      description:
        'style — not projected: the field\'s edge is the brand\'s Field style setting, not a prop or a Figma variant: `outline` draws a box, `underline` one line under the value. In code the brand sets it once and every field takes it (#2695).',
    },
    {
      class: 'not-projected',
      disposition: 'lowered',
      description:
        'pending — not projected: its delta is a runtime spinner with no distinct static skin a designer picks from a matrix. In code a spinner sits before the buttons while async validation resolves, at the field\'s icon size (Spinner 16, 18 or 20px at small, medium and large), the buttons stay, and the field sets aria-busy, so it stays in `states` and is admitted OUT of the projected `stateAxis`.',
    },
    {
      class: 'not-projected',
      disposition: 'lowered',
      description:
        'empty — not projected: in Figma the empty field IS the rest, hover and focus-visible members, which show the `placeholder` layer, and `filled` is the member showing the `value` layer. In code emptiness co-occurs with every interaction, so `empty` stays in `states` and is held out of the projected `stateAxis` with `pending`, leaving size(3) × status(4) × state(7) = 84 members. The placeholder and the value are one <input>: its `placeholder` attribute and its value, never two elements.',
    },
    {
      class: 'platform-owned',
      disposition: 'lowered',
      description:
        'the FOCUS CARET — Figma draws a static bar before the placeholder on the focus-visible member. Code draws the browser\'s native caret, blinking, at the insertion point, with `caret-color` set from `color.field.caret` (the `caret` binding).',
    },
    {
      class: 'semantics',
      disposition: 'refused',
      description:
        'the SPINBUTTON — a text input with role="spinbutton", never `type="number"`, which steps on a scroll, drops letters without saying so and breaks on locale marks. It carries aria-valuenow, aria-valuemin and aria-valuemax only when set, and aria-valuetext with the formatted number and its unit ("2.5 kilograms"). An empty field, or text that is not a number, carries no aria-valuenow.',
    },
    {
      class: 'semantics',
      disposition: 'refused',
      description:
        'the STEPPER BUTTONS — each is a <button type="button" tabindex="-1"> (APG), out of the Tab order because the arrow keys do the same job, and still reached by pointer, touch and voice, never aria-hidden. Each has aria-controls naming the input and a name from decrementLabel and incrementLabel. A press does not move focus or open the phone\'s keyboard. At a limit the button takes aria-disabled="true", not native disabled, and a press does nothing.',
    },
    {
      class: 'runtime-behavior',
      disposition: 'refused',
      description:
        'HOLDING A BUTTON (#2606, 4 A) — it repeats after 400ms with a mouse or 600ms by touch, then every 60ms, and stops at the limit or on release. By touch a single step happens on release, and a finger that becomes a scroll steps nothing.',
    },
    {
      class: 'runtime-behavior',
      disposition: 'refused',
      description:
        'STEPPING (#2606, 5 A) — the first press or arrow key in an empty field gives 0, or the limit nearest 0. A number between steps goes to the next whole step, counted from min, or from 0 with no min. A number past a limit comes back to that limit. Steps round to the step\'s own decimals, so 0.1 and 0.2 make 0.3.',
    },
    {
      class: 'runtime-behavior',
      disposition: 'refused',
      description:
        'the TYPED NUMBER IS KEPT (#2606) — nothing is blocked, moved into range or rounded. On leaving the field or pressing Enter, a valid number is formatted, and one outside the limits, with too many decimals or that is not a number stays as typed with the error. After the first error the message updates as the user types.',
    },
    {
      class: 'keyboard-and-focus',
      disposition: 'refused',
      description:
        'no wheel — the number never changes on a mouse wheel or a scroll gesture.',
    },
    {
      class: 'localization',
      disposition: 'refused',
      description:
        'READING A NUMBER (#2606, 7 A) — typed and pasted text is read by the locale\'s own decimal and thousands marks and digits, and a mark in the wrong place is an error rather than a guess: "1.5" in German is not 15. Separators are written when the field is left, never while the user types. A hyphen or a dash is read as a minus sign, and a true minus sign is written.',
    },
    {
      class: 'platform-owned',
      disposition: 'refused',
      description:
        'the PHONE KEYBOARD — `inputmode="numeric"` for whole numbers, `decimal` where decimals are allowed, and `text` where a negative number is allowed, because the iPhone\'s number pads have no minus sign.',
    },
    {
      class: 'announcement',
      disposition: 'refused',
      description:
        'the announcement — a button press writes the new value to the app\'s one shared polite live region, such as "Weight 3 kilograms", once on release when a button is held. An arrow-key change is announced by the spinbutton itself and is not written there again.',
    },
    {
      class: 'static-placeholder',
      disposition: 'lowered',
      description:
        'limits in Figma — min and max are code props. In Figma the designer shows a limit by setting that button\'s exposed state to disabled; in code the field sets aria-disabled from min and max.',
    },
    {
      class: 'visual-treatment',
      disposition: 'unsupported',
      description:
        'tabular figures — the number is set with font-variant-numeric: tabular-nums, so its width holds from one step to the next.',
    },
    {
      class: 'semantics',
      disposition: 'refused',
      description:
        'the label / describedby WIRING — the host generates ids (useId), ties the FieldLabel to the input, stitches the FieldMessage into aria-describedby, and sets aria-invalid on error. Figma has no accessibility tree and no node-to-node reference, so the nested label and message are associated by proximity alone.',
    },
    {
      class: 'right-to-left',
      disposition: 'unsupported',
      description:
        'RTL — logical properties mirror the row: the leading icon and the prefix sit at the right, the suffix and the buttons at the left, with plus at the edge. An icon in the leading slot flips only if it points a direction, such as an arrow. The number itself reads left to right (`dir="ltr"` on the input), so a minus sign stays before the digits. It sits at the right, with `text-align: -webkit-match-parent` and then `text-align: match-parent` on the input (Chrome reads the first). The minus and plus glyphs are not mirrored.',
    },
  ],

  accessibility: {
    role: 'spinbutton (a native `<input type="text">`), with two buttons outside the Tab order',
    wcag: [
      '1.3.1 Info and Relationships (label, describedby)',
      '4.1.2 Name, Role, Value (the input is a spinbutton with its value, its unit and any limits; each button is named)',
      '2.1.1 Keyboard (the arrow, Page Up, Page Down, Home and End keys change the number; the buttons are not needed)',
      '3.3.1 Error Identification / 3.3.2 Labels or Instructions / 3.3.3 Error Suggestion (the limits in the helper text, and an error that names them)',
      '4.1.3 Status Messages (a button press announces the new number through the shared polite live region)',
      '1.4.11 Non-text Contrast (TextField\'s field boundary; the glyphs target 3:1 against the page)',
      '2.4.7 Focus Visible',
      '2.5.8 Target Size (Minimum) (the field, and each button: 44×36px at small, 44×44 at medium and 44×56 at large, through its code-side hit area)',
      '2.5.5 Target Size (Enhanced) (44×44, as intent, at medium and large; small is 36px tall)',
    ],
    keyboard: 'The field is one Tab stop: focus lands on the input. Up and Down Arrow change the number by one step, Page Up and Page Down by the large step. Home and End go to the lowest and highest number where that limit is set, and move the text cursor where it is not. Left, Right and typing edit the text. The arrow keys work with the buttons turned off. The buttons are for pointer and touch and are outside the Tab order (`tabindex="-1"`).',
    focus: 'The input takes TextField\'s 2px focus edge, in place of its border. The buttons never take focus from the keyboard, and a press leaves focus where it was.',
    aria: `The input has role="spinbutton", aria-valuenow, aria-valuemin and aria-valuemax where set, aria-valuetext with the unit, and the label as its name. The host wires aria-describedby and aria-invalid as TextField does. The drawn unit is aria-hidden, because aria-valuetext says it. Each button has aria-controls naming the input and its own name, a verb with the label ("Increase weight"). At a limit the button takes aria-disabled="true" and stays in the accessibility tree. The buttons are never aria-hidden. Every name is translatable. A button press writes the new number to the app's one shared polite live region. ${DIALOG_MESSAGE_REGION}. Clear the message when it no longer applies.`,
  },

  // The number is a number; the placeholder and the units are one line of text each. No length is stated, so no budget.
  contentModel: {
    placeholder: { kind: 'text', overflow: 'scroll' },
    value: { kind: 'number' },
    prefix: { kind: 'text', overflow: 'grow' },
    suffix: { kind: 'text', overflow: 'grow' },
  },

  content: {
    labelPattern: 'Noun phrase, sentence case, no trailing colon: what the number measures ("Weight", "Annual budget"). The unit goes beside the number, not in the label. The button names are a verb with the label ("Increase weight").',
    errorPattern: 'What is wrong and how to fix it: "Enter a number from 1 to 20", "Enter 5,000 or less", "Enter a number, such as 5", "Use up to 2 decimal places".',
    emptyPattern: 'The label, the limits in the helper text and an optional placeholder. An empty field is not 0.',
  },

  docs: {
    usage: 'Use when people already know the number and can type it: a weight, a budget, a discount percent. It may be large, exact or a decimal. The field nests FieldLabel above the box and FieldMessage below it, and ends with a minus and a plus button that move the number by one step. Turn the buttons off where nobody would step to the number, such as a price; the arrow keys still work. Show the unit beside the number, as its prefix or its suffix. State the limits in the helper text. A number outside them stays as typed, with an error that says what to enter. Pick the size with the form: medium is the default, large for a roomy form, small for a dense one that lines up with small Buttons. Use medium for touch: small is under the 44px target and does not grow there.',
    do: [
      'State the limits in the helper text before anyone meets them',
      'Show the unit beside the number, and turn the buttons off for a number nobody would step to',
      'Set the button at its limit to disabled rather than hiding it, so the row does not move',
    ],
    implementation: [
      'Keep a medium field\'s tap area at least 44px tall at every density (`size.md.min-height`): where the box is drawn shorter, make the input that tall, transparent and centered on the box',
      'Make each button\'s hit area 44px wide and as tall as the field\'s tap area, with a transparent `::before` inset outward and centered on the glyph; the two centers are 44px apart, so the areas never overlap',
      'Keep focus where it is when a button is pressed (`preventDefault()` on mousedown): the buttons are not Tab stops, so focus must not land there',
      'Use a text input with `role="spinbutton"`, not `type="number"`, and set its input mode so a phone shows the right keyboard',
      'Read and write numbers with the locale\'s own marks, format when the field is left, and submit the plain number',
    ],
    dont: [
      'Change the number the user typed to fit the limits or the step; show the error',
      'Change the number on a mouse wheel or scroll — scrolling the page past the field would change the number',
      'Put the minus and plus buttons in the Tab order; the arrow keys already step the number',
      'Hide the minus and plus buttons with `aria-hidden`; they stay in the accessibility tree for pointer and touch users of assistive technology',
      'Use it for digits that are not an amount, such as a postal code, a phone number or an order number; use TextField',
    ],
    contentGuidelines: 'Label = what the number measures, sentence case, no trailing colon. Helper states the limits ("From 0.5 to 30 kg"). Error says what to enter. Button names are a verb with the label.',
  },

  ai: {
    primaryPurpose: 'Capture an exact number the user types, with optional limits, a step, a unit and buttons to nudge it.',
    whenToUse: 'The user knows the number and can type it: a weight, a measurement, a budget, a price, a percent, an age. It may be large, exact, negative or a decimal.',
    avoidWhen: 'The number is a small count usually changed by one, such as items in a bag (Counter). It is a rough amount where its place in a range matters more than the exact number (Slider). The digits are not an amount, such as a postal code, a phone number or an order number (TextField). It is a card number (CardNumberField) or a one-time code (CodeInput).',
    commonPartners: ['field-label', 'field-message', 'flush-icon-button', 'text-field', 'select', 'button', 'icon'],
    triggerKeywords: ['number input', 'number field', 'numeric input', 'numeric field', 'amount', 'price field', 'weight', 'measurement', 'spin button'],
    generationPriority: 2,
  },

  composition: {
    composesWith: ['field-label', 'field-message', 'flush-icon-button'],
    alternativeTo: ['text-field', 'counter', 'slider'],
    replacesPatterns: ['`type="number"` for a typed number', 'a text field with the unit typed into it', 'a number moved into range without saying so'],
  },

  motion: {
    enter: 'none (present on mount)',
    exit: 'none',
    reduceMotion: 'The number changes in place with no animation, so nothing changes under prefers-reduced-motion. The field\'s own state transitions are TextField\'s.',
  },

  notes: {
    contested: [
      'The Queue tile draws Text field\'s glyph until the owner approves a drawing of its own (#2606).',
      'The Figma placeholder is "0", the value "1", the prefix "$" and the suffix "kg". Sample copy, held for the owner on the PR.',
    ],
    unverified: [
      'VoiceOver with role="spinbutton" on a text input: React Aria removes the role, and its code says VoiceOver cannot focus one. The recorded decision keeps it, so the coded field is tried on an iPhone and a Mac before release, and the question comes back to the owner if VoiceOver cannot reach it (#2606).',
      'The two buttons are wider than the cells they are centered in. Slider\'s halo overflows its frame the same way; that the host centers a nested instance so is a live check on the PR.',
    ],
    evolution: [
      FOCUS_EDGE_STATUS_NOTE,
      FOCUS_EDGE_DEFAULT_NOTE,
      '2026-10-14 (#2427, Q286 A): a component apart from Counter, built from Text field; treatment D and the name approved.',
      '2026-12-22 (#2606): the owner took A on all seven questions of the proposal; this file\'s header lists them.',
      '2026-12-22 (#2606): the proposal\'s wrapper for the read-only buttons was not built. A frame whose children are all hidden keeps its size on the host (#5424), so with the switch off it left a gap. The schema lets a switch sit on a part that some states leave out instead.',
    ],
  },
}), { control: 'reverses', content: 'reverses', leadingVisual: 'per-glyph', value: 'never', steppers: 'reverses', decrementSpan: 'reverses' });
