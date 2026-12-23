/**
 * Switch.Control — the ATOMIC track-and-thumb (#1354, the #1226/#1330 mechanism a third time). The
 * painted pill, its traveling thumb and the focus ring — extracted from `switch` so the labeled Row
 * NESTS it rather than redraws it, exactly as `checkbox` nests `checkbox-control`. A fix to the track
 * (its border weight, its fill grammar) or the thumb (its travel) now propagates to the Row by
 * single-sourcing rather than by a copy kept in step by hand.
 *
 * KB brief: `components/switch.md` — the control and atomic primitive of the brief's decomposition.
 *
 * ── THE COMPOSITION CHECK #1354 REQUIRED, ANSWERED FROM THE REGISTRY ───────────────────────────────
 *
 * The owner's precondition: build the nest-exposed split ONLY if something actually NESTS a
 * switch-control. `checkbox-control` exists because the checkbox ROW nests it (`grep nests:` →
 * `checkbox.ts` is its one nester, the group #901 still unbuilt). Measured here the same way: the
 * switch was ALREADY a row that contains a control subtree (`row → trackBox → track → {thumb,
 * focusRing}`), the identical shape checkbox had before #1226 split it. So the split produces a
 * genuine nester — the switch Row nests ONE `switch-control` in flow, `nest-exposed`, exactly as the
 * checkbox Row nests `checkbox-control`. The composition check PASSES: this atom has a consumer (the
 * Row), and the family stays uniform (checkbox and radio split, switch splits).
 *
 * ── WHAT MOVED HERE, AND WHY THE ROW STILL EXISTS ──────────────────────────────────────────────────
 *
 * Everything that PAINTS the control: the track (fill + border), the thumb (the traveling indicator
 * disc) and the focus ring, rooted at `track`. The Row keeps what is the Row's — the label, the
 * label-to-control gap, the row's floor, and the `trackBox` line-box wrapper that centers the control
 * against the first line of a wrapping label (#1201). This atom knows nothing about labels or hit
 * targets; it is a pill that paints itself and moves its own thumb.
 *
 * ── THE THUMB TRAVELS, AND THAT IS WHAT MADE THE SPLIT THE LAST ONE (#990) ──────────────────────────
 *
 * A switch is the first component where a part's POSITION is a function of a variant axis — the thumb
 * declares `positionWhen: { selection: { off: 'start', on: 'end' } }`, one part in two places. The
 * travel projects onto the TRACK's `primaryAxisAlignItems` (Figma has no per-child main-axis offset),
 * which is why the track must be `fixed` along that axis, bind its own `width`, and carry the thumb as
 * its ONLY flow child. `checkbox-control`'s header closed by saying switch "stays out of scope — its
 * thumb moves between selection values, an unsolved positioning wall that splitting would inherit
 * without addressing." #990 solved the wall; this def is the split that header deferred.
 *
 * ── HOW OFF AND ON ARE TOLD APART, WITH NO GLYPH IN THE THUMB (owner, 2026-12-21, #5564) ─────────
 *
 * The thumb is a plain disc in every state. Three cues separate off from on, and none is a glyph:
 *
 *   thumb position   start at off, end at on. It alone meets WCAG 1.4.1 (Use of Color).
 *   track color      off `foreground.secondary`, on `interactive.primary.fill.selected`, 3.22:1 or more apart.
 *   stroke           off draws the 1px stroke, on draws none (the error edge draws on both).
 *
 * AT `disabled` the track is one color at both values, and so is the thumb, so only thumb position and the stroke
 * (off has it, on has none) tell the two apart. The owner accepted that on #5564. For assistive technology the state
 * is the host input's native `checked`, announced "on" or "off"; nothing drawn here carries it.
 *
 * HISTORY. From #1354 the thumb carried a check at on and an X at off (Prism 2's handle), behind the `showStateLabel`
 * prop and the `state icon` Figma boolean, shown by default from 2026-09-28. The owner removed them: each glyph painted
 * the track's color, a role that is not an icon's, and thumb position already carried the state. An update drops the
 * property (`COMPONENT_RENAMES`) and the two layers, and keeps the set, its members and every other override.
 *
 * The thumb still takes the `indicator` slot, as radio's dot does (#933: the track owns `fill`, and two boxes cannot
 * claim one slot).
 *
 * ── THE PAINT GRAMMAR, FILLS AND GEOMETRY ARE `switch`'s, VERBATIM ──────────────────────────────────
 *
 * Axis-led (`{selection}.{slot}.{state}` first), the `selection` exemption in `lint-paint.ts`'s
 * `NON_FAMILY_AXES`, the deliberately ASYMMETRIC rim (off track keeps its border, on track drops it —
 * #1011, and the trap `switch.ts`'s contested note documents at length), the selection-keyed thumb ink,
 * the load-bearing border (2px from #1228, 1px since #5472), `radius.round`, and the `control.size.*` track/width/thumb/inset
 * bindings (#900, #951, #997, #1425). The GEOMETRY is where #1425 diverges from a verbatim extraction:
 * the switch reads its OWN tier fields (`track` height, `thumb`) rather than borrowing the square-control
 * `height`/`dot` a checkbox/radio reads — the split that scaled the track to Prism 2's 32px track and 24px thumb
 * and clears the hit-target floor. Since #5185 the thumb is the track less the owner's inset on each side (28px on
 * the 32px track). The PAINT is still a verbatim extraction of the painted
 * surface from `switch`, the same way `checkbox-control` was of `checkbox`. The reasoning for each lives
 * in `switch.ts` history and is not restated.
 *
 * ── THE OFF TRACK IS A LIGHT SURFACE WITH A DARK THUMB, IN EVERY BRAND (owner, 2026-09-28) ─────────
 *
 * The off track used to borrow the neutral BUTTON fill (`interactive.neutral.fill.*`), which the
 * `neutralEmphasis: 'strong'` lever darkens into a near-black button (Ref Legacy master theme: #2D2C2C). On a
 * brand-neutral action palette the on track is near-black too (#34383D), so off and on read the same —
 * the owner's finding. The off track now reads `foreground.secondary` (`background.tertiary` until the owner moved
 * component fills off the page ladder, 2026-12-08, #5185), a surface step no interactive lever moves; it keeps a 1px stroke in `field.border.rest` (the 1.4.11 boundary, the same role the fields a switch
 * sits beside draw their edge in; owner, 2026-12-18, #5472, which replaced the 2px `interactive.neutral.border.*` rim); and the off THUMB
 * is DARK, in the matching selection mark (`interactive.neutral.indicator.*`, #3346) — Material 3's unselected
 * shape (its handle and track outline share one `outline` role) and Prism 2's (#C6C6C6 track, #6A6A6A
 * handle). Measured over the token-contract corpus, prism3 and the Ref Legacy master theme, every mode:
 *
 *   off thumb on off track   12.36–21:1   (Ref Legacy master light 15.99:1, prism3 light 14.04:1)
 *   off track vs on track     3.22–15.95:1 (Ref Legacy master light 15.95:1, prism3 light 5.65:1)
 *   off border vs the page   15.98–21:1 (measured on the retired `interactive.neutral.border.rest`; the stroke is
 *                            `field.border.rest` now, held at 3:1 against the page and `background.secondary` by the test arm in `test.ts`; it
 *                            reads 2.78–2.92:1 on `background.tertiary` in light and dark, accepted by the owner on #5549)
 *
 * High-contrast modes flatten every surface step to the page, so the off track is page-colored
 * there and the border and thumb carry it.
 *
 * ── OFF HOVER AND PRESSED NOW SHOW A CHANGE, in the stroke and the thumb (owner, 2026-12-18, #5472) ──
 *
 * This replaces, for the switch, the 2026-09-28 decision that off hover and pressed show no visible change (on #1765;
 * checkbox and radio at unchecked keep it). The track FILL still holds its rest value: the tier has no surface step
 * darker than `tertiary`, and the overlay wash REPLACES a box's fill rather than layering on it (a 10% wash over the page
 * reads LIGHTER than `tertiary`). What responds is the stroke and the thumb. The stroke is 1px `field.border.rest` at
 * rest and `field.border.hover` on hover; the field border has no pressed role, so pressed holds the hover value. The
 * thumb is `interactive.neutral.indicator.rest` / `.hover` / `.pressed`. No halos. No new token, so no name moves.
 *
 * CONTRAST IS HELD AT REST. Hover and pressed are momentary, so the 3:1 floor applies to the rest pairs (off stroke
 * against the page and `background.secondary`, with 2.78–2.92:1 on `background.tertiary` accepted by the owner on #5549; off thumb on the track, and the on pairs). The thumb
 * contrast figures in this header are measured at rest. The on thumb on the pressed on track dips below 3:1 in the dark
 * modes (2.28–2.44:1, #5473); that is by design under the same rule, and #5473 is not fixed here.
 *
 * THE THUMB'S CLEARANCE FROM THE STROKE (#5471). The inset is counted from the track's OUTER edge, and the stroke is
 * drawn inside it, so the gap between thumb and stroke is the inset less the stroke width. At the 1px stroke the gap is
 * 1px on the 16, 24, 32 and 40px tracks (inset 2) and 2px on the 48px track (inset 3). The 16 and 24px tracks were inset 1
 * and touched the stroke until the owner chose inset 2 for them (#5471, option B): their thumbs are 12 and 20px.
 *
 * THE ON THUMB. It is `primary.on-fill` on the on track, 4.56–19.36:1 in every mode (prism3 light 7.82:1, dark 4.58:1).
 * Before #1763 the dark modes measured 2.32–2.62:1 here: `fill.selected` walked a lighter step than the `fill.rest`
 * the ink is gated against. Since 2026-09-29 (owner) `fill.selected` takes the rest step, so the on track is the
 * brand's rest fill and the pair clears in every mode. The cost, measured: in `dark` the on track sits closer to the
 * dark off track: 3.22–14.01:1 across modes (minimal dark 3.22:1), after #1773 gated every page fill against
 * `background.tertiary` too — it read 2.71:1 in prism3 dark and ref-standard dark before that. Thumb position still
 * carries the state.
 */
import { ComponentDef } from '../component-schema';
import { motionOf } from '../motion-patterns';
import { TILE_GLYPHS } from '../tile-glyphs';
import { CHECKED_IN_CONTRAST_THEMES } from '../contrast-rules';

export const switchControl: ComponentDef = {
  id: 'switch-control',
  name: 'Switch.Control',
  aliases: ['switch-track', 'toggle-control', 'switch-atom'],
  category: 'form',
  status: 'draft',
  tileGlyph: TILE_GLYPHS['switch-control'],
  summary: 'Switch track, thumb and focus ring. Nested by a switch row; no label.',
  description:
    'The atomic switch control — the painted pill track, its traveling thumb and the focus ring, and nothing else. Nested by the labeled Switch.Row rather than placed on its own: it carries no label, no description and no hit-target padding, so a standalone use needs an external aria-label. Carries the two-value selection axis (off / on) whose thumb position is the part that varies (off and on differ by thumb position, track color and stroke; in the error status, by thumb position and track color; when disabled, by thumb position and stroke), the off-track border that is load-bearing for WCAG 1.4.11, and the 1px control border.',

  // The atom's surface, not the field's. No `label`, no `description`, no form wiring — those are the
  // Row's.
  props: [
    { name: 'checked', type: 'boolean', required: false, description: 'The on/off appearance. Driven by the host row — a bare Switch.Control is styled by the coordinate, not wired to state here. The flip is immediate by the Row\'s contract; this atom only renders the two positions.' },
    { name: 'size', type: "enum: 'small' | 'medium'", values: ['small', 'medium'], default: 'medium', required: false, description: 'Two rungs, not three: switches rarely warrant a large. Scales the track\'s height and length and the thumb\'s diameter. All read control.size.*, which moves a rung with brand density; icon.size.* would measure the wrong thing. The host row passes its own size through by follow.' },
    { name: 'disabled', type: 'boolean', default: false, required: false, description: 'The disabled skin — a contrast-exempt fill/border/thumb treatment. Set on the host, followed here.' },
    // THE FIELDS' VALIDATION API (owner Q354, #2751), projected as the `status` axis, its first two values only.
    { name: 'validation', type: "enum: 'default' | 'error'", values: ['default', 'error'], default: 'default', required: false, description: 'The validation status. error draws the danger border on the track at every interaction state; default is neutral. Set by the host row and followed here.' },
    { name: 'aria-label', type: 'string', required: false, description: 'Required only for a genuinely standalone control with no host row to name it — the Row provides the accessible name, so a nested control must not double-label.' },
  ],

  // The five that paint. `read-only` and `pending` are field/row-level concerns (the Row decides them,
  // and the brief recommends a lock affordance / a spinner swap respectively), so the atom carries no
  // treatment and does not list them — exactly as `checkbox-control` drops `read-only`. `error` is NOT a
  // state (owner Q354, #2751): validation is the `status` axis, as on the fields and the checkbox.
  states: ['rest', 'hover', 'pressed', 'focus-visible', 'disabled'],

  // `size` and `selection` — the two the control actually varies by. `[off, on]` is the family decision
  // `switch` took against the ARIA recommendation (argued at length in `switch.ts` history): the values
  // describe what is on screen, and `role="switch"` is announced "on"/"off". No indeterminate — a switch
  // is uncompromisingly binary. No tone/emphasis, no surface/inverse axis (#871).
  // `status` is the fields' validation axis (owner Q354, #2751), its first two values only.
  variants: {
    selection: ['off', 'on'],
    size: ['medium', 'small'],
    status: ['default', 'error'],
  },
  // WHEN each axis changes (#1611): runtime axes are held to one footprint, authoring axes are not.
  // `selection` is the live toggle; `status` changes as validation runs and only recolors the border.
  axisKinds: { size: 'authoring', selection: 'runtime', status: 'runtime' },

  // Axis-led, most specific first — checkbox's grammar, which radio and switch inherit. `selection`
  // leads; the bare `{slot}` answers the bindings outside the grammar (`disabled.*`,
  // geometry). `lint-paint.ts` arm 1 exempts `selection` in `NON_FAMILY_AXES`.
  // The STATUS template leads (owner Q354, #2751), four segments for `checkbox-control`'s reason: the danger
  // edge wins over the selection's border at every non-disabled state, and `default` falls through.
  paintKeys: ['{status}.{selection}.{slot}.{state}', '{selection}.{slot}.{state}', '{selection}.{slot}', '{slot}'],

  tokens: {
    // ── THE OFF TRACK — a LIGHT SURFACE STEP, not the neutral button fill (owner, 2026-09-28; the
    // header). `foreground.secondary` (#5185) is a step the `neutralEmphasis` lever does not move, so the off
    // track stays light in every brand. No `.hover`/`.pressed` fill: they fall through to this rest fill,
    // so the FILL does not step on hover or pressed (see the header for why the overlay wash cannot serve). The
    // STROKE and the thumb do respond (owner, 2026-12-18, #5472). The BORDER is load-bearing, not decorative — the
    // track fill measures 1.00–1.38:1 against the page, and this stroke carries 1.4.11 at rest. It is the field's own
    // edge role: `field.border.rest`, `field.border.hover` on hover, and the same hover value on pressed (the field
    // border has no pressed role).
    'off.fill': 'color.foreground.secondary',
    'off.border': 'color.field.border.rest',
    'off.border.hover': 'color.field.border.hover',
    'off.border.pressed': 'color.field.border.hover',
    // The OFF thumb — DARK on the light track (12.36–21:1 at rest), in the neutral selection mark (#3346). The mark,
    // not the border, so a brand that quiets its outline edges never thins the thumb below 3:1 on its track. Not
    // `neutral.on-fill`: that ink flips light when `neutralEmphasis: 'strong'` darkens the neutral fill. Keyed by
    // selection because no single ink bounds both tracks. It responds on hover and pressed (owner, 2026-12-18, #5472);
    // the 3:1 floor is held at rest, the other two states are momentary.
    'off.indicator': 'color.interactive.neutral.indicator.rest',
    'off.indicator.hover': 'color.interactive.neutral.indicator.hover',
    'off.indicator.pressed': 'color.interactive.neutral.indicator.pressed',

    // ── THE ON TRACK — the brief's "stark track-color contrast". `fill.selected` resolves to the rest step
    // (#1763), the step `on-fill` is contract-checked against, so the thumb clears 4.5:1 in every mode.
    // NO STRUCTURAL BORDER (#1011): a fill at 3.91–19.36:1 against the page IS the boundary, so a
    // same-family border beside it can only agree invisibly or disagree visibly — the asymmetry with the
    // off track that `switch.ts`'s contested note documents as the trap not to "fix for consistency".
    'on.fill': 'color.interactive.primary.fill.selected',
    'on.fill.hover': 'color.interactive.primary.fill.hover',
    'on.fill.pressed': 'color.interactive.primary.fill.pressed',
    // The ON thumb — `primary.on-fill` on the on track, 4.56–19.36:1 in every mode (#1763: 2.32–2.62:1 in
    // dark before `fill.selected` took the rest step).
    'on.indicator': 'color.interactive.primary.on-fill',

    // ── THE ERROR EDGE (owner Q354, #2751) — `status=error`, the look the old `error` state had: the danger
    // border on the track, off and on. Bound per selection and per non-disabled state, so it holds while
    // the pointer moves and while the track has focus. A border role, never an icon or text role (Q346).
    'error.off.border.rest': 'color.border.danger',
    'error.off.border.hover': 'color.border.danger',
    'error.off.border.pressed': 'color.border.danger',
    'error.off.border.focus-visible': 'color.border.danger',
    'error.on.border.rest': 'color.border.danger',
    'error.on.border.hover': 'color.border.danger',
    'error.on.border.pressed': 'color.border.danger',
    'error.on.border.focus-visible': 'color.border.danger',

    // ── FOCUS RING — on the TRACK, never the thumb (the thumb moves). The CONTROL ring
    // (`focus.ring.offset`), not a field's flush one. 4.56–5.88:1 against the page.
    'ring-width': 'focus.ring.width',
    'ring-offset': 'focus.ring.offset',

    // ── DISABLED SKIN (contrast-exempt, 1.4.3). The thumb sits ON the track's fill, so it takes the
    // `on-fill` disabled ink. The track and the thumb are one color each at off and on, so a disabled switch shows its
    // state by thumb position and the stroke (off has one, on has none), accepted by the owner on #5564.
    'disabled.fill': 'color.disabled.fill',
    'disabled.border': 'color.disabled.border',
    'disabled.indicator.on-fill': 'color.disabled.on-fill',

    // ── GEOMETRY. `radius.round` gives the pill (and the round thumb), resolving to `dimension.128` —
    // the same token radio uses for its circle: a pill and a circle are both "round as the shape allows".
    'radius': 'radius.round',
    // The load-bearing border, 1px (owner, 2026-12-18, #5472; it was the 2px `thick` of #1228). Drawn INSIDE the track's
    // edge, so the thumb's clearance from it is the inset less this width (the header, #5471).
    'border-width': 'border-width.hairline',

    // ── THE TRACK'S TWO DIMENSIONS AND THE THUMB'S ONE — #900's third instance, rebased by #1425 onto the
    // switch's OWN tier fields. `control` is the track HEIGHT (`control.size.*.track` — Prism 2's 32px
    // toggle at `md`, NOT the smaller square-control `height` the switch used to borrow, which was the
    // undersize #1425 corrects). `track` is the WIDTH (`control.size.*.width` = 2× the track height, the
    // field-convergent 2:1 ratio). `control.size.*` and NOT `icon.size.*`: the glyph grid is fixed
    // 16/20/24 in every brand, the control ladder shifts a rung with density (aurora is a full rung smaller).
    'size.small.control': 'control.size.sm.track',
    'size.medium.control': 'control.size.md.track',
    'size.small.track': 'control.size.sm.width',
    'size.medium.track': 'control.size.md.width',
    // The THUMB's diameter — the track less the owner's inset on each side (`control.size.*.thumb`, #5185; 20px small and
    // 28px medium at comfortable since #5471), separate from radio's `dot` (#1425). At full size the thumb reads as the moving element
    // and the border stops reading heavy.
    'size.small.dot': 'control.size.sm.thumb',
    'size.medium.dot': 'control.size.md.thumb',
    // THE THUMB'S CLEARANCE FROM THE TRACK'S ENDS (#997), read as the track's UNIFORM padding, so the padded inner box
    // is one thumb tall and one thumb short of the track's length (the travel). The owner's values (2026-12-08, #5185):
    // 2px at small and at medium (1px at small until #5471), set in the tier (`SWITCH_INSET_RUNGS`, `scale.ts`), not as an override here.
    'size.small.inset': 'control.size.sm.inset',
    'size.medium.inset': 'control.size.md.inset',
  },

  // ── ANATOMY ────────────────────────────────────────────────────────────────────────────────────
  //
  // The atom is the pill and its contents, rooted at `track`. The thumb is ONE part whose POSITION
  // varies (`positionWhen`), not two parts that take turns — a code projection reads one element that
  // translates. The thumb is a plain disc with no children (#5564). The focus ring is an absolute sibling nesting the shared `focus-ring`, on the TRACK (a ring
  // traveling with the thumb would read as two indicators).
  anatomy: {
    root: 'track',
    parts: {
      // THE PAINTED TRACK — the pill, and the only part that carries `fill` and `border`. NOT SQUARE:
      // `height` is the control rung, `width` is twice it. FIXED on both axes, which the thumb's travel
      // requires and `anatomyErrors` checks from both sides (a hugging or filling track makes `start` and
      // `end` the same place; a second flow child makes the alignment move the group). The BORDER is
      // load-bearing (no fill clears 3:1 at any brand; this border clears it at all four). Its `justify`
      // is the FALLBACK the thumb overrides per coordinate (`positionWhen`): `start` here, projected
      // `MAX` at `selection=on`. Uniform `inset` padding clears the thumb at both ends (#997).
      track: {
        kind: 'box', mirror: 'reverses',
        role: 'target',
        paintSlots: ['fill', 'border'],
        height: 'size.{size}.control',
        width: 'size.{size}.track',
        radius: 'radius',
        strokeWidth: 'border-width',
        padding: { block: 'size.{size}.inset', inlineLabel: 'size.{size}.inset' },
        layout: { direction: 'row', align: 'center', justify: 'start', sizing: { x: 'fixed', y: 'fixed' } },
        children: ['thumb', 'focusRing'],
        // Maintainer detail, out of the reader caption (#3610): The pill AND the nominal hit-target marker (the real
        // hit target is the whole labeled ROW, which lives on `switch-row`; `role: target` is here only because the
        // schema requires exactly one per anatomy — the same nominal marker `focus-ring`'s `ring` part and `checkbox-
        // control`'s `control` carry). Its two dimensions are two decisions: 2:1 is the ratio the field converges on,
        // and it is the tier's.
        note: 'The pill-shaped track, twice as wide as it is tall; a person clicks the whole labeled row, not the track alone.',
      },
      // THE THUMB. A filled `box` claiming `indicator` (radio's dot took the slot first; #933's rule is
      // that two boxes cannot divide one slot, and the track owns `fill`). It travels (`positionWhen`),
      // and it draws no glyph (#5564, the header). `size` (both axes from one variable) plus round `radius`
      // is a circle at any rung; FIXED on both axes.
      thumb: {
        kind: 'box',
        role: 'presentation',
        paintSlots: ['indicator'],
        size: 'size.{size}.dot',
        radius: 'radius',
        layout: { direction: 'row', align: 'center', justify: 'center', sizing: { x: 'fixed', y: 'fixed' } },
        // THE TRAVEL (#990). Two values, two positions, one part. Projected onto the TRACK's main-axis
        // distribution, the only main-axis placement Figma's auto layout offers.
        positionWhen: { selection: { off: 'start', on: 'end' } },
        // Maintainer detail, out of the reader caption (#3610): The thumb — ONE part whose position varies, not two
        // that take turns. Its fill is selection-keyed (no single ink bounds both tracks). It clears the track's ends
        // at both extremes (#997: the track's uniform `inset` padding). Its slide is motion and has no expression here; what this schema carries is the two endpoints.
        note: 'The thumb, which moves from one end of the track to the other; its position shows the state.',
      },
      // Radio's / switch's ring, on the TRACK. The two insets SUM in the executor, siting the ring at
      // -(2+2) = -4 so the visible gap is a full 2px (#801). FIXED at `surface=default` (#1134): this def
      // has no `surface` axis, so there is no host coordinate to pass through.
      focusRing: {
        kind: 'absolute',
        when: 'focus-visible',
        nests: 'focus-ring',
        inset: 'ring-offset',
        strokeInset: 'ring-width',
        nesting: { kind: 'nest-fixed', variant: { surface: 'default' } },
        // Maintainer detail, out of the reader caption (#3610): An absolutely-positioned sibling nesting the shared
        // `focus-ring` component, inset from the TRACK so the ring surrounds the pill. On the track and never the
        // thumb: the thumb moves, and an indicator that moves with it competes with the one thing that signals state.
        note: 'The shared focus ring, drawn around the track on keyboard focus, never around the moving thumb.',
      },
    },
    codeOnly: [
      {
        class: 'right-to-left',
        disposition: 'unsupported',
        description:
          'RTL — logical properties reverse the track\'s row, so the thumb\'s `on` position is the inline end (the left) and its travel reverses with it. Figma members are drawn left to right.',
      },
      // MUST LEAD with the term — `figmaPropertyErrors` matches an admission by its first word (#563).
      {
        class: 'not-projected',
        disposition: 'refused',
        description:
          'read-only — deliberately not a state of this atom. It is the field/row-level concern the brief calls "the awkward one" (a lock affordance, not an ink — and the one candidate token, `color.border.secondary`, resolves to the same step as the rest border in all four brands). The Row decides it.',
      },
      {
        class: 'not-projected',
        disposition: 'refused',
        description:
          'pending — a THUMB SWAP (a spinner replaces the thumb) and an `aria-busy` lock, not a skin. `button` spells exactly this as an `overlay` part (#848), so the mechanism exists and the part is unauthored here — a second concern in the PR that split the control.',
      },
      {
        class: 'motion',
        disposition: 'refused',
        description:
          'THE THUMB\'S TRAVEL AS MOTION. `positionWhen` states WHERE the thumb is at each coordinate; the slide between them is the animation the component is most recognized by, and a Figma member is static. The code contract is the `motion` block (KB switch brief §8).',
      },
      {
        class: 'hit-target',
        disposition: 'unsupported',
        description:
          'THE WHOLE-ROW HIT TARGET. A bare track is 24px tall at `small` and 32px at `medium` in every corpus brand (the density-windowed `control.size.*.track` ladder runs 16–40px, so a compact `small` track is 16px, under SC 2.5.8\'s 24px minimum on its own). The accessible target is the labeled ROW, which is `switch-row` and not this atom, at every density. This def is nested, never placed alone, precisely so the target is supplied one level up.',
      },
    ],
  },

  figmaProperties: {
    // BOTH axes; `selection` is NOT optional — the thumb's `positionWhen` is keyed on it, so an
    // unprojected `selection` would build every member with the thumb at the track's declared `justify`. `status` is orthogonal to the states (owner Q354, #2751):
    // 2 selections × 2 sizes × 2 statuses × 5 states = 40 members. The set used to carry `state=error` (24
    // members); `COMPONENT_RENAMES` moves each of those onto `status=error, state=rest` in place.
    variantAxes: ['selection', 'size', 'status'],
    stateAxis: { name: 'state', values: ['rest', 'hover', 'pressed', 'focus-visible', 'disabled'] },
    // No `texts` (no text part), no `swaps` (the thumb is geometry this def owns), no `slotAxes`, and no `booleans`:
    // the `state icon` boolean went with the glyphs (owner, 2026-12-21, #5564; `COMPONENT_RENAMES` drops it).
  },

  accessibility: {
    role: 'The visual control only — the accessible switch role, name and checked state (announced "on"/"off", never "checked") belong to the host input the Row wires. A standalone use must supply role and name itself.',
    wcag: [
      '1.4.1 Use of Color (thumb position distinguishes on from off, in every state, disabled included)',
      '1.4.11 Non-text Contrast (the off-track border, load-bearing, held at rest) / 2.4.13 Focus Appearance (the nested ring, offset, ≥3:1, as intent)',
      '4.1.2 Name, Role, Value (carried by the host; this atom is presentational when nested)',
    ],
    keyboard: 'None of its own — the atom is not a tab stop. Focus, Space-to-toggle and the tab order belong to the host input; the ring here renders the host\'s :focus-visible state.',
    focus: 'The nested focus ring surrounds the track on :focus-visible, never the thumb (the thumb moves, so a ring traveling with it reads as two indicators). Offset, keyboard traversal only.',
    aria: 'When nested in a host row, the host provides the accessible name through aria-labelledby — never double-label. The role is switch, announced "on"/"off"; putting aria-pressed on it corrupts the announcement (that is a toggle button). The native checked state on the host input is what tells assistive technology on from off; nothing drawn in the control carries it. The danger border at status=error is never the only signal: the host row sets aria-invalid and its message names the error.',
  },

  content: {
    labelPattern: 'None — the atom carries no label. The setting name and its rules live on Switch.Row (switch-row).',
    errorPattern: 'None of its own — the error boundary is the status=error danger border the host row sets; the message is the Row\'s.',
  },

  docs: {
    usage: 'Do not place this on its own. It is the track-and-thumb Switch.Row nests, so a fix to its border weight or its fill grammar reaches the row without being copied. Build it before the row that nests it (the nest resolves by name against the live file). A standalone use is only for a control with an external label and its own aria wiring.',
    do: [
      'Let thumb position carry the state; track color and the stroke support it, and a disabled switch keeps only thumb position and the stroke',
      'Supply an external `aria-label` only when using the control genuinely alone',
    ],
    implementation: [
      'Nest this from Switch.Row rather than redrawing the track per host',
      'Let the host row pass selection and state through, and follow its size, so the nested control tracks the row',
      CHECKED_IN_CONTRAST_THEMES,
    ],
    dont: [
      'Place a bare track as the clickable element — the labeled row is the hit target, and a compact small track (16px) is under the SC 2.5.8 minimum on its own',
      'Double-label a nested control — the host row already provides the accessible name',
      'Put the focus ring on the thumb — it moves, so the indicator would travel with it',
      'Hardcode "On"/"Off" text beside the control — thumb position and the role announcement carry it',
    ],
    contentGuidelines: 'The atom has no copy of its own; all label, description and error text belongs to the row that composes it.',
  },

  ai: {
    primaryPurpose: 'Render the atomic switch control — the painted pill, its traveling thumb and the focus ring — for a host row to nest.',
    whenToUse: 'Inside Switch.Row, the common case. On its own only with an external label and its own ARIA wiring.',
    avoidWhen: 'You want the labeled case (that is Switch.Row), a staged binary submitted with a form (Checkbox.Row / Checkbox.Control), or a mutually-exclusive one-of-many (Radio.Control). Never place a bare track as the clickable element — the hit target is the labeled row.',
    commonPartners: ['switch-row', 'focus-ring'],
    triggerKeywords: ['switch control', 'switch track', 'toggle control', 'switch thumb', 'toggle handle'],
    generationPriority: 6,
  },

  composition: {
    composesWith: ['focus-ring'],
    alternativeTo: ['checkbox-control', 'radio-control'],
    replacesPatterns: [
      'the painted track and thumb inlined in a switch row',
    ],
    supersededBy: [],
  },

  // KB switch brief §8. The keys are the schema's (`enter` / `exit` / `reduceMotion`); the thumb slide is a
  // state transition, so it is carried in `reduceMotion` beside its reduced form, button's precedent.
  // #2857 phase 2 (Q-PT2 A): the motion field names its patterns, and its prose is generated from them.
  motion: motionOf(['switch/toggle'], { enter: 'The thumb travel is the receipt that the immediate change registered. Translate the thumb (`transform`) toward the inline end: `translateX` does not mirror, so reverse its sign in right-to-left text. Never animate width or layout, and do not spring it.', reduceMotion: 'On an async toggle the thumb snaps to the new position and a spinner cross-fades onto it; if the change fails, the thumb slides back.' }),

  notes: {
    contested: [
      'THE ATOM IS A SEPARATE COMPONENT rather than kept inline in the row, and the #1354 precondition made it earn that: the split was built ONLY after confirming the switch Row nests it (the composition check), which it does — the switch was already a row containing a control subtree, the shape checkbox had before #1226. The rejected alternative (keep the track inline and let the family diverge) is exactly the per-def duplication #1011 found had shipped the identical fill/border pairing across three defs.',
      'THE THUMB CARRIES NO GLYPH (owner, 2026-12-21, #5564, option A), replacing the 2026-09-28 decision to show a check at on and an X at off by default. Off and on are told apart by thumb position, track color and the stroke, and at disabled by thumb position and the stroke alone, which the owner accepted. The rejected alternatives: hide the glyphs by default and keep the switch for them (their colors still needed an answer), a knockout (a drawing capability the projector does not have), new icon roles at the same values (new token names), or existing icon roles (the check changes color in 21 or 34 of 44 brand and mode cells, and the disabled glyph all but disappears).',
      'THE OFF TRACK IS A LIGHT SURFACE STEP (`foreground.secondary` since #5185; `background.tertiary` before) WITH A DARK THUMB, not the neutral button fill (owner, 2026-09-28). The neutral button fill is the one the `neutralEmphasis` lever darkens, and under `strong` emphasis on a brand-neutral action palette it made the off and on tracks both near-black (Ref Legacy master theme: #2D2C2C off, #34383D on). A surface step no interactive lever moves keeps off light in every brand; the dark thumb in the border\'s ink is Material 3\'s unselected shape and Prism 2\'s. The cost: the off FILL does not step on hover or pressed (no darker surface step exists, and the overlay wash replaces a fill rather than layering on it); the stroke and the thumb carry hover and pressed since 2026-12-18 (#5472).',
    ],
    unverified: [
      'A DISABLED SWITCH WITH NO GLYPH IS UNVERIFIED BY EYE at its smallest size. Compact density `small` is a 16px track with a 12px thumb, where the thumb\'s 16px travel and the 1px stroke are all that separate off from on. The contrast figures are computed; nothing has been rendered on a real host.',
      'THE THUMB IS SELECTION-KEYED — the off thumb is the dark `interactive.neutral.indicator.rest`, the on thumb the light `primary.on-fill`; no single ink bounds both tracks. This def adopts Prism 2\'s TREATMENT — light filled off track, bordered off state, darker handle — through semantic tokens rather than its literal values.',
      'READ-ONLY AND PENDING BIND NOTHING here and are not even states of the atom — they are the Row\'s (a lock affordance; a spinner swap). Recorded so nobody reads their absence as an oversight.',
      'THE INHERITED FOCUS-RING BINDING is now two layers deep (#1280/#1290), the same as `checkbox-control`: the ring is nested inside the track and the track inside the row, so an inherited dimension binding would have to be cleared twice. The symptom to look for: a nested ring sitting at the md control height instead of hugging the track.',
    ],
    // KB switch brief §13, the items this atom carries: the on/off affordance and the role that announces it.
    evolution: [
      // Moved from `contested` (#4390): decided, so it is evolution.
      'THE OFF FILL HOLDS ITS REST VALUE; THE STROKE AND THUMB RESPOND (owner, 2026-12-18, #5472, replacing the 2026-09-28 "off hover and pressed show no visible change" for the switch). The tier has no surface step darker than the off track, and the interactive overlay wash REPLACES a box\'s fill (one `fills` array) rather than layering on it, so a 10% wash over the page would read lighter than `tertiary`. The stroke steps `field.border.rest` to `field.border.hover` (pressed holds hover: the field border has no pressed role) and the thumb steps `neutral.indicator.rest` / `.hover` / `.pressed`. Hover and pressed are momentary and exempt from 3:1; the floor is held at rest. The rejected alternative was a new darker surface role, a token mint and a CONTRACT MINOR; the owner chose no new token.',
      '2026-11 (#3346): the off thumb follows `interactive.neutral.indicator.rest`, the selection mark, which matches the label\'s color, so a brand\'s outline-edge setting never reaches it. It bound `interactive.neutral.border.rest`, and a quieter outline edge measured 2.78–2.92:1 against the off track.',
      'THE ON/OFF AFFORDANCE SIMPLIFIED across the field (KB switch brief §13): Material dropped its in-thumb icon emphasis, and thumb position plus track color now carry the state, with hardcoded On/Off text rejected. This atom followed on 2026-12-21 (#5564): it drew a check and an X from #1354, on by default from 2026-09-28, and draws neither now.',
      '`role="switch"` MATURED from a newer role backed by checkbox fallbacks into the standard that distinguishes a switch from a checkbox in assistive tech (KB switch brief §13). The atom is presentational; the host row carries the role.',
      '2026-12-08 (#5185, owner): the off track binds color.foreground.secondary, a surface step, off the page ladder. It resolves to the value background.tertiary held in every example brand, so no example moves; in the Ref Legacy master theme it is one step lighter (off thumb on off track 15.99:1, was 14.05:1). The inset is the owner\'s 1px small and 2px medium, so the thumb grows to 22 and 28px.',
      '2026-12-18 (#5472, owner): the off stroke is 1px `field.border.rest` / `field.border.hover` (pressed holds hover), not the 2px `interactive.neutral.border.*` rim; the off thumb binds `interactive.neutral.indicator.rest` / `.hover` / `.pressed`, so it responds. The off fill still holds its rest value. Hover and pressed are momentary and exempt from 3:1; the floor is held at rest. The pressed on-thumb dip in the dark modes (#5473) is by design. No new token.',
    ],
  },
};
