/**
 * Banner — a persistent message in the page flow about an important state, with an optional action.
 * KB brief: `components/banner.md`.
 *
 * ── THE OWNER'S SHAPE (the proposal on #2579, approved as recommended by Q327, 2026-10-16) ─────────────────────
 *
 * Four tones (`info | success | warning | danger`, FieldMessage's statuses and Badge's status tones less neutral),
 * one emphasis per brand (the Banner style below, never a variant), and an `edge` axis for placement: `contained` (a rounded
 * box inside a section) or `full-bleed` (a page-top bar: square, built wider, edged top and bottom only; Q533.4, built on its
 * recommended answer for review). 4 × 2 = 8 members. No size axis (the brief
 * names none; density moves the spacing) and no state axis: a banner is not interactive, its buttons are.
 *
 * ── PAINT ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * The fill is the tone's subtle surface (`color.foreground.{tone}-subtle`, which the token tier already describes as
 * the banner surface), the edge a full 1px border in the tone's BORDER role (`color.border.{tone}`, Q327.8 A), and the
 * glyph the tone's ICON role. A border never binds an icon or text role (Q346), so the edge and the glyph are two
 * bindings even where they resolve alike. The title and the body are `color.text.primary` (Q327.4 A): the tone stays
 * on the glyph and the edge. `test.ts` holds every pair to its floor as literals across every example brand × mode.
 *
 * The brand's Banner style (#2924, owner Q693 A, Q707 A) moves the fill only: Tinted (the default) binds the tint above;
 * Outlined binds the page color, `color.background.primary`, and keeps the edge, the glyph and the inks. `applyBannerStyle`
 * rebinds the `<tone>.fill` keys before projection. Bold (#3038, owner decisions of 2026-12-30) fills the four status tones with
 * their solid color, draws everything on them in the color contracted to it, and shows no edge; neutral stays as at Tinted (Q2
 * B). The nested title, link, action and close take that color through `hostInk` (`levers.bannerStyle.boldInks` below).
 *
 * ── PARTS ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * The tone glyph (one vector part templated on the tone, `status-{tone}-solid`: FieldMessage's mark per status in the
 * solid form, so a danger banner and an errored field show the same shape), the content (a text column holding the title and the
 * body, then the action beside it or under it, #5047 below), and a close button (FlushIconButton (neutral), flush, small, always the `close` glyph with no swap: Q386 on
 * #2808; flush per owner QA 2026-10-19, as Dialog's close). The action is ONE nested text Button, small, off by default
 * (owner QA Q533.1: no second action, no outline button, no Button group; the owner's research found no banner with
 * two actions). It is the standard Button with its label in the banner's own text color, on every tone and in every state
 * (`hostInk`; owner decisions 2026-12-22 on #5047 and #3038). Before, it was Button.Neutral when the file had it
 * (Q386 on #2808) and the brand-colored Button otherwise. Mints nothing.
 *
 * ── #3225 (owner decisions 2026-11-01: Q-BN2.1–.3 A, Q-BN2.4 B, Q-BN3 all A, Q-BN4 all A) ───────────────────────────
 *
 * BODY TEXT. The body was a native slot whose placeholder an agent could not set so that it persisted. It is now a text
 * part, `bodyText`, driven by the `body text` property (code `children`), beside the slot, which stays for rich content
 * behind the Figma-only `rich body` toggle and holds nothing by default. `body` (on by default) hides the sentence when
 * the slot is used: one Figma boolean cannot invert, so "text or slot" takes two toggles. The slot part is renamed
 * `body content` (#5577, owner; `richBody` until then) so its SLOT property no longer takes the name `body`, which the
 * boolean needs (a set holds one property per name). The panel shows it as `↳ body content`, under `rich body`. Update carries placed instances across (`slot-text` in `component-renames.ts`).
 *
 * NEUTRAL. A fifth tone, last on the axis so info stays the default: `foreground.primary` fill (the first surface step;
 * `background.secondary` until the owner moved component fills off the page ladder, 2026-12-08, #5185), `border.tertiary`
 * edge, `text.primary` ink, and no glyph (a neutral message carries no status). 5 × 2 = 10 members.
 *
 * INLINE LINK. One Link (inline, default weight, medium), off by default; never on with the action (Q533.1's one action, by
 * type in code and by test and docs in Figma). In code it follows the body's last word. In Figma it sat there too, after a
 * body text that hugged up to a max width frozen at build, until #5047 (below) put it on its own line.
 *
 * ── #3038: THE NEUTRAL TONE'S ICON (owner decision 2026-12-30) ─────────────────────────────────────────────────────────
 *
 * A neutral banner can show the info glyph, off by default, in every Banner style. One switch has one default for the whole set,
 * and `icon` is on, so the neutral tone has a cell and a switch of its own. Its ink is `color.icon.primary`, as strong as the
 * words: the info blue would claim a status. It is keyed `indicator`, not `icon`, which stays the mark of a status.
 *
 * ── #5047: WHERE THE ACTION SITS (owner decisions 2026-12-21 and 2026-12-22) ─────────────────────────────────────────
 *
 * ONE WIDTH RULE. `content` is a row that wraps: the text column, then the action. The action sits at the end of the row,
 * centered on the text block, while the text keeps 200px, and moves under the text otherwise. 200 in both Figma and code:
 * Figma holds a minimum width even in a row narrower than it, so the 320 first decided cut the text off on a phone
 * (measured on a live file). `actions-gap` is the space between the two lines, so it shows only when the action is under.
 *
 * THE BODY TEXT FILLS ITS COLUMN (owner answer A). A max width frozen at build ran up to 196px under an action beside it.
 * The cost, accepted: in Figma the inline link sits on its own line under the text; code keeps it after the last word.
 *
 * ── #2456: THE TITLE IS THE SHARED `Title`, NESTED (owner decision 2026-12-26) ──────────────────────────────────────────
 *
 * Body, medium, bold: the type and the ink the title had as a text of its own. NOT EXPOSED (Q-TR7 A): its text is edited on the
 * layer, as the action's label is, so the panel lists the `title` switch and no title text. The row still lines up by baseline.
 * `titleRow` (`title-row.ts`) isn't used: it centers a glyph on the title's line, and a banner can hide its title.
 */
import { ComponentDef } from '../component-schema';
import { TILE_GLYPHS } from '../tile-glyphs';
import { LONG_WORDS_BREAK, MODAL_LIVE_REGION } from '../shared-rules';

export const banner: ComponentDef = {
  id: 'banner',
  name: 'Banner',
  aliases: ['alert', 'callout', 'inline-alert'],
  category: 'feedback',
  status: 'draft',
  tileGlyph: TILE_GLYPHS['banner'],
  summary: 'A persistent message in the page flow about an important state, with an optional action.',
  description:
    'A message that sits in the page flow and stays until the user dismisses it or the condition clears: a page-level error, a service notice, an announcement, or the result of a process that has to stay visible. Because it is part of the page and the tab order, it can carry an action: a button beside the text, or under it when the banner is narrow, or a link at the end of the sentence. Four status tones, each with its own glyph shape, so the tone is never carried by color alone, and a neutral tone for a message that carries no status, with no glyph unless you turn one on. Contained inside a section, or full width at the top of a page. Not a toast (it does not go away by itself), not a field message (that belongs to one field), and not a dialog (it does not block the page).',

  props: [
    { name: 'tone', type: "enum: 'info' | 'success' | 'warning' | 'danger' | 'neutral'", values: ['info', 'success', 'warning', 'danger', 'neutral'], default: 'info', required: false, description: 'How serious the message is. Sets the fill, the edge and the glyph. Match it to the message: danger for an error that blocks the user, warning for a risk, success for a finished process, info for other status news, and neutral for a message with no status, such as an announcement or a membership offer. Neutral sits on the secondary background with a neutral edge, and shows no glyph unless icon is set.' },
    { name: 'edge', type: "enum: 'contained' | 'full-bleed'", values: ['contained', 'full-bleed'], default: 'contained', required: false, description: 'contained is a rounded box with an edge on all four sides, inside a section or card. full-bleed is a bar across the top of the page, for a message about the whole app: square corners, and an edge on the top and bottom only, so it runs edge to edge.' },
    { name: 'title', type: 'node', required: false, description: 'A short heading that names the issue ("Payment failed"), with no period at the end. When present, it labels the banner\'s region.' },
    { name: 'children', type: 'node', required: true, description: 'The body: what happened and what to do next, in one or two sentences. Usually plain text; it can hold a short list or other rich content instead. Never repeat the title.' },
    { name: 'headingLevel', type: "enum: 2 | 3 | 4 | 5 | 6", values: ['2', '3', '4', '5', '6'], default: '2', required: false, description: 'The heading level of the title, matched to where the banner sits in the page outline, so the outline stays in order.' },
    { name: 'icon', type: 'node | boolean', required: false, description: 'A node replaces the tone glyph, and false hides it in a dense layout. The neutral tone shows no glyph by default: true gives it the info glyph, in the text color. The glyph is hidden from assistive technology in every case.' },
    { name: 'actions', type: 'node, never with link', required: false, description: 'One flush text Button that resolves the message, with its label in the banner\'s text color on every tone. The label keeps that color on hover, focus and press. Never show it disabled: leave the action out until it can run. It sits at the end of the row, centered on the text, while the text keeps 200px, and moves under the text when the banner is narrower, where its label lines up with the text. Name it by what it does ("Retry", "Update billing"). A banner carries one action at most, so a banner with actions takes no link.' },
    { name: 'link', type: '{ label: string; href: string }, never with actions', required: false, description: 'A link at the end of the body sentence, for a one-line message whose action goes somewhere ("Faster checkout by becoming a member. Join"). It renders as an inline Link, underlined, appended to the body paragraph, and wraps with it. The design file shows it on its own line under the body text; in code it follows the last word. A banner carries one action at most, so a banner with a link takes no actions. Name the outcome where it fits ("Become a member").' },
    { name: 'dismissible', type: 'boolean', default: false, required: false, description: 'Whether the banner shows a close button. Set it together with onDismiss. Leave a banner about a condition that still blocks the user not dismissible.' },
    { name: 'onDismiss', type: 'function', required: false, description: 'Called when the close button is pressed. Remove the banner, store the dismissal so it does not return on reload, and move focus to a sensible place.' },
    { name: 'announce', type: "enum: 'auto' | 'none'", values: ['auto', 'none'], default: 'auto', required: false, description: 'Whether a banner inserted after the page loads is announced: auto announces it through a live region, assertively for danger and politely otherwise. A banner present when the page loads is never announced; it is read in order.' },
  ],

  states: [],
  variants: {
    // `neutral` last (Q-BN3.2 A): info stays the code default and the first value.
    tone: ['info', 'success', 'warning', 'danger', 'neutral'],
    // #3392 (owner decision 2026-11-04): named for what it changes, the corners and which sides are edged, not
    // for a width (#3383's rule); renamed from `width` / `full`, and existing Figma instances migrate in place.
    edge: ['contained', 'full-bleed'],
  },
  // A banner's tone changes live (a process going from running to failed), so `tone` is runtime and holds one footprint:
  // the glyph is the same size in every tone. `edge` is chosen where the banner is placed.
  axisKinds: { tone: 'runtime', edge: 'authoring' },

  paintKeys: ['{tone}.{slot}', '{slot}'],

  // The brand style settings that reach this def, and where (#3698 R5: `ComponentLevers` in `component-schema.ts`).
  levers: { bannerStyle: {
    fills: ['info.fill', 'success.fill', 'warning.fill', 'danger.fill', 'neutral.fill'],
    // #3038: what each nested part takes on a solid fill, which it can't know it sits on. The action's icon is its spinner.
    boldInks: { title: { text: 'label' }, link: { text: 'label', ring: 'icon' }, action: { text: 'label', icon: 'icon', ring: 'icon' }, close: { icon: 'icon', ring: 'icon' } },
  } },

  tokens: {
    // ── PAINT per tone (Q327: subtle only, a full 1px border in the tone). The border is the BORDER role (Q346).
    // The brand's Banner style (#2924) rebinds these: `applyBannerStyle` moves the fills at Outlined, and at Bold the status
    // tones' fill, edge, glyph and words (#3038).
    'info.fill': 'color.foreground.info-subtle',
    'info.border': 'color.border.info',
    'info.icon': 'color.icon.info',
    'success.fill': 'color.foreground.success-subtle',
    'success.border': 'color.border.success',
    'success.icon': 'color.icon.success',
    'warning.fill': 'color.foreground.warning-subtle',
    'warning.border': 'color.border.warning',
    'warning.icon': 'color.icon.warning',
    'danger.fill': 'color.foreground.danger-subtle',
    'danger.border': 'color.border.danger',
    'danger.icon': 'color.icon.danger',
    // #3225 (Q-BN3.1 A, Q-BN3.3 A): the neutral tone. The first surface step (#5185; it was the page's secondary ground,
    // the same value in every example brand) and the neutral edge contracted at the
    // non-text bar (#2569, #6691); no glyph, so no `neutral.icon`.
    'neutral.fill': 'color.foreground.primary',
    'neutral.border': 'color.border.tertiary',
    'neutral.indicator': 'color.icon.primary',   // #3038: its optional glyph
    // ── INK (Q327.4 A): the title and the body in primary text, in every tone.
    'label': 'color.text.primary',
    'body': 'color.text.primary',
    // ── TYPE (the proposal's §5).
    'body-type': 'type.body.md.default',
    'glyph-size': 'icon.size.md',
    // The close button's cell (#5047): the small flush FlushIconButton's own 20px, so the cell adds no width.
    'close-size': 'icon.size.sm',
    'border-width': 'border-width.hairline',
    // ── THE WIDTH FLOOR (#2971, owner decision 2026-10-23, Q2971.1–3 A): one minimum for both widths, the narrowest column
    // (`container.min`, 320, the reflow width), so a narrow host no longer wraps the body to a sliver.
    'min-width': 'container.min',
    // ── THE EDGE'S SIDES (Q533.4, built on its recommended answer): contained is edged all round; full-bleed is a page-top bar,
    // edged top and bottom only, so it runs into the page's sides. The top and bottom bind `border-width` on both.
    'edge.contained.edge-side': 'border-width.hairline',
    'edge.full-bleed.edge-side': 'border-width.none',
    // ── CORNERS (the proposal's §5, DRAFT): contained rounds, full-bleed is square.
    'edge.contained.radius': 'radius.md',
    'edge.full-bleed.radius': 'radius.none',
    // ── SPACE (the proposal's §5, DRAFT). In `densitySpacing`: the padding; the glyph to the content, which is also the text
    // to an action beside it; and the text to an action under it. The title to the body is FIXED at 4px: one step down at compact would be
    // 2px, under the 4px gap floor (owner, 2026-09-29).
    'pad': 'space.200',
    'gap': 'space.150',
    'content-gap': 'space.050',
    'actions-gap': 'space.150',
    // No offset: the title's line is as tall as the body's, so the glyph and the close button center on it as they do on
    // the body's first line (#5483). It was 4px under the 14px title. The key stays, so an update writes the 0.
    'title-offset': 'space.0',
    // #3225 (DRAFT): the space between the body text and the inline link: about one word space, and since #5047 the step
    // between their two lines in Figma. Fixed, as the title-to-body step is, so density does not move it.
    'link-gap': 'space.050',
    // ── THE NESTED ACTION'S CODE-SIDE HIT AREA (owner decision C1, #5047): at least 44×44 where the banner leaves room,
    // stopping at the midpoint of the gap to a neighboring target. Not emitted and not in the token contract;
    // `lint-hit-target.ts` (NESTED_ACTION_HOSTS) measures the room the banner leaves it at each density.
    'action-hit-target': 'space.550',
  },
  densitySpacing: ['pad', 'gap', 'actions-gap'],

  anatomy: {
    root: 'container',
    parts: {
      container: {
        kind: 'box', mirror: 'reverses',
        // The paint and geometry owner, in the schema's sense; the banner takes no focus (FieldMessage's reading).
        role: 'target',
        paintSlots: ['fill', 'border'],
        // The glyph, the content and the close button, aligned on the text's FIRST baseline (#5047, owner answer A): on one
        // line all three share a center, and on several the glyph and the close button stay beside the first. A glyph has no
        // baseline, so each sits in a cell with an invisible line of the body type. Measured on a live file: Figma follows
        // the first line through the nested frames, on one line, on three, and with the action under the text.
        layout: { direction: 'row', align: 'baseline', justify: 'start', sizing: { x: 'fill', y: 'hug' } },
        // Built at 480 contained (the proposal's §9) and 960 full-bleed (Q533.4, built on its recommended answer), so the page-top
        // bar reads wider on the canvas; a host stretches the instance either way.
        builtSize: { axis: 'edge', widths: { contained: 480, 'full-bleed': 960 } },
        // The floor (#2971): every member holds at least `container.min` (320) under a host that narrows it.
        minWidthKey: 'min-width',
        padding: { block: 'pad', inlineLabel: 'pad' },
        gap: 'gap',
        radius: 'edge.{edge}.radius',
        strokeEdges: { top: 'border-width', right: 'edge.{edge}.edge-side', bottom: 'border-width', left: 'edge.{edge}.edge-side' },
        children: ['iconCell', 'neutralIconCell', 'content', 'closeCell'],
        note: 'The banner: the tone\'s tinted surface (the page color when the brand\'s Banner style is Outlined, the solid tone when it is Bold) with a 1px edge in the tone\'s border color, transparent in Bold, drawn inside so it adds no size. Contained: rounded, edged all round. Full-bleed: a square bar, edged top and bottom only.',
      },
      // THE CELLS (#5047): a square the glyph's own size over one invisible letter, which gives the row a baseline to align by.
      // The two cells and their letters carry no `note`, so the anatomy list and the usage panel name only what a reader sees.
      iconCell: {
        kind: 'box',
        role: 'presentation',
        optional: true,
        size: 'glyph-size',
        layout: { direction: 'row', align: 'center', justify: 'center', sizing: { x: 'fixed', y: 'fixed' } },
        presentWhen: { tone: ['info', 'success', 'warning', 'danger'] },
        children: ['iconLine', 'toneGlyph'],
      },
      iconLine: {
        kind: 'text',
        type: 'body-type',
        strut: true,
        characters: 'x',
        presentWhen: { tone: ['info', 'success', 'warning', 'danger'] },
      },
      // The solid form of FieldMessage's glyph per status (#2925, owner decision Q2 A, 2026-12-19: the banner draws `status-<tone>-solid`; Toast followed on #5483 and FieldMessage and Progress stay on the line forms), each named for its tone (#5123): the
      // exclamation in a triangle for a warning and in a circle for danger, the field convention (owner decision Q-N3 B,
      // 2026-12-07). Until #5123 the two were the other way round.
      // ONE TEMPLATED PART (#2797, owner decision Q3 A, 2026-12-20: no value-to-glyph map). `resolveGlyph` fills `{tone}`
      // with the member's tone, and the four tones' glyph names are `status-<tone>-solid`, so the part needs no map and no
      // part per tone. `presentWhen` leaves neutral without one (a neutral message carries no status): a tone added to it
      // with no `status-<tone>-solid` glyph fails at projection by the resolver's nearest-name error, and the brand icon
      // map follows it through `applyIconMap`'s template expansion. FieldMessage keeps its three explicit parts: its
      // statuses (`error`, `warning`, `success`) are not its glyphs' names, so a template cannot reach them (its note).
      toneGlyph: {
        kind: 'vector',
        // #3986: no tone glyph mirrors in right-to-left text (the def's right-to-left entry).
        mirror: 'never',
        glyph: 'status-{tone}-solid',
        size: 'glyph-size',
        stackCentered: true,
        presentWhen: { tone: ['info', 'success', 'warning', 'danger'] },
        optional: true,
        note: 'The tone glyph, hidden from assistive technology: the text carries the meaning, and the shape tells the tones apart without color. An i in a circle for info, a check in a circle for success, an exclamation in a triangle for warning and in a circle for danger.',
      },
      // #3038: the neutral tone's own cell, off by default. The same square and baseline as `iconCell`.
      neutralIconCell: {
        kind: 'box',
        role: 'presentation',
        optional: true,
        size: 'glyph-size',
        layout: { direction: 'row', align: 'center', justify: 'center', sizing: { x: 'fixed', y: 'fixed' } },
        presentWhen: { tone: ['neutral'] },
        children: ['neutralIconLine', 'neutralGlyph'],
      },
      neutralIconLine: {
        kind: 'text',
        type: 'body-type',
        strut: true,
        characters: 'x',
        presentWhen: { tone: ['neutral'] },
      },
      neutralGlyph: {
        kind: 'vector',
        mirror: 'never',
        glyph: 'status-info-solid',
        size: 'glyph-size',
        paintSlot: 'indicator',
        stackCentered: true,
        presentWhen: { tone: ['neutral'] },
        optional: true,
        note: 'The neutral tone\'s glyph, an i in a circle in the text color, hidden from assistive technology. Off by default.',
      },
      // THE WIDTH RULE (#5047): a row that wraps. The text column fills it down to 200px; when the action no longer fits
      // beside that, it moves to a second line. `center` centers the two on each other while they share a line.
      content: {
        kind: 'box', mirror: 'reverses',
        role: 'presentation',
        layout: { direction: 'row', align: 'center', justify: 'start', sizing: { x: 'fill', y: 'hug' }, wrap: true },
        grow: true,
        gap: 'gap',
        rowGap: 'actions-gap',
        children: ['textColumn', 'actions'],
        note: 'The text, and the action beside it or under it. It fills the row between the glyph and the close button.',
      },
      textColumn: {
        kind: 'box',
        role: 'presentation',
        layout: { direction: 'column', align: 'start', justify: 'start', sizing: { x: 'fill', y: 'hug' } },
        grow: true,
        // The width the text keeps before the action moves under it (owner decision 2026-12-22, #5047). A literal, as every
        // projection floor is: no width token says "the narrowest text beside an action".
        minWidth: 200,
        gap: 'content-gap',
        children: ['titleBox', 'bodyRow', 'body content'],
        note: 'The title and the body, stacked. It keeps at least 200px; when the action does not fit beside that, the action moves under it.',
      },
      titleBox: {
        kind: 'box',
        role: 'presentation',
        optional: true,
        layout: { direction: 'column', align: 'start', justify: 'start', sizing: { x: 'fill', y: 'hug' } },
        crossAxisFill: true,
        paddingTop: 'title-offset',
        children: ['title'],
        note: 'The title\'s row. The glyph centers on its first line.',
      },
      title: {
        kind: 'nest',
        nests: 'title',
        // Bold body, medium: the body's size, so its line is as tall and the row's first baseline doesn't move.
        crossAxisFill: true,
        nesting: { kind: 'nest-fixed', variant: { ramp: 'body', size: 'medium', weight: 'bold', surface: 'default' } },
        overrides: { texts: { title: 'Title' } },
        note: 'The title: a short heading that names the issue, in the shared Title. It wraps rather than truncating.',
      },
      // #3225 (Q-BN2.1 A), #5047 (owner answer A): the body sentence, and the inline link on its own line under it. The
      // text fills the column, so it wraps at whatever width the banner has. Code keeps the link after the last word.
      bodyRow: {
        kind: 'box', mirror: 'reverses',
        role: 'presentation',
        optional: true,
        layout: { direction: 'column', align: 'start', justify: 'start', sizing: { x: 'fill', y: 'hug' } },
        crossAxisFill: true,
        gap: 'link-gap',
        children: ['bodyText', 'link'],
        note: 'The body sentence, with the link on its own line under it. In code the link follows the last word instead.',
      },
      bodyText: {
        kind: 'text',
        type: 'body-type',
        paintSlot: 'body',
        wrap: true,
        note: 'The body: what happened and what to do next. It fills the text column and wraps there.',
      },
      link: {
        kind: 'nest',
        nests: 'link',
        optional: true,
        // The body tier (Q297.1): inline, so it is underlined at every state and never told apart by color alone.
        nesting: { kind: 'nest-fixed', variant: { style: 'inline', weight: 'default', size: 'medium', surface: 'default', tone: 'interactive', state: 'rest' } },
        // Q-BN4.3 A ("Link text", DRAFT approved): Link's own default, stated so it survives a change to Link's.
        overrides: { texts: { label: 'Link text' } },
        note: 'The inline link: a Link, inline, default weight, medium, on its own line under the body text; in code, after the last word. Off by default, and never shown with the action.',
      },
      // The rich body: the native slot, kept for content a sentence cannot hold (a list, a run of links). Off by default
      // and empty: a designer turns it on, turns the body off, and fills it (Q-BN2.1 A). Renamed from `body` (#3225), then
      // from `richBody` (#5577). The panel shows the property as `↳ body content`, since `rich body` shows it, and Figma names the layer for it (#5839).
      'body content': {
        kind: 'box', mirror: 'reverses',
        role: 'presentation',
        optional: true,
        contentSlot: true,
        layout: { direction: 'column', align: 'start', justify: 'start', sizing: { x: 'fill', y: 'hug' } },
        crossAxisFill: true,
        children: [],
        note: 'The rich body: an empty slot for content a sentence cannot hold, such as a short list. Off by default; turn the body off when it is on.',
      },
      actions: {
        kind: 'box',
        role: 'presentation',
        optional: true,
        layout: { direction: 'row', align: 'center', justify: 'start', sizing: { x: 'hug', y: 'hug' } },
        children: ['action'],
        note: 'The action\'s cell: at the end of the row, centered on the text, or under the text when the banner is narrow. Off by default.',
      },
      action: {
        kind: 'nest',
        nests: 'button',
        // #3038 (owner decision 2026-12-22): the label takes the title's and body's ink, on every tone, at rest, hover and press.
        hostInk: { text: 'label' },
        // Flush (Q-BN5 A, #5047): no side padding, so the label lines up with the text when the action is under it.
        nesting: { kind: 'nest-fixed', variant: { appearance: 'text', size: 'small', surface: 'default', inset: 'flush', state: 'rest', 'leading icon': 'false', 'trailing icon': 'false' } },
        overrides: { texts: { label: 'Action' } },
        // Maintainer detail, out of the reader caption (#3610): The one action: a Button, text, small. Q533.1: one text action, never two.
        note: 'The one action, a small text button in the banner\'s text color, with no side padding, so its label lines up with the text above it; a banner holds one action at most.',
      },
      closeCell: {
        kind: 'box',
        role: 'presentation',
        optional: true,
        size: 'close-size',
        layout: { direction: 'row', align: 'center', justify: 'center', sizing: { x: 'fixed', y: 'fixed' } },
        children: ['closeLine', 'close'],
      },
      closeLine: {
        kind: 'text',
        type: 'body-type',
        strut: true,
        characters: 'x',
      },
      close: {
        kind: 'nest',
        nests: 'flush-icon-button',
        stackCentered: true,
        optional: true,
        nesting: { kind: 'nest-fixed', variant: { shape: 'flush', size: 'small', surface: 'default', tone: 'neutral', state: 'rest' } },
        overrides: { swaps: { icon: 'close' } },
        // Maintainer detail, out of the reader caption (#3610): The close button: a neutral FlushIconButton, flush,
        // small (the bare glyph, no edge or fill, as Dialog's close; owner QA 2026-10-19), always the close glyph,
        // with no swap (Q386).
        note: 'The close button, a bare close icon with no edge or fill, as on a dialog; off by default.',
      },
    },
    codeOnly: [
      {
        class: 'semantics',
        disposition: 'refused',
        description:
          'static or inserted — a banner present when the page loads is a `<section aria-labelledby>` pointing at the title, read in document order, with no live region: `role="alert"` on it would announce it twice or at the wrong time. A banner inserted after an action is announced through the page\'s shared live region, which exists before the text is inserted: assertive (`role="alert"`) for danger, polite (`role="status"`) for the other tones. `announce="none"` turns that off.',
      },
      {
        class: 'semantics',
        disposition: 'refused',
        description:
          'the heading level — the title renders as the `<h*>` that `headingLevel` names (default 2), never a hard-coded level. Figma has no heading level.',
      },
      {
        class: 'semantics',
        disposition: 'refused',
        description:
          'dismissal — the close button renders only when `dismissible` and `onDismiss` are both set. Its accessible name says what it dismisses ("Dismiss error message"), not a bare "Close". The dismissal is stored against an id and a version, so a dismissed notice does not return on reload. A banner about a condition that still blocks the user is not dismissible, or comes back only while the condition holds.',
      },
      {
        class: 'keyboard-and-focus',
        disposition: 'refused',
        description:
          'focus after a dismiss — focus moves to a surviving element that makes sense (the control that caused the banner, or the page heading), never to the page body.',
      },
      {
        class: 'hit-target',
        disposition: 'unsupported',
        description:
          'the close target — the small flush FlushIconButton is a 20px glyph; its hit area extends to at least 44×44px in code, as FlushIconButton\'s does. Toward the content column it stops at the midpoint of the gap between them (6px from the glyph at comfortable, 4 at compact), so it never overlaps the link\'s or the action\'s area, and leans outward over the banner\'s padding for the rest of its width: 2px past the banner\'s end edge at comfortable, 8 at compact, and inside it at spacious (owner decision C1, #5047). On a full-bleed banner the end edge is the page\'s edge, so there the area stops at the banner\'s end edge instead: 42×44px at comfortable, 36×44px at compact and 44×44px at spacious (owner decision, 2026-12-21). A 44 centered on the glyph would reach 4px into the content column at compact. The dismiss\'s 24px target circle touches no other target (2.5.8).',
      },
      {
        class: 'hit-target',
        disposition: 'unsupported',
        description:
          'the action\'s hit area — the nested small text Button is extended in code to at least 44×44px where the banner leaves room, through a transparent `::before`, as Password field\'s Show button is (owner decision C1, #5047). The button is flush, so its box is only as wide as its label, and a short label needs more width as well as more height. The area reaches into space that holds no other target. Toward a neighboring target it stops at the midpoint of the gap between them, so the two areas touch and never overlap. At the end of the row that neighbor is the close button, and the area stops 6px past the button\'s end edge at comfortable, 4 at compact and 8 at spacious, with the banner\'s padding above and below; the rest of its width goes toward the text. Under the text it is centered on the label, with the gap above it and the banner\'s padding below. So it is 44px tall in both places at every density, never less than 24. Figma is unchanged: the hit area is code-side only, so the visible size and alignment match code.',
      },
      // #3038 (owner decision 2026-12-22, Q-HI1 to Q-HI3 A).
      {
        class: 'visual-treatment',
        disposition: 'lowered',
        description:
          'the action\'s color — the nested Button\'s label is the banner\'s own text color: `color.text.primary` on every tone in the Tinted and Outlined styles, and `color.text.on-{tone}` on a status tone in Bold. It stays that color at rest, hover, focus and press: override the Button\'s label color for all four, not only at rest. The underline stays, and keyboard focus shows the Button\'s own ring, recolored in Bold. The action is never disabled.',
      },
      // #5047 (owner decisions 2026-12-21 and 2026-12-22).
      {
        class: 'responsive-layout',
        disposition: 'lowered',
        description:
          'where the action sits — one rule on the banner\'s own width, with no breakpoint and no prop: at the end of the row, centered on the text block, while the text keeps 200px, and under the text otherwise. The content is `display: flex; flex-wrap: wrap; align-items: center`, the text column `flex: 1 1 200px; min-inline-size: 0; overflow-wrap: anywhere`, so a word longer than the column breaks inside it instead of running over the action, and the action `flex: none; max-inline-size: 100%`. The action is a flush Button (`inset="flush"`), so under the text its label starts where the text does. The column gap is the gap between the glyph and the content; the row gap is the action\'s own. A longer or translated label moves the action under the text instead of squeezing it. The order in the document is the text, the action, the close button in both places, so the tab order never changes.',
      },
      // #5047 (owner answer A, 2026-12-22): one-line centering, the same rule in Figma and code.
      {
        class: 'responsive-layout',
        disposition: 'lowered',
        description:
          'the first line — the glyph and the close button center on the first line of the text, at every width: on a one-line banner that is the center of all three, and on a longer one they stay beside the first line. The container is `align-items: baseline`. A glyph has no baseline, so each sits in its own cell, an `inline-flex` box the size of the glyph (24px, and 20px for the close button) that centers a `::before` holding a zero-width space in the body type, with the glyph positioned absolutely over it. No breakpoint, and nothing to measure in script. Figma does the same with an invisible letter in each cell, which code leaves out.',
      },
      {
        class: 'responsive-layout',
        disposition: 'unsupported',
        description:
          'one banner at a time — show only the most serious banner in a region; route lower-priority messages to a notification list rather than stacking banners.',
      },
      {
        class: 'motion',
        disposition: 'refused',
        description:
          'motion — appears with an opacity fade, on `motion.preset.fade`; a dismiss collapses the height and fades, on `motion.preset.fade.exit`, so the content below does not jump. Under `prefers-reduced-motion` both fade only, on `motion.preset.fade.duration-reduced` and `motion.preset.fade.exit.duration-reduced`, and the height changes at once. A banner inserted at the top of a page later reserves its space. Figma shows the banner at rest.',
      },
      {
        class: 'right-to-left',
        disposition: 'unsupported',
        description:
          'RTL — logical properties throughout: the glyph and the close button swap edges, and an action at the end of the row sits on the left, before the close button. No glyph mirrors (the four tone glyphs and the close glyph are symmetric).',
      },
      {
        class: 'localization',
        disposition: 'unsupported',
        description:
          'text expansion — never a fixed height. The text wraps, and so does the action\'s label.',
      },
      // #3225 (Q-BN4 all A).
      {
        class: 'composition',
        disposition: 'refused',
        description:
          'the inline link — `link` renders an inline Link (default weight, medium) inside the body paragraph, after a space: `<p>{children} <a href>{label}</a></p>`, so it is read as part of the sentence and wraps with it. Figma differs: there the body text fills its column, so the link sits on its own line under the text. Build it after the last word, not as Figma draws it. The prop is typed exclusive with `actions` (a union in which setting one makes the other `never`), so the one-action rule holds at the type level. Tab order: the link, then the dismiss; the banner takes no focus. Its 24px hit area extends in code as Link\'s does, and the content column ends one gap before the dismiss. The dismiss\'s 24px target circle never touches the link, and its 44×44 hit area stops at the midpoint of that gap, so the link\'s target and the dismiss\'s never overlap.',
      },
      // #3225 (Q-BN3 all A).
      {
        class: 'semantics',
        disposition: 'refused',
        description:
          'the neutral tone — polite (`role="status"`) when inserted, as info, success and warning are; a region read in order when present at load. No glyph unless `icon` is set: `true` shows the info glyph (`status-info-solid`) in `color.icon.primary`, never in the info color, in every Banner style. `false` and leaving it out are the same.',
      },
      // #3225 (Q-BN2.1 A).
      {
        class: 'static-placeholder',
        disposition: 'lowered',
        description:
          'the body — `children` is plain text in the common case and renders in the body paragraph; rich content (a list, an inline image) renders in the same place. Figma shows the first as the body text property and the second in the rich body slot.',
      },
      {
        class: 'forced-colors',
        disposition: 'unsupported',
        description:
          'forced colors — the edge is a border, so it stays in the system border color when the browser removes the fill. In Bold it is `color.border.transparent`, which shows nothing until the browser gives it the system color, so never leave the border out.',
      },
      {
        class: 'live-geometry',
        disposition: 'unsupported',
        description:
          'the minimum width — `min-inline-size: min(var(--container-min), 100%)`, one floor for both widths: 320px, the narrowest column, so a narrow host does not wrap the body to a sliver. Clamped to the host, so in a host narrower than 320 (a 320px phone\'s 288px column) the banner takes the host\'s width and the page never scrolls sideways (1.4.10 Reflow). Figma binds the same floor as `container/min`, unclamped, since Figma has no min().',
      },
      {
        class: 'responsive-layout',
        disposition: 'unsupported',
        description:
          'full-bleed — a bar across the page: square corners, and the edge on the top and bottom only (`border-block`, no `border-inline`), spanning its container with no side margin. Figma builds it at 960 so it reads wider than the 480 contained member.',
      },
      // #2924 (owner Q693 A, Q707 A): one banner style per brand, from the brand's bannerStyle setting.
      {
        class: 'brand-setting',
        disposition: 'lowered',
        description:
          'Banner style (the brand\'s bannerStyle setting) — the fill binds `color.foreground.{tone}-subtle` at Tinted, the default, and `color.background.primary` at Outlined. The edge (`color.border.{tone}`), the glyph (`color.icon.{tone}`) and the inks bind the same tokens in both. At Bold a status tone fills with `color.foreground.{tone}`, the title, body, link and action are `color.text.on-{tone}`, the glyph and the close button are `color.icon.on-{tone}`, and the edge is `color.border.transparent`; the neutral tone keeps its Tinted tokens. One value for every banner the brand ships: emit the one style, never a prop.',
      },
      // #3038: what Figma can't hold, because it nests the buttons and the link at rest.
      {
        class: 'visual-treatment',
        disposition: 'unsupported',
        description:
          'nested parts in Bold — on a status tone, set the color of the title, the link, the action and the close button from the banner, at rest, hover, focus and press alike: words in `color.text.on-{tone}`, the close icon and the action\'s spinner in `color.icon.on-{tone}`. The focus ring of the link, the action and the close button is `color.icon.on-{tone}` too. Their own colors are chosen for the page and can disappear on the solid fill. Figma nests each at rest, so it shows neither the ring nor the spinner in this color. Rich content in the body takes `color.text.on-{tone}` as well, its links and icons included.',
      },
    ],
  },

  figmaProperties: {
    variantAxes: ['tone', 'edge'],
    // #5577 (owner question 3 A, 2026-12-22): the owner's own order, with `↳ link` kept under `body`. `title` is named since
    // its words are the nested Title's (#2456): a switch with no property under it would otherwise follow `body`.
    panelFirst: ['icon', 'title'],
    texts: {
      // #3225 (Q-BN2.1 A, Q-BN2.3 A): keyed by `children`, the code prop it maps to; the default is the old slot
      // placeholder, so a banner never edited looks the same after Update.
      children: { part: 'bodyText', default: 'Body text. Say what happened and what to do next.', figmaName: '↳ body text' },
    },
    booleans: {
      title: { part: 'titleBox', default: true },
      // #3225: the sentence and the rich slot, two toggles because one boolean cannot invert. Neither has a code prop:
      // in code both are `children`.
      body: { part: 'bodyRow', default: true, figmaName: 'body', figmaOnly: true },
      richBody: { part: 'body content', default: false, figmaName: 'rich body', figmaOnly: true },
      // #5047: the cell and the glyph in it, on one switch. The cell alone would do for a new file; in one built before the
      // cells, Update keeps the glyph's own link, and a layer linked to a switch must not be written against it.
      icon: { part: ['iconCell', 'toneGlyph'], default: true, together: true },
      // #3038: its own switch, because one Figma property has one default. In code it is `icon`.
      neutralIcon: { part: ['neutralIconCell', 'neutralGlyph'], default: false, figmaName: 'neutral icon', figmaOnly: true, together: true },
      actions: { part: 'actions', default: false },
      link: { part: 'link', default: false, figmaName: '↳ link' },
      dismissible: { part: ['closeCell', 'close'], default: false, figmaName: 'close', together: true },
    },
  },

  accessibility: {
    role: 'A banner present when the page loads is a region (`<section aria-labelledby>` pointing at the title) and has no live role. A banner inserted after an action is announced through a live region, the dialog\'s own inside a modal dialog: `role="alert"` for danger, `role="status"` for the other tones.',
    wcag: [
      '4.1.3 Status Messages (a banner inserted after an action is announced without moving focus)',
      '1.3.1 Info and Relationships (the title is a heading at the level the page outline needs, and it labels the region)',
      '1.4.1 Use of Color (each status tone has its own glyph shape, the neutral tone carries no status, the text says what happened, and the inline link is underlined)',
      '1.4.3 Contrast (the title, the body, the action and the inline link clear 4.5:1 on every tone\'s fill, measured in every mode of the example brands)',
      '1.4.11 Non-text Contrast (the edge clears 3:1 against the page and the glyph 3:1 against the fill, measured in every mode of the example brands)',
      '2.4.3 Focus Order (the action or the link is in the tab order, and a dismiss moves focus to a surviving element)',
      '2.4.4 Link Purpose (In Context) (the inline link sits in the sentence that gives it its purpose)',
      '2.5.8 Target Size (Minimum) (the close button is a 20px glyph; it passes by spacing, its 24px circle clear of every other target, and targets 44×44px through a code-side hit area, which on a full-bleed banner stops at the banner\'s end edge: 42 wide at the default density, 36 at compact)',
      '2.2.1 Timing Adjustable (the reason errors go in a banner, which stays, rather than a toast, which goes away)',
    ],
    keyboard: 'The action or the inline link, then the close button, are ordinary Tab stops in reading order. The banner itself takes no focus.',
    focus: 'No focus of its own. After a dismiss, focus moves to the control that caused the banner or to the page heading, given `tabindex="-1"` so it can take focus, never to the page body.',
    aria: 'The glyph is aria-hidden. The inline link is a real link inside the body paragraph, read as part of the sentence. A banner present at load: a section with aria-labelledby pointing at the title, and no role="alert". An inserted banner: announced through a live region that already exists, role="alert" for danger and role="status" otherwise. The close button\'s accessible name names what it dismisses ("Dismiss error message"), and is translated.',
  },

  content: {
    labelPattern: 'Title: names the issue up front, in sentence case and with no period ("Payment failed", not "Error"). Body: what happened and what to do next, in one or two sentences, never repeating the title. Action: a verb of one or two words ("Retry", "Update billing"). Inline link: the outcome it leads to, short enough to end the sentence ("Become a member").',
    errorPattern: 'Say what went wrong, whether anything was lost, and how to fix it. Use danger only for an error that blocks the user.',
  },

  // #5072 (batch 4; names approved 2026-12-07 on #5078). Both texts wrap. The 2-sentence budget is the body's own "one or two
  // sentences". The body can hold a link or a short list, so `richText`; the `body content` slot box holds that same prop's
  // rich form, off by default. "A short heading" is not a number, so the title has no budget.
  contentModel: {
    title: { kind: 'text', overflow: 'wrap' },
    children: { kind: 'richText', budget: { unit: 'sentences', target: 2 }, overflow: 'wrap' },
  },

  docs: {
    usage: 'Use a Banner for an important message the user should see and may need to act on, and that has to stay until it is resolved: a page-level error, a service notice, or the result of a process. Use the neutral tone for a message with no status, such as an announcement or a membership offer. Contain it inside the section it is about, or run it full width at the top of the page for a message about the whole app. Show one banner at a time in a region, the most serious one. Give it one action at most: an inline link at the end of a one-line message that goes somewhere, or a text button for a longer message, or one that does something ("Retry"). The brand\'s Banner style sets the surface for every banner: Tinted fills it with the tone\'s tint, Outlined with the page color, and both keep the edge in the tone. Bold fills it with the solid tone, for a brand that wants its messages to stand out; a neutral banner stays light. It is a brand setting, not a prop. In a Bold brand, recolor what you put in the rich body: its own text, link and icon colors are made for the page.',
    do: [
      'Match the tone to how serious the message is',
      'Name the issue in the title, and say what to do next in the body',
      'Give the action a verb that says what it does',
      'Use the neutral tone for an announcement or an offer, which carries no status',
      'Turn on the neutral tone\'s icon where it sits among banners that have one, so their text lines up',
      'End a one-line message with an inline link when its action goes somewhere',
    ],
    implementation: [
      'Move focus to a sensible place after a dismiss',
      MODAL_LIVE_REGION,
      LONG_WORDS_BREAK,
      'Put the inline link after the last word of the body. The design file shows it on its own line under the text; code does not.',
    ],
    dont: [
      'Use a banner for a short confirmation like "Saved". Use a toast.',
      'Use a banner for one field\'s validation. Use the field\'s message.',
      'Stack banners. Show the most serious one.',
      'Give a banner a second action, or show the inline link and the action together. Link to the details in the body instead.',
      'Borrow the info tone for a promotion. Use neutral.',
      // DRAFT words (owner, Q-CB1 A on #7067, 2026-12-31).
      'Put a form control such as Counter in a Bold status banner. Its colors are made for the page, so parts of it can\'t be read on the solid fill.',
      'Mark a banner present at page load as role="alert"',
      'Let a dismissed banner come back on reload',
    ],
    contentGuidelines: 'Titles are short, specific and in sentence case, with no period. The body states the consequence and the fix in one or two sentences; for more, link to the details. Action labels are verbs.',
  },

  ai: {
    primaryPurpose: 'Show a persistent, in-flow message about an important state, with an optional action to resolve it.',
    whenToUse: 'A page or section error, a service or maintenance notice, or a result that has to stay visible until the user acts on it or dismisses it.',
    avoidWhen: 'The message is a brief confirmation that can go away by itself (a toast), it is about one field (a field message), the user must decide before going on (a dialog), or it is a short status label beside content (a badge).',
    commonPartners: ['link', 'list', 'button'],
    triggerKeywords: ['banner', 'alert banner', 'callout', 'inline alert', 'message bar', 'notice', 'page error', 'service notice', 'section message'],
    generationPriority: 2,
  },

  composition: {
    composesWith: ['button', 'flush-icon-button', 'link', 'title'],
    alternativeTo: ['dialog', 'field-message', 'badge', 'toast'],
    replacesPatterns: ['a colored div with an icon and `role="alert"` on a message present at load', 'an error shown as a toast that disappears'],
    supersededBy: [],
    planned: [],
  },

  motion: {
    enter: 'Fades in on motion.preset.fade. A banner inserted at the top of a page reserves its space, so the content below does not jump.',
    exit: 'Collapses its height and fades on motion.preset.fade.exit, so the content below moves up smoothly.',
    reduceMotion: 'Under prefers-reduced-motion it fades only, on motion.preset.fade.duration-reduced to appear and motion.preset.fade.exit.duration-reduced to go, and its height changes at once when it is dismissed.',
  },

  notes: {
    contested: [
      'HELD FOR THE OWNER (#3038, DRAFT): the Figma switch\'s name, `neutral icon`; its color, color.icon.primary; the words about it in the `icon` prop, the description and the guidance.',
      'HELD FOR THE OWNER (#2579): the glyph per tone follows FieldMessage (warning: the exclamation in a triangle; danger: in a circle, owner decision Q-N3 B on #5123); the space between the text and an action under it (space.150); the page under Components rather than a new feedback section.',
      'HELD FOR THE OWNER (#5047, DRAFT wording): the sentences that say where the action sits and that Figma draws the inline link on its own line (the description, the `actions` and `link` props, usage, the implementation line and the code notes).',
      'HELD FOR THE OWNER (Q533.4): full-bleed is built on the recommended answer, a 960 bar, square, edged top and bottom only (the proposal\'s own top and bottom edge, now that the stroke binds per side, #2695). The alternatives are on #2786.',
      'HELD FOR THE OWNER (#3038, DRAFT wording): the words that describe Bold (the usage paragraph, the guidance to keep form controls out of a Bold status banner (Q-CB1 A), the setting\'s option, tip and description, and the code notes).',
      'HELD FOR THE OWNER (#3225, DRAFT): the link gap is space.050, about one word space, and since #5047 the space between the body text and the link\'s own line in Figma; the link text is the nested Link\'s own label, set on the instance as the action\'s "Action" is, because a host property cannot reach a nested instance\'s layer.',
    ],
    unverified: [
      'That Figma reads the row\'s first baseline through the nested Title (#2456). It was measured through plain frames; a nested instance is a frame too, and has not been measured.',
      'One-line centering in the built component (#5047). The Figma test that settled it used plain frames: a cell hugging its line, where the built cells are 24 and 20px squares. Right to left was not in it, and there the action comes first in its row, so Figma may line the glyph up with the action\'s label instead of the text (Q-RC8 on #5510).',
      'The exact width at which the action moves under the text (#5047). Measured on a live file with "Retry" 65px wide there: with the close on it was at the end at 398 and under the text at 375, so the change works out at about 379; with the close off, at the end at 370 and under at 343, about 347. These widths depend on the label and the font. The action has been flush since (Q-BN5 A), 32px narrower at the default density, so the change works out at about 347 with the close on; with it off, "Retry" stays beside the text down to the 320 minimum. Those two are worked out, not measured. The shim reads the wrap, the line gap and the 200 back; it does not lay out a second line.',
      'Two things about Bold on a live file (#3038): whether the pushed color holds when a designer switches the nested action to hover, and whether colors set by hand on placed banners survive a change from Tinted to Bold.',
      'That Update\'s property rename carries the SLOT property from richBody to ↳ body content in place (#3225, #5577). Measured on a live file (the trace on #5789): the slot\'s layer takes its property\'s name, so it reads ↳ body content too.',
      'That the native slot keeps a designer\'s body content across a tone or edge switch, as it does across the accordion\'s expansion switch.',
      'Whether the nested buttons\' Rest, Hover and Pressed prototype reactions fire inside a nested instance (the open nesting item on #2466).',
    ],
    evolution: [
      '#3038 (owner decision 2026-12-30): the neutral tone can show the info glyph, off by default, in every Banner style. In Figma it is a switch of its own, since `icon` is on by default and one property has one default; in code it is `icon`.',
      'The title is the shared Title, nested and not exposed (#2456, owner decision of 2026-12-26; Q-TR7 A). Before, it was the banner\'s own text with a `↳ title text` property in the panel.',
      '#5047 (owner answer A, 2026-12-22): one-line centering. The glyph and the close button line up with the first line of the text through Figma\'s baseline alignment, tested on a live file on one line, on three, and with the action under the text. The cost is an invisible letter in the glyph\'s cell and one in the close button\'s. Declined: a one-line variant, which doubles the set and has to be switched by hand, and code only. Before it, a one-line banner with an action set its text 2, 6 or 10px below the glyph\'s center by density.',
      'Q-BN5 A (owner decision 2026-12-23, #5047): the action nests the flush Button, so its label lines up with the text when it wraps under it, in Figma and in code. On a live file the padded button put the label about 17px in from the text. Declined: leaving it, and lining it up in code only, because Figma cannot tell that a row has wrapped. A flush button never fills on hover, so a brand with a filled text hover does not see one here.',
      '#5047 (owner decisions 2026-12-21 and 2026-12-22): the action moved from under the body to the end of the row, centered on the text block, while the text keeps 200px, and under the text otherwise; one rule in Figma and code, no axis, still 10 members. 320 was decided first and measured on a live file: Figma holds a minimum width in a row narrower than it, so 75px of the text ran past the edge of the banner at 343. The body text fills its column in place of hugging to a max width frozen at build, which ran up to 196px under an action beside it; the cost is that the inline link sits on its own line in Figma, where code keeps it after the last word (supersedes the Figma half of Q-BN4.1 A).',
      '#3554 Q-CC26 A (owner decision 2026-11-11): the close button\'s part and Figma property are `close`, as on Toast and Dialog, renamed in place through `COMPONENT_RENAMES`; the code prop stays `dismissible`. Accessible names stay per component: Banner names the message it dismisses ("Dismiss error message"), because several banners can share a page, while a Toast is one at a time ("Dismiss") and a Dialog closes ("Close").',
      '#3225 (owner decisions 2026-11-01: Q-BN2.1–.3 A, Q-BN2.4 B, Q-BN3.1–.4 A, Q-BN4.1–.3 A), from the reference brand\'s rebuild: a body text property beside the slot, which stays for rich content behind rich body (an Update carries edited bodies across); a neutral tone, last on the axis, background.secondary with border.tertiary and no glyph (8 to 10 members); an inline link after the body\'s last word, in a wrapping, baseline-aligned row, never with the action.',
      '#2924 (owner Q693 A, Q707 A): a brand-wide Banner style, Tinted (the default) or Outlined, which moves the fill bindings and nothing else.',
      '#3038 (owner decisions of 2026-12-30): the Bold style. Status fills are color.foreground.{tone}, as everywhere else; any darkening is done at that token, not here (Q1 A). The neutral tone keeps its light look (Q2 B); the inverse surface was the alternative. The inverse surface was also measured for the status tones and declined: its text and ring fall under their floors in 8 of 16 cells, where the on-tone colors pass in all of them.',
      'Q386 (#2808): no component requires the Neutral button families, so the dismiss nests FlushIconButton (neutral) with the close glyph fixed and no swap, as Dialog\'s close does (Q385), and the action nested the primary Button, preferring Button.Neutral only when the file had it, until #3038 below.',
      '#3038 and #5047 (owner decisions 2026-12-22): the action always nests the standard Button, and its label takes the banner\'s text color on every tone, Tinted and Outlined, with no change on hover or press and never disabled. It drew the brand color in a file with no Button.Neutral, so one banner looked two ways. Declined: hover and pressed colors in code only, which Figma would not show.',
      '#5577 (owner question 3 A, 2026-12-22): `icon` leads the panel, as in the owner\'s hand-set order, and `↳ link` stays under `body`, which hides it.',
      '#2971 (owner QA 2026-10-23; owner decision 2026-10-23, Q2971.1–3 A): one minimum width for both widths, `container.min` (320, the reflow width), bound as the root\'s `minWidth`; in code clamped to the host.',
      'Owner QA Q533 (2026-10-22): one text action only, with no second action, no outline action and no Button group (Q533.1), which supersedes Q327.6\'s two actions; the full width made visibly different (Q533.4).',
      'Owner decisions: the proposal on #2579 and Q327 (2026-10-16): tones info, success, warning and danger; subtle emphasis only; placement on a width axis, contained or full (renamed to the `edge` axis, contained or full-bleed, by #3392); title and body in text.primary; the body a native content slot; up to two actions, outline then text, off by default; the name Banner with the aliases alert, callout and inline-alert; a full 1px border in the tone color. Q346: the edge binds the border role, never an icon or text role.',
      '2026-12-08 (#5185, owner): the neutral tone fills with color.foreground.primary, the first surface step, off the page ladder (it was color.background.secondary). The status tones keep their foreground.<tone>-subtle tints; no neutral tint exists, so the neutral tone takes the surface step at the same depth. The next step, foreground.secondary, was measured and refused: the inline link and the primary action fell to 4.06:1 on it (ref-standard dark). On foreground.primary they clear 4.56:1 or more in every brand and mode, as before, and the contract that holds them moved to that ground.',
    ],
  },
};
