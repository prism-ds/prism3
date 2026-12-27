/**
 * Dialog — a panel over the page that holds a short task or a decision, centered, attached to the bottom edge, filling
 * a small screen, or attached to the end edge as a side sheet (KB brief: `components/dialog.md`).
 *
 * ── THE OWNER'S SHAPE (the proposal on #2609, decided by Q303, 2026-10-14) ──────────────────────────────────
 *
 * ONE component with a `placement` axis, `center | bottom | full | end`. Q303.1 shipped it with no side placement; Q483 A
 * (#2877) added one, as a value of this axis and not a new component, and Q488 A named it `end`: the edge where the
 * writing direction ends, the right in left-to-right text and the left in right-to-left, so a `start` can join it later
 * with no rename. Center is the desktop placement and the phone default; bottom (a bottom sheet) and full (a full-screen
 * dialog) are small-viewport placements a product opts into per use; end (a side sheet) is a wide-screen placement for a
 * panel such as sign-in or filters. In code the placement can be set per breakpoint, but NOTHING SWITCHES
 * AUTOMATICALLY: a dialog stays centered on a phone unless the product chooses otherwise (Q303.7), and an end panel
 * stays an end panel. `size` (`small | medium | large`) is a CODE prop only (#3392 A, owner 2026-11-18, superseding
 * Q303/Q489 for the axis): it only set the center panel's width, so it is no variant. The designer or the container
 * sets the width, and 400 / 560 / 720px are documented as the recommended sizes; a centered member is built at 560.
 * Bottom and full are full width, full is full height too, and end is one width at full height (Q489 A). The set is
 * 4 center members + 4 bottom + 4 full + 4 end = 16. `footer` (`inline | stacked | fill | none`, Q303.6 A; `fill` by Q492 B, #2880) lays out the actions. No
 * state axis: a dialog has no hover, press or disabled of its own; its close button and footer buttons carry theirs.
 *
 * ── THE BACKDROP IS NOT IN THE COMPONENT (Q303.2 A and Q303.3 A) ─────────────────────────────────────────────────
 *
 * The panel is the component. The backdrop is `color.scrim.default`, a mode-varying fill the token tier names as the
 * modal backdrop, and in code it is the native `::backdrop`. A full-viewport fill inside the component would fix the
 * component to one screen size, so on the canvas the scrim is FURNITURE: an `_scrim-backdrop` instance the plugin draws
 * behind each center, bottom and end member (`apps/plugin/src/canvas-furniture.ts`), never a node of the set. A
 * full-screen dialog covers the page, so it has no visible backdrop (Q303.8). This is NOT `veil`: veil is a wash a designer chooses
 * over media, and the design-rebuild test's backdrop built from it is the correction the proposal opens with.
 *
 * ── CORNERS AND SIZE PER PLACEMENT (Q303.5 A, Q303.11 A as adjusted) ─────────────────────────────────────────────
 *
 * Center rounds all four corners, bottom its top two, full and end none (Q490 A: an end panel meets the top and bottom
 * of the screen, as full does), each on `radius.2xl` or `radius.none`, bound top and bottom apart (`radiusEdges`). The
 * member's size comes from `builtSize`: a center member is built at 560, the recommended medium width; a bottom or full member at 360, a
 * small phone's width and the narrowest common one above the 320px reflow floor; a full member at 640 tall too; an end
 * member at 480 wide (Q489 A) and 800 tall. Full and end grow the body to take the height, so the footer sits at the
 * bottom. The phone numbers are this build's and are held for the owner on #2609; the end member's 800 height is held
 * for the owner's visual QA on #2877. Its cap at `100vw − 48px` and the 768px width below which the docs prefer full or
 * bottom are the owner's numbers (#4976, owner decision A, 2026-12-06), and a design file, which has no viewport unit,
 * resizes an end panel on a small frame to the frame width less 48.
 *
 * ── PARTS ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * A header (the title, an optional description, and the close button: FlushIconButton (neutral), flush, medium, always
 * the `close` glyph with no swap of its own, owner 2026-10-16 on #2609 and Q385 A on #2806), an optional
 * divider above and below the body (the Divider, nested), the body (a native Figma slot, as the accordion's panel is,
 * #2417), and a footer that nests a Button group (owner decision Q363, #2661), whose slot holds the buttons. The title
 * row is the accordion's arrangement (Q262 A, #2456): the title beside the close, top-aligned, so a wrapped title keeps
 * the close beside its first line. Mints no new subcomponent.
 *
 * ── THE TITLE: ONE VARIANT PROPERTY (owner decision Q5475.2 A, 2026-12-16, #5475) ─────────────────────────
 *
 * Designers need the title only, the title with the description, the description only, or neither (the title and
 * the description stay independent, Q2 A on #2895). Two switches could not draw "neither" on the host: a layer's
 * visibility binds to one boolean, and an auto-layout frame whose children are all hidden keeps its size (#5424), so
 * the title box kept a band beside the close with both off. So Figma has one `title` variant axis instead, `title |
 * both | description | none`, and each value is drawn exactly: `none` builds no title box, `title` and
 * `description` build it with that one line, `both` with the two. `title` LEADS: it is the code default (the title
 * shown, no description), and where an update lands every member built before the axis. The title's text property
 * is named `↳ title text` in the panel, beside `↳ description text` (the `header` switch's children, #5476), so the
 * panel holds one property named `title`. In
 * code there is no `title` axis: `hideTitle` and `description` are the API, and the axis is their authoring
 * projection, as Textarea's `footer` projects `showMessage` and `showCount` (#5424).
 *
 * ── THE WALL (#2454) ───────────────────────────────────────────────────────────────────────────────────────
 *
 * Dialog is the tranche-4 def with the most behavior (`docs/41` §7). The contract below is framework-neutral: a modal
 * `<dialog>` gives the top layer, an inert page, Escape and `::backdrop`; initial focus, backdrop-click dismissal and
 * focus return are wired by the developer in plain HTML/CSS and carried by the web component (Q-BH1 A, #2454, docs/41 §7.2).
 */
import { ComponentDef } from '../component-schema';
import { motionOf } from '../motion-patterns';
import { TILE_GLYPHS } from '../tile-glyphs';
import { ESCAPE_ALREADY_USED, LONG_WORDS_BREAK, MODAL_LIVE_REGION, PANEL_EDGE, TOAST_CLEARS_FOCUS, TOAST_CLEARS_FOOTER, TOAST_OVER_DIALOG } from '../shared-rules';

export const dialog: ComponentDef = {
  id: 'dialog',
  name: 'Dialog',
  aliases: ['modal', 'sheet', 'bottom-sheet', 'full-screen-dialog', 'side-sheet', 'drawer'],
  category: 'overlay',
  status: 'draft',
  tileGlyph: TILE_GLYPHS['dialog'],
  summary: 'A panel over the page for a short task or a decision. Centered, full screen, a bottom or side sheet.',
  description:
    'A modal panel over the page for a short task or a decision the user makes before going on: a confirmation, a short form, or a choice that needs the page behind it for context. The page behind is inert until the dialog closes. Centered by default, at a small, medium or large width; on a small screen a product can open it as a bottom sheet or full screen instead, and on a wide screen as a side sheet at the end edge. A header names the task and holds the close button, the body holds the content, and the footer holds the actions. Not a toast or a banner (they do not interrupt), not a popover or a menu (they sit beside a control and do not trap focus), and not a page of its own for a long form.',

  props: [
    { name: 'open', type: 'boolean', default: false, required: false, description: 'Whether the dialog is showing. Opening it moves focus into it and makes the page behind it inert.' },
    { name: 'onOpenChange', type: 'function', required: false, description: 'Called with false on every attempt to close: the close button, Escape, a backdrop click on a standard dialog, or an action that closes it. Keep open in step with it.' },
    { name: 'title', type: 'node', required: true, description: 'The heading that names the task. It is the dialog\'s accessible name, so make it specific: "Delete this address?", not "Are you sure?". It wraps rather than truncating.' },
    // #2895 (owner Q692 A; the wireframe's Q1 A, Q4 A and Q5 A, approved 2026-11-18): a boolean, off by default, that
    // hides the title from view and keeps it as the accessible name. Named `hideTitle` by owner decision B (2026-11-18),
    // Q-CC7 A's one hidden-label convention (`hideLabel`, #3554). In Figma the `title` axis's `description` and `none`
    // stand for it (#5475, owner decision Q5475.2 A). DRAFT copy.
    { name: 'hideTitle', type: 'boolean', default: false, required: false, description: 'Hides the title from view and keeps it as the dialog\'s accessible name, for a dialog whose tabs or body name the content, such as a full-screen dialog on a small screen. An alertdialog always shows its title. Never display: none.' },
    { name: 'description', type: 'node', required: false, description: 'One or two sentences under the title that say what the dialog is for or what an action will do. Linked as the dialog\'s accessible description.' },
    { name: 'children', type: 'node', required: true, description: 'The body content. The body scrolls while the header and footer stay in place. In a window 480px tall or less, the whole panel scrolls instead.' },
    { name: 'actions', type: 'slot', anyOf: ['button', 'button-destructive', 'button-neutral'], minItems: 1, maxItems: 3, required: false, description: 'The footer buttons, one to three Button elements, laid out by a Button group. Inline and fill, the main action last (Cancel, then Save); stacked, the main action first. Fill suits two. Name each by what it does.' },
    { name: 'role', type: "enum: 'dialog' | 'alertdialog'", values: ['dialog', 'alertdialog'], default: 'dialog', required: false, description: 'dialog for a task or form. alertdialog for a confirmation that interrupts and needs an answer: it hides the close button, a backdrop click does not close it, and focus starts on the least destructive action.' },
    { name: 'placement', type: "enum: 'center' | 'bottom' | 'full' | 'end'", values: ['center', 'bottom', 'full', 'end'], default: 'center', required: false, description: 'Where the panel sits. center on every screen by default; bottom (a bottom sheet) and full (full screen) are for small screens; end (a side sheet) runs the full height of the screen at the end edge, the right in left-to-right text, 480px wide and at most the viewport width less 48px. Set per breakpoint; nothing switches automatically.' },
    { name: 'size', type: "enum: 'small' | 'medium' | 'large'", values: ['small', 'medium', 'large'], default: 'medium', required: false, description: 'The width of a centered panel. The recommended widths are 400px (small), 560px (medium, the default) and 720px (large); in a design file the designer sets the width. On a small screen a centered panel is as wide as the screen less its margins. Bottom and full panels are full width, and an end panel is 480px wide, at most the viewport width less 48px, so all three ignore it.' },
    { name: 'footer', type: "enum: 'inline' | 'stacked' | 'fill' | 'none'", values: ['inline', 'stacked', 'fill', 'none'], default: 'inline', required: false, description: 'How the actions are laid out. inline is a row at the end edge; stacked is full-width buttons, the main action on top; fill is a row whose buttons share the width equally, the main action last; none is for a dialog whose body holds its own actions.' },
  ],

  states: [],
  variants: {
    placement: ['center', 'bottom', 'full', 'end'],
    footer: ['inline', 'stacked', 'fill', 'none'],
    // The title (owner decision Q5475.2 A, 2026-12-16, #5475): what the header's title box draws. Figma only, the
    // projection of `hideTitle` and `description` (the header's THE TITLE section). `title` first, the code default.
    title: ['title', 'both', 'description', 'none'],
  },
  axisKinds: { placement: 'authoring', footer: 'authoring', title: 'authoring' },

  paintKeys: ['{slot}'],
  // The panel's padding and its three gaps follow the brand's density, one step each way, as Banner's and Toast's do
  // (#4015, owner decision A). The title-to-close gap stays at or under the padding beside it at every density.
  densitySpacing: ['placement.center.pad', 'placement.bottom.pad', 'placement.full.pad', 'placement.end.pad', 'gap', 'header-gap', 'title-gap'],

  // The brand style settings that reach this def, and where (#3698 R5: `ComponentLevers` in `component-schema.ts`).
  levers: { dialogTitleSize: { titleType: 'title-type' } },

  tokens: {
    // ── THE PANEL (the proposal's §7, approved by Q303 "all A"). Its own role over the scrim since #3049 (Q721 A,
    // Q3049.1 C): `foreground.raised` holds white in light (#3103) unless the brand's `raisedSurface` sets it to the
    // card surface or the page, and in dark it is the card, or a step past it on a black page (#5976), where the surface lift carries the elevation, and a
    // gray lighter than the black card in hc-dark (#5792).
    'fill': 'color.foreground.raised',
    'shadow': 'shadow.xl',
    // ── INK. The title in primary text, the description in secondary text, the body's placeholder in primary text.
    'label': 'color.text.primary',
    'indicator': 'color.text.secondary',
    'body': 'color.text.primary',
    // ── TYPE.
    // The title in the large label's emphasis weight, which every brand emits: the proposal drafted `type.title.sm.strong`,
    // which a brand with a single title weight (the ref-legacy-redesign example, `subtle` only) does not emit, so it would miss
    // at build time. The accordion's title met the same gap the same way (owner decision, 2026-10-11). Held on #2609.
    // The brand's Dialog title size (#2958) moves the rung, never the role: `applyDialogTitleSize` binds md or sm here.
    'title-type': 'type.label.lg.emphasis',
    'description-type': 'type.body.md.default',
    'body-type': 'type.body.md.default',
    // ── SPACE. Header to body and body to footer (DRAFT in the proposal, approved by Q303); the title to its description
    // and the title to the close button are this build's (held on #2609).
    'gap': 'space.200',
    'header-gap': 'space.200',
    'title-gap': 'space.100',
    'pad-none': 'space.0',
    // The panel padding: space.300 on a centered panel, space.200 below 480px (the proposal's §7). A bottom or full panel
    // is a small-screen placement, built at a phone's width, so it carries the small-screen padding. An end panel is a
    // wide-screen placement, 480px wide, so it carries the centered panel's.
    'placement.center.pad': 'space.300',
    'placement.bottom.pad': 'space.200',
    'placement.full.pad': 'space.200',
    'placement.end.pad': 'space.300',
    // ── CORNERS (Q303.11 A as adjusted; Q490 A): center all four, bottom the top two, full and end none.
    'placement.center.radius-top': 'radius.2xl',
    'placement.center.radius-bottom': 'radius.2xl',
    'placement.bottom.radius-top': 'radius.2xl',
    'placement.bottom.radius-bottom': 'radius.none',
    'placement.full.radius-top': 'radius.none',
    'placement.full.radius-bottom': 'radius.none',
    'placement.end.radius-top': 'radius.none',
    'placement.end.radius-bottom': 'radius.none',
  },

  anatomy: {
    root: 'panel',
    parts: {
      panel: {
        kind: 'box',
        role: 'target',
        paintSlots: ['fill'],
        elevation: 'shadow',
        radiusEdges: { top: 'placement.{placement}.radius-top', bottom: 'placement.{placement}.radius-bottom' },
        layout: { direction: 'column', align: 'start', justify: 'start', sizing: { x: 'fill', y: 'hug' } },
        // The member's size per placement (Q303.5 A, Q489 A): a centered panel's width per size, a phone's width for
        // bottom and full, a phone's height for full, and the side sheet's one width at a desktop height for end; at full
        // and end the body takes the height the header and footer do not.
        builtSize: {
          axis: 'placement',
          // #3392 A: a centered panel is built at the recommended medium width; the designer or the container sets it.
          widths: { center: 560, bottom: 360, full: 360, end: 480 },
          heights: { full: 640, end: 800 },
          grow: 'body',
        },
        padding: { block: 'placement.{placement}.pad', inlineLabel: 'pad-none' },
        gap: 'gap',
        children: ['header', 'headerDivider', 'body', 'footerDivider', 'footer'],
        note: 'The panel: the surface, its shadow and its corners. It pads the top and bottom; the header, body and footer pad their own sides, so a divider runs edge to edge.',
      },
      header: {
        kind: 'box', mirror: 'reverses',
        role: 'presentation',
        // The accordion's title row (Q262 A, #2456): the title beside the close, top-aligned, so a wrapped title keeps the
        // close beside its first line. `end`, as Slider's header (#6676): at `title=none` no title box is built to push the
        // close button across, so the row holds it at the end edge. At the other values the title box fills the row.
        layout: { direction: 'row', align: 'start', justify: 'end', sizing: { x: 'fill', y: 'hug' } },
        crossAxisFill: true,
        padding: { block: 'pad-none', inlineLabel: 'placement.{placement}.pad' },
        gap: 'header-gap',
        // Optional only so the `header` switch can hide the whole row (#4974, owner decision A): with it off the panel
        // drops the row and its gap, so the body starts at the top padding. `title=none` with `close` off alone leaves
        // the row, since a hidden child cannot hide its parent.
        optional: true,
        children: ['titleBox', 'close'],
        note: 'The header: the title and description, then the close button at the end edge. Shown by default.',
      },
      titleBox: {
        kind: 'box',
        role: 'presentation',
        layout: { direction: 'column', align: 'start', justify: 'start', sizing: { x: 'hug', y: 'hug' } },
        grow: true,
        gap: 'title-gap',
        // Built only at a `title` value that draws something (#5475, owner decision Q5475.2 A), and holding only the
        // lines that value draws, so no value leaves an empty band beside the close.
        presentWhen: { title: ['title', 'both', 'description'] },
        children: ['title', 'description'],
        note: 'The title and the description under it. It fills the header beside the close button.',
      },
      title: {
        kind: 'text',
        type: 'title-type',
        wrap: true,
        // Drawn at `title=title` and `both` (#5475): the title is always in the code, as the name; `description` and
        // `none` stand for `hideTitle` (#2895).
        presentWhen: { title: ['title', 'both'] },
        note: 'The title: the dialog\'s accessible name. It wraps onto more lines rather than truncating. Shown by default; when hidden, it keeps its text and style and still names the dialog.',
      },
      description: {
        kind: 'text',
        type: 'description-type',
        paintSlot: 'indicator',
        wrap: true,
        // Drawn at `title=both` and `description` (#5475), independent of the title (Q2 A, #2895).
        presentWhen: { title: ['both', 'description'] },
        note: 'The optional description under the title, in secondary text. Hidden by default.',
      },
      close: {
        kind: 'nest',
        // FlushIconButton (neutral), not IconButton.Neutral (Q385 A, settling Q377 A): a file built without the IconButton
        // sets still builds Dialog. The shape is flush, not round (owner QA, 2026-10-19): the bare glyph with no edge and
        // no fill, glyph ink alone moving at hover and press, and the 44×44 hit area drawn in code. Round, the first
        // build's shape, drew a circle and an edge around the X.
        nests: 'flush-icon-button',
        optional: true,
        nesting: { kind: 'nest-fixed', variant: { shape: 'flush', size: 'medium', surface: 'default', tone: 'neutral', state: 'rest' } },
        // Always the X (owner decision, 2026-10-16, #2609): the nested button's own `swap icon` is set to `close` on every
        // member (#2645), and Dialog exposes no swap of its own. A product that wants another X changes the icon set's
        // `close` glyph, or edits the component.
        overrides: { swaps: { icon: 'close' } },
        note: 'The close button: a neutral FlushIconButton, flush, medium, labeled "Close", always showing the close icon. Shown by default; an alertdialog hides it.',
      },
      headerDivider: {
        kind: 'nest',
        nests: 'divider',
        optional: true,
        nesting: { kind: 'nest-fixed', variant: { orientation: 'horizontal', inset: 'none', labeled: 'false', emphasis: 'subtle' } },
        crossAxisFill: true,
        note: 'The rule under the header, edge to edge. Off by default; in code it shows only while the body scrolls.',
      },
      body: {
        kind: 'box', mirror: 'reverses',
        role: 'presentation',
        contentSlot: true,
        // THE SCROLL REGION (G14, #3163; Q3130.8 A, at every placement): the body crops what overflows it and scrolls
        // vertically, so a long form never draws under the pinned footer. At full and end the body grows to the height
        // the header and footer leave; center and bottom hug, so it shows only once a designer fixes the height.
        clipsContent: true,
        scroll: 'vertical',
        layout: { direction: 'column', align: 'start', justify: 'start', sizing: { x: 'fill', y: 'hug' } },
        crossAxisFill: true,
        padding: { block: 'pad-none', inlineLabel: 'placement.{placement}.pad' },
        children: ['placeholder'],
        note: 'The body: a slot that holds whatever the dialog needs, and the part that scrolls. Its inline inset matches the header.',
      },
      placeholder: {
        kind: 'text',
        type: 'body-type',
        paintSlot: 'body',
        wrap: true,
        // Literal copy (DRAFT, held on #2609): a slot's text can carry no TEXT property, so the designer edits or replaces it in place.
        characters: 'Dialog content. Replace this with the text or components the dialog holds.',
        note: 'Placeholder content. Replace it with the text or components the dialog holds.',
      },
      footerDivider: {
        kind: 'nest',
        nests: 'divider',
        optional: true,
        presentWhen: { footer: ['inline', 'stacked', 'fill'] },
        nesting: { kind: 'nest-fixed', variant: { orientation: 'horizontal', inset: 'none', labeled: 'false', emphasis: 'subtle' } },
        crossAxisFill: true,
        note: 'The rule above the footer, edge to edge. Off by default, and absent when there is no footer.',
      },
      footer: {
        kind: 'box',
        role: 'presentation',
        presentWhen: { footer: ['inline', 'stacked', 'fill'] },
        layout: { direction: 'column', align: 'start', justify: 'start', sizing: { x: 'fill', y: 'hug' } },
        crossAxisFill: true,
        padding: { block: 'pad-none', inlineLabel: 'placement.{placement}.pad' },
        children: ['actionsInline', 'actionsStacked', 'actionsFill'],
        note: 'The footer: the actions, inset to match the header. Absent when there is no footer.',
      },
      // THE ACTIONS ARE A BUTTON GROUP (owner decision Q363, #2661): one nested Button group whose native `items` slot
      // holds the buttons, Cancel then Save inline and Save then Cancel stacked, with Cancel a Button.Neutral when the
      // file has it and the primary Button otherwise (the DIALOG's preference, `nestItemPrefers`, owner decision Q418: the
      // group on its own keeps the primary outline Button). One part per footer layout, because a nested instance takes
      // one coordinate and Dialog's `footer` axis is not the group's `layout` axis. Fill (Q492 B, #2880) is the group's
      // own `layout=fill`: the buttons share the footer's width equally.
      actionsInline: {
        kind: 'nest',
        nests: 'button-group',
        presentWhen: { footer: ['inline'] },
        crossAxisFill: true,
        nesting: { kind: 'nest-fixed', variant: { layout: 'inline' } },
        nestItemPrefers: { cancel: 'button-neutral' },
        note: 'The inline footer: a Button group, inline, at the end edge: Cancel, then Save.',
      },
      actionsStacked: {
        kind: 'nest',
        nests: 'button-group',
        presentWhen: { footer: ['stacked'] },
        crossAxisFill: true,
        nesting: { kind: 'nest-fixed', variant: { layout: 'stacked' } },
        nestItemPrefers: { cancelStacked: 'button-neutral' },
        note: 'The stacked footer: a Button group, stacked: Save on top, Cancel under it, both full width.',
      },
      actionsFill: {
        kind: 'nest',
        nests: 'button-group',
        presentWhen: { footer: ['fill'] },
        crossAxisFill: true,
        nesting: { kind: 'nest-fixed', variant: { layout: 'fill' } },
        nestItemPrefers: { cancelFill: 'button-neutral' },
        note: 'The fill footer: a Button group at fill, Cancel then Save, sharing the width equally.',
      },
    },
    codeOnly: [
      {
        class: 'semantics',
        disposition: 'refused',
        description:
          'role — `role="dialog"` with `aria-modal="true"` at every placement, an end panel included; the native `<dialog>` opened with `showModal()` provides both. `role: "alertdialog"` is a code prop with no Figma property: set it for a confirmation that interrupts and needs an answer. An alertdialog hides the close button (the Figma `close` toggle shows the result), keeps a backdrop click from closing it, and must hold at least one focusable control.',
      },
      {
        class: 'semantics',
        disposition: 'refused',
        description:
          'labeling — `aria-labelledby` points at the title, made a heading (`<h2>`); `aria-describedby` points at the description when there is one. With `hideTitle` the `<h2>` stays in the DOM, visually hidden (a 1px clipped box, never `display: none` or `visibility: hidden`), and `aria-labelledby` still points at it, so the labeling path is the same with the title shown or hidden; only a class changes. The hidden `<h2>` keeps its title style class. The description, when shown, takes the header\'s first line beside the close button and stays the accessible description.',
      },
      {
        class: 'keyboard-and-focus',
        disposition: 'refused',
        description:
          'focus in — on open, focus moves into the dialog: to the first control in the body for a short form; to the title (`tabindex="-1"`) when the body is long reading content, so a screen reader starts at the top; for an alertdialog, to the least destructive action (Cancel). Never to a destructive button. With `hideTitle`, never to the hidden title, which would show no focus (SC 2.4.7): to the first control in the body instead, the active tab in a full-screen dialog whose tabs name the content.',
      },
      {
        class: 'semantics',
        disposition: 'refused',
        description:
          'the hidden title on an alertdialog — an alertdialog always shows its title, the question the user answers: code ignores `hideTitle` with `role="alertdialog"` and warns in development. In Figma the `title` axis\'s `description` and `none` values are on the whole set, so the docs say so.',
      },
      {
        class: 'keyboard-and-focus',
        disposition: 'refused',
        description:
          'focus held — Tab and Shift+Tab cycle inside the dialog at every placement, and the page behind is inert. A modal `<dialog>` makes the page inert natively.',
      },
      {
        class: 'keyboard-and-focus',
        disposition: 'refused',
        description:
          'focus returned — on close, focus goes back to the control that opened the dialog. If that control is gone, to the nearest control that still makes sense, never to the page body.',
      },
      {
        class: 'keyboard-and-focus',
        disposition: 'refused',
        description:
          'Escape — closes a dialog, and closes an alertdialog as Cancel. The close button is always reachable by keyboard, so the dialog is never a keyboard trap (SC 2.1.2).',
      },
      {
        class: 'runtime-behavior',
        disposition: 'refused',
        description:
          'backdrop click — closes a dialog, never an alertdialog. Close only when the press started on the backdrop (`mousedown` target is the dialog element itself), so a text selection dragged out of the panel does not close it. A full-screen dialog has no visible backdrop; Escape and the close button still apply.',
      },
      {
        class: 'responsive-layout',
        disposition: 'unsupported',
        description:
          'scroll lock — the page behind does not scroll while the dialog is open (`html:has(dialog[open]) { overflow: hidden }`, with the scrollbar width added back as padding so the page does not shift). The body scrolls with `overscroll-behavior: contain`, so a scroll at its end does not move the page.',
      },
      {
        class: 'responsive-layout',
        disposition: 'unsupported',
        description:
          'the fill footer — the footer\'s Button group at `layout=fill`: each button takes an equal share of the width at every width, and a label too long for its share wraps inside its button (`overflow-wrap: anywhere` on the label), so both buttons grow to the same height. Nothing switches to stacked by itself: for long labels, pick `footer: "stacked"`.',
      },
      {
        class: 'responsive-layout',
        disposition: 'unsupported',
        description:
          'empty header — with `hideTitle`, no description and no close button, the header is not rendered, so the body starts at the panel\'s top padding with no gap above it. The visually hidden `<h2>` stays in the DOM, outside the header, and still names the dialog. The design file\'s `header` switch shows the same result.',
      },
      // #6035: true while the window is tall enough; `docs.implementation` holds the short-window rule. A comment, not an edit:
      // this text is in the plan digest, so changing it would mark the built set out of date with nothing drawn changed.
      {
        class: 'responsive-layout',
        disposition: 'unsupported',
        description:
          'only the body scrolls — the header and footer stay put and the body scrolls between them, so a focused field in the body is never hidden under the footer (SC 2.4.11). The panel is a flex column and the body is `flex: 1 1 auto; min-height: 0; overflow-y: auto`; in Figma the body clips and scrolls vertically at every placement. Show the two dividers only while the body overflows; in Figma they are the `dividers` toggle.',
      },
      {
        class: 'responsive-layout',
        disposition: 'unsupported',
        description:
          'per-breakpoint placement, no automatic switch — `placement` can take a value per breakpoint, but nothing switches on its own: a dialog stays centered on a phone unless the product chooses bottom or full, and an end panel stays at the end edge. A centered panel on a small screen is the viewport width less the grid margins. Bottom and full are full width; full is also full height. An end panel is full height and 480px wide, at most `100vw − 48px`, so the page shows beside it on a phone; below 768px prefer full for a form and bottom for a short list. A bottom sheet is at most 90% of the viewport height, so the page shows above it; a centered panel at most the viewport height less the grid margin top and bottom. Above that, the body scrolls.',
      },
      {
        class: 'responsive-layout',
        disposition: 'unsupported',
        description:
          'the panel padding below 480px — `space.200` instead of `space.300` on a centered or end panel when the viewport is narrower than 480px. Figma builds the bottom and full members, which are small-screen placements, with `space.200`.',
      },
      {
        class: 'motion',
        disposition: 'refused',
        description:
          'motion — the `dialog/enter` and `dialog/exit` patterns, and `dialog/bottom/*` and `dialog/end/*` for the other placements: a centered panel fades in and scales up from 96%; a bottom sheet and a full-screen dialog slide up from the bottom edge; an end panel slides in from the end edge; the backdrop fades on its panel\'s preset. On `motion.preset.surface` to open and `motion.preset.surface.exit` to close, the content on `motion.preset.fade` and `motion.preset.fade.exit`. Under `prefers-reduced-motion`, every placement and the backdrop fade only, with no slide and no scale, on each preset\'s `.duration-reduced`. Figma shows the panel at rest.',
      },
      {
        class: 'visual-treatment',
        disposition: 'unsupported',
        description:
          'the backdrop — `color.scrim.default` on `::backdrop`, at every placement but full, an end panel included. It is not part of the component: the Figma page draws it behind each example as canvas furniture.',
      },
      {
        class: 'responsive-layout',
        disposition: 'unsupported',
        description:
          'stacking — a modal `<dialog>` renders in the top layer, so it needs no z-index. Avoid opening a dialog from a dialog: replace the content or close the first.',
      },
      {
        class: 'right-to-left',
        disposition: 'unsupported',
        description:
          'right-to-left — the layout mirrors through logical properties: the close button stays at the end edge, which is the left, and the footer order mirrors. An end panel sits at the left edge and slides in from it (`inset-inline-end: 0`).',
      },
      // #2958 (owner Q588, Q588b A): one title style per brand, from the brand's dialogTitleSize setting.
      {
        class: 'brand-setting',
        disposition: 'lowered',
        description:
          'Dialog title size (the brand\'s dialogTitleSize setting) — the title binds `type.label.lg.emphasis` at Large, the default; `type.label.md.emphasis` at Medium; `type.label.sm.emphasis` at Small. One value for every dialog the brand ships, at every placement: emit the one title style, never a prop. A single dialog that needs another size is a hand override.',
      },
      {
        class: 'deferred',
        disposition: 'refused',
        description:
          'Plain HTML/CSS: wire this behavior contract up in your framework. The web component includes it. In plain HTML/CSS that covers initial focus placement, backdrop-click dismissal and focus return.',
      },
    ],
  },

  figmaProperties: {
    // #3392 A (owner, 2026-11-18): `size` is not a variant. It only set the built width, so the designer or the
    // container sets the width, and the code prop's three widths are recommendations (superseding Q303/Q489 for the axis).
    variantAxes: ['placement', 'footer', 'title'],
    gridAxis: 'footer',
    texts: {
      // `↳ title text` in the panel since #5475, beside `↳ description text`, so the `title` axis is the one property named
      // `title` (a reading for the owner, Q5475.4).
      title: { part: 'title', default: 'Dialog title', figmaName: '↳ title text' },
      description: { part: 'description', default: 'Supporting text', figmaName: '↳ description text' },
    },
    booleans: {
      // The title and the description are no switches since #5475 (owner decision Q5475.2 A): the `title` axis draws
      // them (the header's THE TITLE section). `show title` stood for `hideTitle` (#2895), and `description` for the prop.
      // #4974 (owner decision A, 2026-12-05): the whole header row, on by default. Figma-only: in code an empty header
      // is not rendered (the codeOnly note), so no prop stands for it.
      header: { part: 'header', default: true, figmaName: 'header', figmaOnly: true },
      close: { part: 'close', default: true, figmaName: '↳ close', figmaOnly: true },
      dividers: { part: ['headerDivider', 'footerDivider'], default: false, figmaName: 'dividers', figmaOnly: true, together: true },
    },
    // The title changes the header's height: each value draws what it shows, in the flow (#5475).
    footprintVaries: ['title'],
  },

  accessibility: {
    role: '`role="dialog"` with `aria-modal="true"`, or `role="alertdialog"` for a confirmation that needs an answer. A native `<dialog>` opened with `showModal()` provides the dialog role, the modal state, the top layer and an inert page.',
    wcag: [
      '1.3.1 Info and Relationships (the title is a heading and labels the dialog; the description describes it)',
      '2.1.1 Keyboard (every action, the close button included, works from the keyboard)',
      '2.1.2 No Keyboard Trap (focus is held inside on purpose, and Escape and the close button always let the user out)',
      '2.4.3 Focus Order (focus moves in on open, cycles inside, and returns to the opener on close)',
      '2.4.6 Headings and Labels (the title names the task)',
      '2.4.7 Focus Visible (every control inside shows the shared focus ring)',
      '2.4.11 Focus Not Obscured (the footer never covers a focused field, and in a window 480px tall or less the whole panel scrolls, so the field has room to show)',
      '1.4.10 Reflow (a bottom sheet or full-screen dialog keeps a 320px screen usable; an end panel is at most the viewport width less 48px)',
      '2.5.8 Target Size (Minimum) (the close button is a medium flush icon button, a 20px glyph with a 44×44px hit area in code)',
      '4.1.2 Name, Role, Value (role, aria-modal and the accessible name are set)',
    ],
    keyboard: 'Tab and Shift+Tab cycle through the controls inside the dialog. Escape closes it (an alertdialog as Cancel). Enter and Space act on the focused button.',
    focus: 'Moves into the dialog on open (the first control; the title, given `tabindex="-1"`, for long content; or Cancel in an alertdialog), stays inside while it is open, and returns to the control that opened it.',
    aria: 'aria-modal="true"; aria-labelledby pointing at the title, a heading that stays in place, visually hidden, when the title is hidden; aria-describedby pointing at the description when there is one. The close button\'s accessible name is "Close". Hide the dividers from assistive technology.',
  },

  content: {
    labelPattern: 'The title names the task or asks the question ("Delete this address?"), never "Warning" or "Are you sure?". The main action echoes the title\'s verb ("Delete address"), not "OK" or "Yes". Sentence case.',
    dialogPattern: 'A confirmation asks about the action in its title ("Delete this address?"). The body states what is lost and whether it can be undone. The destructive button repeats the verb ("Delete address") beside Cancel or a named way out ("Keep address"), and focus starts on that way out. Leave the close button off an alertdialog, so the user answers it.',
  },

  // #822 (shape C). The description's 2-sentence budget is its prop's own "one or two sentences"; the title states no
  // number, so it has no budget. The body is the native slot box, the one region that scrolls.
  contentModel: {
    title: { kind: 'text', overflow: 'wrap' },
    description: { kind: 'text', budget: { unit: 'sentences', target: 2 }, overflow: 'wrap' },
    children: { kind: 'region', part: 'body', overflow: 'scroll' },
    actions: { kind: 'items' },
  },

  docs: {
    usage: 'Use a Dialog when the user must make a decision or finish a short task before going on, and needs the page behind for context: a confirmation, a short form, a choice. Center it on every screen by default; on a small screen, open it as a bottom sheet for a short choice within thumb reach, or full screen for a form that needs the whole screen. On a wide screen, open a panel the user works in beside the page, such as sign-in or filters, at the end edge; below 768px, prefer full for a form and bottom for a short list. In a design file, which has no viewport unit, resize an end panel on a small frame to the frame width less 48px, for example 327px on a 375px frame. Use role alertdialog for a confirmation that interrupts, such as deleting something. Turn the title off only when tabs or a heading in the body already name the content, most often in a full-screen dialog or a bottom sheet; the title still names the dialog for assistive technology.',
    do: [
      'Name the task in the title, and the action in the main button',
      'Keep the close button on a standard dialog',
      'Put the main action last in an inline or fill footer (Cancel, then Save), and on top when stacked',
      'Use the fill footer for two buttons that share the width, such as Clear all and Apply, and stacked for long labels',
      'Put anything the user must see or act on while the dialog is open in the dialog itself, not in a toast',
      'Let only the body scroll, and keep the footer in view, in a window taller than 480px',
      'Turn the header off for a menu or drawer panel. Turning off the title and close alone leaves its space.',
    ],
    implementation: [
      'Return focus to the control that opened the dialog, or to the nearest one that makes sense if it is gone',
      'When the window is 480px tall or less (@media (max-height: 480px)), let the whole panel scroll, header and footer included: put overflow-y: auto on the panel, and let the body take its full height with no scroll of its own. At 400% zoom a 1280×800 screen is 320×200 CSS px, where a pinned header and footer leave the body no height, and the field with focus can\'t be seen',
      'Close on the backdrop only when the press started there, so selecting text never closes the dialog. Put the padding on an element inside the `<dialog>`: a press on its own padding looks like a press on the backdrop',
      'Stop the page behind from scrolling while the dialog is open',
      'Keep the close button at the end edge when the header shows no title and no description, with justify-content: flex-end on the header row: nothing beside the button pushes it there',
      MODAL_LIVE_REGION,
      TOAST_OVER_DIALOG,
      TOAST_CLEARS_FOOTER,
      TOAST_CLEARS_FOCUS,
      PANEL_EDGE,
      ESCAPE_ALREADY_USED,
      LONG_WORDS_BREAK,
      'Move the panel\'s padding and gaps one step on the spacing scale with the brand\'s density: a centered panel\'s padding is 24px at the default density, 20px at compact and 32px at spacious, and below 480px it is 16, 12 and 20px',
    ],
    dont: [
      'Use a dialog for a passing message. Use a toast or a banner.',
      'Open a dialog from a dialog. Replace the content or close the first.',
      'Put a long, multi-step form in a dialog. Give it a page.',
      'Focus a destructive button when the dialog opens — Enter would then confirm the destructive action',
      'Build the backdrop into the panel. It is the page\'s scrim, behind the dialog.',
      'Use an end panel for navigation that stays open beside the page. It is a modal dialog and makes the page inert.',
      'Make an end panel an alertdialog. A confirmation belongs in the center.',
      'Hide the title of an alertdialog. Its title is the question the user answers.',
    ],
    contentGuidelines: 'Titles are specific and in sentence case. Body text is short and states the consequence of an action, especially one that cannot be undone. Buttons are named by what they do.',
  },

  ai: {
    primaryPurpose: 'Interrupt the page for a short task or a decision the user must make before going on.',
    whenToUse: 'A confirmation, a short form or a choice that needs the page behind it for context, and that the user must finish or dismiss before going on.',
    avoidWhen: 'The message is passing and needs no answer (a toast or a banner), the content belongs beside a control (a popover or a menu), the task is long or has many steps (a page of its own), or the content can sit in the page (an accordion).',
    commonPartners: ['button', 'button-neutral', 'button-destructive', 'flush-icon-button', 'divider', 'text-field', 'select', 'checkbox-group', 'radio-group'],
    triggerKeywords: ['dialog', 'modal', 'bottom sheet', 'full-screen dialog', 'side sheet', 'drawer', 'confirmation', 'alert dialog', 'popup'],
    generationPriority: 2,
  },

  composition: {
    composesWith: ['flush-icon-button', 'divider', 'button-group'],
    alternativeTo: ['accordion', 'toast', 'banner', 'popover'],
    replacesPatterns: ['a div overlay with a z-index and a hand-written focus trap', 'a backdrop built from a veil'],
    supersededBy: [],
    planned: [],
  },

  // #2857 phase 2 (Q-PT2 A): the motion field names its patterns, and its prose is generated from them.
  motion: motionOf(['dialog/enter', 'dialog/exit', 'dialog/bottom/enter', 'dialog/bottom/exit', 'dialog/end/enter', 'dialog/end/exit'], { reduceMotion: 'A fade is not movement, and it keeps the cue that a layer opened or closed.' }),

  notes: {
    projection: [
      'An end panel\'s cap, `100vw − 48px`, has no form in Figma, which has no viewport unit: the end members are built 480 wide, and on a small frame the designer resizes the instance to the frame width less 48 (327 on a 375 frame). A `maxWidth` of 480 would cap only an instance that fills a wider auto-layout frame, and a side sheet sits at the frame edge, so the shell carries no cap (#4976).',
    ],
    contested: [
      'HELD FOR THE OWNER (#2609): the bottom and full members\' build size (360 wide, and 640 tall for full), the title-to-description gap (space.100) and the title-to-close gap (space.200), the body placeholder copy, and the description text property\'s Figma name ("description text").',
      'HELD FOR THE OWNER\'S VISUAL QA (#2877): the end member\'s build size (480 wide, 800 tall).',
      'The close button sits at the header\'s top edge, beside the first line of the title, without an offset that centers it on that line: whether the title moves down to center on the 44px button is held for the owner\'s visual QA.',
    ],
    unverified: [
      'That the native slot keeps a designer\'s body content across a placement or footer switch in every Figma plan, as it does across the accordion\'s expansion switch.',
      'That a real Figma host keeps `clipsContent` and `overflowDirection = VERTICAL` on the body\'s native slot, and that its content then scrolls in a prototype (#3163). The component shim models both writes; no live file has read them back yet.',
    ],
    evolution: [
      'Owner decision A (2026-12-22, #4015): the panel\'s padding, the gap between the header, body and footer, the title-to-close gap and the title-to-description gap follow density. They were fixed, so a compact brand\'s buttons tightened inside an unchanged panel. At a bottom or full placement the gap equals the padding at every density, as Q303 approved it.',
      'Owner decision A (2026-12-05, #4974): a Figma-only `header` switch on the header row, on by default. A pilot found that turning off both `show title` and `close` leaves the header band and the panel\'s gap above the body, because a hidden child cannot hide its parent; the switch hides the whole row. In code an empty header is not rendered, and the visually hidden title stays outside it as the name.',
      'Owner decision Q5475.2 A (2026-12-16, #5475): a Figma-only `title` variant axis, `title | both | description | none`, replaces the `show title` and `description` switches. On the host a layer\'s visibility binds to one boolean and a frame whose children are all hidden keeps its size, so with both switches off the title box kept a band beside the close. Each value draws exactly what it shows, and `none` builds no title box. The title\'s text property is named `↳ title text` in the panel. Both switches and the rename are in the ledger, so Update file re-maps placed instances; in code `hideTitle` and `description` are unchanged.',
      'Owner decision Q692 A (2026-10-25, #2895), the wireframe approved on every call (2026-11-18): a `show title` boolean, on by default, hides the title from view and keeps it as the accessible name (Q1 A); its code prop is `hideTitle`, off by default (owner decision B, 2026-11-18), the one hidden-label convention of Q-CC7 A. The description stays independent and moves up beside the close (Q2 A); the header collapses to its content (Q3 A); every placement takes it, the docs recommending it for full and bottom (Q4 A); an alertdialog always shows its title, code ignoring the prop and warning in development (Q5 A); the header divider is unchanged (Q6 A); the hidden title is a visually hidden `<h2>` that `aria-labelledby` still points at, and focus on open goes to the first body control (Q7 A). It replaces the hand-hidden title layer from the library page rebuild.',
      'Owner decision Q3130.8 A (2026-11-03, #3130; G14, #3163): the body is the scroll region at every placement. It clips and scrolls vertically, so a pinned footer never covers overflowing content; at full and end it takes the height the header and footer leave.',
      'Owner decisions: the proposal on #2609 (one component, the anatomy, the tokens, the accessibility contract), and Q303 (2026-10-14): no side or drawer placement; `placement` center, bottom or full, with no automatic switch; the backdrop `color.scrim.default` as canvas furniture and `::backdrop`; def-level widths; footer inline, stacked or none; Escape, close and backdrop click dismiss a dialog, and an alertdialog only through its buttons or Escape; `role` a code prop that hides close on an alertdialog; close on by default; corners per placement; the names and aliases; the placeholder wording.',
      'Owner decision (2026-10-16, #2609): the close button is always the X. It shows the close icon on every member, and Dialog has no icon swap property; a product that needs another X changes the close glyph in its icon set or edits the component.',
      'Owner decision Q385 A (2026-10-16, #2806), settling Q377 A on #2609: the close button is a neutral FlushIconButton, not an IconButton.Neutral, so a file without the IconButton sets still builds Dialog. It is round at medium, the closest match to the earlier ghost medium IconButton.',
      'Owner QA (2026-10-19): the close button takes the flush shape, not round. The X is the bare glyph with no edge or fill, and its 44×44px hit area is drawn in code.',
      'Owner decision Q363 (2026-10-16, #2661): the footer is a nested Button group whose native slot holds the buttons, replacing two fixed nested Buttons per layout. Cancel reads "Cancel" and Save "Save"; Cancel is Button.Neutral when the file has it and the primary Button otherwise (Q363.8 as amended, Q386), and since Q418 that is the Dialog\'s own preference on its nest of the group, which on its own keeps the primary outline Button; the `actions` prop is a slot of one to three Button elements (Q363.10 A).',
      'Owner decision Q483 A (2026-10-20, #2877), amending Q303.1: a side placement, as a value of `placement` and not a new component, for a sign-in or filter panel that slides in from the edge. Q488 A: it is `end`, the writing direction\'s end edge. Q489 A: one width, 480px, and no size, so 18 members. Q490 A: every corner square. Q491 A: reduced motion stays instant at every placement, and the contract no longer calls it a fade. Q492 A: the existing footers (an equal-width footer is #2880). Q493 A: the aliases side-sheet and drawer. Still a modal dialog with the scrim behind it.',
      'Owner decision Q-M5 A (2026-11-07, #3413; #3488), amending Q491 A: under reduced motion every placement and the backdrop fade only, on `motion.duration-reduced.normal`, instead of opening and closing at once. A fade is not vestibular motion, and an instant swap of a full-screen layer loses the cue that a new layer opened. The movement is substituted, not deleted (`prism3-motion` R7), as Toast already does.',
      'Owner decision Q721 A (2026-10-27, #3049; Q3049.1 C, Q3049.2 A, Q3049.3 A, Q3049.4): the panel fills with its own role, `color.foreground.raised`, not the card surface. It holds the card surface unless the brand sets `raisedSurface` to `page` or `white`, which acts in light and hc-light only, so every dialog keeps its lift in dark.',
      'Owner decision (2026-12-22, #3103), amending Q3049.4: an unset `raisedSurface` is `white`, not `card`, so in light and hc-light the panel is white unless the brand sets the card surface or the page. Dark modes are not part of this setting, and the panel gets no border.',
      'Owner decision Q492 B (2026-10-20, on #2877), built on #2880 with every recommendation accepted (2026-10-21): a fourth footer, `fill`, in the order inline, stacked, fill, none, that nests the Button group at `layout=fill` on every placement. The halves stay equal at every width and a long label wraps inside its button; nothing switches to stacked by itself, and the docs say to pick stacked for long labels. One to three buttons, as the `actions` slot allows, two being the case it is for. The defaults are Cancel then Save, with Cancel a Button.Neutral where the file has it.',
      'Owner decision A (2026-12-06, #4976): no API change for an end panel on a phone. The end panel stays 480px wide, at most `100vw − 48px`, now stated in the `size` and `placement` prop text as well as under 1.4.10 Reflow; below 768px the docs prefer full for a form and bottom for a short list; and the usage tells a design file to resize an end panel on a small frame to the frame width less 48 (327 on a 375 frame). The 48px gutter and the 768px width are the owner\'s numbers, no longer held for the visual QA on #2877. A start-edge navigation drawer (Q488) is left for the navigation drawer work.',
      'Owner decision #3392 A (2026-11-18), superseding Q303/Q489 for the axis: `size` is not a variant. It changed only the centered panel\'s built width, so Dialog is one set of 16 members, the designer or the container sets the width, and 400, 560 and 720px are the recommended sizes. The code prop stays. An Update file moves each existing `size=medium` member off the axis in place and removes the `size=small` and `size=large` members.',
    ],
  },
};
