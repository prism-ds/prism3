/**
 * Select — the NATIVE-FIRST, COMPOSED field, and the first def that nests the two shared field parts
 * (`field-label` and `field-message`) rather than sitting beside them (KB brief: `components/select.md`, which inherits
 * the text-field substrate; the Prism2 `select` component spec). A control for choosing ONE value from a known,
 * bounded set. SINGLE-CHOICE by decision (#1699, owner-delegated): the brief's `multiple` is recorded in
 * `notes.contested`, and a multi-value choice goes to `checkbox-group` or a future multi-select.
 *
 * ── ONE UNIFIED COMPONENT, NOT A DECOMPOSITION (owner-decided) ───────────────────────────────────
 *
 * Checkbox splits into Row + Control + Group because the same control appears at three granularities.
 * Select does NOT: it is one component that COMPOSES the field parts. So this def's anatomy is a root
 * column holding a nested `field-label`, the control box, and a nested `field-message` — the label and
 * message color/type live in THEIR defs and are reused here, NESTED as in-flow instances (`kind: 'nest'`,
 * #1226). `text-field` and `textarea` adopted this exact column when they gained an anatomy (#1494).
 *
 * NATIVE-FIRST: this models the CLOSED control only. The open popup — the listbox of options — is the
 * platform's (a native `<select>`'s menu is OS-drawn and un-styleable, and even a custom listbox is a
 * separate popover surface). There is no `expanded` state and no option-list anatomy here; a designer
 * building the open menu reaches for a listbox component (not built yet), not a variant of this one.
 *
 * ── VALIDATION IS THE `status` AXIS, ALIGNED TO field-message's OWN `status` (the whole point) ────
 *
 * The validation axis carries `[default, error, warning, success]` — the SAME four values, spelled the
 * same way, as `field-message`'s `status`. That alignment is deliberate and load-bearing: the nested
 * message's status is driven from this axis by a `nest-fixed` `follow`, and `follow` passes an axis
 * THROUGH BY NAME (`component-schema.ts`, `NestingRelation`). So the axis here is named `status`, not
 * `validation`, precisely so `follow: ['status']` can drive the child — a same-name, same-value
 * passthrough rather than a value-mapping problem. The consumer-facing prop and UI still read
 * "Validation"; the Figma variant axis is `status` so the wire matches the child it drives. (The axis
 * was named `tone` until #1334, which split the overloaded `tone` name — this validation axis to
 * `status`, `field-label`'s emphasis axis to `emphasis` — and moved the `follow` with it.)
 *
 * ── VALIDATION → BORDER: A BORDER-ONLY SWAP PER NON-DEFAULT STATUS, FOLLOWING text-field EXACTLY ───
 *
 * `text-field`'s validation is a BORDER swap for every non-default status, and select follows it key-for-
 * key. #1517 (owner-directed, "like it is in Prism 2") extended the swap from `error` ONLY to `warning`
 * and `success` too: the token tier DOES emit `color.border.warning` / `color.border.success` (the
 * `SEMANTICS` border ladder — the same roles the message already reaches for `text.warning`/`text.success`),
 * so each status colors its own boundary. The border's whole vocabulary is:
 *
 *   rest          → `field.border.rest`      (the bare `border` key — the rest fallback)
 *   hover         → `field.border.hover`     (`border.hover`)
 *   focus-visible → `border.focus`           (`border.focus-visible`), at the 2px focus width (#3399)
 *   read-only     → `field.border.rest`      (`border.read-only` — the editable boundary, text-field's binding, #1710)
 *   error         → `border.danger`          (`error.border.{state}` — a status-led, border-ONLY swap)
 *   warning       → `border.warning`         (`warning.border.{state}`)
 *   success       → `border.success`         (`success.border.{state}`)
 *   disabled      → the cross-cutting disabled border
 *
 * The PRECEDENCE, where the two axes meet (state × status can co-occur here, unlike text-field where
 * `error` is folded into one state axis): `disabled` > the non-default status > the interactive state
 * progression. The status-led-and-state-qualified template leads the paint keys, so a status-bearing field
 * shows its boundary at rest, hover AND focus — the status condition persists while the pointer moves — and
 * the separate focus RING (an absolute sibling) carries the focus signal on top. `default` binds no
 * status-led border and falls through to the neutral state border. The nested message carries the status
 * text in parallel, so the field signals status on BOTH the border and the message.
 *
 * ── HOVER: THE BORDER ALONE; THE FILL IS TRANSPARENT (#1341/#1342, then #2926, owner-decided) ────────
 *
 * A QA question (#1342) asked whether the field FILL should change on hover — i.e. whether the tier
 * should grow a solid `color/field/fill/hover`. The owner-decided answer (recorded on #1341, 2026-09-14,
 * reaffirmed 2026-09-16) is NO SOLID fill-hover — but the fill is not stateless either. With the default
 * `field.fill` now TRANSPARENT (#1341 — a field frames by its border, not a surface, so it sits correctly
 * on any ground), hover is carried by BOTH the border (`border.hover` → `color.field.border.hover`) AND a
 * translucent OVERLAY WASH on the control. The wash reuses the existing interactive overlay mechanism
 * (`color.interactive.neutral.overlay.hover` — a 10% neutral alpha that tints relative to the CURRENT
 * ground), the button outline/text overlay pattern (#1210/#1233), so it reads on any background a
 * transparent field is dropped on — where a solid `field.fill.hover` would be one step out of register
 * against some ground. So the control painted an `overlay` slot and no solid fill-hover role was minted.
 *
 * #2926 (owner decision 2026-10-26, Q1′ D) REMOVED THE WASH from every field, this one included: hover is
 * the border alone, and `field.border.hover` moved from two ramp steps to four above rest so it carries
 * the state with the pointer. The wash was the heaviest of the systems surveyed, and most draw no field
 * hover fill at all. Buttons keep theirs. Still no solid fill-hover role.
 *
 * ── ROLES REUSED, VERSION ────────────────────────────────────────────────────────────────────────
 *
 * Almost every binding is an EXISTING semantic role (`field.border.*`, `border.focus`, `border.danger`,
 * `field.fill`, `text.primary`, `text.secondary` (the muted placeholder ink since #1518), `icon.primary`,
 * `focus.ring.*`, the cross-cutting
 * `disabled.*`). The ONE new emitted name is `size.md.min-height` (#1437, below), so `CONTRACT_VERSION`
 * moves to 10.1.0 (a MINOR add); `ENGINE_VERSION` moves for the changed projected surface (#1252's case).
 *
 * ── #1426 QA FIXES (2026-09-15, all four owner-decided) ──────────────────────────────────────────
 *
 * Four fixes from the plugin-import QA:
 *   1. CARET PINNED RIGHT. The trailing chevron pins to the field's RIGHT EDGE rather than tracking the
 *      value width — by the control's `space-between` then, and since #1751 also because `content` grows
 *      across the control (see the `control` part). No token move.
 *   2. `showMessage` BOOLEAN. A node-visibility boolean (#1412) that hides the composed FieldMessage
 *      entirely (see `props`, the `message` part's `optional`, and `figmaProperties.booleans`). A component
 *      prop, not a token — no CONTRACT move.
 *   3. 44px INTERACTIVE FLOOR (#1437). The control binds `size.md.min-height` = `max(size.md.height, 44)`
 *      instead of the plain `size.md.height` rung, so it meets the WCAG 2.5.5 enhanced target at every density
 *      (the rung was 36px on a compact brand). `size.md.min-height` is a NEW guaranteed emitted name →
 *      `CONTRACT_VERSION` 10.0.0 → 10.1.0 (MINOR add). See the `min-height` binding. Since #5976 (Q-BL3.2 A) the drawn
 *      height follows the Button at compact too, and the 44 is a tap area in code.
 *   4. EXPOSE THE FIELD-LABEL (#1438). The nested `field-label` is now `nest-exposed`: its label text,
 *      required marker and size/emphasis/weight surface on the select (see the `label` part). A projected-
 *      surface change, no token move.
 *
 * ── LEADING GLYPH: A NODE-VISIBILITY BOOLEAN, NOT A VARIANT AXIS (#1331) ───────────────────────────
 *
 * The leading glyph's PRESENCE is a Figma boolean component property (`leading icon`), the first consumer
 * of the node-visibility mechanism. The `leadingVisual` node is EMITTED at every member with `visible:
 * false` (hidden by default) and the switch flips it in place — where a variant/slot axis would emit the
 * node in the true members and DROP it in the false ones, doubling the set. So the projected set HALVES:
 * status(4) × state(4) × leading(2) = 32 → status(4) × state(4) = 16. This is clean for select precisely
 * because the glyph sits INSIDE `content`, not against the box edge, so it takes NO #326 padding asymmetry
 * a boolean cannot drive (button's edge-hugging leading/trailing stay variant axes — the #1331/#1379
 * split). The `leadingVisual` node carries BOTH this boolean (`visible`) and the content swap
 * (`mainComponent`) — different Figma fields, so one node holds both.
 *
 * ── DEFAULT WIDTH: A MIN-WIDTH FLOOR ON THE CONTROL, NOT A TOKEN (#1343a, #1345) ──────────────────
 *
 * The comfortable width is 320, a LITERAL, not a token. Prism 2's select is `root width 320 ·
 * HUG` with its inner containers FILLing that width (`reference/Prism2/component-specs/select.json`).
 * Since #2292 the root is BUILT at 320 (`placementWidth`, Prism 2's root width) and the control fills it,
 * so a select set to fill its column stretches the box. Since #2266 (owner decision Q99 B, closing #1345)
 * the control's own floor is a small `minWidth: 120`, not 320, so a select in a narrower column shrinks
 * with it rather than overflowing it. Since #1751
 * the label and message stretch across that column and `content` grows inside the control, so the field
 * reads at 320 until a host places it. A long value does not widen it: the value WRAPS and the control grows TALLER (#1758,
 * owner decision on #1757), so the control hugs its height above a floor (the same-size Button's height) rather than fixing it. 320
 * is a comfortable projection default in 8px increments — the #1343 owner decision was explicit that it
 * is NOT a `field.width` semantic role — so no emitted token NAME moves and `CONTRACT_VERSION` holds; the
 * projected plan changes, which is the `ENGINE_VERSION` trigger this def already carries.
 */
import { ComponentDef } from '../component-schema';
import { fieldEdgeWidths, FOCUS_EDGE_DEFAULT_NOTE, FOCUS_EDGE_STATUS_NOTE } from './text-field';
import { TILE_GLYPHS } from '../tile-glyphs';

export const select: ComponentDef = {
  id: 'select',
  name: 'Select',
  // The KB select brief's aliases (§10, §15) plus the engine's `select-menu`. `combobox` is NOT one: brief §10
  // calls it "the common mis-conflation, not a true alias" — a combobox is a different ARIA contract (#1699).
  aliases: ['dropdown', 'picker', 'select-menu', 'listbox', 'select-panel', 'exposed-dropdown-menu'],
  category: 'form',
  status: 'draft',
  tileGlyph: TILE_GLYPHS['select'],
  summary: 'Closed control for picking one value from a known set. The menu is the platform\'s.',
  description:
    'A control for choosing one value from a known, bounded set — the closed, native-first field: label, a bordered control showing the current value or a placeholder with a trailing chevron, and a helper/validation message below. Composes the shared FieldLabel and FieldMessage. The open menu is the platform\'s (native or a separate listbox), not modeled here. Single-choice only: a choice of several values is a Checkbox.Group, or a multi-select, not built yet. Not free-form text (TextField), not a small always-visible set (Radio.Group, or SegmentedControl), not a set the user filters by typing (a combobox, not built yet).',

  props: [
    { name: 'label', type: 'string | node', required: true, description: 'The persistent label, rendered as the nested FieldLabel. Required, even when hidden: a select always carries a programmatic name. Never the placeholder.' },
    { name: 'hideLabel', type: 'boolean', default: false, required: false, description: 'Hides the label visually and keeps it in the accessibility tree, so the select keeps its name. For a select whose purpose is plain from where it sits, such as a sort order above a list. Never display: none.' },
    // #1242 — the Figma TEXT property is `value`, a designer-facing name, not a React-ism. It is the
    // displayed text: the selected option's label, or the placeholder when nothing is chosen. The
    // controlled selection is wired in code via `onChange` and the option set. LOWERCASE per #1333.
    { name: 'value', type: 'string', required: false, description: 'The displayed text — the selected option\'s label, or the placeholder when nothing is chosen. Controlled: pair with onChange. When it holds the placeholder the text takes the muted placeholder color; a chosen value takes the full-contrast text color — the same empty-vs-value polarity text-field uses. This is an internal, content-driven distinction, not a variant a designer picks.' },
    // Q-CC4 A (#3554): TextField's two props in TextField's shapes, so a select can start uncontrolled and can name its
    // input purpose for SC 1.3.5 (the claim in `accessibility.wcag`).
    { name: 'defaultValue', type: 'string', required: false, description: 'Uncontrolled initial value: the option chosen when the select first renders.' },
    { name: 'placeholder', type: 'string', required: false, description: 'The null state shown before a choice is made — plainly the thing to choose ("Country"), not an instruction ("Select a country from the list"), and omittable when the label suffices. Muted, and never load-bearing — it is not the label, not a real option, and it vanishes once a value is chosen.' },
    { name: 'options', type: 'array', required: false, description: 'The bounded set of choices. Select fits 8 to about 15 familiar options: at 7 or fewer an always-visible Radio.Group reads better, and past about 15 a filtering combobox (not built yet) scans better.' },
    { name: 'onChange', type: 'function', required: false, description: 'Fires with the newly chosen value (also onBlur / onFocus). A controlled value with no onChange is read-only by accident.' },
    { name: 'helpText', type: 'string | node', required: false, description: 'Helper text, read by assistive tech through aria-describedby. Shown under the field as the nested FieldMessage in its default status. Show the constraint before failure.' },
    // The UI reads "Validation"; the Figma variant axis is `status` so it drives the nested message's own
    // `status` by name (see the header). Values match field-message's status values exactly.
    { name: 'validation', type: "enum: 'default' | 'error' | 'warning' | 'success'", values: ['default', 'error', 'warning', 'success'], default: 'default', required: false, description: 'The validation state. Each non-default status swaps the control border to its own boundary (border-only — error → danger, warning → warning, success → success) and sets the nested message to the matching status; default is neutral. The values align with FieldMessage\'s status axis, so this drives the nested message directly.' },
    { name: 'validationMessage', type: 'string | node', required: false, description: 'The validation text shown at error / warning / success. For error, say what is wrong and how to fix it (SC 3.3.3), never "Invalid".' },
    // #1426 — a node-visibility boolean (the #1412 mechanism) that hides the composed FieldMessage
    // entirely. Default ON (the message is part of the field), so a select that carries neither helper
    // nor validation text can drop the whole part rather than reserve its space. The message node is
    // emitted at every member and shown by default; turning this off toggles its `visible` in place, the
    // same mechanism as the leading glyph — see `figmaProperties.booleans`.
    { name: 'showMessage', type: 'boolean', default: false, required: false, description: 'Whether the composed FieldMessage is shown. Off by default; turn it on to render the helper or validation message below the control. Never hides a message the field needs: an error still sets aria-invalid and the message carries the reason, so turn it on wherever there is something to say.' },
    { name: 'leadingIcon', type: 'slot', required: false, description: 'An optional leading glyph before the value (a category or status mark), aria-hidden. Hidden by default; the file nominates the swap target. Signals the field\'s purpose; validation never mutates it.' },
    { name: 'required', type: 'boolean', default: false, required: false, description: 'Sets required / aria-required, and turns on the FieldLabel\'s required marker. Where the form shows its own messages, put novalidate on the form and check every field in the submit handler, required checkboxes included. Set aria-invalid="false" until then, because a browser reports an empty required select as invalid.' },
    { name: 'disabled', type: 'boolean', default: false, required: false, description: 'Native disabled — removed from tab order, not submitted, contrast-exempt. Reserve for a choice irrelevant in the current state.' },
    // #1699 decision 2 (owner-delegated): read-only and pending, text-field's and textarea's two states, so the
    // field family carries one state set. Native <select> has no `readonly` (brief §4), which the prop says.
    { name: 'readOnly', type: 'boolean', default: false, required: false, description: 'Distinct from disabled: focusable, submitted with the form, and at full contrast, with the value shown and not changeable. Native <select> has no readonly attribute, only disabled, so a read-only select is the <button type="button" role="combobox"> with aria-readonly="true", which takes focus and never opens, and a hidden input that submits the value.' },
    { name: 'autoComplete', type: 'string (WHATWG token)', required: false, description: 'Satisfies SC 1.3.5 Identify Input Purpose — an accessibility obligation, not a convenience. Set it on a select that collects the user\'s own information, such as country.' },
    { name: 'isPending', type: 'boolean', default: false, required: false, description: 'Async options are loading — a spinner replaces the chevron and the control sets aria-busy. Not an empty state: the option list is still arriving. The same name Button and TextField use.' },
    { name: 'id', type: 'string', required: false, description: 'Wiring + form submission; auto-generated with useId if omitted, tying the label to the control and stitching the aria-describedby chain to the message.' },
    { name: 'name', type: 'string', required: false, description: 'A real control name so the field works uncontrolled, in a native form, and with Server Actions.' },
    // #2266 — the field sizing system, shared with TextField and Textarea (lifting #1699 decision 2's deferral).
    { name: 'size', type: "enum: 'small' | 'medium' | 'large'", values: ['small', 'medium', 'large'], default: 'medium', required: false, description: 'Three tiers that scale the value type with the field (small 14px, medium 16px, large 18px, from type.body.sm, md and lg), the nested label one step below it (12 / 14 / 16), and the padding. Medium is as tall as a medium Button, and medium and large keep a 44px tap area: at compact density, where a medium one is drawn 36px, code extends it 4px above and below. Small is as tall as a small Button (36px at the default density) and does not grow on touch screens, so medium is the size to use for touch. Where small is used on touch anyway, on a coarse pointer (@media (pointer: coarse)) the code sets the small control to 16px, because iOS Safari zooms the page when it focuses a control under 16px. The same prop, with the same values, as TextField and Textarea.' },
  ],

  // The CLOSED control's states. `empty` is the coordinate at which the displayed text is the
  // placeholder rather than a chosen value, which re-points the value ink to the muted placeholder role —
  // text-field's exact model (rest shows the value, `empty` the placeholder). It stays a STATE so the
  // paint model carries the placeholder-vs-value distinction (`label.empty`, `error.border.empty` below),
  // but it is INTERNAL/code-tier and NOT projected as a Figma variant (#1344) — the same posture as
  // `button`'s `inactive`: it lives in `states` and is admitted out of the projected `stateAxis` by the
  // `anatomy.codeOnly` entry leading with `empty`. Placeholder-vs-value is a content condition a designer
  // does not pick from a variant matrix; the code (or an instance's typed value) drives it. `error` is NOT
  // a state — validation is the `status` axis (see the header), so the border's error swap is a status-led
  // paint key, not a state. No `expanded` (the open menu is the platform's, not modeled here). `filled` (owner
  // decision, 2026-09-25, Prism 2's `Filled` on `reference/Prism2/component-specs/select.json`) is the PROJECTED
  // member holding a chosen value; rest / hover / focus-visible show the placeholder.
  //
  // `read-only` and `pending` (#1699 decision 2, owner-delegated) are text-field's and textarea's two states,
  // added so the field family carries one state set. `read-only` PROJECTS (the value at full contrast behind
  // the editable field's `field.border.rest` boundary, #1710); `pending` does not (a spinner swap with no static skin,
  // admitted in `codeOnly` exactly as text-field admits it).
  states: ['rest', 'hover', 'pending', 'filled', 'focus-visible', 'focus-visible-filled', 'disabled', 'read-only', 'empty'],

  // `status` IS `field-message`'s status axis by name and value — the alignment that lets the nested message
  // follow it (see the header).
  //
  // `size` (#2266, owner decisions Q84 A and Q101 A, lifting #1699 decision 2's deferral): the field sizing
  // system text-field and textarea share. Each size scales the value type (`body.sm/md/lg`), the nested
  // label (one step below, by `follow`) and the padding; each size is the same-size Button's height (#4017, #5976). `medium` FIRST,
  // and load-bearing: the first member is Figma's default variant AND the value an in-place update (#2265)
  // gives every member of a set that gains this axis, so each select built before #2266 (the medium field)
  // keeps its key and its look. The named exception to smallest-to-largest (#2501, owner decision Q221 B);
  // text-field's `variants` comment has the full argument.
  variants: {
    size: ['medium', 'small', 'large'],
    // Q-CC3 A (#3554): ONE value, as on every field the Field style setting reaches (`FIELD_FRAME_PARTS` reaches the
    // control). The brand may set `underline` (#2695; `applyFieldStyle` rewrites the def before projection); a second
    // value here would be a code coordinate, which Q14 A rules out. The codeOnly `style` entry names both.
    style: ['outline'],
    status: ['default', 'error', 'warning', 'success'],
  },
  // WHEN each axis changes (#1611): runtime axes are held to one footprint, authoring axes are not.
  // `status` changes live as validation runs; `size` is picked once per field.
  axisKinds: { size: 'authoring', style: 'authoring', status: 'runtime' },

  // THE PAINT GRAMMAR. Status-led-and-state-qualified first (so the `error` border swap WINS over the
  // interactive state progression at every coordinate — see the header's precedence note), then
  // slot-and-state, then the bare slot as the rest value.
  //
  // WHY THE STATUS TEMPLATE IS 3-SEGMENT and not the 2-segment `{status}.{slot}` the concept wants: two
  // 2-placeholder templates cannot coexist — `paintKeyErrors` checks every 2-segment key against BOTH,
  // so a state-led `label.empty` fails the `{status}.{slot}` reading (`{status}='label'`) and a status-led
  // `error.border` fails the `{slot}.{state}` reading. Making the status template 3-segment keeps the two
  // vocabularies at different lengths. So each non-default status binds its border once PER non-disabled
  // state (rest / hover / focus-visible / filled / read-only / empty), which is what makes the swap persist through hover and
  // focus rather than yielding to the neutral interactive border — the status condition does not blink off
  // when the pointer moves. `default` binds no status-led border and falls through to the neutral state
  // border. `warning` / `success` swap the border alongside `error` since #1517 (Prism 2 parity).
  paintKeys: ['{status}.{slot}.{state}', '{slot}.{state}', '{slot}'],

  // The spacing this spec states at comfortable, which density moves one step along the space ladder
  // (the spacing model, 2026-09-29). `root-gap` stays put: the field stack's spacing is not a density call.
  densitySpacing: ['size.{size}.gap', 'size.{size}.pad-x', 'size.{size}.pad-y'],

  // The brand style settings that reach this def, and where (#3698 R5: `ComponentLevers` in `component-schema.ts`).
  levers: { controlShape: { squares: ['radius.md'] }, fieldStyle: { frame: 'control' } },

  tokens: {
    // ── GEOMETRY ─────────────────────────────────────────────────────────────────────────────────
    // Button's corner (owner decision 5 A on #5483): a field and the button beside it match.
    'radius': 'radius.md',
    // The control's HEIGHT FLOOR (#1758): a one-line value measures exactly this, and a value that wraps
    // grows the control past it (it was a fixed height while the value was one ellipsized line).
    // Each size is the same-size Button's height (#4017 for small, #5976 for medium, owner decision Q-BL3.2 A). Medium was
    // bound to `size.md.min-height`, the 44px target floor, at every density (#1437, owner, 2026-09-15), so at compact it
    // stood 44 beside a 36px button. The drawn height follows the button now, and the 44 stays as a tap area in code
    // (`codeOnly`). Text field binds the same rungs. Per size since #2266: the rungs are at the end of
    // this block (`size.{size}.min-height`).
    // The control's internal spacing (value ↔ chevron, and the leading glyph ↔ value) is per size since
    // #2266 (`size.{size}.gap`, 8px at every size), beside the padding it is ordered under (#325).
    // The stack spacing between label, control and message.
    'root-gap': 'space.100',
    // The leading glyph is `size.{size}.icon` and the caret `size.{size}.chevron`, a step larger (#4017, below).
    // 1px, the field/button edge weight — NOT the 2px control weight the selection controls carry
    // (`border-width.thick`). A select is a field, so it takes the field's hairline.
    // Per state since #3399: the hairline, and the 2px focus edge at both focus states, as on Text field.
    ...fieldEdgeWidths(['rest', 'hover', 'pending', 'filled', 'focus-visible', 'focus-visible-filled', 'disabled', 'read-only', 'empty']),

    // ── FILL — the field chrome (#1341/#1342, owner-decided). `field.fill` is TRANSPARENT by default, so the
    // control shows the page in every state. Hover is the border alone since #2926 (see the header).
    'fill': 'color.field.fill',

    // ── BORDER — stateful, with the status-led swaps (border-ONLY). See the header for the vocabulary and
    // the precedence. `border` (bare) is the rest value; `border.hover` / `border.focus-visible` are the
    // interactive states; `{error,warning,success}.border` are the status-led swaps that lead the templates
    // so they win over hover and focus. `default` binds no status-led border and stays neutral.
    'border': 'color.field.border.rest',
    'border.hover': 'color.field.border.hover',
    'border.focus-visible': 'color.border.focus',
    // #2318 (owner Q157): the focused field that holds a value keeps the focus border, as `focus-visible` does.
    'border.focus-visible-filled': 'color.border.focus',
    // read-only keeps the editable field's boundary (owner decision, 2026-09-29, #1710), with the full-contrast
    // value ink above it — text-field's binding.
    'border.read-only': 'color.field.border.rest',
    // The status-led swaps, each bound per non-disabled state so it wins over the neutral progression above
    // and persists through hover and focus (at focus it is the 2px focus edge, #3399, so the status keeps its color).
    // At `disabled` the cross-cutting `disabled.border` takes over. #1517 (owner-directed, Prism 2 parity):
    // `warning` and `success` now swap the border TOO, mirroring `error` — the field signals status on BOTH
    // the border and the nested message. Each status value maps to its OWN border role (`error` → `danger`,
    // `warning` → `warning`, `success` → `success`). The `error` → `danger` mapping is cross-vocabulary (a
    // `lint-paint` provenance exception, per key); `warning`/`success` are SAME-family, so they satisfy
    // `lint-paint` arm 1 directly and take NO exception (a stale one there would be flagged).
    'error.border.rest': 'color.border.danger',
    'error.border.hover': 'color.border.danger',
    'error.border.focus-visible': 'color.border.danger',
    'error.border.focus-visible-filled': 'color.border.danger',
    'error.border.empty': 'color.border.danger',
    'error.border.filled': 'color.border.danger',
    'error.border.read-only': 'color.border.danger',
    'warning.border.rest': 'color.border.warning',
    'warning.border.hover': 'color.border.warning',
    'warning.border.focus-visible': 'color.border.warning',
    'warning.border.focus-visible-filled': 'color.border.warning',
    'warning.border.empty': 'color.border.warning',
    'warning.border.filled': 'color.border.warning',
    'warning.border.read-only': 'color.border.warning',
    'success.border.rest': 'color.border.success',
    'success.border.hover': 'color.border.success',
    'success.border.focus-visible': 'color.border.success',
    'success.border.focus-visible-filled': 'color.border.success',
    'success.border.empty': 'color.border.success',
    'success.border.filled': 'color.border.success',
    'success.border.read-only': 'color.border.success',

    // ── VALUE INK — full-contrast value by default, the muted placeholder ink at the `empty` state.
    // Text-field's exact polarity (`label.empty` is the placeholder, the bare `label` is the value). Both
    // are CARRIED (the placeholder-vs-value distinction is real paint the code applies) even though `empty`
    // no longer projects as a Figma variant (#1344): `empty` stays in `states`, so this key is reached at
    // the empty coordinate of the DECLARED grid that `lint-paint`'s reachability walks, and the projected
    // set simply omits the column.
    // #1518 (owner-directed) — the placeholder resolves to `text.secondary` (the shared muted body ink) and the
    // value to `text.primary` (full contrast), mirroring text-field key-for-key: the empty-vs-value polarity now
    // reaches for the SAME two text roles rather than a field-scoped `field.placeholder`. Both roles already ship
    // (no new guaranteed NAME → CONTRACT stands). Neither key is axis-value-led (`label`/`empty` are a slot and a
    // state, not a `status` value), so `lint-paint` arm 1 says nothing about them and neither takes an exception.
    //
    // THE FILLED STATE (owner decision, 2026-09-25), text-field's keys exactly. The projected rest / hover /
    // focus-visible members are the EMPTY control at each interaction, so they show the placeholder in
    // `text.secondary`; `filled` takes the bare `label`, `text.primary`.
    'label': 'color.text.primary',
    'label.rest': 'color.text.secondary',
    'label.hover': 'color.text.secondary',
    'label.focus-visible': 'color.text.secondary',
    'label.empty': 'color.text.secondary',

    // ── THE ICON INK — the trailing chevron AND any leading glyph, ONE binding for both ─────────────
    // `primary`, not `secondary` (#1343): the `icon` slot is pushed onto the chevron's vector AND the
    // leading swap's descendants (both come back as `descendantFills=color/icon/primary`), so this one
    // key colors both glyphs, and `primary` MATCHES the value text (`text.primary`) rather than sitting
    // a step muted beside it — the leading glyph the caller nominates already defaults to `icon.primary`
    // (see `icon.ts`), so before this the chevron was the one glyph reading muted against the value.
    'icon': 'color.icon.primary',

    // ── DISABLED SKIN — cross-cutting, contrast-exempt. The control has a fill, so the ink takes the
    // on-fill form (gated against `disabled.fill`, #784). No plain `disabled.label` / `disabled.icon`:
    // the field always has a fill, so the on-fill form is the only one reached — binding the plain form
    // would be an unreachable key (`lint-paint.ts` arm 3).
    'disabled.fill': 'color.disabled.fill',
    'disabled.border': 'color.disabled.border',
    'disabled.label.on-fill': 'color.disabled.on-fill',
    'disabled.icon.on-fill': 'color.disabled.on-fill',
    // ── THE SIZE RUNGS (#2266) — text-field's ladder key for key. Small floors at the small Button's height
    // (#4017, owner decision 2026-12-22, replacing Q6 for small only; it does not grow on touch), medium at
    // the medium Button's (#5976, a 44px tap area in code), large at its own taller rung. The value type scales with the field (Q5):
    // 14 / 16 / 18. The leading icon is text-field's 16 / 18 / 20 and the caret 18 / 20 / 24, larger because it is how
    // the control works and not decoration (#4017). Large's 16px side padding is text-field's too, so the value starts
    // on the same line as a field's text or leading icon at every size.
    'size.small.min-height': 'size.sm.height',
    'size.small.icon': 'icon.size.2xs',
    'size.small.chevron': 'icon.size.xs',
    'size.small.pad-x': 'space.200',
    'size.small.pad-y': 'space.050',
    'size.small.gap': 'space.100',
    'size.small.type': 'type.body.sm.default',
    'size.medium.min-height': 'size.md.height',
    'size.medium.icon': 'icon.size.xs',
    'size.medium.chevron': 'icon.size.sm',
    'size.medium.pad-x': 'space.200',
    'size.medium.pad-y': 'space.075',
    'size.medium.gap': 'space.100',
    'size.medium.type': 'type.body.md.default',
    'size.large.min-height': 'size.lg.height',
    'size.large.icon': 'icon.size.sm',
    'size.large.chevron': 'icon.size.md',
    'size.large.pad-x': 'space.200',
    'size.large.pad-y': 'space.100',
    'size.large.gap': 'space.100',
    'size.large.type': 'type.body.lg.default',
  },

  // ── ANATOMY — a column composing the two nested field parts around the control box ───────────────
  //
  // container (column) → nested FieldLabel · control (the bordered box) · nested FieldMessage. The focus
  // ring is an absolute sibling of the control's contents, rings the control, and appears only on
  // focus-visible. The control box holds a `content` wrapper (leading glyph + value text) and a trailing
  // chevron, distributed to the control's two ends by `space-between` (#1426), so the chevron pins to the
  // right edge at every value length rather than tracking the text string.
  anatomy: {
    root: 'container',
    parts: {
      // The stack. Structure only — it paints nothing (no `paintSlots`); the ink lives on the control
      // and on the two nested parts. Fills its column so the control and message span the field's width.
      container: {
        kind: 'box',
        layout: { direction: 'column', align: 'start', justify: 'start', sizing: { x: 'fill', y: 'hug' } },
        // BUILT AT THE FIELD'S WIDTH (#2292, field-message's #1757 mechanism): the root is 320 until a host
        // places it, so an unplaced field still reads at 320, and the control FILLS it — so an instance set to
        // fill its column stretches the bordered box with the label and the message.
        placementWidth: 320,
        gap: 'root-gap',
        children: ['label', 'control', 'message'],
      },
      // THE NESTED LABEL (nest-exposed, #1438 — owner-decided 2026-09-15). An in-flow instance of
      // `field-label`, whose properties the consumer drives FROM the select. All four field-label axes
      // (size, emphasis, weight, state) are named in the `variant` coordinate — the DEFAULT the instance
      // starts at (primary since #3200; Prism2's select label is small / secondary / regular), and `nestVariantMatch`
      // requires the coordinate to account for EVERY axis the member name carries. `expose` surfaces the
      // three AUTHOR axes (size / emphasis / weight) as consumer-driven exposed nested-instance properties;
      // marking the instance exposed (`isExposedInstance`) ALSO surfaces field-label's `label` TEXT and
      // `required` BOOLEAN in Figma — the "label text, required, etc." #1438 asks for, which the fixed nest
      // could not reach (select had no text/boolean property for the label, so its text sat at field-label's
      // default and `required` was unreachable). `state` is deliberately NOT exposed: a designer sets the
      // whole field disabled, not the label alone, so `variantWhen` moves the label to `disabled` at select's
      // disabled member and leaves it at `rest` everywhere else (#1339, #2738). NOT `follow`ed either: field-label's vocabulary
      // is a different one from select's, so there is no host axis to pass through — exposure lets the
      // consumer drive the child directly, which is the mechanism `follow` is not.
      //
      // GENERALIZES TO EVERY FIELD-LABEL COMPOSER (#1438): text-field and the checkbox/switch rows compose
      // field-label the same way and would expose it identically. Scoped to select here per the owner; the
      // family rollout is tracked in #1438.
      label: {
        kind: 'nest',
        nests: 'field-label',
        // `size` FOLLOWS the select's (#2266), so the label stays one body step below the value at every size;
        // `emphasis` and `weight` stay the consumer's.
        nesting: { kind: 'nest-exposed', variant: { size: 'medium', emphasis: 'primary', weight: 'regular', state: 'rest' }, expose: ['emphasis', 'weight'], follow: ['size'], variantWhen: { state: { disabled: { state: 'disabled' } } } },
        // #1503 — FILLS the field's width (`layoutAlign: STRETCH`, with the instance's own FIXED mode since
        // #1751), so the label spans the 320 control rather than hugging narrower above it (Prism 2's inner
        // containers FILL). Field-label's name wraps at its own max width inside it (#1762, owner; it wrapped at
        // the field's width under #1757), so a long name wraps instead of running past the field.
        crossAxisFill: true,
        // The `label` switch hides it (#5577); `optional` is the anatomy half of that boolean.
        optional: true,
        // Maintainer detail, out of the reader caption (#3610): The accessible name, composed rather than re-
        // declared. Nest-exposed (#1438): its label text, required marker and size/emphasis/weight surface on the
        // select so a designer sets them here; a fix to FieldLabel still reaches this without a copy. Starts primary
        // and regular. Fills the field's width (#1503); a long name wraps at FieldLabel's max width.
        note: 'The field\'s label, set here on the select (its text, required marker and weight); a long label wraps.',
      },
      // THE CONTROL — the bordered, interactive box. The single target: it owns the hit area, the focus
      // ring and the stateful border. Paints its fill and border (`paintSlots`; no hover wash since #2926);
      // fills the field's width (down to its 120 floor) and hugs its height
      // above its size's floor, so a wrapping value grows it taller (#1758).
      control: {
        kind: 'box', mirror: 'reverses',
        role: 'target',
        paintSlots: ['fill', 'border'],
        // `space-between` PINS THE TRAILING CHEVRON TO THE FIELD'S RIGHT EDGE (#1426), independent of the
        // value string's length. It was the fix while `content` hugged its text in Figma (a `justify: 'start'`
        // control let the chevron track the value width — the QA symptom). Since #1751 `content` grows across
        // the control (FIXED + `layoutGrow`, flexbox `flex: 1` in code), which pins the chevron on its own;
        // `space-between` is kept and changes nothing while `content` fills. `positionWhen` does not override
        // it here (no traveling child), so the projected `primaryAxisAlignItems` is `SPACE_BETWEEN`.
        //
        // HUGS ITS HEIGHT ABOVE A FLOOR (#1758, owner decision on #1757: a long value wraps and the field
        // grows). It was a FIXED height bound to the same key, which held a wrapped value inside one line's
        // box. Now `minHeight` holds the one-line height at `min-height` and a wrapped value grows past it —
        // Prism 2's input is the same (`minHeight: 44`, HUG vertically). One line measures what it did:
        // block padding × 2 plus the body line box is under the floor at every density.
        layout: { direction: 'row', align: 'center', justify: 'space-between', sizing: { x: 'fill', y: 'hug' } },
        minHeight: 'size.{size}.min-height',
        // THE COMFORTABLE DEFAULT WIDTH (#1343a, #1345), a MIN-WIDTH not a fixed width. Prism 2's select
        // is `root width 320 · HUG` with its inner containers FILLing that width. The field is floored HERE,
        // on the visible control, so the field reads at 320 in Figma; the label, message and `content` fill
        // from that width (#1751). Since #2292 the control FILLS the root, which is built at 320
        // (`placementWidth`), so a select set to fill its column stretches the box. A long value wraps rather
        // than widening it (#1758). A literal, not a token — a projection default in 8px increments, not a
        // semantic value that earns a `field.width` role (#1343 owner decision). So no emitted token NAME moves.
        //
        // FIELDS SHRINK TO THEIR COLUMN (#1345, owner decision Q99 B, #2266). The floor here was 320 as well,
        // which held a select in a narrower column at 320. It is now a small minimum, so the select shrinks with
        // its column; 320 stays the width an unplaced select reads at (the root's). 120 holds the padding, the
        // chevron and a few characters (DRAFT for the owner on #2266).
        minWidth: 120,
        radius: 'radius',
        // The edge weight (#1266's field), per state (#3399): the 1px hairline, and the 2px focus edge at both
        // focus states. Bound rather than left to the executors' fallback, so a brand re-runging either moves it.
        strokeWidth: 'border-width.{state}',
        // Symmetric padding — a select does not take #326's slot-aware asymmetry (the leading glyph sits
        // inside `content`, not against the box edge), so `inlineVisual` is omitted and both inline sides
        // fall back to the label inset.
        padding: { block: 'size.{size}.pad-y', inlineLabel: 'size.{size}.pad-x' },
        gap: 'size.{size}.gap',
        // No focus ring (#3399): the border is the focus edge. The underline Field style adds the outside ring back.
        children: ['content', 'chevronCell'],
      },
      // THE VALUE ROW — leading glyph + value text. Grows across the control on both surfaces (#1751): FIXED
      // and `layoutGrow` in Figma, `flex: 1` in code. The value and placeholder wrap inside it (#1758), and
      // the row hugs their height, so a long value grows the control taller. Structure only.
      content: {
        kind: 'box', mirror: 'reverses',
        layout: { direction: 'row', align: 'center', justify: 'start', sizing: { x: 'fill', y: 'hug' } },
        gap: 'size.{size}.gap',
        children: ['leadingVisual', 'placeholder', 'value'],
      },
      // THE OPTIONAL LEADING GLYPH. A swap slot whose PRESENCE is a node-visibility BOOLEAN (#1331): the
      // node is emitted at every member with `visible: false` and the `leading icon` switch toggles it,
      // rather than a variant axis multiplying the set. `optional: true` is required by the boolean
      // mechanism (the anatomy must allow the part to be hidden). The file nominates its swap target.
      leadingVisual: {
        kind: 'slot', mirror: 'per-glyph',
        optional: true,
        size: 'size.{size}.icon',
        nesting: { kind: 'swap' },
        note: 'An optional purpose glyph before the value, aria-hidden. Absent by default; the caller nominates the icon.',
      },
      // THE TWO TEXT LAYERS (Option C, owner decision 2026-09-26) — text-field's model. #1567 measured on the
      // live host that a bound TEXT node shows its set's ONE default (#1575 met the same limit), so a
      // placeholder and a chosen value can differ per member only as two nodes, each with its own TEXT
      // property and default, gated on complementary states. `paintSlot` is the default `label`: the
      // placeholder layer's states reach `label.rest` / `.hover` / `.focus-visible` and the disabled ink, and
      // the value layer's `filled` reaches the bare `label`. NO CARET here: a select takes no typed text (the
      // owner's open question on this PR, held rather than built).
      // BOTH WRAP (#1758, owner decision on #1757: no truncation; a long value wraps and the field grows).
      // Each grows across `content` and reflows inside it; the control hugs the height they take.
      placeholder: {
        kind: 'text',
        type: 'size.{size}.type',
        presentWhen: { state: ['rest', 'hover', 'focus-visible', 'disabled', 'empty'] },
        wrap: true,
        note: 'The prompt before a choice is made, in the placeholder color (the disabled color when disabled). Shown on the empty control: rest, hover, focus and disabled. Wraps rather than truncating, and the control grows taller.',
      },
      value: {
        kind: 'text',
        type: 'size.{size}.type',
        presentWhen: { state: ['filled', 'focus-visible-filled', 'read-only', 'pending'] },
        wrap: true,
        // Maintainer detail, out of the reader caption (#3610): The chosen option's label, in the value ink. Shown on
        // the filled and read-only control. Wraps rather than truncating (#1758), and the control grows taller.
        note: 'The chosen option, shown when the select is filled or read-only; a long value wraps and the field grows taller.',
      },
      // THE CARET'S CELL (#4017, owner decision 2026-12-22): as wide as a field's icon, where a field's trailing icon sits,
      // so the caret centered in it lines up with that icon's center at every size. The caret is 2, 2 and 4px larger than
      // the cell and reaches past it evenly. A cell rather than a smaller end padding: the paddings that would center it
      // (15, 15 and 14px) are not steps of the spacing scale.
      chevronCell: {
        kind: 'box',
        role: 'presentation',
        layout: { direction: 'row', align: 'center', justify: 'center', sizing: { x: 'fixed', y: 'fixed' } },
        size: 'size.{size}.icon',
        children: ['chevronGlyph'],
        // No `note`: the cell only places the caret, and the Anatomy list names the caret itself.
      },
      // THE TRAILING CHEVRON — a fixed `vector`, glyph `chevron-down` (the engine name; the Prism2 spec's
      // `arrow-down-s-line` is the source file's name, not ours). Its ink is the `icon` slot.
      chevronGlyph: {
        kind: 'vector', mirror: 'never',
        glyph: 'chevron-down',
        size: 'size.{size}.chevron',
        stackCentered: true,
        // Maintainer detail, out of the reader caption (#3610): The disclosure affordance, aria-hidden — the
        // control's role conveys that it opens a menu. A downward chevron, painted the primary icon role so it
        // matches the value text and the leading glyph (#1343).
        note: 'The downward chevron that shows the field opens a menu, decorative, in the value\'s color. Its center lines up with a text field\'s trailing icon.',
      },
      // THE NESTED MESSAGE (nest-fixed, FOLLOWING status). An in-flow instance of `field-message` whose
      // single projected axis, `status`, is DRIVEN by select's `status` axis via `follow` — a same-name,
      // same-value passthrough (the alignment the header is about). `variant: { status: 'default' }` is the
      // fallback for a structure-only plan; `follow` overrides it at every real member, so a `status=error`
      // select nests the `status=error` message.
      message: {
        kind: 'nest',
        nests: 'field-message',
        nesting: { kind: 'nest-fixed', variant: { status: 'default' }, follow: ['status'] },
        // `optional: true` is the half of the #1412 node-visibility mechanism the anatomy owns (the other
        // is the `showMessage` boolean in `figmaProperties.booleans`): a boolean toggles `visible`, so the
        // part must be one the anatomy allows to be absent (`figmaPropertyErrors`' requireOptional arm).
        // Built VISIBLE (the boolean defaults true — "as built"), hidden when the switch is turned off.
        // The FIRST `nest` part to carry the mechanism (field-label's marker is a text part, select's
        // leading glyph a slot); `present()` keeps any boolean-named part at every member regardless of
        // kind, so the nested instance is emitted and toggled in place rather than dropped.
        optional: true,
        // #1503 — FILLS the field's width (`layoutAlign: STRETCH`, with the instance's own FIXED mode since
        // #1751), spanning the 320 control rather than hugging narrower below it (Prism 2's inner containers
        // FILL), so a long message wraps at the field's width. Coexists with `optional` (the node-visibility
        // boolean toggles `visible`; this sets the child-side stretch) — different fields.
        crossAxisFill: true,
        // Maintainer detail, out of the reader caption (#3610): Helper or validation text, composed rather than re-
        // declared. Its status follows select's validation by name, so error / warning / success reach the message
        // without a value mapping. Hidden by default (#2926); the `showMessage` boolean (#1426) shows it where the
        // field has something to say. Fills the field's width (#1503).
        note: 'Helper or validation text, hidden until the field has something to say; it takes the field\'s status and width.',
      },
    },
    codeOnly: [
      {
        class: 'hit-target',
        disposition: 'unsupported',
        description:
          'the MEDIUM Select\'s TAP AREA (#5976, owner decision Q-BL3.2 A, 2026-12-23) — a medium select is drawn as tall as a medium Button, so 36px at compact density, and in code its tap area is at least 44px tall at every density (`size.md.min-height`). The control that opens it, native or custom, is that tall, transparent and centered on the box, and takes no extra room (a negative block margin), so at compact it reaches 4px past the box\'s top and bottom, inside the 8px gaps to the label and the message. Where the label is hidden, keep 4px clear above the box. The box keeps its drawn height, its fill, its border and its focus ring. At comfortable and spacious density the box is already 44 or 56px and nothing extends. A small select does not extend (#4017). Figma has no tap areas, so the member shows the drawn box.',
      },
      {
        class: 'right-to-left',
        disposition: 'unsupported',
        description:
          'RTL — logical properties mirror the row: the leading icon sits at the inline start (the right) and the chevron at the inline end (the left). The chevron points down, so it does not flip. An icon in the leading slot flips only if it points a direction, such as an arrow. Figma members are drawn left to right.',
      },
      {
        class: 'responsive-layout',
        disposition: 'unsupported',
        description:
          'the SMALL select on a COARSE POINTER (#2266, owner decision Q7 A) — iOS Safari zooms the page when it focuses a control whose text is under 16px, and the small select\'s value is 14px. So under `@media (pointer: coarse)` the code sets the small control\'s font size to 16px. The token (`type.body.sm`) and the Figma member stay at 14, because Figma has no focus zoom. The text is all that changes: the small select stays the small Button\'s height and does not grow (#4017, owner decision 2026-12-22), so medium is the size to use for touch. Never `maximum-scale=1` in the viewport meta: it blocks pinch zoom as well (WCAG 1.4.4).',
      },
      {
        class: 'responsive-layout',
        disposition: 'carried',
        description:
          'the CHEVRON\'S PLACE (#4017, owner decision 2026-12-22): its center lines up with the center of a text field\'s trailing icon above or below it, and the value starts where a field\'s text or leading icon starts. In code give the chevron a cell as wide as the field\'s icon (16, 18 or 20px at small, medium and large) at the end of the row, and center the 18, 20 or 24px chevron in it, so it reaches past the cell evenly on both sides. Lining up the right edges instead puts the centers 1 or 2px apart. Figma draws the same cell.',
      },
      {
        class: 'platform-owned',
        disposition: 'refused',
        description:
          'the OPEN MENU / listbox — the whole option list is the platform\'s (a native `<select>`\'s popup is OS-drawn; a custom one is a separate listbox/popover surface). This def models the CLOSED control only, so there is no `expanded` state and no option-list anatomy. A designer building the open menu reaches for a listbox component (not built yet), not a variant of this one.',
      },
      {
        class: 'semantics',
        disposition: 'refused',
        description:
          'the HIDDEN LABEL (#5577, owner decision 2026-12-22) — `hideLabel` keeps the <label> in the DOM and clips it from view (the visually-hidden technique: a 1px clipped box, never `display: none` or `visibility: hidden`), so the control keeps its accessible name. In Figma the `label` switch removes the nested label from the member, the closest a static member comes; the switch off stands for `hideLabel` in code, never for a field with no label.',
      },
      {
        class: 'semantics',
        disposition: 'refused',
        description:
          'the label / describedby WIRING — the host generates ids (useId), ties the FieldLabel to the control, stitches the FieldMessage into aria-describedby, and sets aria-invalid on error. Figma has no accessibility tree and no node-to-node reference, so the nested label and message sit near the control and are associated by proximity alone (the same ceiling `field-label` and `field-message` each hit). aria-expanded / aria-haspopup describe the popup this def does not model.',
      },
      {
        class: 'not-projected',
        disposition: 'lowered',
        description:
          'empty — not projected: in Figma the empty control IS the rest, hover and focus-visible members, showing the `placeholder` layer in `text.secondary`, and `filled` is the member showing the `value` layer in `text.primary`. In code nothing is chosen, so the control shows the placeholder (#1344); emptiness is a content condition that co-occurs with every interaction, so `empty` stays in `states` (`label.empty` and `error.border.empty` keep the "required field left unchosen" coordinate) and is held out of the projected `stateAxis`, leaving size(3) × status(4) × state(7) = 84 members with read-only. In code the prompt and the chosen label are one control\'s content, never two elements.',
      },
      {
        class: 'not-projected',
        disposition: 'lowered',
        description:
          'style — not projected: the field\'s edge is the brand\'s Field style setting, not a prop or a Figma variant: `outline` draws a box, `underline` one line under the value. In code the brand sets it once, every field takes it, and the field sets are built in that style (#2695).',
      },
      {
        class: 'not-projected',
        disposition: 'lowered',
        description:
          'pending — not projected: its delta is a runtime spinner swap with no distinct static skin a designer picks from a matrix, text-field\'s posture. In code async options are loading: a spinner replaces the chevron, in the chevron\'s place and at its size (Spinner 18, 20 or 24px at small, medium and large), so nothing moves, and the control sets aria-busy. It stays in `states` and is held out of the projected `stateAxis`, leaving size(3) × status(4) × state(7) = 84 members.',
      },
      {
        class: 'platform-owned',
        disposition: 'refused',
        description:
          'the NATIVE <select> has no readonly attribute, only disabled (KB select brief §4, §11). The projected read-only member shows the value at full contrast behind the editable field\'s boundary (`field.border.rest`, #1710); in code that member is the custom control with aria-readonly, or a hidden input mirroring the value for form submission.',
      },
      {
        class: 'keyboard-and-focus',
        disposition: 'refused',
        description:
          'the KEYBOARD MODEL — typeahead to a matching option, arrow keys to move within the open list, Enter/Space to open and commit, Escape to close. All of it belongs to the interaction the closed control opens INTO, which is not modeled here.',
      },
    ],
  },

  // How this projects into Figma. `size` (#2266) and `status` are the variant axes; `state` projects as the state axis. The
  // leading glyph's PRESENCE is a node-visibility BOOLEAN (`booleans` below), NOT a variant axis, so it does
  // NOT multiply the set: size(3) × status(4) × state(7) = 84 members (24 before `size`, #2266; 20 before `read-only`, #1699; 16 before `filled`;
  // 32 while `leading` was a slot ×2 axis — the #1331 conversion). `empty` and `pending` are real states (see
  // `states` and the `codeOnly` entries leading with those names) but are deliberately absent from this
  // projected axis (#1344) — the code carries them, a designer does not pick them; that is why `state` lists
  // seven values while `states` lists nine.
  figmaProperties: {
    variantAxes: ['size', 'status'],
    stateAxis: { name: 'state', values: ['rest', 'hover', 'filled', 'focus-visible', 'focus-visible-filled', 'disabled', 'read-only'] },
    // NO slot axis. The leading glyph's presence was a `leading` slot ×2 variant axis until #1331; it is now
    // a node-visibility BOOLEAN (`booleans` below). A select's glyph sits INSIDE `content`, not against the
    // box edge, so it takes NO #326 slot-aware padding asymmetry — which is exactly why a boolean can drive
    // it where button's edge-hugging leading/trailing must stay variant axes (the #1331/#1379 split). The
    // node is emitted at every member and hidden by default; the switch flips its visibility in place.
    // `state` across the columns — the axis a designer reads a control's skin across, and the widest here.
    gridAxis: 'state',
    // The displayed text, lowercase per #1333, projecting FIRST in the panel (text → boolean → swap order,
    // #1380/#1331). TWO TEXT PROPERTIES since Option C (owner decision 2026-09-26): `placeholder` drives the placeholder
    // layer and `value` the value layer, each with its own default. "Selected option" is a generic scaffold.
    texts: {
      placeholder: { part: 'placeholder', default: 'Placeholder' },
      value: { part: 'value', default: 'Selected option' },
    },
    // THREE NODE-VISIBILITY BOOLEANS (#1331/#1426/#5577), none a variant axis — each toggles a part's `visible`
    // in place, so none multiplies the set (still 84 members).
    //   · `leadingIcon` (#1331): `leadingVisual` is emitted at every member with `visible: false` (hidden by
    //     default, matching the prop's "Hidden by default"), and the `leading icon` switch toggles it. Panel
    //     label `leading icon` (the #1380 canon, preserved from the retired slot axis); the code prop stays
    //     `leadingIcon`. It shares the `leadingVisual` node with the swap below — `visible` and `mainComponent`
    //     are different Figma fields — so the panel reads `leading icon` (present?) with `↳ swap leading icon`
    //     (which icon) beneath it, the canon nesting.
    //   · `showMessage` (#1426): the composed `message` nest is emitted at every member with `visible: false`
    //     (hidden by default since #2926, owner decision: a placed select shows no message line until a designer
    //     turns it on), and this switch shows the whole part — the same direction as `leadingIcon`. Panel label
    //     `message` (a presence toggle, parallel to `leading icon`); the code prop stays `showMessage`. FIRST use
    //     of the mechanism on a `nest` part.
    booleans: {
      leadingIcon: { part: 'leadingVisual', figmaName: 'leading icon', default: false },
      // The label (#5577, owner decision 2026-12-22): shown by default, and a designer can hide it. Figma-only, because the
      // code prop is `hideLabel`, which keeps the label in the accessibility tree.
      showLabel: { part: 'label', figmaName: 'label', default: true, figmaOnly: true },
      showMessage: { part: 'message', figmaName: 'message', default: false },
    },
    // The leading glyph's CONTENT — orthogonal to its presence boolean above. `figmaName` gives it the canon
    // panel label `↳ swap leading icon` (#1380), nested beneath the `leading icon` switch; the code prop
    // stays `leadingIcon` (one prop, two Figma properties: a presence boolean and a content swap).
    swaps: { leadingIcon: { part: 'leadingVisual', figmaName: '↳ swap leading icon' } },
  },

  accessibility: {
    // The TRIGGER's role and the POPUP's, split (#1699): the def models the trigger; the popup is the platform's.
    role: 'Trigger: a native `<select>`, or a `<button type="button" role="combobox">` with `aria-haspopup="listbox"`, `aria-expanded` and `aria-controls`. Never a plain button: its `<label for>` replaces its text, so the chosen value is lost. Popup: `role="listbox"` with `role="option"` children carrying `aria-selected` — the platform\'s or a listbox component\'s, not modeled here.',
    // 1.4.13 Content on Hover or Focus and 2.1.1 Keyboard are the brief's two OVERLAY criteria (§6). They are
    // not claimed here because this def models the CLOSED control; the open list that must meet them is the
    // platform's or a listbox component's. See `keyboard`.
    wcag: [
      '1.3.5 Identify Input Purpose (autocomplete on a select collecting user information, such as a country)',
      '1.3.1 Info and Relationships (label + describedby association)',
      '3.3.1 Error Identification / 3.3.2 Labels or Instructions / 3.3.3 Error Suggestion',
      '1.4.3 Contrast (value + placeholder) / 1.4.11 Non-text Contrast (control boundary ≥3:1 — the rest, hover and read-only borders are gated on background.secondary, the darkest permissible ground)',
      '4.1.2 Name, Role, Value (role, and the expanded state of the popup) / 2.5.8 Target Size (Minimum)',
    ],
    keyboard: 'The closed control is one Tab stop; Space / Enter / Down open it. Inside the open list (not modeled here) arrows move, typeahead jumps, Enter commits, Escape closes and returns focus to the control. SC 1.4.13 (the list stays open while hovered and Escape dismisses it) and SC 2.1.1 (every option, including scrolled ones, is reachable without a pointer) apply to that open list, which the platform or a listbox component owns, so this closed control does not claim them.',
    focus: '`:focus-visible` draws the 2px focus edge on the control in place of its border: from the outer edge, at the control\'s own radius, with no ring and no gap, and the box keeps its size. It takes the focus color, or the status color on an error, warning or success field (in CSS, an outline of the focus width at a negative offset of the same width, in the border\'s color), boundary ≥3:1 (1.4.11). It doesn\'t meet 2.4.13 (AAA). With the underline Field style, the line thickens to 2px and the shared focus ring sits 2px outside the field. The control is the focus target; `forwardRef` reaches it so a form can focus the first invalid field on submit.',
    aria: 'The host generates ids, ties the label to the control and the message into aria-describedby, and sets aria-invalid on error. The placeholder is not the accessible name. A custom control mirrors the native listbox contract (aria-expanded, aria-activedescendant); prefer the native <select> where its OS menu is acceptable, because it already meets that contract.',
  },

  // #5072 (batch 1, fields; wording approved 2026-12-07 on #5078). Both wrap and the control grows taller (#1758); no length is stated, so no budget.
  contentModel: {
    placeholder: { kind: 'text', overflow: 'wrap' },
    value: { kind: 'text', overflow: 'wrap' },
  },

  content: {
    labelPattern: 'Noun phrase, sentence case, ≤3 words, no trailing colon; never the placeholder (see field-label).',
    errorPattern: 'What is wrong and how to fix it (SC 3.3.3); icon + text, not color-only (carried by the nested field-message).',
    // DRAFT wording (#4018): only what the `placeholder` prop and `contentGuidelines` already state. #5776 adds Radio.Group's rule.
    emptyPattern: 'The label plus an optional placeholder that names the thing to choose ("Country"), never an instruction. No option is pre-selected unless a safe default exists.',
  },

  docs: {
    usage: 'Use to choose one value from a known, bounded set where the options are not worth showing all at once. Keep the label (the nested FieldLabel) visible in a form; hide it only where the select\'s purpose is plain from where it sits, such as a sort order above a list, and it still names the select. Show the constraint in helper text before failure; set validation, which sets the border and the nested message\'s status together. The open menu is the platform\'s — prefer a native `<select>` where its OS menu is acceptable. Select fits 8 to about 15 familiar options: at 7 or fewer an always-visible Radio.Group reads better, and past about 15 a filtering combobox (not built yet) scans better. One value only; for several, use a Checkbox.Group. Pick the size with the form: medium is the default, large for a roomy form, small for a dense one that lines up with small Buttons. Use medium for touch: small is under the 44px target and does not grow there. On a touch screen the small control\'s text renders at 16px, because smaller text makes iOS zoom the page on focus.',
    do: [
      'Keep a label on every select, visually hidden only where the context makes its purpose plain',
      'Show a muted placeholder as a prompt, never as the label or a real option',
      'Set validation (error, warning or success); it sets the border and the nested message\'s status together',
    ],
    implementation: [
      'Keep a medium field\'s tap area at least 44px tall at every density (`size.md.min-height`): where the box is drawn shorter, make the control that opens it that tall, transparent and centered on the box',
      'Prefer the native control where its OS menu is acceptable — it already meets the listbox contract',
    ],
    dont: [
      'Use the placeholder as the label, or put a real, selectable option in it',
      'Model the open menu as a state of this control — it is a separate listbox / popover surface',
      'Signal a status with the border color alone — the nested message carries the text + icon',
      'Reach for a select when the user types to filter (a combobox, not built yet) or the set is two mutually-exclusive options (Radio.Group)',
    ],
    contentGuidelines: 'Label = noun phrase, sentence case, no trailing colon. Placeholder = the plain null state ("Country"), not an instruction, and omittable when the label suffices. Error says what + how to fix, never "Invalid".',
  },

  ai: {
    primaryPurpose: 'Choose one value from a known, bounded set, with an associated label and helper/validation message, modeling the closed control.',
    whenToUse: 'One-of-a-known-set choices too numerous or space-costly to show all at once — a country, a status, a category.',
    avoidWhen: 'The value is free-form text (TextField), the user types to filter a suggestion list (a combobox, not built yet — a different ARIA contract), more than one value may be chosen (Checkbox.Group, or a multi-select, not built yet — this select is single-choice), the set is 7 options or fewer and worth showing at once (Radio.Group, or SegmentedControl), the set runs past about 15 options (a combobox, not built yet), or the choice is a binary that takes effect instantly (Switch.Row).',
    commonPartners: ['field-label', 'field-message', 'icon'],
    // No `combobox` (brief §10: the mis-conflation, a different component) and no `menu` (a menu performs an
    // action, a select sets a value — brief §12; it is an alternative, not this) (#1699).
    triggerKeywords: ['select', 'dropdown', 'picker', 'choose', 'option list'],
    generationPriority: 2,
  },

  composition: {
    // What the anatomy nests (#1700). The leading glyph and the chevron are partners, not parts.
    composesWith: ['field-label', 'field-message'],
    alternativeTo: ['text-field', 'radio-group', 'checkbox-group', 'segmented-control', 'textarea', 'radio-row', 'tabs', 'counter', 'menu'],
    replacesPatterns: ['a bare `<select>` with no label wiring', 'placeholder-as-label'],
    // Nothing supersedes the select — combobox / radio / text-field are sibling alternatives chosen by
    // intent and scale, not replacements.
    supersededBy: [],
    planned: ['form', 'combobox'],
  },

  // KB select brief §8. The signature motion is the open list's, which this def does not model; what the closed
  // control owns is its border/state transition and the chevron's rotation on open.
  motion: {
    enter: 'The open list (the platform\'s or a listbox component\'s): an opacity fade with a small vertical translate (translateY(-4px) → 0) on motion.duration.fast with motion.easing-role.enter, anchored to the control. The chevron rotates on open under the same rule.',
    exit: 'The open list closes faster than it opens — a fade without translate on motion.duration.instant with motion.easing-role.exit — so dismissal reads as instant.',
    reduceMotion: 'Under prefers-reduced-motion, drop the translate and scale and keep an opacity fade on motion.duration-reduced.instant both ways; the chevron rotation follows the same rule. The closed control\'s border and state changes follow text-field\'s, motion.duration.fast, and run on motion.duration-reduced.fast under reduced motion.',
  },

  notes: {
    contested: [
      'Native <select> vs a custom listbox — this def models the closed control both share and leaves the open menu to the platform (native-first). A fully custom, styleable menu is a separate listbox/popover surface, chosen when the native menu\'s look is unacceptable and the extra ARIA cost is accepted.',
      'SINGLE vs MULTIPLE choice — the brief carries a `multiple` prop (§3, §15: value becomes an array, Space toggles and keeps the list open, a token or count summary, leading checkboxes). This def is single-choice by decision (#1699, owner-delegated): a choice of several values goes to Checkbox.Group, or to a multi-select, not built yet. The alternative is `multiple` here, which changes the keyboard contract and the value type, so it is a second component\'s worth of behavior behind one flag.',
      'THE BRIEF\'S OTHER VARIANT AXES, NOT DECLARED (brief §4, §15). `size` [small, medium, large] was deferred (#1699 decision 2) and is now declared and projected (#2266, the field sizing system). `density` [comfortable, compact] follows the brand\'s density lever rather than a per-component axis. `selection` [single, multiple] and `multi-summary` [count, tokens] are the single-choice decision above. `rendering` [native, custom] is the native-first call in the first entry: this def models the closed control both share. `mode: creatable` blurs toward a combobox (brief §4) and belongs with that component, not built yet. None is in `VARIANT_AXES` today, which is closed (#847).',
    ],
    unverified: [
      'The nested label and message now FILL the field\'s width (#1503, `crossAxisFill` → `layoutAlign: STRETCH`), spanning the 320 control rather than hugging narrower — the gap this note used to record (a `nest` cannot bind sizing, #1299, so it once sat at its natural width) is closed. The root is built at 320 (`placementWidth`, #2292) and the control fills it above its own 320 floor (`minWidth`), so an unplaced field reads at 320, a field set to fill its column stretches the control with it, and the two nested parts stretch to match, each instance FIXED across (#1751) so its text wraps at that width (#1757); `test:roundtrip` measures the stretch and the wrap on the offline host, but whether a real host keeps the stretch on a nested INSTANCE is the standing offline-arm caveat (below).',
      'A long value or placeholder WRAPS and the control grows taller (#1758), with no ellipsis on the Figma member. Measured on the offline host. A NATIVE <select> draws its selected value on one line, so the code-side reading needs the #1758 audit\'s answer for the native element.',
      'The leading glyph is a node-visibility BOOLEAN (#1331): the node is built at every member with `visible:false` and shown by the `leading icon` switch. In Figma auto-layout a `visible:false` child is EXCLUDED from the flow — it takes no space or gap — so a hidden glyph should add no gap to `content`, exactly as the absent slot did. The offline shims gate the boolean property, the built `visible=false` and the `componentPropertyReferences.visible` wiring, but NOT auto-layout\'s exclusion of invisible children: whether a real host reflows `content` when the switch toggles is a host question no Node gate answers. Symptom on a real host: a persistent gap where the hidden glyph sits, or the field not tightening when leading is off.',
    ],
    // KB select brief §13, the three-phase through-line the brief adopts as its framing.
    evolution: [
      // Moved from `contested` (#4390): decided, so it is evolution.
      FOCUS_EDGE_STATUS_NOTE,
      FOCUS_EDGE_DEFAULT_NOTE,
      // Moved from `contested` (#1716): each describes a decision already taken, so it is evolution.
      'error as a border swap vs a full validation border set — settled as text-field settles it. Until #1517 error was the ONLY status that colored the border; #1517 (owner-directed, Prism 2 parity) extended the swap to warning and success, which the token tier already emits as `border.warning`/`border.success`, so every non-default status now colors its own boundary AND carries the message.',
      'READ-ONLY KEEPS THE EDITABLE FIELD\'S BOUNDARY (owner decision, 2026-09-29, #1710). The read-only member binds `field.border.rest`, the same border as the rest and filled members, in every mode. The earlier `border.secondary` binding measured 2.69–2.81:1 on `background.secondary` in light, below the 1.4.11 floor, and `field.border.rest` is already the quietest neutral step that clears 3:1 there, so no fainter read-only edge can pass. Read-only is carried by its semantics (aria-readonly; still focusable and submitted) and by the affordances its member does not draw (no caret), not by a fainter edge.',
      'STYLING ERA (~2015–2020): custom <div> listboxes to escape the unstyleable native element, at the cost of industry-wide accessibility regressions (KB select brief §13).',
      'ACCESSIBILITY ERA (~2020–2024): headless libraries (React Aria, Radix) codify the ARIA 1.2 listbox and combobox patterns correctly, with JavaScript positioning and focus management dominating the payload.',
      'PLATFORM ERA (2025–present): the Popover API, CSS Anchor Positioning and `appearance: base-select` let a native <select> carry custom styling and rich option content, collapsing the native-versus-custom trade. Directional and unverified in the brief — the reason this def stays native-first and models only the closed control.',
    ],
  },
};
