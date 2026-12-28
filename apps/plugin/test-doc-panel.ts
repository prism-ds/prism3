/**
 * THE USAGE PANEL (#846 phase 2) — the panel beside each set and its `_Doc-block` template, checked against an
 * in-memory host, and against sets the component shim builds with the real executor.
 *
 *   present/<def>   every def that builds a set: one live panel on the set's page, tagged with the def and the set, and
 *                   its section frames, read off the drawn panel, are exactly the model's sections less the site-only
 *                   one, Theming included because the file has light and dark. On a family's lead, "In this family"
 *                   lists the lead by its name alone (#3552 Q-UG4 A: the lede is its summary) and each other member with
 *                   its summary. Mutation: the lead's summary back on its line → every `present/<lead> family`. Mutations: a section the model omits
 *                   drawn anyway → `present/focus-ring` (Content guidelines); the modes not passed → every
 *                   `present/<def>` (Theming missing).
 *   no data/…       a def with its Content guidelines and its Accessibility rows emptied draws neither section.
 *   anatomy/…       no held-back part note (maintainer register or a tool's name) is anywhere in a drawn panel's text,
 *                   on every def and on a probe def whose note is held back; each reader-ready caption is. Mutation: the
 *                   raw note as the caption → `anatomy/held back`. Since #3610 every part note on every def is a caption,
 *                   so `anatomy/uncaptioned` fails, naming the def and the entry, on any legend entry the plan draws with
 *                   no caption. Mutation: one part's note given an issue number (held back again) → `anatomy/uncaptioned`.
 *   legacy/…        a panel printed the old way, before `printView`, its set rebuilt since (#2968): Tag's panel and the
 *                   Buttons page (the lead's panel and the three members' own) are replaced, one panel per page and no
 *                   "(edited)" one; a line rewritten on an old-print panel (Tag's, or Button.Neutral's) still keeps that
 *                   panel aside. Mutations: an old print compared whole again → `legacy/rebuilt`, `legacy/family lead`,
 *                   `legacy/family members`, `legacy/family edited`; the text check dropped → `legacy/edited`,
 *                   `legacy/family edited`, `family/kept`. Tabs' panel with its legend as drawn before #3265 ("4  Tab ×2")
 *                   is replaced too. Mutation: the labels before #3265 dropped from `writtenTexts` (the
 *                   `labelsBefore3265` line) → `legacy/merged legend`. Tabs' and Code input's panels with their entries as
 *                   drawn before #2927 Q2927-R1 A (no disc, "4  Tabs 2–3", "4  Cells 1–6") are replaced too. Mutation:
 *                   the numbered entry labels dropped from `writtenTexts` (the `${b.n}  ${b.label}` line) →
 *                   `legacy/numbered tabs`, `legacy/numbered code-input`.
 *   replace/…       a second draw of an unedited panel replaces it: one panel, the earlier removed.
 *   hand edit/…     a panel whose text a designer changed is kept: renamed "(edited)", tagged kept, its edit intact, below
 *                   the fresh panel and clear of it, and named in the run's clauses; a third draw keeps it once and draws
 *                   one fresh panel. Mutation: the fingerprint check dropped (every earlier panel removed) → `hand edit/kept`.
 *   overlap/…       Tag and Badge built by the executor on one page, each with its labels and its panel: no panel overlaps
 *                   any other node on the page. A layer where the sheet goes: no panel is drawn, and the run says why.
 *                   Mutation: the overlap check dropped → `overlap/blocked`. The run sends a designer to Update only
 *                   when a Prism3 set later in the row is in the way (`overlap/blocked by a set`), else to move it.
 *   due/…           the dry run's check: due before a draw, not after, due again when the plan or the set's place moves,
 *                   never without the template; a panel whose draw was blocked is not due while the blocker stays, unless
 *                   the update itself moves the blocker. Mutations: the blocker check dropped from `docPanelDue` →
 *                   `due/blocked`; the post-move check dropped from `previewUpdate` → `due/update makes room`; that check's
 *                   `every` blocker moved read as `some` → `due/update leaves a blocker`.
 *   last changed/…  (#2889, #2858 piece 2, Q479.3 A) the "Last changed in" block, at the release notes up to 0.237.0
 *                   (pinned, so a later fold does not move it): Button's and Text field's blocks and Link's "Unchanged
 *                   since 0.234.0", typed from the approved wireframe, each under the header and above Overview, the
 *                   items bulleted; a line rewritten in the block keeps the panel aside (`last changed/hand edit`).
 *                   `fold/…` (owner decision A): a fold, typed here, naming Divider only: Tag's panel is not due and
 *                   Divider's is, read by the dry run (`docPanelDue`) and by the as-built ledger (`dueOf`, `changed`); a
 *                   write with the panels off keeps the record. Mutations: the block not drawn → every
 *                   `last changed/<def>` and `last changed/hand edit`; the lead's release read at the plugin's engine,
 *                   not the one passed → `last changed/button`, `last changed/text-field`, `last changed/link`, `fold/moved panel due`; the block left out of the
 *                   plan's hash → `fold/moved panel due`; the block's credit dropped from `dueOf` → `fold/ledger`;
 *                   `changed` not kept by `recordSets` → `fold/record keeps`; `line` not kept by it → `#5250 first line/record keeps`.
 *   room/…          the update spaces two built sets past the first one's panel when the file has `_Doc-block` (160px
 *                   visible gap, #2842), through the real apply, and a live panel moves with its set. Mutations:
 *                   `respaceLive` given no reach (M1) → `room/apply`; the live panel dropped from `pageViews`' furniture
 *                   (M3) → `room/panel follows`; the panel dropped from what `respaceLive` moves with a set →
 *                   `room/panel follows`.
 *   own draw/…      (#3303) the panel as Prism3 left it: Tag built by the executor, its panel drawn, then made due and every
 *                   component its blocks nest rebuilt (`mainMoves`: the host's instances follow their main, `live`). One
 *                   Update on a host and root with fixed methods: `untouched` replaces it in place, no "(edited)" copy;
 *                   `text edit`, `fill edit` and `hidden layer` keep it aside; a second-form print is replaced while it
 *                   matches (`v2 unchanged`) and kept once a nested component moves (`v2 rebuilt`, the safe rule). Mutations:
 *                   the print read whole (`printView` in `panelPrint`) → `own draw/untouched`; overrides ignored →
 *                   `own draw/text edit`, `fill edit`, `hidden layer`; a second-form print read in the third form →
 *                   `own draw/v2 unchanged`.
 *                   #4070: each specimen's own root follows its member too (`liveSpecimen`), so `untouched` also moves
 *                   the fill and corner a redraw of the member's root gives it; `specimen fill` (a fill set on the
 *                   specimen itself) keeps the panel aside; a third-form print is replaced while it matches (`v3
 *                   unchanged`). Mutations: a specimen read whole again (`specimenView` returning `printView`) →
 *                   `own draw/untouched`; a specimen read with none of its own overrides → `own draw/specimen fill`.
 *   orphan/…        before a def is built again, its deleted set's unedited panel is removed and an edited one kept.
 *                   Mutation: `clearOrphanPanels` without its `panelUnedited` check (M4) → `orphan/edited kept`.
 *   census/…        the sets with no usage panel (#3137, Q3137.3 A): one search for panel tags; a lead whose live panel
 *                   names a set no longer in the file counts as missing; a def with no furniture never does. Mutation:
 *                   the set-id check dropped from `paneledOf` → `census/missing`.
 *   clean/…         Clean up's panels (#3137, Q3137.7 A): the unedited live panels are counted and removed, an edited one
 *                   stays with its edit, and no set is touched. Mutation: the `panelUnedited` check dropped from
 *                   `removeUneditedPanels` → `clean/edited stays`.
 *   seat/…          a new set is seated with room for its panel. Mutation: `seatNewSet` ignoring `panelReach` →
 *                   `seat/room for the panel`.
 *   template/…      `_Doc-block` as Set up file builds it: nothing without Badge, Tag, List.Item, Divider and a theme,
 *                   naming each; with them, every Type × Size variant, the three booleans and the swap, each type's
 *                   layers, and the Prism3 components it nests. `template/fill` (#2902): the padding spacers, Field's `row`,
 *                   Do-Dont's `columns` and Chips' `chips` FILL in every variant (the shim throws on FILL outside an
 *                   auto-layout parent, as the host does), and Field's `label` grows to its text at the label column.
 *                   `template/repair`: a set built before the fix is brought up to date in place on the next run, the same
 *                   set and members, and a set already right is left alone; since #5250 its Field labels, built straight
 *                   in their rows, are moved into a `label-cell` (`template/fill` reads them there). Mutations: `fill(chips)` dropped →
 *                   `template/fill`; `chips` dropped from the repair's list → `template/repair`; the label's `HEIGHT`
 *                   dropped → `template/fill`.
 *   first line/…    (#5250, owner decision C, 2026-12-10) the part label, its disc and the description's first line on one
 *                   center, read with this file's own layout and the default brand's line boxes, typed (label 12/14/18px
 *                   at 115%, body 14/16/18px at 150%). `template`: every Field variant of the real `_Doc-block`, a one-line
 *                   pair, a wrapping description and a two-line label. `entries`, `covered`, `overview`: panels drawn from
 *                   that template (the first lead with a two-line label, one with a wrapping description, one with a
 *                   one-line one), each entry's three centers within 0.5px, each Overview row's two, every case drawn.
 *                   `style kept`: no size or line height written on a label or description. Then the type moves (body/sm
 *                   14px at 140%, label/sm 13px at 120%, typed): `key`, `due` and `ledger` read the panel and its lead set
 *                   due; the redraw lines all up again (`repair`), the Field block, not the disc, padded down to a line
 *                   under 20px (`short line`), and every disc padded down 2px to a 24px line (`tall line`). Mutations, each failing here by name: `labelPad` with its two lines swapped
 *                   → `template`, `entries`, `overview`; the disc's slot padding dropped → `tall line` (at the default type it is 0.5px, the tolerance); the Field block's
 *                   padding dropped → `short line`; the repair's padding dropped from `repairDocBlock` → `repair`;
 *                   `DOC_PANEL_LINE` dropped from `docPanelDue` → `due`; the type's credit dropped from `dueOf` → `ledger`.
 *   qa/…            owner QA round 1 (#2970), on Tag with Badge's and Button's sets in the file: the title 18px at −4% and
 *                   every section title 16px at −3%; the Do and Don't block's Top padding on; Related as one bulleted line
 *                   per name, the names whose set is in the file linked to it by node and underlined, every other plain;
 *                   a set built after the draw makes the panel due, and the redraw links it. Mutations: the links key
 *                   dropped from `docPanelDue` → `qa/links due`; the hyperlink call dropped → `qa/related links`.
 *   width/…         #2970 items 1 and 4 (Q1 A, Q2 A): Banner and Text field, each specimen at its member's width (480,
 *                   320, typed here), inside its stage, no text narrower than its longest word; Theming stacked for
 *                   Banner, side by side for Text field; a member built wider makes the panel due, the redraw is wider by
 *                   as much and a live spec panel moves to stay 40 past it; the dry run moves the next set 160 past the
 *                   spec column beside the panel as drawn, and nothing after the draw; `markers/widths`: every lead's
 *                   panel is drawn as wide as Update spaces it for. `width/hug` shows the host squeezing a hugging
 *                   instance, the failure the fix guards. Mutations: the width forced to 560 → `width/text-field`,
 *                   `width/room`, `width/seat`, `markers/widths`; the specimen not sized to its member →
 *                   `width/banner`, `width/text-field`.
 *   theming/hug     (#5241) under `strictHeight`, Text field (each mode 132 tall) and Dialog (its member 160): nothing in
 *                   Theming runs past its parent's box, the modes row hugs, and each stage has 24 above and below. Mutation:
 *                   the panel's frames left fixed (`hugY` dropped from `frame`) → every `theming/hug`.
 *   theming/ground  (#5242) Wallet button and Sign-in button built by the executor, their provider marks first: the light
 *                   example is the default, the dark one the white style (typed), each 3:1 or more on its typed ground by
 *                   this file's own rule (the root's fill, else every glyph fill); Button, whose colors are bound, shows
 *                   its default member itself in both. Mutations: every mode given the default → `theming/ground
 *                   wallet-button`, `sign-in-button`; a bound color read as a literal one → `theming/ground button: both
 *                   modes show the set's own default member`. Each mode's caption is typed: `Dark · White` where the dark
                   example is not the default, the mode alone where it is (owner decision B on #5244). Mutation: the
                   caption left as the mode → `theming/ground wallet-button: each mode's caption names the style`.
                   Wallet button with every member but the default darkened: both modes show the default, and the run
                   says so in its own clause, the owner's wording typed here. Mutation: that clause listed among the
                   misses → `theming/ground wallet-button#none: …`. A planted set pins the pick to one axis, never
                   `state`. Mutations: `diff.length >= 1`, or `state` let back in → `theming/ground planted: …`.
 *   collapse/…      (#3205) every lead's examples, in this host: none narrower than the width its member is built at
 *                   (`placementWidth`) or its literal floor (`minWidth`), read off the projection's root kept on each member,
 *                   and no wrapping text box under 4em that does not hold its text on one line. `collapse/hug read`: Dialog's
 *                   members read as hugging, its examples still 560 (typed). `update/redraw in place`: Dialog built by the
 *                   executor, its panel aged to the earlier format with its examples collapsed, is due, and one Update
 *                   redraws it where it was, not "(edited)". `collapse/after reset` (#3211): every lead built at a width,
 *                   its specimens set back to hug after drawing, still none under its width. The host applies `minWidth`
 *                   as Figma does, and an instance inherits its main's. Mutations: the specimen left hugging →
 *                   `collapse/dialog` and every `collapse/<def>` built at a width, `collapse/hug read`, `update/redraw
 *                   in place`; the def's width ignored (the member's reported sizing alone) → `collapse/hug read`;
 *                   `PANEL_FORMAT` not raised → `update/redraw in place`; the specimen's `minWidth` never set →
 *                   `collapse/after reset`. THE HOST'S RESET (#3205 follow-up, `hostReset`): a tree appended or moved
 *                   drops each nested instance's size overrides and freezes it FIXED at what it hugs, as the template
 *                   showed Dialog's specimen after #3211 (FIXED, 62px). Mutation: the specimens not sized again once
 *                   the panel is on the page → `collapse/dialog` and every `collapse/<def>` built at a width,
 *                   `collapse/hug read`, `collapse/after reset`, `update/redraw in place`, `width/banner`,
 *                   `width/text-field`.
 *   owner/…         (#3205, the owner's review of 2026-11-13) THE MEASURED RULE (`insideInstance`): Figma drops a width
 *                   written to a layer inside an instance (`resize`, `minWidth`) and keeps its sizing mode and padding,
 *                   so 4–6's FIXED + `resize` + `minWidth` froze each specimen at what it hugged. `owner/accordion`: the
 *                   example 320 wide (typed); `owner/accordion wrap`: every title "Section title" on one line and no
 *                   word broken; `owner/badge`: every label on one line. THE WRAP MODEL, CALIBRATED (#3774): the host
 *                   lays a member out with the default brand's padding and spacing (`BRAND_PX`, the plan's `bound`
 *                   variables) and each text at its style's size (`TYPE_PX`), a text with no resize mode auto-width as
 *                   the executor writes it, and wraps a fixed-width text word by word, breaking a word wider than its
 *                   line (`wrapOf`). Before it the host gave Accordion's title 92px at 120 and read one line (#3771
 *                   review). Mutation: 4–6's FIXED + `resize` + `minWidth` sizing restored (the owner's 120px state)
 *                   → `owner/accordion wrap` (the title on 2 lines, "components" broken) and `owner/accordion` (120).
 *                   `owner/badge` re-read against it: each Badge label is auto-width, so one line by construction. `collapses`
 *                   adds a text broken inside its longest word, and any width written inside an instance. The
 *                   specimen FILLs its stage and the stage's padding sets its width (`fitSpecimens`). Mutations: the
 *                   FIXED + `resize` + `minWidth` sizing restored → 25 arms, among them `owner/accordion` (120 against
 *                   320), every `collapse/<def>` built at a width, `width/banner`, `format due/redrawn`; the padding fit
 *                   removed → `owner/accordion` (579), `width/banner`, `width/text-field`, `collapse/hug read`,
 *                   `format due/redrawn`; `PANEL_FORMAT` left at 6 → `format due/offered`, `update/redraw in place`.
 *                   `collapse/after reset` is retired: it held the floor a hug reset could not take, and Figma never
 *                   keeps that floor on a nested layer.
 *   format due/…    (#3205, the 2026-11-02 real-Figma report) Update file's own path, on the strict host
 *                   (`fixHostMethods`): Dialog's set current in the as-built ledger, its entry from before the ledger
 *                   carried a panel format, and its panel at format 5 with its specimens collapsed (HUG, no `minWidth`).
 *                   The ledger read (`dueOf`, the read `file-sets` posts) lists the set due, the scoped check
 *                   (`previewUpdate` over the due sets, posted as `checkedSetOf`) offers it, and one apply as `main.ts`
 *                   runs it redraws the panel in place, each specimen FIXED at 560 with `minWidth` 560; the apply's
 *                   record then reads current. A panel edited by hand is kept (#3317). Mutation: the format-due credit
 *                   dropped from `dueOf` → `format due/offered`, `format due/redrawn`, `format due/edited kept`.
 *                   `format due/blocked` (#3349 review): a panel whose draw is still blocked is offered once and
 *                   recorded, never "due forever". Mutation: the check blocking such a set → `format due/blocked`.
 *   legend/…        (#3265, owner decisions Q3265.1 A and Q3265.2 A) the anatomy legends of Code input, Pagination, Tabs
 *                   and Breadcrumbs, typed by hand from their defs: "Cell 4" for one instance, "Cells 1–6" for a run of
 *                   neighbors alike on the specimen, each run captioned by its parts' shared note or else the nested
 *                   component's summary; and over every def, no label glued to its number or carrying ×, each repeat's
 *                   entries covering its parts once, in order. Mutations: `variantWhen` back in the run key →
 *                   `legend/code-input`; a run keeping its first part's note → `legend/tabs`; the merge before #3265
 *                   (by settings, wherever a repeat stands, labelled "Item ×4") → `legend/pagination`, `legend/every def`;
 *                   a run's shared note replaced by the summary → `legend/shared note` (`anatomyEntry` called directly,
 *                   since no run in today's library shares a note). `legend/slot` (#3552 Q-UG5 A): over every def, each part
 *                   other than the root that holds a numbered nested part reads "<run name> slot", and no label reads like a
 *                   run after it ("Items" over "Items 1–2"). Mutation: the slot label dropped from `anatomyEntry` →
 *                   `legend/slot`, `legend/code-input`, `legend/pagination`, `legend/tabs`, `legend/breadcrumbs`.
 *   quote/…         (#3552 N1) Progress', Card number field's and Code input's Content › Errors lines, typed by hand: each
 *                   keeps its quoted example whole, its quote closed; and over every lead, no planned string carries an odd
 *                   count of `"`; and Textarea's and Switch row's, whose quotes close inside the cut, keep exactly their two
 *                   sentences. Mutations: the open-quote extension dropped from `firstSentences` → `quote/progress`,
 *                   `quote/card-number-field`, `quote/code-input`, `quote/every lead`; the cut extended past any quote,
 *                   open or closed → `quote/textarea-count`, `quote/switch-row-count`.
 *   avoid/…         (#4930, owner decision A, 2026-12-05) Button's Overview › Avoid when, typed by hand, shows all seven
 *                   sentences, the Radio.Group, ToggleButton, IconButton, Button.Destructive and Button.Neutral routes
 *                   among them; a probe's three-sentence Purpose and Use when keep their two-sentence cut, each opening
 *                   on a dotted name (Switch.Row, Radio.Group) that is never a break. Mutations: Avoid when cut to two
 *                   again → `avoid/button`, `avoid/button routes`; every Overview row in full → `avoid/purpose cut`,
 *                   `avoid/use-when cut`; the sentence split taking no whitespace after the stop → `avoid/dotted name`,
 *                   `avoid/purpose cut`, `avoid/use-when cut`, `avoid/button`, `avoid/button routes`.
 *   code/…          (#3552 Q-UG2 A) a backtick span is written without its backticks and drawn in the brand's inline
 *                   code style (`code/inline/default`, typed here) by range: Button's Do item, typed by hand, reads
 *                   "buttonIcons" and "attached" in it; a file without the style writes the same text plain and names
 *                   the style; over every lead, no drawn text carries a backtick; `codeRuns` pairs spans and drops a
 *                   lone backtick. Mutations: the range call dropped → `code/button`; the backticks written as planned
 *                   → `code/button`, `code/no style`, `code/every lead`, `panel/do-dont`; the missing style not named →
 *                   `code/no style`. A code font that won't load leaves the text plain with no code range and names the
 *                   font; Related's links, past a code-bearing entry (Tag's Badge typed as code here), land on the linked
 *                   names. Mutations: the font failure no longer clears the style → `code/no font`; the link offsets
 *                   counted in the planned text → `code/related links`.
 *                   (#3552 Q-UG2b A) the defs mark their code: over each named lead's planned lines, the issue's
 *                   identifiers and a sample of its code syntax, typed by hand (`htmlFor` on Field label, `<button>` on
 *                   Button …), sit inside a code span wherever they appear (`code/marked <def>`); and over every lead,
 *                   no planned line outside the anatomy carries a typed code shape (a tag, an ARIA attribute, a quoted
 *                   attribute, a selector, a focus pseudo-class, a named prop) outside a span (`code/unmarked`).
 *                   Mutations: Field label's backticks removed → `code/marked field-label`, `code/unmarked`.
 *   markers/…       (#2916, #3773 owner decision B) each part has one leader, one 4px end dot and one disc, all
 *                   #9747FF (typed here), the numeral white, no bracket, tick or Badge instance: a part's dot lies on its
 *                   near top or bottom edge at its middle, a container's (the root, or a part holding a listed part, read
 *                   off the def's tree) on its left edge, the outermost 8 above its bottom, an inner one at its middle,
 *                   off that place only where a disc there would touch another; no leader runs over its part;
 *                   Breadcrumbs' six entries (the `items` slot's among them) on two specimens, pinned by hand in
 *                   `marks/breadcrumbs`. Mutations: a slot part's marker placed against its slot → `markers/breadcrumbs`;
 *                   marker 1 dropped → `markers/breadcrumbs numbers` and every `markers/<def>`. `markers/left …`: the
 *                   left column's landings typed by hand (`leftColumns`). Mutation: the slide along the edge removed →
 *                   `markers/left slides`. `markers/blind`: every marker a child of the panel, the set unchanged by the
 *                   draw, the panel unedited after it. Mutations: the marker group appended to its specimen →
 *                   `markers/blind`; the dot's ink bound to a token → every `markers/<def>`. No halo and no ring (decision B,
 *                   Q-BK4 A (1)): the disc, leader and dot carry no stroke and no effect, and the group nothing else.
 *                   Mutations: a white ring on the disc, a white halo on the leader and dot → every `markers/<def>`. `markers/no crossing`
 *                   (Q-BK4 A): no container's leader, on any lead, crosses another shown part; `markers/accordion trailing
 *                   indicator`: the owner's case takes a top or bottom leader; `markers/side …`: `containerSides` typed
 *                   by hand. Mutations: every container led from the left → `markers/no crossing`, `markers/accordion
 *                   trailing indicator`; the clear-side fallback removed → `markers/side clear`.
 *   parts list/…    (#2927, owner decision Q2927-R1 A) over every lead, each anatomy entry is a row led by a disc, one per
 *                   planned entry; no anatomy label, planned or drawn, starts with a number; each entry's disc looks
 *                   exactly like its specimen marker (ink, size, corner, numeral, face, no stroke or effect) and is
 *                   #9747FF, 20 across, its numeral white and its place in the list (typed here); Tabs' and Code input's
 *                   repeats, typed by hand, read one disc each ("4 Tabs 2–3", "4 Cells 1–6"). Mutations: the number back
 *                   in the label → `parts list/no number in the label`, `parts list/repeats tabs`, `parts list/repeats
 *                   code-input`; the entry's disc dropped → `parts list/disc` and both `parts list/repeats …`; the
 *                   entry's disc another ink → `parts list/matches the marker`, `parts list/typed`; the entry's disc
 *                   numbered one on → `parts list/typed`, `parts list/matches the marker`, both `parts list/repeats …`.
 *   family/related  (#2970 Q5 A) Checkbox's and Buttons' Related lists typed from the approved wireframe; a family named
 *                   twice in one list once. Mutations: the own-family drop removed → `family/related`, `family/related
 *                   buttons`; the de-duplication removed → `family/related once`. `related/…` (#3552 Q-UG3 A): Dialog's and
 *                   Tag's lists typed from their defs (the symmetric lists of #3555 Q-MD10 A), each family once,
 *                   in the first list that names it; over every lead, no family or component in two lists. Mutation: the panel's de-duplication reset per list →
 *                   `related/dialog`, `related/every lead`. (The model's own once-rule is gated by `lint-component-docs.ts`.)
 *   line/…          a file without `_Doc-block`: one usage-panel line for the run (`docBlockLine`), and the warning templates'
 *                   line names nothing (#3467 Q2 A). Mutation: `_Doc-block` back in `WARN_TEMPLATES` → `line/not a warning`.
 *
 * INDEPENDENCE (docs/34): the expected sections come from the engine's model (`docSections`), which the panel reads but
 * this file does not reach through the panel; the site-only section, the layer names, the variant names and every
 * sentence checked are written out here, never read off `doc-panel.ts` or `doc-block.ts`.
 *
 * Run: `npx tsx apps/plugin/test-doc-panel.ts`
 */
import { componentDefs, docSections, MAINTAINER_REGISTER, NAMES_A_TOOL, type ComponentDef, figmaAnatomySet, planBoundVars, planPaintVars, planTextStyles, planEffectStyles, CANVAS_FURNITURE } from '@prism3/engine/components';
import { applyComponentPlan } from './src/write-components';
import { SWAP_TARGET, prebuildDependencies } from './src/build-deps';
import { fixHostMethods, makeShim, type Node } from './component-shim';
import { listItemOwnText } from './list-item-own-text';
import { LINKED, textStyleOverrides } from './text-override-shape';
import { bannerOwnText } from './banner-own-text';
import { editsHeld } from './src/item-edits';
import { fontLoader, tailFinder } from './src/host-lookups';
import { anatomyEntry, anatomyMarks, clearOrphanPanels, containerSides, leftColumns, panelUnedited, rerecordDocPanels, codeRuns, docPanelReach, docPanelReaches, drawDocPanel, docPanelDue, firstLineKey, lastChangedKey, leadsPanel, planDocPanel, panelItems, groundExample, panelPrint, printV2, printV3, printV4, PANEL_FORMAT, type PanelApi, type PNode } from './src/doc-panel';
import { dueOf, entryFor, readLedger, recordSets, type LedgerEntry } from './src/as-built-ledger';
import { RELEASES } from './src/library-about';
import { EXECUTOR_REVISION } from './src/executor-revision';
import { ENGINE_VERSION } from '@prism3/engine';
import { checkedSetOf } from './src/update-plan';
import { TAXONOMY } from './src/file-taxonomy';
import { readSpecTag } from './src/spec-tag';
import { fingerprintOf } from './src/style-guide';
import { docBlockNote, ensureDocBlock, TOOL_MONO, type DocBlockApi } from './src/doc-block';
import { docBlockLine, drawFurniture, furnishUpdate, furnitureItems, furnitureLayout, seatNewSet, templatesLine, withPanel, type FurnitureApi, type XNode } from './src/canvas-furniture';
import { pageSetMoves, previewUpdate, previewVerdict, type UpdateHost, type UpdateTarget } from './src/update-plan';
import { applyUpdate, applyVerdict, previewHashOf } from './src/update-apply';
import { writeUpdatesOff } from './src/updates-off';
import { livePanels, paneledOf, panelsCleanCount, removeUneditedPanels, unpaneledOf } from './src/panel-census';
import { COLOR_COLUMNS, COLOR_GAP, clearOrphanSpecPanels, drawSpecPanel, hexFor, planSpecDef, planSpecPanel, specItems, specPanelUnedited, SPEC_PANEL_PRINT, type SpecApi } from './src/spec-panel';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string, detail = ''): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}${detail ? ` — ${detail}` : ''}`); }
};
/** The pages drawn in this section, and the members a specimen can be swapped to, by id. */
const livePages: N[] = [];
const members = new Map<string, N>();
/** A new section starts with no page of an earlier one held: each kept every layer it drew, and CI's heap is about 4 GB. */
const section = (s: string) => { livePages.length = 0; members.clear(); console.log(`\n${s}`); };

/* ── the oracle, written here ──────────────────────────────────────────────────────────────────────────── */
/** The section the panel leaves to the docs site (Q406.2 A). */
const SITE_ONLY = ['code'];
/** The layers each block type carries, by name: the contract the panel writes into. */
const LAYERS: Record<string, string[]> = {
  Heading: ['text'],
  Paragraph: ['text'],
  Field: ['row', 'label', 'text'],
  'Do-Dont': ['columns', 'do', 'dont', 'rule', 'heading', 'item1', 'item2', 'item3', 'item4'],
  Specimen: ['stage', 'specimen', 'caption'],
  'Part-marker': ['marker'],
  Chips: ['label', 'chips', 'chip1', 'chip16', 'note'],
  Divider: ['divider'],
};
/** List.Item's item-text layer as the projection builds it (#2902): the one TEXT node of the one Title an unordered member
 *  nests (#2456). Read from the plans the host builds, not from the def's `figmaProperties` mapping the panel reads, so a
 *  panel that writes any other layer (the `title text` PROPERTY's name, say) finds nothing and fails `panel/do-dont`. */
const LIST_ITEM_TEXT = (() => {
  type PN = { type?: string; name: string; nestTarget?: string; children?: readonly unknown[] };
  const all = (n: PN): PN[] => [n, ...((n.children ?? []) as PN[]).flatMap(all)];
  const first = (id: string, of: (pl: { coord: Record<string, string | undefined> }) => boolean) => all(figmaAnatomySet(componentDefs.find((d) => d.id === id)!, { swapTarget: SWAP_TARGET }).find((pl) => of(pl as never))!.root as never);
  const item = first('list-item', (pl) => pl.coord.type === 'unordered'), nests = item.filter((n) => n.nestTarget === 'title'), found = first('title', () => true).filter((n) => n.type === 'TEXT').map((n) => n.name);
  if (item.some((n) => n.type === 'TEXT') || nests.length !== 1 || found.length !== 1) throw new Error(`list-item: want one nested Title with one TEXT layer in an unordered member, got ${nests.length} and [${found.join(', ')}]`);
  return found[0];
})();
const TYPES = ['Heading', 'Paragraph', 'Field', 'Do-Dont', 'Specimen', 'Part-marker', 'Chips', 'Divider'];
const SIZES = ['sm', 'md', 'lg'];

/* ── a host: nodes with parents, a simple auto layout, plugin data ─────────────────────────────────────── */
type N = PNode & Record<string, unknown> & { children: N[] };
let seq = 0;
const TEXT_LINE = 16;
/** THE FONT, measured apart from the subject (#2830 Q2830.8): Inter 400 at 14px (the default brand's body/sm), each
 *  character's advance in px, read in Chromium with canvas `measureText` on 2026-10-25. Over all 174 variables the spec
 *  panels name, the sum of advances runs at most 0.91px under the measured run (kerning), so a run's width is its sum
 *  plus 1. A text set to `WIDTH_AND_HEIGHT` takes this width, scaled to its font size, as Figma lays one out. */
const INTER_14: Record<string, number> = {"0":8.83,"1":5.69,"2":8.54,"3":8.65,"4":9.04,"5":8.51,"6":8.68,"7":7.92,"8":8.66,"9":8.68," ":3.94,"!":4.03,"\"":6.52,"#":8.87,"$":8.98,"%":13.75,"&":9.02,"'":4.2,"(":5.11,")":5.11,"*":7.01,"+":9.26,",":4.03,"-":6.44,".":4.03,"/":5.04,":":4.03,";":4.22,"<":9.26,"=":9.26,">":9.26,"?":7.16,"@":13.52,"A":9.66,"B":9.16,"C":10.23,"D":10.1,"E":8.41,"F":8.27,"G":10.45,"H":10.4,"I":3.76,"J":7.99,"K":9.41,"L":7.92,"M":12.65,"N":10.55,"O":10.71,"P":8.94,"Q":10.71,"R":9.01,"S":8.98,"T":9.04,"U":10.42,"V":9.66,"W":13.79,"X":9.55,"Y":9.5,"Z":8.8,"[":5.11,"\\":5.04,"]":5.11,"^":6.6,"_":6.38,"`":4.52,"a":7.86,"b":8.57,"c":8,"d":8.57,"e":8.16,"f":5.18,"g":8.59,"h":8.28,"i":3.39,"j":3.39,"k":7.68,"l":3.39,"m":12.26,"n":8.27,"o":8.39,"p":8.57,"q":8.57,"r":5.27,"s":7.39,"t":4.58,"u":8.28,"v":7.87,"w":11.46,"x":7.64,"y":7.87,"z":7.73,"{":5.97,"|":4.66,"}":5.97,"~":9.26,"→":13.36,"·":4.03};
const runWidth = (text: string, size = 14): number => Math.ceil(([...text].reduce((a, ch) => a + (INTER_14[ch] ?? 14), 0) + 1) * size / 14);
/**
 * THE WRAP MODEL, CALIBRATED (#3774). Read off the default brand's emission (`out/prism3.tokens.json`) by hand on
 * 2026-11-17 and typed, never through the engine, so the host lays a member out at the room Figma gives it: each
 * plan variable a member's padding or spacing names (`bound`), in px, and each text style's font size. Before this the
 * host read neither, so Accordion's header had no padding, 4px spacing and a 14px title: at the owner's 120px it gave
 * "Section title" 92px of room and read one line, where the template wrapped it (the #3771 review).
 */
const BRAND_PX: Record<string, number> = {
  'space/0': 0, 'space/025': 2, 'space/050': 4, 'space/075': 6, 'space/100': 8, 'space/150': 12, 'space/200': 16, 'space/250': 20, 'space/300': 24,
  'border-width/thick': 2, 'control/size/sm/inset': 3, 'control/size/md/inset': 4,
  'control/size/sm/label-inset': 0, 'control/size/md/label-inset': 0, 'control/size/lg/label-inset': 0,
};
/** Each text style's font size in px, by role and size (the weight and link variants share it). */
const TYPE_PX: Record<string, number> = {
  'body/xs': 12, 'body/sm': 14, 'body/md': 16, 'body/lg': 18, 'caption/md': 11,
  'label/sm': 12, 'label/md': 14, 'label/lg': 18, 'title/sm': 20, 'title/md': 24, 'title/2xl': 40,
};
/**
 * HOW FIGMA WRAPS A FIXED-WIDTH TEXT (#3774): word by word, a word that does not fit going to the next line, and a word
 * wider than the whole line broken inside it, letter by letter, as the template broke "compone / nts". Returns the
 * line count and each word broken. Measured with `runWidth` at the text's own size.
 */
const wrapOf = (text: string, width: number, em = 14): { lines: number; broken: string[] } => {
  const space = (INTER_14[' '] * em) / 14;
  const broken: string[] = [];
  let lines = 1, at = 0;
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const w = runWidth(word, em);
    if (w > width + 0.5) {
      broken.push(word);
      // The word starts on a line of its own and runs over as many as it needs.
      if (at > 0) lines++;
      let run = 0;
      for (const ch of word) { const c = ((INTER_14[ch] ?? 14) * em) / 14; if (run + c > width + 0.5 && run > 0) { lines++; run = 0; } run += c; }
      at = run;
      continue;
    }
    if (at > 0 && at + space + w > width + 0.5) { lines++; at = 0; }
    at += (at > 0 ? space : 0) + w;
  }
  return { lines, broken };
};
/**
 * EVERY WRITE COUNTED, SO ONE CAN BE REFUSED (#5898), on while an arm sets it. A node made then hands each write to
 * `onWrite` before it lands: a property set, and each call that changes the file (creating, placing, removing, resizing,
 * writing text ranges, properties and plugin data). What the host does inside such a call is its own, and is not counted.
 */
let onWrite: ((what: string) => void) | undefined;
let inHost = 0;
const HOST_KEYS = new Set(['parent', 'removed', 'swapped', 'pinned', 'swappedIn', 'children']);
const CHANGES = /^(appendChild|insertChild|remove|resize|createInstance|set[A-Z]\w*)$/;
const asHost = <T>(what: string, f: () => T): T => { if (!inHost) onWrite?.(what); inHost++; try { return f(); } finally { inHost--; } };
const counted = (n: N): N => {
  const self: N = new Proxy(n, {
    set: (t, k, v) => { if (typeof k === 'string' && !k.startsWith('_') && !HOST_KEYS.has(k) && !inHost) onWrite?.(`${String(t.name)}.${k}`); return Reflect.set(t, k, v); },
    get: (t, k) => {
      const v = Reflect.get(t, k) as unknown;
      return typeof k === 'string' && typeof v === 'function' && CHANGES.test(k) ? (...a: unknown[]) => asHost(`${String(t.name)}.${k}()`, () => (v as (...x: unknown[]) => unknown).apply(t, a)) : v;
    },
  });
  n._self = self;
  return self;
};
const mk = (type: string, name: string, children: N[] = [], extra: Record<string, unknown> = {}): N => {
  const data = new Map<string, string>();
  const n = {
    id: `${type[0]}:${++seq}`, type, name, x: 0, y: 0, visible: true, children: [] as N[], fills: [], strokes: [], _mk: true,
    _w: type === 'TEXT' ? 200 : 100, _h: type === 'TEXT' ? TEXT_LINE : 0,
    /** A FLOOR (#3205): an auto-layout frame never goes under its `minWidth`, as Figma lays one out. */
    get width(): number {
      const self = this as unknown as N;
      const w = rawWidth(self);
      return typeof self.minWidth === 'number' ? Math.max(w, self.minWidth) : w;
    },
    get height(): number {
      const self = this as unknown as N;
      if (self.type === 'TEXT') return Math.max(1, Math.ceil(String(self.characters ?? '').length / 60)) * TEXT_LINE;
      const kids = flow(self);
      if (!self.layoutMode || !kids.length) return self._h as number;
      // A HEIGHT LEFT FIXED STAYS FIXED (#4883), under `strictHeight`: see there.
      if (strictHeight && self.layoutSizingVertical === 'FIXED') return self._h as number;
      const pad = Number(self.paddingTop ?? 0) + Number(self.paddingBottom ?? 0);
      const gap = Number(self.itemSpacing ?? 0);
      const hug = pad + (self.layoutMode === 'VERTICAL' ? kids.reduce((a, c) => a + (c.height ?? 0), 0) + gap * (kids.length - 1) : Math.max(...kids.map((c) => c.height ?? 0)));
      // A hugging frame never goes under its `minHeight` (#1758), as Figma lays one out.
      return Math.max(hug, typeof self.minHeight === 'number' ? self.minHeight : 0);
    },
    /** THE HOST'S OWN LAYOUT (#2916): a child of an auto-layout frame sits after the shown children before it, centered
     *  across when the frame centers, and any other node at its x and y. Written here, never read off the panel. */
    get absoluteBoundingBox(): { x: number; y: number; width: number; height: number } {
      const self = this as unknown as N;
      const p = self.parent as N | undefined;
      if (!p || p.type === 'PAGE') return { x: Number(self.x ?? 0), y: Number(self.y ?? 0), width: self.width!, height: self.height! };
      // A parent this host did not make (the component shim's page) is the canvas origin.
      const at = p.absoluteBoundingBox ?? { x: 0, y: 0 };
      let x = Number(self.x ?? 0), y = Number(self.y ?? 0);
      if (p.layoutMode && self.layoutPositioning !== 'ABSOLUTE') {
        const kids = flow(p), i = kids.indexOf(self), gap = Number(p.itemSpacing ?? 0);
        const v = p.layoutMode === 'VERTICAL';
        const along = kids.slice(0, i).reduce((a, c) => a + (v ? c.height! : c.width!) + gap, 0);
        const inner = v ? p.width! - Number(p.paddingLeft ?? 0) - Number(p.paddingRight ?? 0) : p.height! - Number(p.paddingTop ?? 0) - Number(p.paddingBottom ?? 0);
        const across = p.counterAxisAlignItems === 'CENTER' ? (inner - (v ? self.width! : self.height!)) / 2 : 0;
        x = Number(p.paddingLeft ?? 0) + (v ? across : along);
        y = Number(p.paddingTop ?? 0) + (v ? along : across);
      }
      return { x: at.x + x, y: at.y + y, width: self.width!, height: self.height! };
    },
    resize(w: number, h: number) {
      if (insideInstance(n as N)) { (n as N)._dropped = Number((n as N)._dropped ?? 0) + 1; return; }
      (n as N)._w = w; (n as N)._h = h;
      // Under `strictHeight`, a resize fixes an auto-layout node's height at `h` until it is told to hug again (#4883).
      if (strictHeight && (n as N).layoutMode) (n as N).layoutSizingVertical = 'FIXED';
    },
    appendChild(c: N) { detach(c); c.parent = n._self ?? n; n.children.push(c); hostReset(c); },
    insertChild(i: number, c: N) { detach(c); c.parent = n._self ?? n; n.children.splice(i, 0, c); hostReset(c); },
    remove() { detach((n._self ?? n) as N); n.removed = true; },
    getSharedPluginData: (ns: string, k: string) => data.get(`${ns}/${k}`) ?? '',
    setSharedPluginData: (ns: string, k: string, v: string) => { data.set(`${ns}/${k}`, v); },
    ...extra,
  } as unknown as N;
  // THE FLOOR AS AN ACCESSOR, so a write to a layer inside an instance can be dropped as Figma drops it (`insideInstance`).
  let floor = (n as Record<string, unknown>).minWidth;
  Object.defineProperty(n, 'minWidth', {
    configurable: true, enumerable: true, get: () => floor,
    set: (v: unknown) => { if (!hostWriting && insideInstance(n)) { n._dropped = Number(n._dropped ?? 0) + 1; return; } floor = v; },
  });
  for (const c of children) n.appendChild!(c);
  if (type === 'TEXT') {
    n.fontName = { family: 'Inter', style: 'Regular' }; n.characters = n.characters ?? name;
    // The range calls Related's lists make (#2970), recorded as the host would hold them; a range past the text throws.
    const range = (s0: number, e0: number, what: string) => { if (s0 < 0 || e0 > String(n.characters).length || s0 >= e0) throw new Error(`in ${what}: range ${s0}–${e0} outside the text`); };
    n._links = []; n._lists = []; n._decos = []; n._codes = [];
    // A code span drawn in a text style (#3552 Q-UG2 A), recorded by the text it covers.
    n.setRangeTextStyleIdAsync = async (s0: number, e0: number, id: string) => { range(s0, e0, 'setRangeTextStyleIdAsync'); (n._codes as unknown[]).push({ text: String(n.characters).slice(s0, e0), id }); };
    n.setRangeFontName = (s0: number, e0: number, f: { family: string; style: string }) => { range(s0, e0, 'setRangeFontName'); (n._codes as unknown[]).push({ text: String(n.characters).slice(s0, e0), font: `${f.family} ${f.style}` }); };
    n.setRangeHyperlink = (s0: number, e0: number, l: unknown) => { range(s0, e0, 'setRangeHyperlink'); (n._links as unknown[]).push({ text: String(n.characters).slice(s0, e0), link: l }); };
    n.setRangeListOptions = (s0: number, e0: number, o: unknown) => { range(s0, e0, 'setRangeListOptions'); (n._lists as unknown[]).push({ s: s0, e: e0, o }); };
    n.setRangeTextDecoration = (s0: number, e0: number, d: unknown) => { range(s0, e0, 'setRangeTextDecoration'); (n._decos as unknown[]).push({ text: String(n.characters).slice(s0, e0), d }); };
  }
  return onWrite ? counted(n) : n;
};
/**
 * A WIDTH WRITTEN TO A LAYER INSIDE AN INSTANCE IS DROPPED (measured, the owner's live run of 0.205.0, 2026-09-29: "Figma
 * silently drops a width written to a layer inside an instance (`resize`, `resizeWithoutConstraints`, a bound `width`)",
 * `style-guide-cells.ts`). A sizing MODE (`layoutSizingHorizontal`) and a padding are kept. So in this host `resize` and a
 * `minWidth` write on any node with an instance above it do nothing, and count as `_dropped`. A usage panel's specimen is
 * such a layer: it sits inside its `_Doc-block` instance. That is why #3211 and #3318's FIXED + `resize` + `minWidth` kept
 * only the FIXED in the template, freezing Dialog's specimen at the 62px it hugged with no floor, and Accordion's at its
 * main's 120px floor (owner review, 2026-11-13). The host's own writes (an instance inheriting its main's floor) go
 * through `hostWrite`.
 */
function insideInstance(n: N): boolean {
  for (let up = n.parent as N | undefined; up; up = up.parent as N | undefined) if (up.type === 'INSTANCE') return true;
  return false;
}
let hostWriting = false;
/** A write the host makes itself, never dropped: an instance taking its main's floor, a test resetting one. */
const hostWrite = (f: () => void): void => { hostWriting = true; try { f(); } finally { hostWriting = false; } };
/**
 * THE HOST DROPS A NESTED INSTANCE'S SIZE WHEN ITS TREE MOVES (#3205 follow-up, after #3211). In the template after one
 * Update, Dialog's specimen read `layoutSizingHorizontal: FIXED` at 62px inside a 687px stage: the width and floor the
 * draw set were gone, and the instance was fixed at the width it hugs (#3265's re-scan, 2026-11-02). Modeled so: when a
 * tree is appended or moved to a new parent, each instance inside another instance in it (a block's specimen) loses
 * its size overrides. Its floor goes back to its main's, and it is frozen FIXED at what it hugs. A specimen sized
 * before its panel lands on the page is lost; one sized after it keeps its width. That is the trigger this host
 * assumes. Real-Figma confirmation is owed, and the agent link's check reads it.
 */
function hostReset(root: N): void {
  for (const q of walk(root)) {
    if (q.type !== 'INSTANCE' || q.swapped === undefined) continue;
    let up = q.parent as N | undefined, nested = false;
    for (; up; up = up.parent as N | undefined) if (up.type === 'INSTANCE') { nested = true; break; }
    if (!nested) continue;
    hostWrite(() => { q.minWidth = typeof q._mainMin === 'number' ? q._mainMin : undefined; });
    q.layoutSizingHorizontal = 'HUG';
    q._w = q.width;
    q.layoutSizingHorizontal = 'FIXED';
  }
}
/**
 * A FRAME HUGS ITS HEIGHT ONLY WHEN TOLD TO (#4883), opt-in, for the spec panel's tests. The owner's draw of Breadcrumbs'
 * specs (2026-12-03) showed both halves on the host: a row the drawer never told to hug was far taller than its one line
 * of text, and a value cell resized to 1 tall clipped its swatch and hex to dashes until it was set to Hug. So under this
 * flag a frame `createFrame` makes starts FIXED at Figma's 100, and a `resize` of any auto-layout node fixes its height
 * at the height written; `layoutSizingVertical = 'HUG'` written after that is the one way back to hugging. Strict on
 * purpose: if the host's own default hugs one axis, a drawer that says HUG still reads right, and one that relies on
 * the default is caught. Off everywhere else, where every auto-layout frame hugs its children as before.
 */
let strictHeight = false;
/** A node's width before its floor: the host's own layout, written here, never read off the panel. */
function rawWidth(self: N): number {
  if (self.type === 'TEXT' && self.textAutoResize === 'WIDTH_AND_HEIGHT') return runWidth(String(self.characters ?? ''), typeof self.fontSize === 'number' ? self.fontSize : 14);
  const p = self.parent as N | undefined;
  // FILL across a vertical parent: its width less its padding. A `_hug` frame hugs its children, as a specimen does.
  if (self.layoutSizingHorizontal === 'FILL' && p && p.layoutMode === 'VERTICAL') {
    if (p._mk) return p.width! - Number(p.paddingLeft ?? 0) - Number(p.paddingRight ?? 0);
    // The component shim's frames too, where Update file's arms draw the panel (#3205, 2026-11-13). Their width hugs
    // their children, so a parent that FILLs its own vertical parent is read up the chain, never asked for its width.
    const inner = (q: N): number => {
      const up = q.parent as N | undefined;
      const own = q.layoutSizingHorizontal === 'FILL' && up && up.layoutMode === 'VERTICAL' ? inner(up) : Number(q.width ?? 0);
      return own - Number(q.paddingLeft ?? 0) - Number(q.paddingRight ?? 0);
    };
    return inner(p);
  }
  // A MEMBER'S STRETCHED LAYER (#2970): one that grows along a horizontal parent or stretches across a vertical one
  // takes the room its parent gives it. In a parent that hugs, there is none: it shrinks to its narrowest, a text to
  // one letter, as Banner's did in a specimen that hugged.
  if (p?._mk && stretched(self)) {
    // A parent that hugs gives no room, unless it has a floor (#3205): then it is that floor wide, or its content's
    // narrowest when that is wider, and the layer takes its share of it.
    let pw: number;
    if (hugs(p)) { if (typeof p.minWidth !== 'number') return narrowest(self); pw = Math.max(p.minWidth, narrowest(p)); }
    else pw = p.width!;
    const inner = pw - Number(p.paddingLeft ?? 0) - Number(p.paddingRight ?? 0);
    if (p.layoutMode === 'VERTICAL') return inner;
    const kids = flow(p), grown = kids.filter(stretched);
    return Math.max(0, (inner - kids.filter((c) => !stretched(c)).reduce((a, c) => a + c.width!, 0) - Number(p.itemSpacing ?? 0) * (kids.length - 1)) / grown.length);
  }
  if (self.layoutSizingHorizontal === 'FIXED' && self._hug) return self._w as number;
  const kids = flow(self);
  if (!self._hug || !self.layoutMode || !kids.length) return self._w as number;
  const pad = Number(self.paddingLeft ?? 0) + Number(self.paddingRight ?? 0);
  return pad + (self.layoutMode === 'HORIZONTAL' ? kids.reduce((a, c) => a + c.width!, 0) + Number(self.itemSpacing ?? 0) * (kids.length - 1) : Math.max(...kids.map((c) => c.width!)));
}
/** The children an auto-layout frame lays out: shown and not absolute. */
const flow = (n: N): N[] => n.children.filter((c) => c.visible !== false && c.layoutPositioning !== 'ABSOLUTE');
/** A member's layer that takes its width from its parent (#2970): it grows along a horizontal parent, or stretches across
 *  a vertical one. Only a layer copied from a member's plan carries these. */
const stretched = (n: N): boolean => {
  const p = n.parent as N | undefined;
  return !!p?._mk && !!p.layoutMode && n.layoutPositioning !== 'ABSOLUTE' && (p.layoutMode === 'HORIZONTAL' ? n.layoutGrow === 1 : n.layoutAlign === 'STRETCH');
};
/** Whether a frame's width comes from its content: it hugs, is not fixed, and takes no width from its own parent. */
const hugs = (n: N): boolean => !!n._hug && n.layoutSizingHorizontal !== 'FIXED' && !stretched(n) && n.layoutSizingHorizontal !== 'FILL';
/** The narrowest a layer goes when its parent gives it no room: a text's widest letter, a frame its content's narrowest. */
const narrowest = (n: N): number => {
  if (n.type === 'TEXT') return Math.max(...[...String(n.characters ?? 'x')].map((ch) => runWidth(ch)));
  const kids = flow(n);
  if (!n.layoutMode || !kids.length) return n._w as number;
  const own = (c: N) => (stretched(c) ? narrowest(c) : c.width!);
  const pad = Number(n.paddingLeft ?? 0) + Number(n.paddingRight ?? 0);
  return pad + (n.layoutMode === 'HORIZONTAL' ? kids.reduce((a, c) => a + own(c), 0) + Number(n.itemSpacing ?? 0) * (kids.length - 1) : Math.max(...kids.map(own)));
};
const detach = (c: N): void => {
  const p = c.parent as N | undefined;
  if (p?.children) { const i = p.children.indexOf(c); if (i >= 0) p.children.splice(i, 1); }
};
const walk = (n: N): N[] => [n, ...n.children.flatMap(walk)];
const texts = (n: N): string[] => walk(n).filter((c) => c.type === 'TEXT' && c.visible !== false).map((c) => String(c.characters));

/** An instance of a Prism3 component, as the panel reads one: its text layer, and a mode it can be pinned to. */
const prism3Instance = (text: string): N => {
  const i = mk('INSTANCE', 'instance', [mk('TEXT', text)]);
  i.setExplicitVariableModeForCollection = (_c: unknown, modeId: string) => { i.pinned = modeId; };
  return i;
};
/**
 * A LIST ITEM IN A DO OR DON'T ROW, BEFORE AND AFTER ITS TEXT BECAME A NESTED TITLE (#2456). Before, the row's instance held a
 * text layer of its own. `itemsTitled` turns every row under `roots` into what Figma shows once List item is rebuilt: the text
 * layer is gone with whatever was set on it, and in its place is a nested Title, whose text reads the default.
 */
let titledItems = false;
const listItemRow = (): N => (titledItems ? mk('INSTANCE', 'instance', [mk('FRAME', 'textCell', [mk('INSTANCE', 'title', [mk('TEXT', LIST_ITEM_TEXT, [], { characters: 'List item' })])])]) : prism3Instance(LIST_ITEM_TEXT));
const itemsTitled = (roots: readonly N[]): number => {
  titledItems = true;
  const rows = roots.flatMap(walk).filter((n) => n.type === 'INSTANCE' && /^item\d$/.test(String(n.name)));
  for (const n of rows) { const now = liveInstances ? live(listItemRow()) : listItemRow(); n.children.splice(0); for (const c of [...now.children]) n.appendChild!(c); }
  return rows.length;
};
/** #4900: the example keeps the template's own component whatever it is set to, as the owner's Mac did (JOB 133). */
let stuckExample = false;
/** A `_Doc-block` instance of `type`, carrying the layers `LAYERS` names, and its component properties. */
const blockInstance = (type: string): N => {
  const t = (name: string) => mk('TEXT', name);
  const body: N[] =
    // #5250: the label in its cell, as the template builds it; each text with the sm styles' line, typed (12 at 115%, 14 at 150%).
    type === 'Field' ? [mk('FRAME', 'row', [mk('FRAME', 'label-cell', [mk('TEXT', 'label', [], { fontSize: 12, lineHeight: { unit: 'PERCENT', value: 115 } })], { layoutMode: 'VERTICAL', paddingTop: 3.6 }), mk('TEXT', 'text', [], { fontSize: 14, lineHeight: { unit: 'PERCENT', value: 150 } })], { layoutMode: 'HORIZONTAL' })]
      : type === 'Do-Dont' ? [mk('FRAME', 'columns', ['do', 'dont'].map((c) => mk('FRAME', c, [mk('FRAME', 'rule'), t('heading'), ...[1, 2, 3, 4].map((k) => { const it = listItemRow(); it.name = `item${k}`; return it; })], { layoutMode: 'VERTICAL', itemSpacing: 8 })), { layoutMode: 'HORIZONTAL' })]
        : type === 'Specimen' ? [mk('FRAME', 'stage', [liveSpecimen(mk('INSTANCE', 'specimen', [], { _h: 40, layoutSizingHorizontal: 'HUG' }))], { layoutMode: 'VERTICAL', paddingTop: 24, paddingBottom: 24, paddingLeft: 24, paddingRight: 24, counterAxisAlignItems: 'CENTER', layoutSizingHorizontal: 'FILL' }), t('caption')]
          : type === 'Part-marker' ? [(() => { const m = prism3Instance('count'); m.name = 'marker'; m._w = 20; m._h = 20; return m; })()]
            : type === 'Chips' ? [t('label'), mk('FRAME', 'chips', Array.from({ length: 16 }, (_, k) => { const c = prism3Instance('label'); c.name = `chip${k + 1}`; c._h = 32; return c; }), { layoutMode: 'HORIZONTAL' }), t('note')]
              : type === 'Divider' ? [mk('INSTANCE', 'divider', [], { _h: 1 })]
                : [t('text')];
  const props: Record<string, { type: string; value: unknown }> = {
    'Top padding#1:0': { type: 'BOOLEAN', value: false }, 'Bottom padding#1:1': { type: 'BOOLEAN', value: false },
    'Caption#1:2': { type: 'BOOLEAN', value: true }, 'Specimen#1:3': { type: 'INSTANCE_SWAP', value: 'C:placeholder' },
  };
  const i = mk('INSTANCE', `_Doc-block`, body, { layoutMode: 'VERTICAL', itemSpacing: 8, componentProperties: props, mainComponent: { id: `C:${type}` } });
  if (type === 'Specimen') { const sp = walk(i).find((c) => c.name === 'specimen')!; sp.getMainComponentAsync = async () => ({ id: stuckExample ? 'C:placeholder' : sp.swapped ?? 'C:placeholder' }); }
  i.setProperties = (p: Record<string, unknown>) => {
    for (const [k, v] of Object.entries(p)) {
      if (!props[k]) throw new Error(`in setProperties: no property ${k}`);
      props[k].value = v;
      if (k.startsWith('Caption')) { const cap = walk(i).find((c) => c.name === 'caption' || c.name === 'note'); if (cap) cap.visible = !!v; }
      if (k.startsWith('Specimen')) {
        // The swap: the specimen becomes an instance of the member, holding a copy of the member's layers.
        const sp = walk(i).find((c) => c.name === 'specimen')!;
        const member = members.get(String(v)) ?? livePages.flatMap((pg) => pg.children.flatMap(walk)).find((c) => c.id === v);
        sp.children.splice(0);
        if (member) instanceOf(sp, member);
        sp.swapped = v;
        sp.swappedIn = i.pinned;
      }
    }
  };
  i.setExplicitVariableModeForCollection = (_c: unknown, modeId: string) => { i.pinned = modeId; };
  const out = liveInstances ? live(i) : i;
  if (styledTexts) for (const q of walk(i)) if (q.type === 'TEXT') styleText(q, q.name === 'heading' ? 'S:title/md/strong' : 'S:body/md/default');
  if (blockMains) followMain(out, type);
  return out;
};
/**
 * EACH BLOCK'S MAIN COMPONENT, AND WHAT AN INSTANCE SHOWS OF IT (#4513), on for the arms that set it. The main is one
 * component per block type, kept across draws. An instance's layer is named as Figma names one, `I<instance>;<layer>`, or
 * `I<instance>;<nested>;<layer>` inside a nested instance, which the main holds as `I<nested>;<layer>`. A bold or italic set
 * in the main shows on every instance's layer until one is set there. Written from Figma's documented ids, never read off
 * the panel's own check.
 */
let blockMains: Map<string, N> | undefined;
function followMain(inst: N, type: string): void {
  const mains = blockMains!;
  if (!mains.has(type)) {
    blockMains = undefined;
    const made = blockInstance(type);
    blockMains = mains;
    let k = 0;
    const name = (n: N, nested: string): void => {
      for (const c of n.children) { const own = `${type}:${++k}`, path = nested ? `${nested};${own}` : own; c.id = nested ? `I${path}` : own; name(c, c.type === 'INSTANCE' ? path : nested); }
    };
    name(made, '');
    made.type = 'COMPONENT';
    (made as Record<string, unknown>).findOne = (p: (n: N) => boolean) => made.children.flatMap(walk).find(p) ?? null;
    mains.set(type, made);
  }
  const main = mains.get(type)!;
  (inst as Record<string, unknown>).getMainComponentAsync = async () => main;
  const pair = (a: N, b: N): void => a.children.forEach((c, i) => {
    const twin = b.children[i];
    c.id = `I${inst.id};${String(twin.id).replace(/^I/, '')}`;
    let own: unknown;
    if (c.type === 'TEXT') Object.defineProperty(c, '_emphasis', { configurable: true, enumerable: true, get: () => own ?? twin._emphasis, set: (v: unknown) => { own = v; } });
    pair(c, twin);
  });
  pair(inst, main);
}
/**
 * A TEXT IN A TEXT STYLE, AS THE HOST KEEPS ONE (#4470). The `_Doc-block` template draws each text in a style
 * (`doc-block.ts`, `setTextStyleIdAsync`), and the file's styles bind their family to a font variable, so a theme that
 * changes a family re-resolves every styled text's font. Modelled from Figma's text-style behavior, never read off the
 * print: `fontName` reads the style's font (`THEME_FONTS`, which a theme rewrites) until a font, size or letter-spacing
 * is set on the text, which DETACHES the style (`textStyleId` reads '', and the text keeps the font it showed); a code
 * span drawn in the code style (`setRangeTextStyleIdAsync`) splits it into runs, so `fontName` and `textStyleId` read
 * mixed and `getStyledTextSegments` lists each run with its own style and font. On an instance the host lists (`live`), the
 * range style is an override of the text's runs, its style and its font. On for the arms that read it.
 */
let styledTexts = false;
const MIXED = Symbol('figma.mixed');
const THEME_FONTS: Record<string, { family: string; style: string }> = {};
const themeFont = (style: string) => THEME_FONTS[style] ?? (style === CODE_TEXT_STYLE.id ? CODE_TEXT_STYLE.fontName : { family: 'Inter', style: style.includes('strong') ? 'Semi Bold' : 'Regular' });
function styleText(t: N, styleId: string): void {
  let style = styleId, own: unknown;
  const codes = () => ((t._codes ?? []) as { text: string; id: string }[]);
  const detach = (): void => { if (style) { own = own ?? themeFont(style); style = ''; } };
  Object.defineProperty(t, 'fontName', { configurable: true, enumerable: true, get: () => (style && codes().length ? MIXED : own ?? (t._emphasis ? { ...themeFont(style), style: String(t._emphasis) } : themeFont(style))), set: (v: unknown) => { detach(); own = v; } });
  Object.defineProperty(t, 'textStyleId', { configurable: true, enumerable: true, get: () => (style && codes().length ? MIXED : style), set: (v: unknown) => { style = String(v); own = undefined; } });
  // A size or tracking set on a styled text detaches its style, as Figma's does; whatever accessor `live` put there still runs.
  for (const f of ['fontSize', 'letterSpacing']) {
    const was = Object.getOwnPropertyDescriptor(t, f);
    let v = was && 'value' in was ? was.value : undefined;
    Object.defineProperty(t, f, { configurable: true, enumerable: true, get: () => (was?.get ? was.get() : v), set: (x: unknown) => { detach(); if (was?.set) was.set(x); else v = x; } });
  }
  const link = t.setRangeHyperlink as ((s: number, e: number, l: unknown) => void) | undefined;
  t.setRangeHyperlink = (s0: number, e0: number, l: unknown) => { link?.(s0, e0, l); t._linked = true; };
  const range = t.setRangeTextStyleIdAsync as (s: number, e: number, id: string) => Promise<void>;
  t.setRangeTextStyleIdAsync = async (s0: number, e0: number, id: string) => {
    await range(s0, e0, id);
    const ovr = t._ovr as Set<string> | undefined;
    if (ovr) for (const f of ['styledTextSegments', 'textStyleId', 'fontName']) ovr.add(f);
  };
  t.getStyledTextSegments = (fields: string[]) => {
    const s = String(t.characters ?? '');
    // Each code span by where its text first sits from the last cut: the runs in order, the rest in the text's own style.
    const cuts: { start: number; end: number; id: string }[] = [];
    let at = 0;
    for (const c of codes()) { const i = s.indexOf(c.text, at); if (i >= 0) { cuts.push({ start: i, end: i + c.text.length, id: c.id }); at = i + c.text.length; } }
    const runs: { start: number; end: number; id: string }[] = [];
    let from = 0;
    for (const c of cuts) { if (c.start > from) runs.push({ start: from, end: c.start, id: style }); runs.push(c); from = c.end; }
    if (from < s.length || !runs.length) runs.push({ start: from, end: s.length, id: style });
    return runs.map((r) => {
      const seg: Record<string, unknown> = { characters: s.slice(r.start, r.end), start: r.start, end: r.end };
      const font = r.id ? themeFont(r.id) : (own as { family: string; style: string } | undefined) ?? themeFont('');
      if (fields.includes('fontName')) seg.fontName = font;
      if (fields.includes('textStyleId')) seg.textStyleId = r.id;
      if (fields.includes('fontSize')) seg.fontSize = t.fontSize ?? 14;
      // #4513: what is set over the style with the style kept, as `StyledTextSegment.textStyleOverrides` lists it: a
      // semantic bold or italic set by hand (`emphasize`), and on a linked text the link's own two.
      if (fields.includes('textStyleOverrides')) seg.textStyleOverrides = r.id ? textStyleOverrides(...(t._emphasis ? [t._emphasis === 'Italic' ? 'SEMANTIC_ITALIC' as const : 'SEMANTIC_WEIGHT' as const] : []), ...(t._linked ? LINKED : [])) : [];
      if (fields.includes('fontWeight')) seg.fontWeight = font.style === 'Semi Bold' ? 600 : 400;
      return seg;
    });
  };
}
/**
 * THE HOST'S INSTANCES FOLLOW THEIR MAIN (#3303), as Figma's do. Each layer of a block instance (a specimen's aside, the
 * set's) holds two values per field: what it inherits from its main (`_inh`), and what was set on it (an override). A
 * write is an override, and `overrides` lists them by layer id, as `InstanceNode.overrides` does; `mainMoves` changes the
 * inherited values, as rebuilding the block's or List.Item's component does, and an override keeps its own value. Written
 * here, from Figma's documented `overrides` shape, never read off the panel.
 */
/** On for the arms that read it: the model costs a closure per field per layer, too much for every panel in this file. */
let liveInstances = false;
const TRACKED = ['characters', 'fontSize', 'letterSpacing', 'visible', 'fills', 'strokes', 'name', 'paddingLeft', 'paddingRight', 'paddingTop', 'paddingBottom', 'itemSpacing', 'cornerRadius', 'opacity'];
const liveLayers = (q: N): N[] => [q, ...q.children.flatMap((c) => (c.type === 'INSTANCE' && c.name === 'specimen' ? [] : liveLayers(c)))];
function live(inst: N): N {
  for (const q of liveLayers(inst)) {
    const ovr = new Set<string>(), own: Record<string, unknown> = {}, inh: Record<string, unknown> = {};
    for (const f of TRACKED) {
      inh[f] = q[f];
      Object.defineProperty(q, f, { configurable: true, enumerable: true, get: () => (ovr.has(f) ? own[f] : inh[f]), set: (v: unknown) => { ovr.add(f); own[f] = v; } });
    }
    // Sizing is an override too, of fields Figma names its own way: the print must leave it out.
    let sizing = q.layoutSizingHorizontal;
    Object.defineProperty(q, 'layoutSizingHorizontal', { configurable: true, enumerable: true, get: () => sizing, set: (v: unknown) => { ovr.add('layoutAlign'); ovr.add('counterAxisSizingMode'); sizing = v; } });
    const resize = q.resize!;
    q.resize = (w: number, h: number) => { ovr.add('width'); ovr.add('height'); resize(w, h); };
    if (typeof q.setProperties === 'function') { const set = q.setProperties; q.setProperties = (pr: Record<string, unknown>) => { ovr.add('componentProperties'); set(pr as never); }; }
    q._ovr = ovr; q._inh = inh;
    if (q.type === 'INSTANCE') Object.defineProperty(q, 'overrides', { configurable: true, get: () => liveLayers(q).filter((x) => (x._ovr as Set<string> | undefined)?.size).map((x) => ({ id: String(x.id), overriddenFields: [...(x._ovr as Set<string>)] })) });
  }
  return inst;
}
/**
 * A SPECIMEN'S OWN ROOT FOLLOWS ITS MEMBER (#4070), as a Figma instance's does: its fills, strokes, corners, effects,
 * stroke weight, opacity and visibility read the member's (`_inh`, copied at the swap, `instanceOf`) until something is
 * set on the specimen itself, and `overrides` lists what was, under the specimen's id. Its layers are the member's copy
 * and stay plain: the print never reads them. Only for the arms that turn `liveInstances` on.
 */
const SPECIMEN_TRACKED = ['fills', 'strokes', 'cornerRadius', 'effects', 'strokeWeight', 'opacity', 'visible'];
function liveSpecimen(sp: N): N {
  if (!liveInstances) return sp;
  const ovr = new Set<string>(), own: Record<string, unknown> = {}, inh: Record<string, unknown> = {};
  for (const f of SPECIMEN_TRACKED) {
    inh[f] = sp[f];
    Object.defineProperty(sp, f, { configurable: true, enumerable: true, get: () => (ovr.has(f) ? own[f] : inh[f]), set: (v: unknown) => { ovr.add(f); own[f] = v; } });
  }
  sp._ovr = ovr; sp._inh = inh;
  Object.defineProperty(sp, 'overrides', { configurable: true, get: () => (ovr.size ? [{ id: String(sp.id), overriddenFields: [...ovr] }] : []) });
  return sp;
}
/** ENGINE N+1 REBUILDS THE COMPONENTS THE PANEL NESTS (#3303): every inherited value under each block moves, a layer
 *  is added to each block's main, and the Specimen swap points at a rebuilt member. Nobody touches the panel. */
/** No rebuild: the components the panel nests stay as drawn. */
const keepMains = (): void => {};
const mainMoves = (panel: N): number => {
  let moved = 0;
  for (const q of walk(panel)) {
    const inh = q._inh as Record<string, unknown> | undefined;
    if (!inh) continue;
    inh.fills = [{ type: 'SOLID', visible: true, opacity: 1, color: { r: 0.2, g: 0.3, b: 0.4 } }];
    inh.paddingLeft = Number(inh.paddingLeft ?? 0) + 4;
    inh.cornerRadius = 6;
    if (q.type === 'TEXT') { inh.fontSize = 15; inh.characters = 'Template text, revised'; }
    if (q.name === '_Doc-block' && q.type === 'INSTANCE') {
      q.children.push(Object.assign(mk('FRAME', 'added in the rebuild', [], { _w: 0, _h: 0 }), { parent: q }));
      const props = q.componentProperties as Record<string, { type: string; value: unknown }> | undefined;
      for (const v of Object.values(props ?? {})) if (v.type === 'INSTANCE_SWAP') v.value = `${String(v.value)}-rebuilt`;
    }
    moved++;
  }
  return moved;
};
/** A layer of a member as the host builds it, from a plan node or a component the shim built: its type, name, whether
 *  shown, the boolean its visibility follows, and its layout. A layer with no children is a fixed box: text 48 × 16,
 *  anything else 24 × 24. */
const copyLayer = (src: Record<string, unknown>): N => {
  const t = String(src.type ?? 'FRAME');
  const type = t === 'NESTED_INSTANCE' || t === 'INSTANCE_SWAP' ? 'INSTANCE' : t === 'CONTENT_SLOT' ? 'SLOT' : t === 'COMPONENT' ? 'FRAME' : t;
  const refs = src.componentPropertyReferences as Record<string, string> | undefined;
  const vis = refs?.visible ?? (src.visibleProp ? `${String(src.visibleProp)}#v` : undefined);
  const kids = ((src.children ?? []) as Record<string, unknown>[]).map(copyLayer);
  const n = mk(type, String(src.name), kids, {
    visible: src.visible !== false, _w: type === 'TEXT' ? 48 : 24, _h: type === 'TEXT' ? 16 : 24, _hug: true,
    layoutMode: kids.length ? (src.layoutMode === 'HORIZONTAL' ? 'HORIZONTAL' : 'VERTICAL') : undefined, itemSpacing: 4,
    ...(vis ? { componentPropertyReferences: { visible: vis } } : {}),
    // How the layer takes its width (#2970): grown, stretched, or, as text, wrapped at its width.
    ...(src.layoutGrow === 1 ? { layoutGrow: 1 } : {}), ...(src.layoutAlign === 'STRETCH' ? { layoutAlign: 'STRETCH' } : {}),
    ...(typeof src.textAutoResize === 'string' ? { textAutoResize: src.textAutoResize } : {}),
    ...(typeof src.characters === 'string' ? { characters: src.characters } : {}),
    // A literal floor the plan carries (#3205), as the host builds it and every instance inherits it.
    ...(typeof src.minWidth === 'number' ? { minWidth: src.minWidth } : {}),
  });
  if (type === 'TEXT') { n._w = 48; n._h = 16; }
  // An instance holds its main's padding and spacing as numbers (#2830's redlines read them).
  const bound = (src.boundVariables ?? {}) as Record<string, { value?: unknown } | undefined>;
  // A projection's plan names its variable (`bound`, #3774): the default brand's px, typed in `BRAND_PX`.
  const named = (src.bound ?? {}) as Record<string, unknown>;
  for (const k of ['paddingLeft', 'paddingRight', 'paddingTop', 'paddingBottom', 'itemSpacing', 'minHeight']) {
    const token = typeof named[k] === 'string' ? named[k] as string : '';
    const v = typeof bound[k]?.value === 'number' ? bound[k]!.value : token in BRAND_PX ? BRAND_PX[token] : src[k];
    if (typeof v === 'number') n[k] = v;
  }
  // A text at its style's size (#3774), typed in `TYPE_PX`; a style the table lacks keeps the host's 14.
  const style = typeof src.textStyle === 'string' ? src.textStyle.split('/').slice(0, 2).join('/') : '';
  if (type === 'TEXT' && TYPE_PX[style]) n.fontSize = TYPE_PX[style];
  // A member's layer copied into an instance keeps the size its main took.
  else if (type === 'TEXT' && typeof src.fontSize === 'number') n.fontSize = src.fontSize;
  // A text the plan gives no resize mode is auto-width, one line, as the executor writes it (`write-components.ts`
  // sets `textAutoResize` to `WIDTH_AND_HEIGHT` unless the plan says otherwise), not a fixed 48px box.
  if (type === 'TEXT' && typeof src.textAutoResize !== 'string') n.textAutoResize = 'WIDTH_AND_HEIGHT';
  if (type === 'TEXT') underlined(n, String(src.textStyle ?? src.textStyleId ?? ''));
  return n;
};
/** A TEXT READS ITS STYLE'S UNDERLINE AS ITS OWN (#6396), as Figma reports one: `textDecoration` on each run, whoever set it. The
 *  emitted styles whose name ends `-link` are the underlined ones, typed here. */
const underlined = (n: N, style: string): void => {
  n.textStyle = style;
  n.getStyledTextSegments = (f: string[]) => [{ start: 0, end: String(n.characters ?? '').length, characters: n.characters, ...(f.includes('hyperlink') ? { hyperlink: null } : {}), ...(f.includes('textDecoration') ? { textDecoration: /-link$/.test(style) ? 'UNDERLINE' : 'NONE' } : {}) }];
};
/** `sp` as an instance of `member`: its layers copied, and its booleans as the instance's properties, each showing or
 *  hiding the layers that follow it. */
/** #6136: while on, a specimen refuses to turn a hidden part on, as Figma can. */
const refuseShow = { on: false, n: 0 };
const instanceOf = (sp: N, member: N): void => {
  for (const c of member.children) sp.appendChild!(copyLayer(c as never));
  // Each layer named as Figma names one inside an instance, and the main it is a copy of, as `followMain` does for a block's.
  if (!String(sp.id).includes(';')) { let block = sp.parent as N | undefined; while (block && block.type !== 'INSTANCE') block = block.parent as N | undefined; if (block) sp.id = `I${block.id};${sp.id}`; }
  const at = `${String(sp.id).includes(';') ? '' : 'I'}${sp.id};`;
  const pair = (a: N, b: N): void => a.children.forEach((c, i) => { const twin = b.children[i]; c.id = `${at}${String(twin.id).replace(/^I(?=.*;)/, '')}`; if (twin.type === 'TEXT' && !twin.getStyledTextSegments) underlined(twin, String(twin.textStyleId ?? '')); pair(c, twin); });
  pair(sp, member);
  sp.getMainComponentAsync = async () => ({ id: stuckExample ? 'C:placeholder' : sp.swapped, findOne: (p: (n: N) => boolean) => member.children.flatMap(walk).find(p) ?? null });
  // The root's own padding, spacing and height floor, as the instance mirrors its main's (#2830's redlines read them).
  const own = copyLayer({ ...(member as unknown as Record<string, unknown>), children: [] });
  for (const k of ['paddingLeft', 'paddingRight', 'paddingTop', 'paddingBottom', 'minHeight']) if (typeof own[k] === 'number') sp[k] = own[k];
  // #4070: a live specimen's own root reads its member's look, never set on it.
  const inh = sp._inh as Record<string, unknown> | undefined;
  if (inh) for (const f of SPECIMEN_TRACKED) if (member[f] !== undefined) inh[f] = member[f];
  // THE SWAP KEEPS THE INSTANCE'S OWN SIZING (#2970): the placeholder's hug stays until the panel sets the member's, and
  // the main's width is what a fixed instance takes.
  sp._hug = true;
  sp._w = member.width;
  // An instance inherits its main's floor (#3205): Figma's `minWidth` reaches every instance.
  hostWrite(() => { sp.minWidth = typeof member.minWidth === 'number' ? member.minWidth : undefined; });
  sp._mainMin = member.minWidth;
  sp.layoutMode = member.layoutMode ?? 'VERTICAL';
  sp.itemSpacing = 4;
  const props: Record<string, { type: string; value: unknown }> = {};
  for (const c of walk(sp)) { const k = c.componentPropertyReferences?.visible; if (k) props[k] = { type: 'BOOLEAN', value: c.visible !== false }; }
  sp.componentProperties = props;
  sp.setProperties = (p: Record<string, unknown>) => {
    for (const [k, v] of Object.entries(p)) {
      if (!props[k]) throw new Error(`in setProperties: no property ${k}`);
      if (refuseShow.on && v === true) { refuseShow.n++; throw new Error('in setProperties: refused'); }
      props[k].value = v;
      for (const c of walk(sp)) if (c.componentPropertyReferences?.visible === k) c.visible = !!v;
    }
  };
};
/** A member of a fake set, from one of the def's plans: named by its variant values, holding the plan's layers. */
const planMember = (plan: { coord: Record<string, string>; root: Record<string, unknown> }): N => {
  const m = copyLayer(plan.root);
  m.type = 'COMPONENT';
  // A root built at a width (#1757) is fixed at it, as the executor resizes it; any other hugs.
  const built = plan.root.placementWidth;
  if (typeof built === 'number') { m._w = built; m.layoutSizingHorizontal = 'FIXED'; } else m.layoutSizingHorizontal = 'HUG';
  m.name = Object.entries(plan.coord).map(([k, v]) => `${k}=${v}`).join(', ');
  // THE ORACLE'S WIDTH (#3205): the projection's own root, kept beside the member, never read through the panel.
  m._plan = plan.root;
  members.set(String(m.id), m);
  return m;
};
// Each variant holds its layers, as a file's template does: the texts a panel shows where the draw writes nothing.
const docBlockSet = (): N => mk('COMPONENT_SET', '_Doc-block', TYPES.flatMap((t) => SIZES.map((s) => mk('COMPONENT', `Type=${t}, Size=${s}`, [...blockInstance(t).children], { createInstance: () => blockInstance(t) }))));

const VARS = ['color/background/primary', 'color/border/secondary', 'color/text/primary', 'color/text/secondary', 'color/background/secondary', 'color/border/success', 'color/border/danger'].map((name, i) => ({ id: `V:${i}`, name: `zz/${name}`, variableCollectionId: 'VC:color' }));
const COLLECTION = { id: 'VC:color', name: 'color', modes: [{ modeId: 'M:light', name: 'light' }, { modeId: 'M:dark', name: 'dark' }, { modeId: 'M:hc-light', name: 'hc-light' }] };
/** A host over `pages`: the template set (unless `template: false`) and every node on them. */
/** The brand's inline code style, as the engine emits it (`code/inline/default`), typed here. */
const CODE_TEXT_STYLE = { id: 'S:code', name: 'code/inline/default', fontName: { family: 'JetBrains Mono', style: 'Regular' } };
const host = (pages: N[], o: { template?: boolean; modes?: boolean; codeStyle?: boolean } = {}): PanelApi & FurnitureApi => {
  const blocks = o.template === false ? [] : [docBlockSet()];
  const all = () => [...blocks, ...pages.flatMap((p) => p.children.flatMap(walk))];
  return {
    root: {
      findAllWithCriteria: (c: { types: string[]; sharedPluginData?: { namespace: string; keys: string[] } }) =>
        all().filter((n) => c.types.includes(String(n.type)) && !n.removed && (!c.sharedPluginData || c.sharedPluginData.keys.some((k) => n.getSharedPluginData!(c.sharedPluginData!.namespace, k)))),
    },
    loadFontAsync: async () => {},
    getLocalTextStylesAsync: async () => (o.codeStyle === false ? [] : [CODE_TEXT_STYLE]),
    createFrame: () => (strictHeight ? mk('FRAME', 'Frame', [], { _h: 100, layoutSizingVertical: 'FIXED' }) : mk('FRAME', 'Frame')),
    createText: () => mk('TEXT', 'Text'),
    variables: {
      getLocalVariablesAsync: async () => VARS,
      ...(o.modes === false ? {} : { getLocalVariableCollectionsAsync: async () => [COLLECTION] }),
      setBoundVariableForPaint: (p: never, _f: 'color', v: never) => ({ ...(p as object), boundVariables: { color: { id: (v as { id: string }).id } } }),
    },
  } as unknown as PanelApi & FurnitureApi;
};
const page = (name: string): N => { const p = mk('PAGE', name); livePages.push(p); p.findOne = (pred: (n: unknown) => boolean) => p.children.find(pred) ?? null; return p; };
/** A set on `p` at (x, y), w × h, whose members are the def's plans, as the engine projects them, the default first. */
const fakeSet = (p: N, def: string, x = 0, y = 0, w = 600, h = 400): N => {
  const plans = planCache.get(def) ?? figmaAnatomySet(componentDefs.find((d) => d.id === def)!, { swapTarget: SWAP_TARGET });
  planCache.set(def, plans);
  const s = mk('COMPONENT_SET', def, plans.map((pl) => planMember(pl as never)), { x, y, _w: w, _h: h });
  p.appendChild!(s);
  return s;
};
const planCache = new Map<string, ReturnType<typeof figmaAnatomySet>>();
const panelsOn = (p: N): N[] => p.children.filter((c) => c.getSharedPluginData!('prism3', 'docPanel'));
const tagOf = (n: N) => JSON.parse(n.getSharedPluginData!('prism3', 'docPanel')) as { def: string; set: string; state: string };
const drawnSections = (panel: N): string[] => walk(panel).map((c) => c.getSharedPluginData!('prism3', 'docSection')).filter(Boolean);
const boxOf = (n: N) => ({ x: Number(n.x), y: Number(n.y), w: Number(n.width), h: Number(n.height) });
const overlapsBox = (p: { x: number; y: number; width: number; height: number }, q: { x: number; y: number; width: number; height: number }): boolean =>
  p.x < q.x + q.width && q.x < p.x + p.width && p.y < q.y + q.height && q.y < p.y + p.height;
const overlap = (a: N, b: N): boolean => { const p = boxOf(a), q = boxOf(b); return p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h; };
const names = (id: string) => componentDefs.find((d) => d.id === id)?.name ?? id;
// #4008, #4007: a set of one member (Popover, Menu, Menu.Group) builds a set but has no canvas furniture, so "builds a
// set" is read off the def, not off the furniture list.
const buildsSet = (id: string): boolean => { const d = componentDefs.find((x) => x.id === id); return !!d?.figmaProperties && !d.figmaProperties.emitAsComponents; };
const withSets = componentDefs.filter((d) => buildsSet(d.id));
/** THE FAMILIES, as the oracle reads them (#2927): each taxonomy page's defs that build a set, and its lead, the page's
 *  `lead` or its one def. Read off the taxonomy data, not through `panelFamily`. */
const FAMILIES = TAXONOMY.sections.flatMap((s) => s.leaves).map((l) => ({ page: l.page, lead: l.lead ?? (l.defs.length === 1 ? l.defs[0] : ''), members: l.defs.filter(buildsSet) })).filter((f) => f.members.length);
const familyOf = (id: string) => FAMILIES.find((f) => f.members.includes(id))!;
const leads = withSets.filter((d) => familyOf(d.id).lead === d.id);

/* ── present: a panel per set, and its sections are the model's ────────────────────────────────────────── */
section('present/… — every family\'s lead gets one panel, with the model\'s sections; any other member none (#2927)');
ok(withSets.length >= 40 && leads.length >= 25 && leads.length < withSets.length, `present/coverage: ${withSets.length} defs build a set, ${leads.length} lead a family`);
const freshEdited: string[] = [];
for (const def of withSets) {
  const p = page(`↳ ${def.id}`);
  const set = fakeSet(p, def.id);
  const r = await drawDocPanel(host([p]), set, def, { names });
  const panels = panelsOn(p);
  if (familyOf(def.id).lead !== def.id) {
    ok(!r.drawn && !panels.length && !r.skipped.length && !r.misses.length, `present/${def.id}: no panel of its own, its family's is beside ${familyOf(def.id).lead}`);
    continue;
  }
  const want = docSections(def, { modes: ['light', 'dark'] }).sections.map((s) => s.id).filter((id) => !SITE_ONLY.includes(id));
  const got = panels[0] ? drawnSections(panels[0]) : [];
  ok(r.drawn && panels.length === 1 && tagOf(panels[0]).def === def.id && tagOf(panels[0]).set === set.id && got.join() === want.join(),
    `present/${def.id}: one panel, sections ${got.join(', ')}`, `want [${want.join(', ')}], got ${panels.length} panel(s) [${got.join(', ')}] ${r.skipped.join('; ')}`);
  if (!panels[0] || !(await panelUnedited(host([p]), panels[0]))) freshEdited.push(def.id);
  // THE FAMILY AS ONE COMPONENT (#2970 Q3 A, Q4 A), when the page holds more than one: the title is the page's name, and
  // "In this family" one bulleted line per member, the lead's first, each its name (the page's own prefix dropped) then
  // its summary's opening, the name linked to its set when the file has one (here only the lead's). THE LEAD'S LINE IS
  // ITS NAME ALONE (#3552 Q-UG4 A): its summary is the panel's lede already.
  const fam = familyOf(def.id);
  if (fam.members.length > 1) {
    const field = walk(panels[0]).find((c) => c.name === '_Doc-block' && walk(c).some((t) => t.name === 'label' && t.characters === 'In this family'));
    const text = field ? walk(field).find((t) => t.name === 'text')! : undefined;
    const lines = String(text?.characters ?? '').split('\n');
    const order = [def.id, ...fam.members.filter((m) => m !== def.id)];
    const bad = order.flatMap((m, k) => {
      const d = componentDefs.find((x) => x.id === m)!;
      const short = d.name.startsWith(`${fam.page}.`) ? d.name.slice(fam.page.length + 1) : d.name;
      if (k === 0) return lines[0] === short ? [] : [`line 1 "${lines[0] ?? ''}" is not the lead's name alone, "${short}"`];
      return lines[k]?.startsWith(`${short}: ${d.summary.slice(0, 12)}`) ? [] : [`line ${k + 1} "${lines[k] ?? ''}" is not ${short}'s`];
    });
    const title = walk(panels[0]).find((c) => c.type === 'TEXT' && c.fontSize === 18);
    const linked = ((text?._links ?? []) as { text: string; link: { value: string } }[]).map((l) => `${l.text}>${l.link.value}`);
    const leadName = componentDefs.find((x) => x.id === def.id)!.name;
    const leadShort = leadName.startsWith(`${fam.page}.`) ? leadName.slice(fam.page.length + 1) : leadName;
    ok(!bad.length && lines.length === order.length && title?.characters === fam.page && panels[0].name === `${fam.page} usage` && tagOf(panels[0]).family === fam.page
      && JSON.stringify(text?._lists) === `[{"s":0,"e":${String(text?.characters).length},"o":{"type":"UNORDERED"}}]` && linked.join() === `${leadShort}>${set.id}`,
    `present/${def.id} family: "${fam.page}", ${order.length} parts listed, the lead first by its name alone, each other with its summary`, [...bad, `title ${String(title?.characters)}`, `links ${linked.join()}`].slice(0, 3).join('; '));
  }
}

section('panel/do-dont — each Do and Don\'t item\'s text is written into List.Item\'s text layer');
{
  let items = 0;
  const unwritten: string[] = [];
  for (const def of leads) {
    const p = page(`↳ d ${def.id}`);
    const r = await drawDocPanel(host([p]), fakeSet(p, def.id), def, { names });
    const shown = texts(panelsOn(p)[0] ?? mk('FRAME', 'none'));
    const plan = planDocPanel(def, { modes: ['light', 'dark'], names });
    for (const b of plan.sections.flatMap((s) => s.blocks)) {
      if (b.type !== 'Do-Dont') continue;
      for (const t of [...b.do, ...b.dont]) {
        items++;
        // As written: a code span without its backticks (#3552 Q-UG2 A), stripped here, not by the panel's own split.
        if (!shown.includes(t.replace(/`/g, ''))) unwritten.push(`${def.id}: "${t.slice(0, 40)}"`);
      }
    }
    if (r.misses.some((m) => m.includes('item text'))) unwritten.push(`${def.id}: ${r.misses.join('; ')}`);
  }
  ok(items >= 20 && !unwritten.length, `panel/do-dont: all ${items} Do and Don't items are written, into List.Item's "${LIST_ITEM_TEXT}" layer`, unwritten.slice(0, 3).join('; '));
}

section('present/modes — the file\'s light and dark, side by side, each pinned');
{
  const def = componentDefs.find((d) => d.id === 'button')!;
  const p = page('↳ Buttons');
  const set = fakeSet(p, 'button');
  await drawDocPanel(host([p]), set, def, { names });
  const theming = walk(panelsOn(p)[0]).find((c) => c.getSharedPluginData!('prism3', 'docSection') === 'theming')!;
  const pinned = walk(theming).filter((c) => c.pinned).map((c) => c.pinned);
  const shownIn = walk(theming).filter((c) => c.name === 'specimen' && c.swapped).map((c) => c.swappedIn);
  ok(shownIn.join() === 'M:light,M:dark', `present/modes (#6685): each example is in its mode before it takes its component (${shownIn.join(', ')})`);
  ok(pinned.join() === 'M:light,M:dark', `present/modes: Theming pins ${pinned.join(', ')}`, 'want M:light, M:dark');
  const spec = (id: string) => walk(walk(panelsOn(p)[0]).find((c) => c.getSharedPluginData!('prism3', 'docSection') === id)!).filter((c) => c.name === 'specimen' && c.swapped);
  ok(spec('theming').length === 2 && spec('theming').every((c) => c.swapped === set.children[0].id) && spec('anatomy')[0]?.swapped === set.children[0].id,
    `present/specimen: the first Anatomy specimen and both Theming specimens show the set's default member`);
  const p2 = page('↳ Buttons 2');
  const set2 = fakeSet(p2, 'button');
  await drawDocPanel(host([p2], { modes: false }), set2, def, { names });
  ok(!drawnSections(panelsOn(p2)[0]).includes('theming'), 'present/no theme: a file with no color collection has no Theming section');
}

/* ── no data: a section the def cannot fill is not drawn ───────────────────────────────────────────────── */
section('theming/hug — the modes row and every frame in Theming hug a member taller than 100px, nothing clipped (#5241)');
// The owner's draw (2026-12-09): Theming's row of light and dark was a fixed 100px tall, so a text field ran past its
// lower edge. Drawn here under `strictHeight`, where a frame `createFrame` makes stays 100 unless the drawer says hug.
// The stage's padding is the template's, 24 on each side (`blockInstance`), typed here. Text Field is the owner's case: its
// member is 64 tall, but with its stage and caption each mode is over 100. Dialog's member alone is over 100.
{
  const STAGE = 24;
  const MEMBER_OVER: Record<string, boolean> = { 'text-field': false, dialog: true };
  for (const id of Object.keys(MEMBER_OVER)) {
    const p = page(`↳ hug ${id}`);
    const set = fakeSet(p, id);
    const tall = Number(set.children[0].height);
    strictHeight = true;
    try {
      const r = await drawDocPanel(host([p]), set, componentDefs.find((d) => d.id === id)!, { names });
      const theming = walk(panelsOn(p)[0]).find((c) => c.getSharedPluginData!('prism3', 'docSection') === 'theming');
      const modes = theming ? walk(theming).find((c) => c.name === 'modes') : undefined;
      // Clipped: a layer whose box runs past its parent's, anywhere in the section, the section itself inside the panel.
      const clipped = theming ? walk(theming).flatMap((c) => {
        const q = c.parent as N | undefined;
        if (!q || c === theming || c.visible === false || c.layoutPositioning === 'ABSOLUTE') return [];
        const a = c.absoluteBoundingBox!, b = q.absoluteBoundingBox!;
        return a.y + a.height > b.y + b.height + 0.5 || a.x + a.width > b.x + b.width + 0.5
          ? [`"${c.name}" ${a.height} tall runs past "${q.name}" (${b.height} tall) by ${Math.round(a.y + a.height - b.y - b.height)}`] : [];
      }) : ['no Theming section'];
      const blocks = modes ? modes.children : [];
      const stages = blocks.map((b) => walk(b).find((c) => c.name === 'stage'));
      const pads = stages.map((s) => `${s?.paddingTop}/${s?.paddingBottom}`);
      const block = Math.max(0, ...blocks.map((b) => Number(b.height)));
      ok(r.drawn && block > 100 && (tall > 100) === MEMBER_OVER[id] && !!modes && blocks.length === 2 && !clipped.length,
        `theming/hug ${id}: its member ${tall} tall, each mode ${block}, and nothing in Theming is clipped`, clipped.slice(0, 3).join('; '));
      ok(!!modes && modes.layoutSizingVertical === 'HUG' && Number(modes.height) >= Math.max(...blocks.map((b) => Number(b.height))),
        `theming/hug ${id}: the modes row hugs its modes (${String(modes?.layoutSizingVertical)}, ${modes?.height} tall)`);
      ok(stages.every((s) => s && s.paddingTop === STAGE && s.paddingBottom === STAGE),
        `theming/hug ${id}: each mode's stage has the same padding above and below, ${STAGE}`, pads.join(', '));
    } finally { strictHeight = false; }
  }
}

section('theming/ground — each mode\'s example reads on its ground, a provider\'s black mark never on the dark frame (#5242)');
// The owner's draw (2026-12-09): Wallet Button's dark example showed the default member, Apple Pay's black logo, on the
// dark stage. The provider's rule is a light style on a dark ground. Built here by the real executor, the provider marks
// first, so each member carries the colors the executor writes from the marks and the literal record. The grounds are
// typed: the stage token's light value, and its dark one through an alias, as a brand's semantic tier points at a
// primitive. Which member each mode shows is typed too, and the contrast is read with a rule of this file's own: the
// member's root fill when it has one, else every fill its glyph paints, each 3:1 or more on the ground.
{
  const LIGHT = { r: 0.957, g: 0.957, b: 0.961 }, DARK = { r: 0.11, g: 0.11, b: 0.118 };
  const rgb = (c: { r: number; g: number; b: number }) => ({ r: c.r * 255, g: c.g * 255, b: c.b * 255 });
  const lum = (c: { r: number; g: number; b: number }) => { const f = (v: number) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const ratio = (a: { r: number; g: number; b: number }, b: { r: number; g: number; b: number }) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const groundVars = [
    ...VARS.map((v) => (v.name === 'zz/color/background/secondary' ? { ...v, valuesByMode: { 'M:light': LIGHT, 'M:dark': { type: 'VARIABLE_ALIAS', id: 'V:gray-900' } } } : v)),
    { id: 'V:gray-900', name: 'zz/gray/900', variableCollectionId: 'VC:primitives', valuesByMode: { 'M:primitive': DARK } },
  ];
  // What each mode shows, typed: the default where it reads, its light-ground sibling where it does not.
  // And each mode's caption, typed (owner decision B on #5244): a mode showing another member names its style after the
  // mode; a mode showing the default keeps the mode alone.
  const WANT: Record<string, { light: string; dark: string; captions: [string, string] }> = {
    'wallet-button': { light: 'style=any', dark: 'style=white', captions: ['Light', 'Dark \u00b7 White'] },
    'sign-in-button': { light: 'style=black', dark: 'style=white', captions: ['Light', 'Dark \u00b7 White'] },
    button: { light: 'surface=default', dark: 'surface=default', captions: ['Light', 'Dark'] },
    // Wallet button with every member but the default darkened (#5242 review): none clears 3:1 on the dark ground, so
    // both modes show the default and the run says why, in its own clause (owner-approved wording, 2026-12-10).
    'wallet-button#none': { light: 'style=any', dark: 'style=any', captions: ['Light', 'Dark'] },
  };
  const NO_MEMBER_CLEARS = 'The dark example of wallet-button is drawn at 1.23:1 on its ground, under the 3:1 floor for a non-text mark; no member of its set clears it, so it shows the default';
  const paints = (n: N) => ((n.fills ?? []) as { type?: string; visible?: boolean; opacity?: number; color?: { r: number; g: number; b: number }; boundVariables?: unknown }[])
    .filter((f) => f.type === 'SOLID' && f.visible !== false && (f.opacity ?? 1) > 0 && f.color);
  const reads = (m: N, ground: { r: number; g: number; b: number }): string[] => {
    const own = paints(m)[0];
    if (own) return ratio(rgb(own.color!), ground) >= 3 ? [] : [`its fill ${ratio(rgb(own.color!), ground).toFixed(2)}:1`];
    const glyph = walk(m).filter((c) => c !== m && c.visible !== false).flatMap(paints);
    if (!glyph.length) return ['no fill to read'];
    return glyph.flatMap((f) => (ratio(rgb(f.color!), ground) >= 3 ? [] : [`a glyph fill ${ratio(rgb(f.color!), ground).toFixed(2)}:1`]));
  };
  for (const key of Object.keys(WANT)) {
    const id = key.split('#')[0];
    const none = key.endsWith('#none');
    const p = page(`↳ ground ${key}`);
    const d = componentDefs.find((x) => x.id === id)!;
    const plans = figmaAnatomySet(d, { swapTarget: SWAP_TARGET });
    const shim = makeShim({
      vars: [...new Set(plans.flatMap((pl) => [...planBoundVars(pl.root), ...planPaintVars(pl.root)]))],
      styles: [...new Set(plans.flatMap((pl) => planTextStyles(pl.root)))],
      effects: [...new Set(plans.flatMap((pl) => planEffectStyles(pl.root)))],
      comps: [SWAP_TARGET, 'focus-ring', 'icon/close', 'icon/check'],
      page: p as unknown as { children: Node[] }, liveRoot: true, identities: true, scaleConstrained: true,
    }) as Record<string, unknown>;
    await prebuildDependencies(d, { defs: componentDefs, project: (x) => figmaAnatomySet(x, { swapTarget: SWAP_TARGET }), host: shim as never,
      build: (x) => applyComponentPlan(figmaAnatomySet(x, { swapTarget: SWAP_TARGET }), shim as never, { emitAsComponents: x.figmaProperties?.emitAsComponents }) });
    await applyComponentPlan(plans, shim as never, { targetPage: p as never });
    const set = p.children.filter((c) => c.type === 'COMPONENT_SET').slice(-1)[0];
    // Every node on the page renamed, the prebuilt marks too: a later section's swap finds a member by id on any page, and
    // a shim numbers its nodes from 1, so a bare id here would be found in place of that section's own member.
    for (const c of p.children.flatMap(walk)) Object.defineProperty(c, 'id', { value: `ground-${key}/${String(c.id)}`, configurable: true, writable: true });
    // AN INSTANCE HOLDS ITS MAIN'S LAYERS, as on the host: the shim's nested mark names its main and holds none, so its
    // main's vectors, as the executor drew them from the mark's file, are copied in.
    const mains = new Map(p.children.filter((c) => c.type === 'COMPONENT').map((c) => [String(c.name), c]));
    const copy = (n: N): N => mk(String(n.type), String(n.name), (n.children ?? []).map(copy), { visible: n.visible !== false, fills: n.fills, strokes: n.strokes, _w: Number(n.width), _h: Number(n.height) });
    for (const inst of walk(set).filter((c) => c.type === 'INSTANCE' && !(c.children ?? []).length)) {
      const main = mains.get(String((inst.mainComponent as { name?: string } | undefined)?.name ?? ''));
      for (const k of main?.children ?? []) { const c = copy(k); c.parent = inst; (inst.children as N[]).push(c); }
    }
    // A BOUND PAINT SHOWS WHAT IT RESOLVES TO where its main sits, light: a brand's filled button is often near black. The
    // shim leaves a bound paint its placeholder white, so Button's default is given that dark here; a pick that read the
    // color and not the binding would then trade it for `surface=inverse` on the dark frame, the reverse of the bug.
    if (id === 'button') for (const c of walk(set.children[0])) c.fills = ((c.fills ?? []) as { boundVariables?: { color?: unknown } }[]).map((f) => (f.boundVariables?.color ? { ...f, color: { r: 0.05, g: 0.05, b: 0.08 } } : f));
    if (none) for (const mem of set.children.slice(1)) for (const c of walk(mem)) c.fills = ((c.fills ?? []) as { color?: unknown; boundVariables?: { color?: unknown } }[]).map((f) => (f.color && !f.boundVariables?.color ? { ...f, color: { r: 0, g: 0, b: 0 } } : f));
    const base = host([p]);
    const api = { ...base, variables: { ...base.variables!, getLocalVariablesAsync: async () => groundVars } } as unknown as PanelApi;
    const r = await drawDocPanel(api, set, d, { names });
    const theming = walk(panelsOn(p)[0]).find((c) => c.getSharedPluginData!('prism3', 'docSection') === 'theming');
    const specs = theming ? walk(theming).filter((c) => c.name === 'specimen' && c.swapped) : [];
    const byId = new Map(walk(set).map((c) => [String(c.id), c]));
    const shown = specs.map((s) => byId.get(String(s.swapped)));
    const [light, dark] = shown;
    const has = (m: N | undefined, v: string) => !!m && String(m.name).split(', ').includes(v);
    ok(r.drawn && specs.length === 2 && has(light, WANT[key].light) && has(dark, WANT[key].dark),
      `theming/ground ${key}: light shows ${WANT[key].light}, dark ${WANT[key].dark}`, `got ${shown.map((m) => m?.name ?? 'none').join(' | ')}`);
    // The caption beside each example, as drawn: the block's own caption text, in the modes' order.
    const captions = specs.map((sp) => { let b: N | undefined = sp; while (b && b !== theming && !(b.children ?? []).some((c) => c.name === 'caption')) b = b.parent as N | undefined; return String((b?.children ?? []).find((c) => c.name === 'caption')?.characters ?? ''); });
    ok(JSON.stringify(captions) === JSON.stringify(WANT[key].captions),
      `theming/ground ${key}: each mode's caption names the style it shows when that is not the default (${WANT[key].captions.join(' | ')})`, `got ${captions.map((c) => JSON.stringify(c)).join(' | ')}`);
    // A member that follows the theme is the default itself in every mode, not merely another default-surface member.
    if (id === 'button') ok(light === set.children[0] && dark === set.children[0], 'theming/ground button: both modes show the set\'s own default member, its colors following the mode',
      `got ${shown.map((m) => m?.name ?? 'none').join(' | ')}`);
    if (id !== 'button' && !none) {
      const why = dark ? reads(dark, rgb(DARK)) : ['no dark example'];
      ok(!why.length, `theming/ground ${key}: the dark example's mark contrasts 3:1 or more with its dark frame`, why.slice(0, 3).join('; '));
      const why2 = light ? reads(light, rgb(LIGHT)) : ['no light example'];
      ok(!why2.length, `theming/ground ${key}: the light example's mark contrasts 3:1 or more with its light frame`, why2.slice(0, 3).join('; '));
    }
    const items = panelItems(r);
    const floorLines = items.filter((t) => t.includes('floor for a non-text mark'));
    if (none) {
      ok(dark === set.children[0] && floorLines.length === 1 && floorLines[0] === NO_MEMBER_CLEARS,
        `theming/ground ${key}: with no member clearing 3:1 on the dark ground, the dark example is the default, and the run says so in its own clause`, `got ${dark?.name ?? 'none'}; ${items.join(' | ') || 'no clauses'}`);
      ok(!r.misses.some((m) => m.includes('floor')), `theming/ground ${key}: that example was written, so it is not listed among the parts not written`, r.misses.join('; '));
    } else ok(!floorLines.length, `theming/ground ${key}: no mode is left without a member that reads on it`, floorLines.join('; '));
  }
  // ONE AXIS ONLY, AND NEVER STATE (#5242 review). Planted: the default reads under 3:1 on the dark ground, and three
  // siblings clear it. In the set's order a `state` sibling and a two-axis one (another provider) come first; the
  // example must be the one-axis `style=white`. Mutations: the one-axis rule loosened, or `state` let back in, picks
  // an earlier one → `theming/ground planted: …`.
  {
    const P = (name: string, c: { r: number; g: number; b: number }) => ({ name, visible: true, width: 10, height: 10, fills: [{ type: 'SOLID', visible: true, opacity: 1, color: c }], children: [] }) as unknown as PNode;
    const [BLACK, WHITE] = [{ r: 0, g: 0, b: 0 }, { r: 1, g: 1, b: 1 }];
    const def0 = P('provider=a, style=black, state=rest', BLACK);
    const want = P('provider=a, style=white, state=rest', WHITE);
    const plantedSet = { name: 'planted', children: [def0, P('provider=a, style=black, state=hover', WHITE), P('provider=other, style=white, state=rest', WHITE), want] } as unknown as PNode;
    const got = groundExample(plantedSet, def0, rgb(DARK));
    ok(got === want, 'theming/ground planted: the dark example is the one-axis sibling style=white, never a two-axis sibling or a state', `got ${String(got?.name ?? 'none')}`);
  }
}

section('no data/… — emptied sections are not drawn');
{
  const base = componentDefs.find((d) => d.id === 'badge')!;
  const def: ComponentDef = { ...base, docs: { ...base.docs, contentGuidelines: undefined }, content: undefined, accessibility: { ...base.accessibility, keyboard: undefined, focus: undefined, role: '', aria: undefined, wcag: [] }, motion: undefined } as ComponentDef;
  const p = page('↳ Badge');
  await drawDocPanel(host([p]), fakeSet(p, 'badge'), def, { names });
  const got = drawnSections(panelsOn(p)[0]);
  ok(!got.includes('content') && !got.includes('accessibility'), `no data/badge emptied: no Content guidelines, no Accessibility (${got.join(', ')})`);
}

/* ── anatomy: reader-ready captions only ───────────────────────────────────────────────────────────────── */
section('anatomy/… — held-back part notes never reach a panel');
{
  let heldBack = 0, shown = 0;
  const leaks: string[] = [];
  for (const def of leads) {
    const p = page(`↳ a ${def.id}`);
    await drawDocPanel(host([p]), fakeSet(p, def.id), def, { names });
    const all = texts(panelsOn(p)[0]).join('\n');
    const lede = (t: string): string => t.replace(/`/g, '').replace(/\s+/g, ' ').trim().split(/(?<=[.)])\s+(?=[A-Z"(])/)[0];
    for (const [id, part] of Object.entries(def.anatomy?.parts ?? {})) {
      if (!part.note?.trim()) continue;
      // A repeat's part in a run (#3265) is captioned by the run: its parts' shared note, else the nested component's
      // summary. So a numbered part shows its own note or, when a run covers it, that summary (`legend/…` pins which).
      const rp = part as { nests?: string };
      const run = /\d$/.test(id) && rp.nests ? componentDefs.find((d) => d.id === rp.nests)?.summary : undefined;
      const first = lede(part.note);
      if (MAINTAINER_REGISTER.test(part.note) || NAMES_A_TOOL.test(part.note)) { heldBack++; if (all.includes(first)) leaks.push(`${def.id}.${id}`); }
      else { shown++; if (!all.includes(first) && !(run && all.includes(lede(run)))) leaks.push(`${def.id}.${id} (missing)`); }
    }
  }
  // Since #3610 the library holds no held-back note, so a probe keeps the hold-back checked: Button with its label's
  // note in the maintainer register, typed here. Its first sentence must not reach the drawn panel.
  {
    const button = componentDefs.find((d) => d.id === 'button')!;
    const probe = structuredClone(button) as ComponentDef;
    const held = 'Its own node, so truncation can be set apart from the row (see #848). A second sentence.';
    (probe.anatomy!.parts as Record<string, { note?: string }>).label.note = held;
    const p = page('↳ a held-back probe');
    await drawDocPanel(host([p]), fakeSet(p, button.id), probe, { names });
    heldBack++;
    if (texts(panelsOn(p)[0]).join('\n').includes('Its own node, so truncation')) leaks.push('probe button.label');
  }
  ok(heldBack >= 1 && !leaks.some((l) => !l.endsWith('(missing)')), `anatomy/held back: none of ${heldBack} held-back notes is in a panel`, leaks.filter((l) => !l.endsWith('(missing)')).slice(0, 5).join(', '));
  ok(shown >= 100 && !leaks.some((l) => l.endsWith('(missing)')), `anatomy/captions: all ${shown} reader-ready captions are`, leaks.filter((l) => l.endsWith('(missing)')).slice(0, 5).join(', '));

  // Every legend entry the plan draws, on every def with an anatomy (family leads on a panel, the rest on their pages),
  // carries a caption (#3610, owner decision Q-UG1 A). An entry with nothing after its dash is a part whose note is held
  // back: rewrite the note for a reader, and keep the maintainer half in a code comment beside the part.
  const bare: string[] = [];
  let entries = 0;
  for (const def of componentDefs) {
    const a = planDocPanel(def, { modes: ['light', 'dark'], names }).sections.find((x) => x.id === 'anatomy');
    for (const b of a?.blocks ?? []) if (b.type === 'Field') { entries++; if (!b.text.trim()) bare.push(`${def.id}: "${b.label}"`); }
  }
  ok(entries >= 300 && bare.length === 0, `anatomy/uncaptioned: all ${entries} legend entries carry a caption`, `${bare.length} without: ${bare.slice(0, 6).join(', ')}`);
}

/** The numbers the drawn Anatomy lists: each Field label there that starts with one. */
/** THE PARTS LIST AS DRAWN (#2927, Q2927-R1 A): each anatomy entry is a row whose first layer is a disc (a frame named
 *  `marker`) and whose label is the Field block's; its number is the disc's numeral, never read off the label. */
const partEntries = (panel: N): { num: string; label: string; row: N; disc: N }[] => {
  const sec = walk(panel).find((c) => c.getSharedPluginData!('prism3', 'docSection') === 'anatomy');
  return (sec ? walk(sec) : []).flatMap((row) => {
    // #5250: the disc sits in its `marker-slot`, the row's first layer.
    const slot = (row.children ?? [])[0];
    const disc = slot?.name === 'marker-slot' ? (slot.children ?? [])[0] : undefined;
    if (row.type !== 'FRAME' || disc?.name !== 'marker' || disc.type !== 'FRAME') return [];
    const label = walk(row).find((c) => c.type === 'TEXT' && c.name === 'label');
    return [{ num: String(walk(disc).find((c) => c.type === 'TEXT')?.characters ?? ''), label: String(label?.characters ?? ''), row, disc }];
  });
};
const listedNumbers = (panel: N): string[] => partEntries(panel).map((e) => e.num).filter(Boolean);

/* ── marks: the numbered entries, from the part tree ───────────────────────────────────────────────────── */
section('marks/… — repeats as runs of neighbors alike on the specimen, the root and the parts that hold others bracketed (#2927 Q4, Q5; #3265)');
{
  // Written out from the defs' part trees as read by hand (list: container > items > item1..3; tabs: container >
  // items > tab1..3 and the baseline; button: container and its parts, none holding another).
  const of = (id: string) => { const def = componentDefs.find((d) => d.id === id)!; const a = docSections(def).sections.find((x) => x.id === 'anatomy'); return anatomyMarks(def, a && a.id === 'anatomy' ? a.parts.map((pt) => pt.id) : []); };
  const show = (ms: ReturnType<typeof anatomyMarks>) => ms.map((m) => `${m.n}:${m.part}${m.parts > 1 ? `x${m.parts}` : ''}${m.container ? '[' : ''}@${m.path.join('/')}`).join(' ');
  ok(show(of('list')) === '1:container[@ 2:items[@items 3:item1x3@items/item1', `marks/list: ${show(of('list'))}`, 'want 1:container[@ 2:items[@items 3:item1x3@items/item1');
  ok(show(of('tabs')) === '1:container[@ 2:items[@items 3:tab1@items/tab1 4:tab2x2@items/tab2 5:baseline@baseline', `marks/tabs: the selected tab apart from the two unselected (${show(of('tabs'))})`);
  // Pagination (#2665), read by hand: the row's items alternate, page 1, a gap, page 4, the current page 5, page 6, a gap,
  // page 10, so no neighbor is like the one before it, and each item is its own entry (#3265: a run is neighbors alike on
  // the specimen, never a repeat gathered from wherever it stands).
  const pg = '1:container[@ 2:row[@row 3:previous@row/previous 4:items[@row/items 5:item1@row/items/item1 6:item2@row/items/item2 7:item3@row/items/item3 8:item4@row/items/item4 9:item5@row/items/item5 10:item6@row/items/item6 11:item7@row/items/item7 12:status@row/status 13:next@row/next 14:simpleRow[@simpleRow 15:previousButton@simpleRow/previousButton 16:nextButton@simpleRow/nextButton';
  ok(show(of('pagination')) === pg, `marks/pagination: seven items, each its own entry (${show(of('pagination'))})`, `want ${pg}`);
  // Code input (#2428), read by hand from its cell(n) settings: the cells differ only at hover, filled, focus-visible,
  // focus-visible-filled and disabled. The specimen is the default member, state rest, where all six rest alike, so they
  // make one run (#3265).
  const ci = '1:container[@ 2:label@label 3:items[@items 4:cell1x6@items/cell1 5:message@message';
  ok(show(of('code-input')) === ci, `marks/code-input: the six cells, alike on the specimen, one run (${show(of('code-input'))})`, `want ${ci}`);
  ok(show(of('counter')).includes('decrement') && show(of('counter')).includes('increment'), `marks/counter: two parts that nest one component with different jobs stay apart (${show(of('counter'))})`);
  ok(of('button').every((m) => !m.container && m.parts === 1), 'marks/button: nothing merged, nothing bracketed');
  // Breadcrumbs (#2916), read by hand: the container, the native items slot holding the trail (two ancestors alike, the
  // current page apart), and the parent path's back glyph and link, which only the `path=parent` member holds.
  const bc = '1:container[@ 2:items[@items 3:item1x2@items/item1 4:item3@items/item3 5:backGlyph@backGlyph 6:parentLink@parentLink';
  ok(show(of('breadcrumbs')) === bc, `marks/breadcrumbs: six entries, the slot's items among them (${show(of('breadcrumbs'))})`, `want ${bc}`);
}

/* ── legend: what each anatomy entry says, typed from the defs (#3265) ──────────────────────────────────── */
section('legend/… — numbered instances: "Cell 4" for one, "Cells 1–6" for a run, each caption true of every part it covers (#3265)');
{
  // The anatomy legend as the panel plans it: each entry's label and its one-sentence caption.
  const legend = (id: string): string[] => planDocPanel(componentDefs.find((d) => d.id === id)!, { modes: ['light', 'dark'], names }).sections
    .find((x) => x.id === 'anatomy')!.blocks.flatMap((b) => (b.type === 'Field' ? [`${b.n}  ${b.label} — ${b.text}`] : []));
  const want = (id: string, lines: string[], why: string): void => {
    const got = legend(id);
    const at = got.findIndex((l, i) => l !== lines[i]);
    ok(got.length === lines.length && at < 0, `legend/${id}: ${why}`, at >= 0 ? `entry ${at + 1}: got "${got[at]}", want "${lines[at]}"` : `${got.length} entries, want ${lines.length}`);
  };
  // Written out by hand from each def's part notes and its nested component's summary, owner decisions Q3265.1 A and
  // Q3265.2 A. Code input: the six cells rest alike on the default member; their notes differ ("Cell n of the default
  // six."), so the run takes the cell's summary.
  want('code-input', [
    '1  Container — The field: label, the row of cells and the message, as wide as the widest of the three.',
    '2  Label (optional) — The accessible name, composed.',
    '3  Cell slot — The cells: a native slot of Cell instances, six by default, four at least and eight at most.',
    '4  Cells 1–6 — One cell of a code input: a box holding one character of the code.',
    '5  Message (optional) — Helper or error text, hidden until the field has something to say; it takes the field\'s status.',
  ], 'the six cells, one run, captioned by the cell\'s summary');
  // Pagination: no item is like its neighbor on the specimen, so each keeps its number and its own note. Item 4 is page 5.
  // Previous, Next and their labeled buttons carry the captions approved on #3610 (their notes were held back before).
  want('pagination', [
    '1  Container — The navigation landmark: one row of controls.',
    '2  Row — The previous cell, the pages or the "Page 5 of 10" text, and the next cell, 4px apart.',
    '3  Previous — The previous cell, a left chevron the size of the page cells; on the first page it stays in place and does nothing.',
    '4  Item slot — The pages: a slot of page cells, 4px apart, showing page 5 of 10 by default: 1, an ellipsis, 4, 5 (current), 6, an ellipsis, 10.',
    '5  Item 1 — The first page, 1.',
    '6  Item 2 — An ellipsis for pages 2 and 3.',
    '7  Item 3 — Page 4, before the current page.',
    '8  Item 4 — Page 5, the current page.',
    '9  Item 5 — Page 6, after the current page.',
    '10  Item 6 — An ellipsis for pages 7 to 9.',
    '11  Item 7 — The last page, 10.',
    '12  Status — The position, "Page 5 of 10", between the previous and next buttons.',
    '13  Next — The next cell, a right chevron; on the last page it stays in place and does nothing.',
    '14  Simple row — The simple row: Previous at the start and Next at the end.',
    '15  Previous button — Previous: a left chevron and the word "Previous".',
    '16  Next button — Next: the word "Next" and a right chevron.',
  ], 'Item 1 to Item 7, each with its own note');
  // Tabs: the selected tab alone, then the two unselected ones as a run. Their notes differ ("A second tab.", "A third
  // tab."), so the run takes the tab's summary, never the second tab's note.
  want('tabs', [
    '1  Container — The tab list: the row of tabs above the baseline.',
    '2  Tab slot — The tabs: a native slot holding Tab instances side by side with no gap, three by default, the first selected.',
    '3  Tab 1 — The first tab, selected.',
    '4  Tabs 2–3 — One trigger in a tab list.',
    '5  Baseline — The 1px line along the bottom of the tab list.',
  ], 'Tab 1, then Tabs 2–3 captioned by the tab\'s summary');
  // A run whose parts share one note takes that note, not the nested component's summary (Q3265.2 A). No run in
  // today's library shares a note, so this calls `anatomyEntry` directly: Code input's run cut to its first two cells,
  // both given one note. The note and the summary are typed here, never read off the def.
  {
    const ci = componentDefs.find((d) => d.id === 'code-input')!;
    const a = docSections(ci).sections.find((x) => x.id === 'anatomy');
    const cell = anatomyMarks(ci, a && a.id === 'anatomy' ? a.parts.map((pt) => pt.id) : []).find((m) => m.part === 'cell1')!;
    const note = 'A box for one character.';
    const e = anatomyEntry(ci, { ...cell, parts: 2, run: ['cell1', 'cell2'] }, () => note);
    ok(e.label === 'Cells 1\u20132' && e.caption === note, 'legend/shared note: a run whose parts share a note is captioned by it, not by the summary',
      `got "${e.label} — ${e.caption}", want "Cells 1\u20132 — ${note}" (not "One cell of a code input: a box holding one character of the code.")`);
  }
  want('breadcrumbs', [
    '1  Container — The navigation: a row that hugs the trail, or the one link up to the parent, with no padding and no fill.',
    '2  Item slot — The trail: a native slot holding Breadcrumb.Item instances in a row, two ancestors and the current page by default.',
    '3  Items 1–2 — One step in a breadcrumb trail: a link, the current page, or the collapsed steps.',
    '4  Item 3 — The current page, last and not a link.',
    '5  Back glyph — The parent path: a 16px chevron pointing up the trail, in the link icon color, before the link.',
    '6  Parent link — The parent path: a Link to the parent page, inline and default weight, reading "Parent page".',
  ], 'the two ancestors as a run, the current page apart');

  // EVERY DEF: no label is a word glued to a digit ("Cell4") or carries "×", and each repeated name's entries cover its
  // numbered parts exactly once, in order. The parts are read off the def's part keys here, the labels off the plan.
  const bad: string[] = [];
  for (const def of componentDefs) {
    const a = docSections(def).sections.find((x) => x.id === 'anatomy');
    if (!a || a.id !== 'anatomy') continue;
    const labels = legend(def.id).map((l) => l.replace(/^\d+ {2}/, '').replace(/ — [\s\S]*$/, '').replace(/ \(optional\)$/, ''));
    for (const l of labels) if (/[A-Za-z]\d/.test(l) || l.includes('×')) bad.push(`${def.id}: "${l}"`);
    const numbered = new Map<string, string[]>();
    for (const pt of a.parts) {
      const m = /^(.*?)(\d+)$/.exec(pt.id);
      if (m && (def.anatomy!.parts as Record<string, { kind?: string }>)[pt.id]?.kind === 'nest') numbered.set(m[1], [...(numbered.get(m[1]) ?? []), m[2]]);
    }
    for (const [base, nums] of numbered) {
      const word = base.charAt(0).toUpperCase() + base.slice(1).replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();
      const covered = labels.flatMap((l) => {
        const run = new RegExp(`^${word}s (\\d+)–(\\d+)$`).exec(l);
        if (run) return Array.from({ length: Number(run[2]) - Number(run[1]) + 1 }, (_, i) => String(Number(run[1]) + i));
        const one = new RegExp(`^${word} (\\d+)$`).exec(l);
        return one ? [one[1]] : [];
      });
      if (covered.join() !== nums.join()) bad.push(`${def.id}: the ${word} entries cover ${covered.join(',') || 'nothing'}, the def numbers ${nums.join(',')}`);
    }
  }
  ok(bad.length === 0, 'legend/every def: no label glued to its number or carrying ×, and each repeat\'s entries cover its parts once, in order', bad.slice(0, 4).join('; '));

  // A SLOT AND ITS RUN READ APART (#3552 Q-UG5 A), over every def: each part other than the root that holds a numbered
  // nested part is labeled by what it holds, "<Item> slot", the word read here off its first such child's key; and no
  // label is the name a later run or instance starts with ("Items" above "Items 1–2", "Items" above "Item 1").
  const slotBad: string[] = [];
  let slots = 0;
  for (const def of componentDefs) {
    const a = docSections(def).sections.find((x) => x.id === 'anatomy');
    if (!a || a.id !== 'anatomy') continue;
    const all = def.anatomy!.parts as Record<string, { kind?: string; children?: string[] }>;
    const labels = legend(def.id).map((l) => l.replace(/^\d+ {2}/, '').replace(/ — [\s\S]*$/, '').replace(/ \(optional\)$/, ''));
    for (const pt of a.parts) {
      const child = pt.id === def.anatomy!.root ? undefined : (all[pt.id]?.children ?? []).find((c) => /\d$/.test(c) && all[c]?.kind === 'nest');
      if (!child) continue;
      slots++;
      const base = child.replace(/\d+$/, '');
      const word = base.charAt(0).toUpperCase() + base.slice(1).replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();
      if (!labels.includes(`${word} slot`)) slotBad.push(`${def.id}.${pt.id}: no "${word} slot" entry (legend ${labels.join(' / ')})`);
    }
    for (const l of labels) if (labels.some((o) => o !== l && new RegExp(`^${l.replace(/s$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}s? \\d`).test(o))) slotBad.push(`${def.id}: "${l}" reads like a run after it (legend ${labels.join(' / ')})`);
  }
  ok(slots >= 9 && slotBad.length === 0, `legend/slot: all ${slots} slots that hold a run read "<run name> slot", and no label reads like a run`, slotBad.slice(0, 4).join('; '));
}

/* ── quote: a caption is never cut inside a quoted example (#3552 N1) ─────────────────────────────────────── */
section('quote/… — a planned line never ends inside an open "…" (#3552 N1)');
{
  const errorsLine = (id: string): string | undefined => planDocPanel(componentDefs.find((d) => d.id === id)!, { modes: ['light', 'dark'], names }).sections
    .find((x) => x.id === 'content')?.blocks.flatMap((b) => (b.type === 'Field' && b.label === 'Errors' ? [b.text] : []))[0];
  // Typed by hand from each def's `errorPattern`: the quoted example of two sentences stays whole, its quote closed.
  const want = (id: string, line: string): void => {
    const got = errorsLine(id);
    ok(got === line, `quote/${id}: Content › Errors keeps its quoted example whole`, `got "${got}"`);
  };
  want('progress', 'Name what failed and the next step: "Upload failed. The connection dropped. Try again." Not a bare "Error".');
  want('card-number-field', 'What is wrong and how to fix it: "Enter the card number." · "Check the card number. It doesn\'t match a valid card." · "This card type isn\'t accepted. Use Visa, Mastercard or American Express." (the accepted list, from the app).');
  want('code-input', 'Say which case it is: "Enter all 6 digits", "That code is wrong. Check the latest message and try again", "That code has expired. We sent a new one".');
  // Typed by hand from each def's `errorPattern`: a quoted example closed inside the cut still counts each of its
  // sentences toward the two, so the line is the cut it always was and gains no sentence after the quote.
  const keeps = (id: string, line: string): void => {
    const got = errorsLine(id);
    ok(got === line, `quote/${id}-count: Content › Errors keeps its two-sentence cut, a closed quote extends nothing`, `got "${got}"`);
  };
  keeps('textarea', 'What is wrong and how to fix it, with the number: "Description must be under 500 characters. Remove 24 to continue." (SC 3.3.3).');
  keeps('switch-row', 'An outcome failure, not a validation failure: say what did not happen and that it reverted — "Couldn\'t turn on notifications. Try again." Near the control, as a status message rather than a field error.');
  // Over every lead, every string any planned block carries: an even count of straight quotes.
  const strings = (v: unknown): string[] => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : []);
  const bad: string[] = [];
  for (const def of componentDefs) {
    if (!leadsPanel(def.id)) continue;
    for (const sec of planDocPanel(def, { modes: ['light', 'dark'], names }).sections)
      for (const t of strings(sec.blocks)) if ((t.match(/"/g) ?? []).length % 2 === 1) bad.push(`${def.id} › ${sec.id}: ${t}`);
  }
  ok(bad.length === 0, 'quote/every lead: no planned line carries an odd count of "', bad.slice(0, 4).join('; '));
}

/* ── avoid: the Overview's Avoid when row is drawn in full (#4930, owner decision A, 2026-12-05) ───────────── */
section('avoid/… — Avoid when in full; Purpose and Use when still cut to two (#4930)');
{
  const overview = (def: ComponentDef): Map<string, string> => new Map(planDocPanel(def, { modes: ['light', 'dark'], names }).sections
    .find((x) => x.id === 'overview')!.blocks.flatMap((b) => (b.type === 'Field' ? [[b.label, b.text] as [string, string]] : [])));
  const button = componentDefs.find((d) => d.id === 'button')!;
  // Typed by hand from Button's `avoidWhen` (its own five routes, then Button's sibling lines, #4687's among them): eight sentences, none cut.
  const want = 'The target is a different location/URL → use Link (or give the button an `href`, which renders an `<a>`, if it must look like a button). '
    + 'A persistent on/off state → use Switch.Row. '
    + 'One-of-many selection → use Radio.Group (or SegmentedControl). '
    + 'A toggle with pressed state → use ToggleButton. '
    + 'Icon-only with no visible text → use IconButton (the accessible name is required there at the type level). '
    + 'The action deletes or removes something → use Button.Destructive. '
    + 'It sits beside a destructive action (Save beside Delete account) → use Button.Neutral. '
    + 'The action carries no brand emphasis (a toolbar control, a dense row) → use Button.Neutral.';
  const got = overview(button).get('Avoid when');
  ok(got === want, 'avoid/button: Overview › Avoid when shows all eight sentences', `got "${got}"`);
  const routes = ['Radio.Group', 'ToggleButton', 'IconButton', 'Button.Destructive', 'Button.Neutral'].filter((r) => !got?.includes(`use ${r}`));
  ok(routes.length === 0, 'avoid/button routes: the five routes after Switch.Row are all on the panel', `missing ${routes.join(', ')}`);
  // A probe: Button with a three-sentence Purpose and Use when, each opening on a dotted name. No def today has either
  // row past two sentences, so the probe keeps the cut checked. Typed by hand: the first two sentences, whole.
  const probe = structuredClone(button) as ComponentDef;
  probe.ai.primaryPurpose = 'Pair it with Switch.Row for a setting. It submits the form. It never navigates.';
  probe.ai.whenToUse = 'Beside a Radio.Group, it confirms the choice. It starts async work. It applies a filter.';
  const rows = overview(probe);
  ok(rows.get('Purpose') === 'Pair it with Switch.Row for a setting. It submits the form.', 'avoid/purpose cut: Overview › Purpose keeps its two-sentence cut', `got "${rows.get('Purpose')}"`);
  ok(rows.get('Use when') === 'Beside a Radio.Group, it confirms the choice. It starts async work.', 'avoid/use-when cut: Overview › Use when keeps its two-sentence cut', `got "${rows.get('Use when')}"`);
  // A dotted name is never a break: "Switch.Row" and "Radio.Group" stay whole and count as no sentence of their own.
  const split = [...rows.values(), got ?? ''].filter((t) => /\b(Switch|Radio|Button)\. /.test(t));
  ok(split.length === 0, 'avoid/dotted name: no dotted component name is split into a sentence break', split.join(' | '));
}

/* ── markers: on their parts, by the host's own layout ─────────────────────────────────────────────────── */
section('markers/… — every listed number on a specimen, on its part, by one leader ending in a dot on its edge (#2916, #3773)');
{
  /** _Label's ink, typed here (#3773, owner decision B), and the end dot's size across. */
  const INK = '#9747FF', DOT = 4;
  /** Every container leader that runs over another part (#3773, Q-BK4 A), across every check below. */
  const crossed: string[] = [];
  /** Every container marked from the top or bottom gutter rather than the left (#3773, Q-BK4 A). */
  const offLeft: string[] = [];
  const hexOf = (n: N): string => {
    const f = ((n.fills ?? []) as { color?: { r: number; g: number; b: number }; boundVariables?: unknown }[])[0];
    if (!f?.color || f.boundVariables) return 'no literal fill';
    return `#${[f.color.r, f.color.g, f.color.b].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
  };
  /** The part a number stands for, found by the oracle's own means: the drawn list's name for it, matched to the
   *  def's listed parts, then the first shown layer of that id in a specimen of the Anatomy (the specimen itself for
   *  the root). */
  const check = async (def: ComponentDef, set: N, p: N, label: string): Promise<void> => {
    const r = await drawDocPanel(host([p]), set, def, { names });
    const panel = panelsOn(p)[0];
    const sec = walk(panel).find((c) => c.getSharedPluginData!('prism3', 'docSection') === 'anatomy')!;
    const specs = walk(sec).filter((c) => c.name === 'specimen');
    const a = docSections(def).sections.find((x) => x.id === 'anatomy');
    const parts = a && a.id === 'anatomy' ? a.parts : [];
    const shown = (n: N, top: N): boolean => { for (let q: N | undefined = n; q; q = q === top ? undefined : q.parent as N) if (q.visible === false) return false; return true; };
    const wrong: string[] = [];
    const nums = listedNumbers(panel);
    const taken = new Set<string>();
    const labelOf = (num: string): string => (partEntries(panel).find((e) => e.num === num)?.label ?? '').replace(/ \(optional\)$/, '');
    // #3265: a label names one instance ("Cell 4") or a run ("Cells 1–6"); each is read back to the def's parts by their
    // part names ("Cell4"), so the oracle knows which parts an entry covers without asking the panel.
    const covers = (label: string): ComponentDef['id'][] => {
      // #3552 Q-UG5 A: "Item slot" is the part that holds the parts named "Item1", "Item2"….
      const slot = /^(.+) slot$/.exec(label);
      if (slot) return parts.filter((pt) => ((def.anatomy?.parts as Record<string, { children?: string[] }>)[pt.id]?.children ?? []).some((c) => new RegExp(`^${slot[1]}\\d+$`).test(parts.find((x) => x.id === c)?.name ?? ''))).map((pt) => pt.id);
      const run = /^(.+)s (\d+)–(\d+)$/.exec(label);
      if (run) return Array.from({ length: Number(run[3]) - Number(run[2]) + 1 }, (_, i) => `${run[1]}${Number(run[2]) + i}`).flatMap((nm) => parts.filter((pt) => pt.name === nm).map((pt) => pt.id));
      const one = /^(.+) (\d+)$/.exec(label);
      const byNo = one ? parts.filter((pt) => pt.name === `${one[1]}${one[2]}`) : [];
      return (byNo.length ? byNo : parts.filter((pt) => pt.name === label)).map((pt) => pt.id);
    };
    const coveredIds: string[] = [];
    // THE CONTAINERS, from the def's own part tree: a listed part that holds another listed part, the root among them.
    const tree = (def.anatomy?.parts ?? {}) as Record<string, { children?: string[] }>;
    const below = (id: string): string[] => (tree[id]?.children ?? []).flatMap((c) => [c, ...below(c)]);
    const listed = new Set(parts.map((pt) => pt.id));
    const container = (id: string): boolean => id === def.anatomy?.root || below(id).some((c) => listed.has(c));
    const ancestors = (id: string): string[] => Object.keys(tree).filter((k) => below(k).includes(id));
    const marked = new Map<N, string[]>();
    const marksOn = (sp: N): string[] => marked.get(sp) ?? [];
    const left: { num: string; spec: N; x: number; box: { x: number; y: number; width: number; height: number } }[] = [];
    const slid: { num: string; id: string; spec: N; at: { x: number; y: number; width: number; height: number }; outer: boolean }[] = [];
    for (const num of nums) {
      const label = labelOf(num);
      const pool = covers(label).map((id) => parts.find((pt) => pt.id === id)!);
      if (!pool.length) { wrong.push(`${num} "${label}": names no part of the def`); continue; }
      coveredIds.push(...pool.map((pt) => pt.id));
      const first = pool[0]!;
      const isRoot = first.id === def.anatomy?.root;
      // The marker stands on the entry's first part.
      const targets = specs.flatMap((sp) => (isRoot ? [sp] : walk(sp).filter((c) => c.name === first.id && shown(c, sp))));
      const group = panel.children.find((c) => c.name === `part ${num}`);
      if (!group) { wrong.push(`${num} ${first.id}: no marker`); continue; }
      const box = group.absoluteBoundingBox!;
      const leaders = group.children.filter((c) => c.name === 'leader');
      const ends = group.children.filter((c) => c.name === 'end');
      const disc = group.children.find((c) => c.name === 'marker');
      // #3773 (owner decision B): no bracket, no tick and no Badge: one leader, one end dot and the disc, all _Label's ink.
      if (leaders.length !== 1 || ends.length !== 1 || !disc || group.children.some((c) => c.name === 'tick' || c.type === 'INSTANCE')) {
        wrong.push(`${num} ${first.id}: ${leaders.length} leaders, ${ends.length} end dots, ${disc ? 'a' : 'no'} disc, ${group.children.map((c) => c.name).join('/')}`); continue;
      }
      for (const [what, n] of [['disc', disc], ['leader', leaders[0]], ['end dot', ends[0]]] as const) if (hexOf(n) !== INK) wrong.push(`${num}: its ${what} is ${hexOf(n)}, not ${INK}`);
      // NO HALO AND NO RING (#3773, owner decision B, confirmed Q-BK4 A (1)): the disc, the leader and the end dot are
      // fills only, with no stroke and no effect on any of them, and the group holds nothing else to draw one with.
      for (const [what, n] of [['disc', disc], ['leader', leaders[0]], ['end dot', ends[0]]] as const) {
        const strokes = ((n as { strokes?: unknown[] }).strokes ?? []).length, effects = ((n as { effects?: unknown[] }).effects ?? []).length;
        if (strokes || effects) wrong.push(`${num}: its ${what} carries ${strokes} stroke(s) and ${effects} effect(s), not none (a halo or ring)`);
      }
      if (group.children.length !== 3) wrong.push(`${num}: its group holds ${group.children.map((c) => c.name).join('/')}, not just the disc, the leader and the end dot`);
      const numeral = walk(disc).find((c) => c.type === 'TEXT');
      if (!numeral || String(numeral.characters) !== num || hexOf(numeral) !== '#FFFFFF') wrong.push(`${num}: the disc reads ${numeral?.characters} in ${numeral ? hexOf(numeral) : 'nothing'}`);
      const L = leaders[0].absoluteBoundingBox!, E = ends[0].absoluteBoundingBox!, marker = disc.absoluteBoundingBox!;
      if (Math.abs(E.width - DOT) > 0.01 || Math.abs(E.height - DOT) > 0.01) wrong.push(`${num}: its end dot is ${E.width}×${E.height}, not ${DOT}`);
      const hit = targets.find((t) => overlapsBox(box, t.absoluteBoundingBox!) && overlapsBox(E, t.absoluteBoundingBox!));
      if (!hit) { wrong.push(`${num} ${first.id}: its end dot reaches no ${first.id} (${targets.length} in the specimens)`); continue; }
      const part = first;
      const spec = specs.find((sp) => walk(sp).includes(hit) || sp === hit)!;
      // ON ITS PART'S EDGE, NEVER OVER ITS CONTENT (#3773): the dot's middle lies on the part's edge, and the leader runs
      // from the disc to that point and no further into the part.
      const B = hit.absoluteBoundingBox!;
      const ex = E.x + E.width / 2, ey = E.y + E.height / 2;
      const within = (v: number, lo: number, hi: number) => v >= lo - 0.5 && v <= hi + 0.5;
      const over = (b: { x: number; y: number; width: number; height: number }) => L.x < b.x + b.width - 0.5 && L.x + L.width > b.x + 0.5 && L.y < b.y + b.height - 0.5 && L.y + L.height > b.y + 0.5;
      if (over(B)) wrong.push(`${num} ${part.id}: its leader runs over the part`);
      // THE OTHER PARTS ON THIS SPECIMEN (#3773, Q-BK4 A), read off the def's tree: every shown listed part that is neither
      // this one nor one that holds it (a leader must enter those) nor one it holds.
      const others = walk(spec).filter((c) => c !== hit && c !== spec && listed.has(c.name) && c.name !== part.id && shown(c, spec)
        && !ancestors(part.id).includes(c.name) && !below(part.id).includes(c.name));
      // A container leads in from the left gutter, or, where that would cross the row (Accordion's trailing indicator),
      // by a short top or bottom leader to its near edge, as a part's: read off where its disc is, and held to the
      // part's rules below. That no container leader crosses another part is `markers/no crossing`.
      const fromLeft = container(part.id) && marker.x + marker.width <= spec.absoluteBoundingBox!.x + 0.5;
      if (container(part.id) && !fromLeft) offLeft.push(`${def.id} ${part.id}`);
      if (container(part.id)) for (const c of others) if (over(c.absoluteBoundingBox!)) crossed.push(`${def.id} ${num} ${part.id}: its leader crosses ${c.name}`);
      if (fromLeft) {
        // In from the left gutter to its left edge: the outermost near its bottom corner, an inner one at its middle.
        const outer = !marksOn(spec).some((o) => o !== part.id && container(o) && ancestors(part.id).includes(o));
        const wantY = outer ? B.y + B.height - Math.min(8, B.height / 2) : B.y + B.height / 2;
        if (Math.abs(ex - B.x) > 0.5 || !within(ey, B.y, B.y + B.height)) wrong.push(`${num} ${part.id}: a container's dot at ${ex},${ey}, off its left edge ${B.x},${B.y}–${B.y + B.height}`);
        // Off its place only when a disc there would touch another in the column (checked once every disc is read).
        if (Math.abs(ey - wantY) > 0.5) slid.push({ num, id: part.id, spec, at: { ...marker, y: wantY - marker.height / 2 }, outer });
        if (L.height > 1.01 || Math.abs(L.x + L.width - B.x) > 0.5 || marker.x + marker.width > spec.absoluteBoundingBox!.x) wrong.push(`${num} ${part.id}: a container's leader does not come in from the left gutter`);
        left.push({ num, spec, x: marker.x, box: marker });
      } else {
        if (isRoot) wrong.push(`${num} ${part.id}: the root is marked as a part, not a container`);
        const down = marker.y < B.y;
        if (Math.abs(ex - (B.x + B.width / 2)) > 1) wrong.push(`${num} ${part.id}: its dot is ${Math.round(ex - (B.x + B.width / 2))}px off the part's middle`);
        if (Math.abs(ey - (down ? B.y : B.y + B.height)) > 0.5) wrong.push(`${num} ${part.id}: its dot at y ${ey}, not on the part's ${down ? 'top' : 'bottom'} edge ${down ? B.y : B.y + B.height}`);
        if (L.width > 1.01 || !within(ex, L.x, L.x + L.width)) wrong.push(`${num} ${part.id}: its leader is not a vertical line to the dot`);
      }
      if (overlapsBox(marker, spec.absoluteBoundingBox!)) wrong.push(`${num} ${part.id}: the marker sits on the specimen, not in its gutter`);
      const stage = (spec.parent as N).absoluteBoundingBox!;
      if (marker.x < stage.x || marker.y < stage.y || marker.x + marker.width > stage.x + stage.width || marker.y + marker.height > stage.y + stage.height)
        wrong.push(`${num} ${part.id}: the marker is outside its specimen's stage`);
      marked.set(spec, [...(marked.get(spec) ?? []), part.id]);
    }
    // Every listed part is covered by exactly one entry, in the listed order.
    if (coveredIds.join() !== parts.map((pt) => pt.id).join()) wrong.push(`the entries cover ${coveredIds.join(',')}, the def lists ${parts.map((pt) => pt.id).join(',')}`);
    for (const sl of slid) {
      const grown = { x: sl.at.x - 4, y: sl.at.y - 4, width: sl.at.width + 8, height: sl.at.height + 8 };
      // Another disc, by number: one at the same height as the wanted place blocks it as much as any (#3773).
      if (!left.some((o) => o.num !== sl.num && o.spec === sl.spec && overlapsBox(grown, o.box)))
        wrong.push(`${sl.num} ${sl.id}: its dot is off its ${sl.outer ? 'bottom corner' : 'middle'} though that place is free`);
    }
    const badges = panel.children.filter((c) => c.name.startsWith('part ')).map((g) => walk(g).find((c) => c.name === 'marker')!.absoluteBoundingBox!);
    const touching = badges.flatMap((b, i) => badges.slice(i + 1).filter((o) => overlapsBox(b, o)).map(() => i + 1));
    const inside = badges.every((b) => { const pb = panel.absoluteBoundingBox!; return b.x >= pb.x && b.y >= pb.y && b.x + b.width <= pb.x + pb.width && b.y + b.height <= pb.y + pb.height; });
    ok(nums.length > 0 && !wrong.length && !touching.length && inside && r.marked === nums.length && !r.misses.some((m) => m.startsWith('part ')),
      `markers/${label}: ${nums.length} numbers on ${specs.length} specimen(s), each on its part, no two markers touching, all inside the panel`,
      [...wrong, ...(touching.length ? [`markers ${touching.join(', ')} touch another`] : []), ...(inside ? [] : ['a marker outside the panel']), ...r.misses].slice(0, 4).join('; '));
  };
  const widths: string[] = [];
  for (const def of leads) {
    const p = page(`↳ m ${def.id}`);
    const set = fakeSet(p, def.id);
    await check(def, set, p, def.id);
    // The width the draw gave is the one the dry run spaces by (#2970): the reach less the two gaps and the spec column.
    const w = Number(panelsOn(p)[0]?.width), reach = docPanelReach(host([p]), set) - 40 - 40 - 880;
    if (w !== reach) widths.push(`${def.id} drawn ${w}, spaced for ${reach}`);
  }
  ok(!widths.length, `markers/widths: every lead's panel is drawn as wide as Update spaces it for`, widths.slice(0, 4).join('; '));
  // A part in a slot inside a nested instance: list's items slot moved into an instance, as a shell component holds it.
  {
    const def = componentDefs.find((d) => d.id === 'list')!;
    const p = page('↳ m nested');
    const set = fakeSet(p, 'list');
    for (const m of set.children) {
      const slot = m.children.find((c) => c.name === 'items')!;
      const shell = mk('INSTANCE', 'shell', [], { _hug: true, layoutMode: 'VERTICAL', itemSpacing: 4, _w: 24, _h: 24 });
      m.appendChild!(shell);
      shell.appendChild!(slot);
    }
    await check(def, set, p, 'slot in a nested instance');
  }
  // BREADCRUMBS (#2916): the owner's case. Items 1 and 3 sit in the native `items` slot; the parent path's two parts
  // only in the `path=parent` member, so a second specimen carries 5 and 6. Every number 1–6 is drawn on its part.
  {
    const q = page('↳ m breadcrumbs');
    const set = fakeSet(q, 'breadcrumbs');
    await check(componentDefs.find((d) => d.id === 'breadcrumbs')!, set, q, 'breadcrumbs, slot and second member');
    const panel = panelsOn(q)[0];
    const sec = walk(panel).find((c) => c.getSharedPluginData!('prism3', 'docSection') === 'anatomy')!;
    const drawn = panel.children.filter((c) => /^part \d+$/.test(c.name)).map((c) => c.name.slice(5)).join(',');
    ok(listedNumbers(panel).join(',') === '1,2,3,4,5,6' && drawn === '1,2,3,4,5,6' && walk(sec).filter((c) => c.name === 'specimen').length === 2,
      `markers/breadcrumbs numbers: 1–6 listed and drawn, on two specimens (drawn ${drawn})`);
  }
  // More than one specimen: a part the default member does not show is marked on the member that does (Q3 A).
  {
    const q = page('↳ m tag');
    await check(componentDefs.find((d) => d.id === 'tag')!, fakeSet(q, 'tag'), q, 'tag across members');
    const specs = walk(panelsOn(q)[0]).filter((c) => c.name === 'specimen');
    ok(specs.length >= 3, `markers/extra specimens: Tag's parts take ${specs.length} specimens in its Anatomy and Theming`);
  }
  ok(!crossed.length, `markers/no crossing: no container's leader, on any lead, crosses another part (#3773, Q-BK4 A)`, crossed.slice(0, 4).join('; '));
  // The owner's case (Q-BK4 A, point 2): Accordion's trailing indicator, its title to its left, takes a short top or
  // bottom leader; its header and title row, nothing to their left, still lead in from the left gutter.
  ok(offLeft.includes('accordion trailingIndicator') && !offLeft.some((x) => /^accordion (container|header|titleRow)$/.test(x)),
    `markers/accordion trailing indicator: marked from the top or bottom, the containers at the left edge from the left`, offLeft.filter((x) => x.startsWith('accordion ')).join(', '));
}

/* ── markers: the left gutter, and blind to the set ───────────────────────────────────────────────────── */
section('markers/left and blind — containers share the left column where their discs fit; the markers live on the panel alone (#3773)');
{
  // THE LEFT COLUMN, typed by hand (#3773): an outermost container's leader lands 8 above its bottom edge, an inner one
  // at its middle; the shortest part is placed first and a disc that would touch another slides along its own left
  // edge, a further column only when its edge has no free place. A disc is 20 across and two keep 4 apart, so two
  // landings in one column are at least 24 apart.
  const show = (r: { dy: number; column: number }[]) => r.map((c) => `${c.dy}@${c.column}`).join(' ');
  const acc = leftColumns([{ path: [], top: 0, height: 52 }, { path: ['header'], top: 0, height: 24 }, { path: ['header', 'titleRow'], top: 0, height: 24 }]);
  ok(show(acc) === '44@0 12@1 12@0', `markers/left nested on one edge: Accordion's root near its corner, its header and title row at their middle, one in a second column (${show(acc)})`);
  const dlg = leftColumns([{ path: [], top: 0, height: 156 }, { path: ['header'], top: 0, height: 36 }, { path: ['footer'], top: 132, height: 24 }]);
  ok(show(dlg) === '120@0 18@0 12@0', `markers/left slides: Dialog's root gives way to its footer along its own edge, all in one column (${show(dlg)})`);
  // #5047: Banner's content and text column share one box (16–68) beside a 24px glyph (16–40). The first lands at the middle,
  // 42; the second may not slide up beside the glyph, so it goes down to 66, and the root moves up out of its way.
  const twin = (blocked?: [number, number][]) => leftColumns([{ path: [], top: 0, height: 84 }, { path: ['content'], top: 16, height: 52, blocked }, { path: ['content', 'textColumn'], top: 16, height: 52, blocked }]);
  ok(show(twin([[16, 40]])).split(' ').slice(1).join(' ') === '50@0 26@0' && show(twin()).split(' ').slice(1).join(' ') === '2@0 26@0',
    `markers/left blocked (#5047): a disc that must slide passes over the heights where its leader would cross a part to its left (${show(twin([[16, 40]]))}; with nothing there, ${show(twin())})`);
  ok(show(leftColumns([{ path: [], top: 0, height: 10 }])) === '5@0', 'markers/left short root: a root under 16 high lands at its middle');

  // WHERE A CONTAINER'S LEADER COMES FROM (#3773, Q-BK4 A), boxes typed by hand. An Accordion-shaped header row: the
  // title row and header at the left edge lead in from the left; the trailing indicator, its title to its left, from
  // the top (its middle is in the specimen's top half). A Banner-shaped column: a container with a part to its left and
  // the title above it in its column takes the bottom, though its middle is in the top half; with a part below it too,
  // neither side is clear and it keeps the near one.
  const bx = (x: number, y: number, width: number, height: number) => ({ x, y, width, height });
  const P = bx(0, 0, 320, 88);
  const sides = (items: { path: string[]; container: boolean; box: ReturnType<typeof bx> }[], at = P) => containerSides(items, at).map((v) => v ?? '-').join(' ');
  const row = [
    { path: [], container: true, box: P }, { path: ['header'], container: true, box: bx(0, 0, 320, 24) },
    { path: ['header', 'titleRow'], container: true, box: bx(0, 0, 292, 24) },
    { path: ['header', 'titleRow', 'title'], container: false, box: bx(0, 4, 264, 16) },
    { path: ['header', 'titleRow', 'trailing'], container: true, box: bx(268, 0, 24, 24) },
    { path: ['header', 'titleRow', 'trailing', 'glyph'], container: false, box: bx(272, 4, 16, 16) },
  ];
  ok(sides(row) === 'left left left - top -', `markers/side row: the root, header and title row from the left, the trailing indicator from the top (${sides(row)})`);
  const col = (below: boolean) => [
    { path: ['glyph'], container: false, box: bx(0, 0, 24, 32) },
    { path: ['content', 'title'], container: false, box: bx(28, 0, 292, 16) },
    { path: ['content', 'body'], container: true, box: bx(28, 18, 292, 16) },
    { path: ['content', 'body', 'text'], container: false, box: bx(28, 18, 292, 16) },
    ...(below ? [{ path: ['content', 'rich'], container: false, box: bx(28, 40, 292, 24) }] : []),
  ];
  // The glyph (0–32) spans the body's landing band (at 26), so its leader can't come from the left; the specimen is 88 high.
  ok(sides(col(false)) === '- - bottom -', `markers/side clear: the title above it in its column, the body takes the bottom gutter (${sides(col(false))})`);
  ok(sides(col(true)) === '- - top - -', `markers/side neither clear: blocked above and below, the body keeps its near side, the top (${sides(col(true))})`);

  // BLIND TO THE SET (#3773): the markers, their leaders and dots are the panel's own children, never inside the set or a
  // specimen, so the set's hand-edit check and its as-built record, which read the set, never see them; and the panel
  // reads as unedited right after its draw, so its print holds the furniture as drawn.
  const def = componentDefs.find((d) => d.id === 'accordion')!;
  const p = page('↳ m blind');
  const set = fakeSet(p, def.id);
  const snap = (n: N): string => JSON.stringify(walk(n).map((c) => [c.name, c.type, c.visible, c.fills, c.characters, (c.children ?? []).length]));
  const before = snap(set);
  const api = host([p]);
  const r = await drawDocPanel(api, set, def, { names });
  const panel = panelsOn(p)[0];
  const groups = walk(p).filter((c) => /^part \d+$/.test(String(c.name)));
  const strays = groups.filter((g) => g.parent !== panel).map((g) => `${g.name} under ${(g.parent as N)?.name}`);
  const inSet = walk(set).filter((c) => /^part \d+$|^leader$|^end$/.test(String(c.name)) || (c.name === 'marker' && c.type === 'FRAME'));
  const unedited = await panelUnedited(api, panel);
  ok((r.marked ?? 0) > 0 && groups.length === r.marked && !strays.length && !inSet.length && snap(set) === before && unedited,
    `markers/blind: ${groups.length} markers, every one a child of the panel, none in the set or a specimen, the set unchanged by the draw, and the panel unedited after it`,
    [...strays, ...inSet.map((c) => `${c.name} in the set`), snap(set) === before ? '' : 'the set changed', unedited ? '' : 'the panel reads as edited'].filter(Boolean).slice(0, 4).join('; '));
}

/* ── parts list: each entry's number is its marker's disc (#2927, owner decision Q2927-R1 A) ───────────── */
section('parts list/… — each anatomy entry draws its marker\'s disc, and its label carries no number (#2927, Q2927-R1 A)');
{
  // Typed here, never read off the plugin: _Label's ink (#3773 B), the disc's size and the numeral's color.
  const INK = '#9747FF', DISC = 20, NUMERAL = '#FFFFFF';
  const hexOf = (n: N | undefined): string => {
    const f = ((n?.fills ?? []) as { color?: { r: number; g: number; b: number }; boundVariables?: unknown }[])[0];
    if (!f?.color || f.boundVariables) return 'no literal fill';
    return `#${[f.color.r, f.color.g, f.color.b].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
  };
  /** What a disc looks like, everything but where it sits: its ink, size, corner, numeral, numeral's ink, face and size. */
  const look = (d: N): string => {
    const t = walk(d).find((c) => c.type === 'TEXT');
    return JSON.stringify([d.type, hexOf(d), d.width, d.height, d.cornerRadius, (d.strokes ?? []).length, (d.effects ?? []).length,
      String(t?.characters ?? ''), hexOf(t), t?.fontName, t?.fontSize, (d.children ?? []).length]);
  };
  const noDisc: string[] = [], unlike: string[] = [], numbered: string[] = [], typed: string[] = [];
  for (const def of leads) {
    const p = page(`↳ pl ${def.id}`);
    const set = fakeSet(p, def.id);
    await drawDocPanel(host([p]), set, def, { names });
    const panel = panelsOn(p)[0];
    if (!panel) continue;
    const a = docSections(def).sections.find((x) => x.id === 'anatomy');
    if (!a || a.id !== 'anatomy') continue;
    // The plan's entries, by their Field blocks; each must be drawn as a row led by a disc.
    const fields = planDocPanel(def, { modes: ['light', 'dark'], names }).sections.find((x) => x.id === 'anatomy')!.blocks.filter((b) => b.type === 'Field');
    const sec = walk(panel).find((c) => c.getSharedPluginData!('prism3', 'docSection') === 'anatomy')!;
    const inSpecimen = (c: N): boolean => { for (let q = c.parent as N | undefined; q && q !== sec; q = q.parent as N | undefined) if (q.name === 'specimen') return true; return false; };
    const labels = walk(sec).filter((c) => c.type === 'TEXT' && c.name === 'label' && !inSpecimen(c));
    const entries = partEntries(panel);
    if (entries.length !== fields.length || entries.length !== labels.length) noDisc.push(`${def.id}: ${entries.length} entries with a disc, ${labels.length} labels, ${fields.length} planned`);
    // No label, planned or drawn, starts with a number: the disc is the entry's only number.
    for (const l of [...fields.map((b) => (b.type === 'Field' ? b.label : '')), ...labels.map((c) => String(c.characters))]) if (/^\s*\d/.test(l)) numbered.push(`${def.id}: "${l}"`);
    entries.forEach((e, i) => {
      // THE SAME DISC AS ITS MARKER: the specimen's `part <n>` disc and the entry's look alike in every respect.
      const marker = panel.children.find((c) => c.name === `part ${e.num}`)?.children.find((c) => c.name === 'marker');
      if (!marker) { unlike.push(`${def.id} ${e.num}: no specimen marker reads ${e.num}`); return; }
      if (look(e.disc) !== look(marker)) unlike.push(`${def.id} ${e.num}: entry disc ${look(e.disc)} ≠ marker ${look(marker)}`);
      // And that look is the typed one: _Label ink, 20 across, a white numeral reading the entry's place in the list.
      const t = walk(e.disc).find((c) => c.type === 'TEXT');
      if (hexOf(e.disc) !== INK || e.disc.width !== DISC || e.disc.height !== DISC || hexOf(t) !== NUMERAL || e.num !== String(i + 1) || e.disc.type === 'INSTANCE')
        typed.push(`${def.id} entry ${i + 1}: ${hexOf(e.disc)} ${e.disc.width}×${e.disc.height}, numeral "${e.num}" in ${hexOf(t)}`);
    });
  }
  ok(!noDisc.length, 'parts list/disc: every lead\'s anatomy entry is a row led by a disc, one per planned entry', noDisc.slice(0, 4).join('; '));
  ok(!numbered.length, 'parts list/no number in the label: no anatomy label, planned or drawn, starts with a number', numbered.slice(0, 4).join('; '));
  ok(!unlike.length, 'parts list/matches the marker: each entry\'s disc looks exactly like its specimen marker', unlike.slice(0, 4).join('; '));
  ok(!typed.length, `parts list/typed: each entry disc is ${INK}, ${DISC} across, its numeral ${NUMERAL} and its place in the list`, typed.slice(0, 4).join('; '));
  // REPEATS (#3265, #3292), typed by hand: Tabs reads disc 3 "Tab 1" and disc 4 "Tabs 2–3", one disc each, and Code input's
  // run of six cells is one entry, disc 4 "Cells 1–6". The range is the label's; the disc is the entry's one number.
  for (const [id, want] of [['tabs', ['1 Container', '2 Tab slot', '3 Tab 1', '4 Tabs 2\u20133', '5 Baseline']], ['code-input', ['1 Container', '2 Label (optional)', '3 Cell slot', '4 Cells 1\u20136', '5 Message (optional)']]] as const) {
    const p = page(`↳ pl repeat ${id}`);
    await drawDocPanel(host([p]), fakeSet(p, id), componentDefs.find((d) => d.id === id)!, { names });
    const got = partEntries(panelsOn(p)[0]).map((e) => `${e.num} ${e.label}`);
    const discs = partEntries(panelsOn(p)[0]).map((e) => walk(e.row).filter((c) => c.name === 'marker' && c.type === 'FRAME').length);
    ok(got.join('|') === want.join('|') && discs.every((k) => k === 1), `parts list/repeats ${id}: ${want.join(', ')}, one disc per entry`, `got ${got.join(', ')}; discs ${discs.join(',')}`);
  }
}

/* ── width: each specimen at its member's own width, the panel widening to fit ─────────────────────────── */
section('width/… — each specimen at its member\'s width, the panel as wide as that needs, the spec column past it (#2970 Q1 A, Q2 A)');
{
  // THE BUILT WIDTHS, read by hand off each def's root (`placementWidth`, #1757): Banner 480, Text field 320 (the
  // Text field family's lead, so its default is the family panel's specimen; Checkbox.Row hugs its label since #4473). The panel's least width, its padding and the stage's, from the owner's decision and the template:
  // 560, 24 and 24. Theming side by side is 2 × (member + 48) + 16 + 48; at 960 or more the modes stack.
  const BUILT: Record<string, number> = { banner: 480, 'text-field': 320 };
  const STACKS: Record<string, boolean> = { banner: true, 'text-field': false };
  const longestWord = (t: string): number => Math.max(0, ...t.split(/\s+/).filter(Boolean).map((w) => runWidth(w)));
  for (const id of Object.keys(BUILT)) {
    const d = componentDefs.find((x) => x.id === id)!;
    const p = page(`↳ w ${id}`);
    const set = fakeSet(p, id);
    const r = await drawDocPanel(host([p]), set, d, { names });
    const panel = panelsOn(p)[0];
    const specs = walk(panel).filter((c) => c.name === 'specimen');
    const wrong: string[] = [];
    for (const sp of specs) {
      const member = members.get(String(sp.swapped));
      const box = sp.absoluteBoundingBox!, stage = (sp.parent as N).absoluteBoundingBox!;
      if (!member) { wrong.push('a specimen with no member'); continue; }
      if (box.width !== member.width) wrong.push(`a specimen ${box.width} wide, its member ${member.width}`);
      if (box.x < stage.x + 24 - 0.5 || box.x + box.width > stage.x + stage.width - 24 + 0.5) wrong.push(`a specimen ${box.width} wide past its ${stage.width} stage's padding`);
      for (const t of walk(sp).filter((c) => c.type === 'TEXT' && c.textAutoResize === 'HEIGHT' && c.visible !== false))
        if (t.width! < longestWord(String(t.characters))) wrong.push(`"${String(t.characters).slice(0, 24)}" wraps at ${t.width}px, under its longest word (${longestWord(String(t.characters))})`);
    }
    const first = specs[0];
    ok(r.drawn && !!first && first.absoluteBoundingBox!.width === BUILT[id] && !wrong.length && Number(panel.width) >= 560 && Number(panel.width) >= BUILT[id] + 96,
      `width/${id}: every specimen at its member's width (the default ${BUILT[id]}), inside its stage, no text narrower than its longest word, the panel ${panel.width} wide`,
      [...new Set(wrong)].slice(0, 3).join('; '));
    const modes = walk(panel).find((c) => c.name === 'modes');
    ok(!!modes && modes.layoutMode === (STACKS[id] ? 'VERTICAL' : 'HORIZONTAL'),
      `width/${id} theming: the two modes ${STACKS[id] ? 'stacked, side by side would reach 960' : 'side by side'}`, `got ${String(modes?.layoutMode)}`);
  }
  // The fix's own cause, held apart: the swap keeps the placeholder's hug, so Banner's text, read before the panel sizes
  // it, is one letter wide. This proves the host can show the failure the gate above guards.
  {
    const p = page('↳ w hug');
    const set = fakeSet(p, 'banner');
    // #3225: Banner's body text hugs its own words, which gives the column a width; with the body turned off, every
    // child of the column fills it again, the shape that collapses.
    const row = walk(set.children[0]).find((c) => c.name === 'bodyRow');
    if (row) row.visible = false;
    const sp = mk('INSTANCE', 'specimen', [], { layoutSizingHorizontal: 'HUG' });
    p.appendChild!(sp);
    instanceOf(sp, set.children[0]);
    const title = walk(sp).find((c) => c.type === 'TEXT' && c.textAutoResize === 'HEIGHT')!;
    // 200 since #5047: Banner's text column keeps that much, so the squeeze stops there, not at one letter. The 480 member
    // gives the same text 412.
    ok(!!row && title.width === 200, `width/hug: an instance swapped to Banner, its body off, that keeps the placeholder's hug squeezes its text to the text column's 200px floor (${title.width}px)`);
  }
  // THE PANEL WIDENS AND THE SPEC COLUMN MOVES WITH IT: Banner's panel drawn, a live spec panel beside it, then the
  // member built wider. The panel is due (its width moved), the redraw is wider by as much, and the spec panel keeps
  // its 40 gap.
  {
    const p = page('↳ w push');
    const set = fakeSet(p, 'banner');
    const api = host([p]);
    const d = componentDefs.find((x) => x.id === 'banner')!;
    await drawDocPanel(api, set, d, { names });
    const before = panelsOn(p)[0];
    const sp = mk('FRAME', 'Banner specs', [], { x: Number(before.x) + Number(before.width) + 40, y: Number(before.y), _w: 880, _h: 600 });
    sp.setSharedPluginData!('prism3', 'specPanel', JSON.stringify({ v: 1, def: 'banner', set: set.id, state: 'live' }));
    p.appendChild!(sp);
    const plan = planDocPanel(d, { modes: ['light', 'dark'], names });
    ok(docPanelDue(api, set, plan) === 0, 'width/current: not due right after the draw');
    const w0 = Number(before.width);
    for (const m of set.children) m._w = Number(m._w) + 200;
    ok(docPanelDue(api, set, plan) === 1, 'width/due: a member built 200 wider makes the panel due');
    await drawDocPanel(api, set, d, { names });
    const after = panelsOn(p).find((n) => tagOf(n).state === 'live')!;
    ok(Number(after.width) === w0 + 200 && Number(sp.x) === Number(after.x) + Number(after.width) + 40 && docPanelDue(api, set, plan) === 0,
      `width/spec column: the panel widens ${w0} → ${after.width}, and the spec panel moves to ${sp.x}, 40 past it`, `want ${w0 + 200}, spec at ${Number(after.x) + Number(after.width) + 40}`);
  }
}

/* ── collapse: no example narrower than its def allows (#3205) ─────────────────────────────────────────── */
section('collapse/… — every lead\'s examples at least as wide as the def declares, no wrapping text under a few em (#3205)');
/** THE ORACLE (#3205): what an example may not go under, read off the projection's own root for its member (kept on the
 *  member by `planMember`), never through the panel: the width a root is built at (`placementWidth`), else its literal
 *  floor (`minWidth`), else nothing. And a wrapping text box narrower than `COLLAPSE_EM` em that does not hold its text on
 *  one line has collapsed: the owner's Dialog title went one letter per line. */
const COLLAPSE_EM = 4;
/** Dialog's center member at its default size, typed from the def's prose (400 / 560 / 720, medium the default). */
const DIALOG_WIDTH = 560;
const floorOf = (m: N | undefined): number => {
  const r = (m?._plan ?? {}) as { placementWidth?: unknown; minWidth?: unknown };
  return typeof r.placementWidth === 'number' ? r.placementWidth : typeof r.minWidth === 'number' ? r.minWidth : 0;
};
/** Every collapse in a drawn panel: an example under its member's floor, or a wrapping text under `COLLAPSE_EM` em. */
const collapses = (panel: N): string[] => {
  const out: string[] = [];
  walk(panel).filter((c) => c.name === 'specimen').forEach((sp, k) => {
    const m = members.get(String(sp.swapped));
    const need = floorOf(m), got = sp.absoluteBoundingBox!.width;
    if (got < need - 0.5) out.push(`example ${k + 1} is ${got}px wide, under the ${need} its def declares`);
    for (const t of walk(sp).filter((c) => c.type === 'TEXT' && c.visible !== false && c.textAutoResize === 'HEIGHT')) {
      const em = typeof t.fontSize === 'number' ? t.fontSize : 14, line = runWidth(String(t.characters), em);
      if (t.width! < Math.min(line, COLLAPSE_EM * em)) out.push(`example ${k + 1}: "${String(t.characters).slice(0, 20)}" wraps at ${t.width}px, under ${COLLAPSE_EM}em`);
      // NO WORD BROKEN (owner review 2026-11-13: Accordion's "compone / nts"): a wrapping text at least its longest word.
      const word = Math.max(0, ...String(t.characters).split(/\s+/).map((x) => runWidth(x, em)));
      if (t.width! < word) out.push(`example ${k + 1}: "${String(t.characters).slice(0, 20)}" wraps at ${t.width}px, inside its ${word}px longest word`);
    }
  });
  // NO WIDTH THE HOST DROPS (#3205, owner review 2026-11-13): a `resize` or `minWidth` written to a layer inside an
  // instance does nothing in Figma, so a draw that writes one is relying on a width the file never shows.
  for (const q of walk(panel)) if (Number(q._dropped ?? 0) > 0) out.push(`"${q.name}" was given a width inside an instance, which Figma drops`);
  return out;
};
for (const d of leads) {
  const p = page(`↳ c ${d.id}`);
  const set = fakeSet(p, d.id);
  const r = await drawDocPanel(host([p]), set, d, { names });
  const panel = panelsOn(p)[0];
  const bad = panel ? collapses(panel) : ['no panel drawn'];
  const n = panel ? walk(panel).filter((c) => c.name === 'specimen').length : 0;
  ok(r.drawn && n > 0 && !bad.length, `collapse/${d.id}: ${n} examples, none under the def's width, no text under ${COLLAPSE_EM}em`, [...new Set(bad)].slice(0, 3).join('; '));
}
{
  // THE READ THE FIX DOES NOT TRUST: Dialog's members report that they hug, as a host's read of a member can. The def
  // builds Dialog at a width, so its examples are still 560 wide and its title holds one line.
  const d = componentDefs.find((x) => x.id === 'dialog')!;
  const p = page('↳ c hug read');
  const set = fakeSet(p, 'dialog');
  // Each member is still built 560 wide: only what its sizing reads moves (`_hug` off keeps the host's width its own).
  for (const m of set.children) { m._hug = false; m.layoutSizingHorizontal = 'HUG'; }
  await drawDocPanel(host([p]), set, d, { names });
  const panel = panelsOn(p)[0];
  const first = walk(panel).find((c) => c.name === 'specimen')!;
  const bad = collapses(panel);
  ok(first.absoluteBoundingBox!.width === DIALOG_WIDTH && !bad.length,
    `collapse/hug read: Dialog's members read as hugging, its anatomy example is still ${first.absoluteBoundingBox!.width} wide (${DIALOG_WIDTH} wanted)`, bad.slice(0, 3).join('; '));
}
{
  // THE OWNER'S TWO (review of 2026-11-13, after a rebuild on main): Accordion's anatomy specimen drew about 120px wide,
  // its title on two lines and its content broken inside a word; Badge's likewise. Typed by hand: Accordion is built at
  // 320 (its `placementWidth`), and every text on every Badge example is a short label that holds one line.
  const draw = async (id: string) => {
    const p = page(`↳ owner ${id}`);
    const set = fakeSet(p, id);
    await drawDocPanel(host([p]), set, componentDefs.find((x) => x.id === id)!, { names });
    const panel = panelsOn(p)[0];
    return { panel, specs: panel ? walk(panel).filter((c) => c.name === 'specimen') : [] };
  };
  // THE WRAP CLAUSE, CALIBRATED (#3774): each wrapping text laid out at the room the host now gives it (the member's
  // padding and spacing, the text at its style's size), and wrapped as Figma wraps one (`wrapOf`).
  const wrapped = (sp: N) => walk(sp).filter((c) => c.type === 'TEXT' && c.visible !== false && c.textAutoResize === 'HEIGHT');
  const wrapIn = (t: N) => wrapOf(String(t.characters), t.width!, typeof t.fontSize === 'number' ? t.fontSize : 14);
  const a = await draw('accordion');
  const first = a.specs[0];
  ok(!!first && first.absoluteBoundingBox!.width === 320 && collapses(a.panel).length === 0,
    `owner/accordion: the anatomy example is ${first?.absoluteBoundingBox!.width} wide (320 wanted), no word broken`,
    collapses(a.panel).slice(0, 3).join('; '));
  // Typed by hand: every Accordion example's title is "Section title", on one line at 320; its content placeholder,
  // shown on the expanded example, wraps but breaks no word ("components" whole, as the owner's file did not keep it).
  const aTexts = a.specs.flatMap((sp) => wrapped(sp));
  const titles = aTexts.filter((t) => t.characters === 'Section title');
  const content = aTexts.filter((t) => String(t.characters).includes('components'));
  const titleLines = Math.max(0, ...titles.map((t) => wrapIn(t).lines));
  const anatomyTitle = first ? wrapped(first).find((t) => t.characters === 'Section title') : undefined;
  const broken = [...new Set(aTexts.flatMap((t) => wrapIn(t).broken))];
  ok(titles.length > 0 && titleLines === 1 && content.length > 0 && !broken.length,
    `owner/accordion wrap: the anatomy example's title "Section title" on ${anatomyTitle ? wrapIn(anatomyTitle).lines : '?'} line (at most ${titleLines} across ${titles.length} examples), ${content.length} content text holding "components", no word broken (broken: ${broken.map((w) => `"${w}"`).join(', ') || 'none'})`,
    aTexts.map((t) => `"${String(t.characters).slice(0, 24)}" ${t.width}px ${wrapIn(t).lines} lines`).slice(0, 4).join('; '));
  const b = await draw('badge');
  // Re-read against the calibrated host (#3774): every text on every Badge example a short label on one line.
  // A label is on one line when it is auto-width (Figma never wraps one) or, wrapping, holds one line at its width.
  const bTexts = b.specs.flatMap((sp) => walk(sp).filter((c) => c.type === 'TEXT' && c.visible !== false));
  const long = bTexts.filter((c) => c.textAutoResize !== 'WIDTH_AND_HEIGHT' && wrapIn(c).lines > 1);
  ok(b.specs.length > 0 && bTexts.length > 0 && !long.length && collapses(b.panel).length === 0,
    `owner/badge: ${b.specs.length} examples, ${bTexts.length} labels (${bTexts.filter((c) => c.textAutoResize === 'WIDTH_AND_HEIGHT').length} auto-width), every one on one line, no width written inside an instance`,
    [...long.map((t) => `"${t.characters}" at ${t.width}px, ${wrapIn(t).lines} lines`), ...collapses(b.panel)].slice(0, 3).join('; '));
}

/* ── family: one panel per page, the members' earlier panels replaced ──────────────────────────────────── */
section('family/… — one panel per taxonomy page, beside its lead; the members\' own panels go (#2927)');
{
  // RELATED BY FAMILY (#2970 Q5 A), typed from the wireframe the owner approved: a member shows as its family, linked to
  // the lead's set; a family named twice in a list is one entry; the panel's own family leaves its own lists (Checkbox
  // loses Built from: Checkbox.Control and Often used with: Checkbox.Group; Buttons loses nothing of its own here).
  const related = (id: string) => planDocPanel(componentDefs.find((d) => d.id === id)!, { modes: ['light', 'dark'], names }).sections.find((s) => s.id === 'related')!.blocks
    .flatMap((b) => (b.type === 'Links' && b.label !== 'Replaces' ? [`${b.label}: ${b.items.map((i) => `${i.name}>${i.def}`).join(' / ')}`] : []));
  // #3555 Q-MD10 A: `alternativeTo` is symmetric, so Checkbox gains TextField (which names it) and Button gains Tag and Link.
  // #4112: Checkbox.Row, Button and Tag name ToggleButton back (it was planned), so each gains the Toggle button family.
  // #4526: every host is a partner, so Button gains the three components that nest it.
  const cb = ['Instead, consider: Switch>switch-row / Radio>radio-row / TextField>text-field / Toggle button>toggle-button', 'Often used with: FieldLabel>field-label / FieldMessage>field-message / FocusRing>focus-ring / Buttons>button'];
  const bt = ['Built from: FocusRing>focus-ring / Spinner>spinner', 'Instead, consider: Icon button>icon-button / Switch>switch-row / Tag>tag / Link>link / Toggle button>toggle-button', 'Often used with: Icon>icon / Popover>popover / Menu>menu / Tooltip>tooltip / PasswordField>password-field / Toast>toast / Banner>banner'];
  ok(related('checkbox-row').join('\n') === cb.join('\n'), 'family/related: Checkbox names families, its own parts dropped, Built from gone', related('checkbox-row').join(' | '));
  ok(related('button').join('\n') === bt.join('\n'), 'family/related buttons: Buttons as the wireframe has it', related('button').join(' | '));
  // A list naming one family twice, through two members: one entry.
  const twice = componentDefs.find((d) => d.id === 'tag')!;
  const doubled = { ...twice, composition: { ...twice.composition, alternativeTo: ['checkbox-row', 'checkbox-group', 'radio-row'] } } as ComponentDef;
  const alt = planDocPanel(doubled, { modes: ['light', 'dark'], names }).sections.find((s) => s.id === 'related')!.blocks.find((b) => b.type === 'Links' && b.label === 'Instead, consider');
  ok(alt?.type === 'Links' && alt.items.map((i) => i.name).join(' / ') === 'Checkbox / Radio', `family/related once: Checkbox.Row and Checkbox.Group in one list read "Checkbox" once (${alt?.type === 'Links' ? alt.items.map((i) => i.name).join(' / ') : 'no list'})`);
  // EACH ONCE ACROSS THE LISTS (#3552 Q-UG3 A), typed from the defs: Dialog is built from Button.Group and names Button,
  // Button.Neutral and Button.Destructive as partners, all of the Buttons family, so Buttons is under Built from alone;
  // Tag names Badge, Checkbox.Group and Radio.Group as alternatives and as partners, so they stay under Instead, consider. Then over every lead: no family or component in two lists.
  // #5391: Dialog's close is a FlushIconButton, whose family is Icon button's page now, so it reads as Icon button.
  ok(related('dialog').join('\n') === ['Built from: Icon button>icon-button / Divider>divider / Buttons>button', 'Instead, consider: Accordion>accordion / Toast>toast / Banner>banner / Popover>popover',
    'Often used with: TextField>text-field / Select>select / Checkbox>checkbox-row / Radio>radio-row'].join('\n'), 'related/dialog: Buttons once, under Built from; the flush close as Icon button (#5391)', related('dialog').join(' | '));
  ok(related('tag').join('\n') === ['Built from: FocusRing>focus-ring', 'Instead, consider: Badge>badge / Buttons>button / Checkbox>checkbox-row / Radio>radio-row / Toggle button>toggle-button', 'Often used with: Icon>icon / Avatar>avatar / Popover>popover'].join('\n'),
    'related/tag: Badge, Checkbox and Radio once, under Instead, consider', related('tag').join(' | '));
  const twiceIn: string[] = [];
  for (const d of componentDefs.filter((x) => leadsPanel(x.id))) {
    const lists = planDocPanel(d, { modes: ['light', 'dark'], names }).sections.find((x) => x.id === 'related')?.blocks.flatMap((b) => (b.type === 'Links' && b.label !== 'Replaces' ? b.items.map((i) => [i.def ?? i.name, b.label]) : [])) ?? [];
    for (const [id, label] of lists) { const o = lists.find(([x, l]) => x === id && l !== label); if (o && lists.indexOf(o) > lists.findIndex(([x]) => x === id)) twiceIn.push(`${d.id}: ${id} under ${label} and ${o[1]}`); }
  }
  ok(twiceIn.length === 0, 'related/every lead: no family or component in two of a panel\'s Related lists', twiceIn.slice(0, 4).join('; '));
  const p = page('↳ Checkbox');
  const control = fakeSet(p, 'checkbox-control', 0, 0, 300, 200);
  const row = fakeSet(p, 'checkbox-row', 1000, 0, 300, 200);
  const group = fakeSet(p, 'checkbox-group', 4000, 0, 300, 200);
  // Panels the members carried before one panel per family: tagged live, each with the print it was drawn with. The
  // control's is as drawn; the group's was edited by hand since.
  const legacy = (set: N, def: string, x: number, edited: boolean): N => {
    const f = mk('FRAME', `${def} usage`, [mk('TEXT', 'text')], { x, y: 0, _w: 560, _h: 300 });
    p.appendChild!(f);
    f.setSharedPluginData!('prism3', 'docPanel', JSON.stringify({ v: 1, def, set: set.id, state: 'live' }));
    return f;
  };
  const oldControl = legacy(control, 'checkbox-control', 340, false);
  const oldGroup = legacy(group, 'checkbox-group', 4340, true);
  oldControl.setSharedPluginData!('prism3', 'docPanelPrint', await fingerprintOf(oldControl as never));
  // Printed the old way, then a line rewritten by hand (#2968: an old print alone no longer reads as an edit).
  oldGroup.setSharedPluginData!('prism3', 'docPanelPrint', await fingerprintOf(oldGroup as never));
  oldGroup.children[0].characters = 'Our team groups checkboxes in threes.';
  const api = host([p]);
  const rowDef = componentDefs.find((d) => d.id === 'checkbox-row')!;
  const plan = planDocPanel(rowDef, { modes: ['light', 'dark'], names });
  const rc = await drawDocPanel(api, control, componentDefs.find((d) => d.id === 'checkbox-control')!, { names });
  ok(!rc.drawn && panelsOn(p).length === 2 && !oldControl.removed, 'family/member: drawing a member that does not lead draws nothing and removes nothing');
  ok(docPanelDue(api, row, plan) === 1, 'family/due: the lead\'s panel is due while a member\'s own panel is there');
  const r = await drawDocPanel(api, row, rowDef, { names });
  const live = panelsOn(p).filter((n) => tagOf(n).state === 'live');
  ok(r.drawn && live.length === 1 && tagOf(live[0]).def === 'checkbox-row' && tagOf(live[0]).set === row.id && tagOf(live[0]).family === 'Checkbox',
    `family/one panel: one live panel on the page, beside the Row, for the Checkbox page (${live.length})`);
  ok(oldControl.removed === true && r.replaced === 1, `family/replaced: the control's unedited panel is gone (replaced ${r.replaced})`);
  ok(!oldGroup.removed && tagOf(oldGroup).state === 'kept' && String(oldGroup.name).endsWith(' (edited)') && r.kept.length === 1, `family/kept: the group's edited panel is kept aside as "${oldGroup.name}"`);
  ok(docPanelDue(api, row, plan) === 0, 'family/current: not due once drawn');
  // Do and Don't merged over the family (Q2 A): the lead's first, each once; the count line counts the merged lists.
  const usage = (id: string) => { const u = docSections(componentDefs.find((d) => d.id === id)!).sections.find((x) => x.id === 'usage'); return u && u.id === 'usage' ? u : { do: [] as string[], dont: [] as string[] }; };
  const want = [...new Set(['checkbox-row', 'checkbox-control', 'checkbox-group'].flatMap((id) => usage(id).do.map((t) => t.replace(/\s+/g, ' ').trim())))];
  const dd = plan.sections.flatMap((x) => x.blocks).find((b) => b.type === 'Do-Dont');
  const shown = texts(live[0]);
  ok(!!dd && dd.type === 'Do-Dont' && dd.do.join('|') === want.slice(0, 4).join('|') && (want.length <= 4 || shown.some((t) => t.includes(`of ${want.length} Do items`))),
    `family/do: the first 4 of the family's ${want.length} Do items, the Row's first`);
  // Each item once, over families whose defs repeat lines (Buttons repeats its shared Do and Don't lines across its four
  // defs; Icon button repeats 6). EXPECTED is typed here, read off the defs, not derived through the panel's own merge.
  // #2778 moved Button's nine build rules and Icon button's one out of Do, into `docs.implementation`, which the panel
  // does not draw: Buttons' Do count went 19 → 10 and Icon button's 4 → 3.
  const famBlocks = (id: string) => planDocPanel(componentDefs.find((d) => d.id === id)!, { modes: ['light', 'dark'], names }).sections.flatMap((x) => x.blocks);
  const countLine = (id: string) => famBlocks(id).flatMap((b) => b.type === 'Paragraph' && b.text.startsWith('Showing') ? [b.text] : []);
  ok(countLine('button').join('|') === "Showing 4 of 10 Do items and 4 of 9 Don't items.",
    `family/once: Buttons counts each repeated item once (${JSON.stringify(countLine('button'))})`);
  // #5391: the flush icon button's three defs joined the family, adding 2 Do and 3 Don't lines of their own, so the
  // panel shows the first 4 of 5 and of 6, the Icon button lead's first.
  const ib = famBlocks('icon-button').find((b) => b.type === 'Do-Dont');
  ok(countLine('icon-button').join('|') === "Showing 4 of 5 Do items and 4 of 6 Don't items." && !!ib && ib.type === 'Do-Dont' && ib.do.length === 4 && ib.dont.length === 4 && new Set([...ib.do, ...ib.dont]).size === 8,
    `family/once: Icon button's family, the flush three with it (#5391), counts each repeated item once (${JSON.stringify(countLine('icon-button'))})`);
}

/* ── print: what the panel shows of its set is not a hand edit ─────────────────────────────────────────── */
section('print/… — a set rebuilt under its panel does not make the panel read as edited (#2927 P0)');
{
  const def = componentDefs.find((d) => d.id === 'tag')!;
  const p = page('↳ Tag rebuilt');
  const set = fakeSet(p, 'tag');
  const api = host([p]);
  await drawDocPanel(api, set, def, { names });
  // The set rebuilt: every specimen now shows a new member, laid out differently, as Build and Update leave it.
  const rebuilt = planMember(planCache.get('tag')![0] as never);
  rebuilt.children[0].children.push(mk('FRAME', 'added in the rebuild', [], { _w: 40, _h: 40 }));
  for (const sp of walk(panelsOn(p)[0]).filter((c) => c.name === 'specimen')) { sp.children.splice(0); instanceOf(sp, rebuilt); sp.swapped = rebuilt.id; }
  const r = await drawDocPanel(api, set, def, { names });
  ok(r.replaced === 1 && !r.kept.length && panelsOn(p).length === 1, `print/rebuilt member: one panel, the earlier replaced, none kept aside (replaced ${r.replaced}, kept ${r.kept.length})`);
  // A designer's edit still reads as one.
  const line = walk(panelsOn(p)[0]).find((c) => c.type === 'TEXT' && c.name === 'text' && String(c.characters).length > 20)!;
  line.characters = 'Edited.';
  const r2 = await drawDocPanel(api, set, def, { names });
  ok(r2.kept.length === 1 && panelsOn(p).length === 2, 'print/edited: a changed line still keeps the panel aside');
  // A print recorded before this form is read the old way: a panel unchanged since is still replaced.
  const q = page('↳ Tag legacy');
  const qs = fakeSet(q, 'tag');
  const qa = host([q]);
  await drawDocPanel(qa, qs, def, { names });
  const old = panelsOn(q)[0];
  old.setSharedPluginData!('prism3', 'docPanelPrint', await fingerprintOf(old as never));
  const r3 = await drawDocPanel(qa, qs, def, { names });
  ok(r3.replaced === 1 && !r3.kept.length, 'print/legacy: a panel with a print in the old form, unchanged, is replaced');
}

/* ── legacy: a print from before `printView`, under a rebuilt set ──────────────────────────────────────── */
section('legacy/… — a panel printed the old way, its set rebuilt since: replaced when unedited, kept when edited (#2968)');
{
  /** Rebuild `def`'s set under every specimen on `p`: a new member, laid out differently, as Build and Update leave it. */
  const rebuild = (p: N, def: string): void => {
    const rebuilt = planMember(planCache.get(def)![0] as never);
    rebuilt.children[0].children.push(mk('FRAME', 'added in the rebuild', [], { _w: 40, _h: 40 }));
    for (const sp of panelsOn(p).flatMap(walk).filter((c) => c.name === 'specimen')) { sp.children.splice(0); instanceOf(sp, rebuilt); sp.swapped = rebuilt.id; }
  };
  /** A panel's print as the draw recorded it before `printView`: the whole panel. */
  const printOld = async (n: N): Promise<void> => n.setSharedPluginData!('prism3', 'docPanelPrint', await fingerprintOf(n as never));
  const def = componentDefs.find((d) => d.id === 'tag')!;
  const p = page('↳ Tag legacy rebuilt');
  const set = fakeSet(p, 'tag');
  const api = host([p]);
  await drawDocPanel(api, set, def, { names });
  await printOld(panelsOn(p)[0]);
  rebuild(p, 'tag');
  const r = await drawDocPanel(api, set, def, { names });
  ok(r.replaced === 1 && r.kept.length === 0 && panelsOn(p).length === 1 && !panelsOn(p).some((n) => String(n.name).endsWith(' (edited)')),
    `legacy/rebuilt: one panel, the old-print one replaced, none kept (replaced ${r.replaced}, kept ${r.kept.length}, panels ${panelsOn(p).length})`);

  const q = page('↳ Tag legacy edited');
  const qs = fakeSet(q, 'tag');
  const qa = host([q]);
  await drawDocPanel(qa, qs, def, { names });
  const old = panelsOn(q)[0];
  await printOld(old);
  rebuild(q, 'tag');
  walk(old).find((c) => c.type === 'TEXT' && c.name === 'text' && String(c.characters).length > 20)!.characters = 'Our team uses tags for filters only.';
  const r2 = await drawDocPanel(qa, qs, def, { names });
  ok(r2.replaced === 0 && r2.kept.length === 1 && panelsOn(q).length === 2 && old.name === 'Tag usage (edited)' && texts(old).includes('Our team uses tags for filters only.'),
    `legacy/edited: a rewritten line on an old-print panel still keeps it aside, as "${old.name}" (replaced ${r2.replaced}, kept ${r2.kept.length})`);

  // A PANEL DRAWN BEFORE #3265 (S2): Tabs' legend then merged the two unselected tabs as "4  Tab ×2", captioned by the
  // first one's note, and glued each number to its name ("3  Tab1"). Those lines are typed here as the earlier code
  // wrote them. Printed the old way and its set rebuilt, the panel still reads as Prism3's own text, so it is replaced.
  {
    const tabs = componentDefs.find((d) => d.id === 'tabs')!;
    const t = page('↳ Tabs legacy legend');
    const ts = fakeSet(t, 'tabs');
    const ta = host([t]);
    await drawDocPanel(ta, ts, tabs, { names });
    const oldPanel = panelsOn(t)[0];
    const was: Record<string, string> = { 'Tab 1': '3  Tab1', 'Tabs 2\u20133': '4  Tab \u00d72', 'One trigger in a tab list.': 'A second tab.' };
    const swapped = walk(oldPanel).filter((c) => c.type === 'TEXT' && String(c.characters) in was);
    for (const c of swapped) c.characters = was[String(c.characters)];
    await printOld(oldPanel);
    rebuild(t, 'tabs');
    const r3 = await drawDocPanel(ta, ts, tabs, { names });
    ok(swapped.length === 3 && texts(oldPanel).includes('4  Tab \u00d72') && r3.replaced === 1 && r3.kept.length === 0 && panelsOn(t).length === 1,
      `legacy/merged legend: an old-print panel whose legend reads "4  Tab \u00d72" is replaced, not kept (lines swapped ${swapped.length} of 3, replaced ${r3.replaced}, kept ${r3.kept.length})`);
  }

  // A PANEL DRAWN BEFORE #2927 (Q2927-R1 A): each anatomy entry was its Field alone, no disc, its label carrying the
  // number ("4  Tabs 2\u20133", "4  Cells 1\u20136"). The repeats are the case only the numbered form in `writtenTexts` covers:
  // a part's plain `n  name` line never reads "4  Tabs 2\u20133". Each entry is turned back into that form here, printed
  // the old way, its set rebuilt: the panel still reads as Prism3's own text, so it is replaced, not kept aside.
  for (const [id, want] of [['tabs', '4  Tabs 2\u20133'], ['code-input', '4  Cells 1\u20136']] as const) {
    const d = componentDefs.find((x) => x.id === id)!;
    const t = page(`\u21b3 ${id} legacy numbered`);
    const ts = fakeSet(t, id);
    const ta = host([t]);
    await drawDocPanel(ta, ts, d, { names });
    const oldPanel = panelsOn(t)[0];
    const entries = partEntries(oldPanel);
    for (const e of entries) {
      e.row.children.splice(e.row.children.indexOf(e.disc.parent as N), 1); // the disc's slot (#5250), the disc with it
      walk(e.row).find((c) => c.type === 'TEXT' && c.name === 'label')!.characters = `${e.num}  ${e.label}`;
    }
    await printOld(oldPanel);
    rebuild(t, id);
    const r4 = await drawDocPanel(ta, ts, d, { names });
    ok(entries.length === 5 && texts(oldPanel).includes(want) && !partEntries(oldPanel).length && r4.replaced === 1 && r4.kept.length === 0 && panelsOn(t).length === 1,
      `legacy/numbered ${id}: an old-print panel whose entries read "${want}", no disc, is replaced, not kept (entries ${entries.length}, replaced ${r4.replaced}, kept ${r4.kept.length})`);
  }

  // THE BUTTONS PAGE (#2968): four sets, laid out before one panel per family, each with its own panel printed the
  // old way, then the sets rebuilt. A member's panel is drawn as the earlier code drew one: its own heading and lede.
  const buttons = ['button', 'button-destructive', 'button-neutral', 'button-group'];
  const famPage = async (name: string, edit?: string) => {
    const b = page(name);
    const sets = buttons.map((id, i) => fakeSet(b, id, i * 1400, 0, 600, 400));
    const ba = host([b]);
    await drawDocPanel(ba, sets[0], componentDefs.find((d) => d.id === 'button')!, { names });
    for (const [i, id] of buttons.entries()) {
      if (!i) continue;
      const d = componentDefs.find((x) => x.id === id)!;
      const heading = mk('TEXT', 'text'); heading.characters = d.name;
      const lede = mk('TEXT', 'text'); lede.characters = d.summary.replace(/`/g, '').replace(/\s+/g, ' ').trim();
      const spec = mk('INSTANCE', 'specimen');
      instanceOf(spec, sets[i].children[0]);
      const f = mk('FRAME', `${d.name} usage`, [heading, lede, spec], { x: i * 1400 + 640, y: 0, _w: 560, _h: 300 });
      b.appendChild!(f);
      f.setSharedPluginData!('prism3', 'docPanel', JSON.stringify({ v: 1, def: id, set: sets[i].id, state: 'live' }));
    }
    for (const n of panelsOn(b)) await printOld(n);
    // The edit lands after the print, as a designer's does; the rebuild moves every specimen.
    if (edit) for (const n of panelsOn(b)) if (tagOf(n).def === edit) n.children[1].characters = 'Use it only on the checkout page.';
    for (const id of buttons) rebuild(b, id);
    const rb = await drawDocPanel(ba, sets[0], componentDefs.find((d) => d.id === 'button')!, { names });
    return { b, sets, rb };
  };
  {
    const { b, sets, rb } = await famPage('↳ Buttons legacy');
    const live = panelsOn(b).filter((n) => tagOf(n).state === 'live');
    ok(rb.drawn && live.length === 1 && live[0].name === 'Buttons usage' && tagOf(live[0]).set === sets[0].id && panelsOn(b).length === 1,
      `legacy/family lead: one panel on the page, "Buttons usage", beside the lead's set (${panelsOn(b).map((n) => n.name).join(', ')})`);
    ok(rb.replaced === 4 && rb.kept.length === 0 && !panelsOn(b).some((n) => String(n.name).endsWith(' (edited)')),
      `legacy/family members: the lead's old panel and the three members' are removed, none kept (replaced ${rb.replaced}, kept ${rb.kept.length})`);
  }
  {
    const { b, rb } = await famPage('↳ Buttons legacy edited', 'button-neutral');
    const kept = panelsOn(b).filter((n) => tagOf(n).state === 'kept');
    ok(rb.drawn && rb.replaced === 3 && rb.kept.length === 1 && panelsOn(b).length === 2 && kept.length === 1 && kept[0].name === 'Button.Neutral usage (edited)',
      `legacy/family edited: the member a designer edited is kept aside as "${kept[0]?.name}", the other three go (replaced ${rb.replaced}, kept ${rb.kept.length})`);
  }
}

/* ── replace and hand edit ─────────────────────────────────────────────────────────────────────────────── */
section('replace/… and hand edit/… — an unedited panel is replaced, an edited one kept');
{
  const def = componentDefs.find((d) => d.id === 'tag')!;
  const p = page('↳ Tag');
  const set = fakeSet(p, 'tag');
  const api = host([p]);
  await drawDocPanel(api, set, def, { names });
  const first = panelsOn(p)[0];
  const r2 = await drawDocPanel(api, set, def, { names });
  ok(r2.replaced === 1 && panelsOn(p).length === 1 && panelsOn(p)[0] !== first && first.removed === true, `replace/unedited: one panel, the earlier removed (replaced ${r2.replaced})`);

  // A designer rewrites a line in the Overview.
  const edited = panelsOn(p)[0];
  const line = walk(edited).find((c) => c.type === 'TEXT' && c.name === 'text' && String(c.characters).length > 20)!;
  line.characters = 'Our team uses tags for filters only.';
  const r3 = await drawDocPanel(api, set, def, { names });
  const now = panelsOn(p);
  const fresh = now.find((n) => tagOf(n).state === 'live');
  const kept = now.find((n) => tagOf(n).state === 'kept');
  ok(now.length === 2 && !!fresh && kept === edited && String(kept.name).endsWith(' (edited)') && texts(kept).includes('Our team uses tags for filters only.'),
    `hand edit/kept: the edited panel stays, renamed "${kept?.name}", its edit intact`);
  ok(!!fresh && !!kept && !overlap(fresh, kept) && Number(kept.y) >= Number(fresh.y) + Number(fresh.height), 'hand edit/aside: below the fresh panel, clear of it');
  const said = panelItems(r3).join(' ');
  ok(r3.kept.length === 1 && said.includes('edited by hand') && said.includes(String(kept?.name)), `hand edit/reported: "${said}"`);
  const r4 = await drawDocPanel(api, set, def, { names });
  ok(panelsOn(p).length === 2 && panelsOn(p).filter((n) => tagOf(n).state === 'kept').length === 1 && r4.kept.length === 0 && r4.replaced === 1, 'hand edit/once: a later draw replaces the fresh panel and leaves the kept one alone');
}

/* ── what no print reads (#6396) ─────────────────────────────────────────────────────────────────────────── */
section('#6396 … — an annotation, an export setting, a lock or a link a person added keeps the panel aside');
{
  // Mutations: `markedByHand` answering false → every arm but the controls; asked only of the panel itself → `… on a line`; the
  // main's own not passed over → `inherited`; the record of links not read → `Prism3's own links` or `a link to a layer`.
  const def = componentDefs.find((d) => d.id === 'tag')!;
  const words = (n: N): N => walk(n).find((c) => c.type === 'TEXT' && c.name === 'text' && String(c.characters).length > 20)!;
  const runs = (n: N, over: Record<string, unknown>): void => { n.getStyledTextSegments = (f: string[]) => (f.includes('hyperlink') ? [{ start: 0, end: 4, hyperlink: null, textDecoration: 'NONE', ...over }] : []); };
  const drawn = async () => {
    const p = page('↳ Tag'), set = fakeSet(p, 'tag'), api = host([p]);
    await drawDocPanel(api, set, def, { names });
    return { p, set, api, panel: panelsOn(p)[0] };
  };
  const ADDED: [string, (n: N) => void][] = [
    ['an annotation', (n) => { n.annotations = [{ label: 'Ask Sam' }]; }], ['an export setting', (n) => { n.exportSettings = [{ format: 'PNG' }]; }],
    ['a lock', (n) => { n.locked = true; }], ['a dev status', (n) => { n.devStatus = { type: 'READY_FOR_DEV' }; }], ['a prototype link', (n) => { n.reactions = [{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'BACK' }] }]; }],
  ];
  const TEXT: [string, (n: N) => void][] = [
    ['a web link', (n) => runs(n, { hyperlink: { type: 'URL', value: 'https://example.com' }, textDecoration: 'UNDERLINE' })],
    ['a link to a layer', (n) => runs(n, { hyperlink: { type: 'NODE', value: '404:404' }, textDecoration: 'UNDERLINE' })],
    ['a strikethrough', (n) => runs(n, { textDecoration: 'STRIKETHROUGH' })],
  ];
  for (const [label, add, at] of [...ADDED.flatMap(([l, f]) => [[`${l} on the panel`, f, (n: N) => n], [`${l} on a line`, f, words]] as const), ...TEXT.map(([l, f]) => [`${l} on a line`, f, words] as const)] as [string, (n: N) => void, (n: N) => N][]) {
    const w = await drawn();
    add(at(w.panel));
    const r = await drawDocPanel(w.api, w.set, def, { names }), now = panelsOn(w.p);
    ok(r.drawn && r.replaced === 0 && r.kept.length === 1 && now.length === 2 && now.includes(w.panel) && !w.panel.removed && String(w.panel.name).endsWith(' (edited)'), `#6396 ${label}: the panel is kept as "${w.panel.name}", below a new one (replaced ${r.replaced}, kept ${r.kept.length})`);
  }
  {
    const w = await drawn(), key = JSON.parse(String((w.panel.getSharedPluginData as (a: string, b: string) => string)('prism3', 'docPanelLinks') || '{}')) as Record<string, string>;
    runs(words(w.panel), { hyperlink: { type: 'NODE', value: Object.values(key)[0] ?? 'none' }, textDecoration: 'UNDERLINE' });
    (w.panel.setSharedPluginData as (a: string, b: string, c: string) => void)('prism3', 'docPanelLinks', JSON.stringify(Object.keys(key).length ? key : { badge: 'none' }));
    ok(await panelUnedited(w.api, w.panel), '#6396 Prism3\'s own links: a link the panel\'s record names is no edit');
  }
  {
    // What a block's own component holds shows on every panel, a fresh one included, and so do a specimen's links.
    const w = await drawn();
    const spec = walk(w.panel).find((c) => c.type === 'INSTANCE' && c.name === 'specimen')!;
    const link = [{ trigger: { type: 'ON_HOVER' }, actions: [{ type: 'NODE', destinationId: '1:2' }] }];
    spec.reactions = link;
    spec.getMainComponentAsync = async () => ({ reactions: link, findOne: () => null });
    ok(await panelUnedited(w.api, w.panel), '#6396 inherited: a specimen\'s prototype links are its component\'s, not an edit');
    spec.reactions = [{ ...link[0], trigger: { type: 'ON_CLICK' } }];
    ok(!(await panelUnedited(w.api, w.panel)), '#6396 not inherited: one set on the specimen itself is');
  }
  // THE UNDERLINE AN EXAMPLE'S OWN COMPONENT GIVES IT (the review of #6526). The block's main holds the example it came with, so a
  // swapped one's layers are only in the mains nearer to them. Ids typed as Figma writes them. A strikethrough set on the same
  // layer is a person's. Mutation: the twin looked for in the outermost instance's main alone → each `…/untouched` here, and
  // `#6396 fresh`.
  ok(freshEdited.length === 0, `#6396 fresh: no lead's panel, ${leads.length} of them, reads as edited when nobody has touched it (${freshEdited.join(', ') || 'none'})`);
  type Label = { id: string; on: string };
  const main = (...held: Label[]) => async () => ({ findOne: (p: (n: N) => boolean) => held.map((h) => { const t = mk('TEXT', 'label', [], { id: h.id }); runs(t, { textDecoration: h.on }); return t; }).find(p) ?? null });
  for (const [label, nested, example, inner] of [
    ['a label in the example', false, [{ id: '9:3', on: 'UNDERLINE' }], []],
    ['a label one component deeper', true, [], [{ id: '4:4', on: 'UNDERLINE' }]],
    ['a label one deeper, underlined by the example', true, [{ id: 'I9:5;4:4', on: 'UNDERLINE' }], [{ id: '4:4', on: 'NONE' }]],
  ] as [string, boolean, Label[], Label[]][]) for (const kind of ['panel', 'spec'] as const) {
    const w = await drawn(), spec = walk(w.panel).find((c) => c.type === 'INSTANCE' && c.name === 'specimen')!;
    let block = spec.parent as N; while (block.type !== 'INSTANCE') block = block.parent as N;
    block.id = '70:1'; block.getMainComponentAsync = main({ id: '5:3', on: 'NONE' }) as never;
    spec.id = 'I70:1;5:2'; spec.getMainComponentAsync = main(...example) as never;
    const text = mk('TEXT', 'label', [], { id: nested ? 'I70:1;5:2;9:5;4:4' : 'I70:1;5:2;9:3' });
    runs(text, { textDecoration: 'UNDERLINE' });
    spec.children.splice(0);
    spec.appendChild!(nested ? mk('INSTANCE', 'link', [text], { id: 'I70:1;5:2;9:5', getMainComponentAsync: main(...inner) }) : text);
    if (kind === 'spec') w.panel.setSharedPluginData!('prism3', SPEC_PANEL_PRINT, await panelPrint(w.panel));
    const unedited = (): Promise<boolean> => (kind === 'spec' ? specPanelUnedited(w.panel as never) : panelUnedited(w.api, w.panel));
    const calm = await unedited();
    runs(text, { textDecoration: 'STRIKETHROUGH' });
    ok(calm, `#6396 ${kind}, ${label}/untouched: its component's underline is no edit`);
    ok(!(await unedited()), `#6396 ${kind}, ${label}/struck out: a strikethrough there is`);
  }
  {
    const w = await drawn();
    Object.defineProperty(words(w.panel), 'annotations', { configurable: true, get: () => { throw new Error('in get_annotations: no answer'); } });
    ok(!(await panelUnedited(w.api, w.panel)), '#6396 unreadable: a panel Figma won\'t read whole is not taken for untouched');
  }
}

/* ── a part Figma won't show (#6136) ────────────────────────────────────────────────────────────────────── */
section('#6136 … — a part the anatomy points at that Figma refuses to show is named');
{
  // Tag's check icon is off by default, so the example turns it on. Mutation: `refused` not told → both arms.
  const def = componentDefs.find((d) => d.id === 'tag')!;
  const p = page('↳ Tag'), set = fakeSet(p, 'tag'), api = host([p]);
  const clean = await drawDocPanel(api, set, def, { names });
  ok(clean.drawn && !clean.misses.some((m) => /stayed hidden/.test(m)), `#6136 control: nothing is named where Figma shows each part (${clean.misses.join('; ') || 'no miss'})`);
  refuseShow.on = true;
  const r = await drawDocPanel(api, set, def, { names }), said = panelItems(r).join(' ');
  refuseShow.on = false;
  ok(r.drawn && /part \d+ \(\w+\) stayed hidden, because Figma refused to show it/.test(said), `#6136 refused: the panel is drawn, and the run names the part left hidden (${said || 'nothing said'}; ${refuseShow.n} refused)`);
}

/* ── overlap: real sets, their labels, their panels ────────────────────────────────────────────────────── */
const plansOf = (id: string) => figmaAnatomySet(componentDefs.find((d) => d.id === id)!, { swapTarget: SWAP_TARGET });
/** Several sets built on `p` by ONE component host, as a file holds them, and that host (for an update). `older`: the plans a set
 *  was built from, where they are not today's. */
const buildAll = async (p: N, ids: readonly string[], older: Record<string, AnatomyPlan[]> = {}, holds: readonly string[] = []) => {
  const all = ids.flatMap((id) => [...plansOf(id), ...(older[id] ?? [])]);
  const api = makeShim({
    vars: [...new Set(all.flatMap((pl) => [...planBoundVars(pl.root), ...planPaintVars(pl.root)]))],
    styles: [...new Set(all.flatMap((pl) => planTextStyles(pl.root)))],
    effects: [...new Set(all.flatMap((pl) => planEffectStyles(pl.root)))],
    comps: [SWAP_TARGET, 'focus-ring', 'icon/close', 'icon/check', ...holds],
    page: p as unknown as { children: Node[] },
    liveRoot: true,
    identities: true,
  }) as Record<string, unknown>;
  const sets: N[] = [];
  for (const id of ids) {
    await applyComponentPlan(older[id] ?? plansOf(id), api as never, { targetPage: p as never });
    sets.push(p.children.filter((c) => c.type === 'COMPONENT_SET').slice(-1)[0]);
  }
  return { api, sets };
};
const buildOn = async (p: N, id: string) => {
  const plans = plansOf(id);
  const api = makeShim({
    vars: [...new Set(plans.flatMap((pl) => [...planBoundVars(pl.root), ...planPaintVars(pl.root)]))],
    styles: [...new Set(plans.flatMap((pl) => planTextStyles(pl.root)))],
    effects: [...new Set(plans.flatMap((pl) => planEffectStyles(pl.root)))],
    comps: [SWAP_TARGET, 'focus-ring', 'icon/close', 'icon/check'],
    page: p as unknown as { children: Node[] },
    liveRoot: true,
    identities: true,
  }) as Record<string, unknown>;
  await applyComponentPlan(plans, api as never, { targetPage: p as never });
  const set = p.children.filter((c) => c.type === 'COMPONENT_SET').slice(-1)[0];
  // Each shim numbers its nodes from 1, and two of them share this page: the ids are made unique per set, as a file's are.
  for (const c of walk(set)) Object.defineProperty(c, 'id', { value: `${id}/${String(c.id)}`, configurable: true, writable: true });
  return { plans, set };
};
/* ── #5898: a draw Figma refuses at any one write ───────────────────────────────────────────────────────────────── */
section('#5898 … — refused at any one write, the set keeps the panel it had, and nothing half-drawn is left');
{
  // The review of #5926 refused a redraw's writes one at a time: in every draw that stopped, the earlier panel was already
  // gone, and a half-drawn panel or loose layers stayed. Here Badge's redraw is counted write by write, then refused at one
  // write after another, and the page is read after each. The suite takes each kind of write once, the last forty and one in
  // twenty between for a plain redraw, and the last forty and one in fifty for the rest. `PRISM3_SWEEP=<part of a sweep's
  // name>` refuses every write of it (about a minute each). The page and the layers the host made are what is read, never
  // the draw's own list.
  // Mutations (`doc-panel.ts`): the earlier panels removed before the draw, `wholeDraw` taking nothing back, or a template
  // block or a text not listed → every `#5898 sweep`; the first earlier panel's removal caught with the later steps →
  // `#5898 sweep (an unedited panel)`; every earlier panel removed before those steps → `#5898 sweep (two …)`; those steps
  // not caught, or the plan written before them → `#5898 sweep (edited …)`; the old panel removed without `removeOwn`,
  // or `surelyOwn` answering true → `#5898 sweep (a designer's copy …)`; the template's own frames left on the list → `#5898 template`.
  const d = componentDefs.find((x) => x.id === 'badge')!;
  const born: N[] = [];
  type World = { p: N; set: N; api: PanelApi & FurnitureApi; earlier: N[] };
  /** Draw with write number `at` refused (0: none): each write asked for, what the draw returned, and whether it threw. */
  const draw = async (w: World, at: number) => {
    const did: string[] = [];
    let r: Awaited<ReturnType<typeof drawDocPanel>> | undefined;
    born.length = 0;
    onWrite = (what) => { did.push(what); if (did.length === at) throw new Error(`in ${what}: refused`); };
    try { r = await drawDocPanel(w.api, w.set, d, { names }); } catch { /* read off the page */ } finally { onWrite = () => {}; }
    return { did, r };
  };
  const plan = planDocPanel(d, { modes: ['light', 'dark'], names });
  // A designer's copy carries the panel's tag (#5897); it is never counted as one of Prism3's here.
  const live = (p: N) => panelsOn(p).filter((n) => tagOf(n).state === 'live' && n.name !== 'Copy');
  const open = async (more?: (w: World) => Promise<void>): Promise<World> => {
    onWrite = () => {};
    const p = page('\u21b3 #5898'), set = fakeSet(p, 'badge'), base = host([p]) as unknown as Record<'createFrame' | 'createText', () => N>;
    const make = (k: 'createFrame' | 'createText') => () => asHost(k, () => { const n = base[k](); born.push(n); return n; });
    const w: World = { p, set, api: { ...base, createFrame: make('createFrame'), createText: make('createText') } as unknown as World['api'], earlier: [] };
    // A block from the template is one the draw makes too.
    for (const m of (w.api.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as unknown as N[]).find((n) => n.name === '_Doc-block')!.children) { const raw = m.createInstance as () => N; m.createInstance = () => { const i = raw(); born.push(i); return i; }; }
    await draw(w, 0);
    await more?.(w);
    w.earlier = live(p);
    return w;
  };
  /** What the page holds that a stopped draw must not touch: each layer on it, and each panel's place, name, words and tags. */
  const held = (p: N): string => JSON.stringify(p.children.map((n) => [n.id, n.name, n.x, n.y, n.removed, n.name === 'Copy' ? '' : n.getSharedPluginData!('prism3', 'docPanel'), n.getSharedPluginData!('prism3', 'docPanelPrint'), texts(n)]));
  const top = (n: N): N | null => { let q = n; for (;;) { if (q.removed) return null; const up = q.parent as N | undefined; if (!up || up.type === 'PAGE') return up ? q : n; q = up; } };
  /** Refuse `w`'s redraw at each point, a fresh page after each draw that lands; every point where the page is wrong, named. */
  const sweep = async (label: string, more: ((w: World) => Promise<void>) | undefined, edited: number, blocked = false): Promise<void> => {
    const all = !!process.env.PRISM3_SWEEP && label.includes(process.env.PRISM3_SWEEP);
    let w = await open(more);
    const { did } = await draw(w, 0);
    const kinds = new Set<string>(), points = did.flatMap((what, i) => { const k = what.replace(/\d+/g, 'n'), first = !kinds.has(k); kinds.add(k); return all || i >= did.length - 40 || (more ? i % 50 === 0 : first || i % 20 === 0) ? [i + 1] : []; });
    w = await open(more);
    const wrong: string[] = [];
    let stopped = 0, landed = 0, said = 0;
    for (const at of points) {
      const before = held(w.p), was = w.earlier;
      const copy = w.p.children.find((n) => n.name === 'Copy');
      const { did: ran, r } = await draw(w, at);
      const bad = (what: string): void => { wrong.push(`write ${at}, ${ran[at - 1]}: ${what}`); };
      const now = live(w.p).filter((n) => !was.includes(n));
      const loose = born.filter((n) => { const t = top(n); return t && !now.includes(t); });
      if (loose.length) bad(`${loose.length} layers left, ${loose[0].name} first`);
      if (!r || blocked) {
        stopped++;
        if (held(w.p) !== before) bad(`the page changed (${panelsOn(w.p).map((n) => n.name).join(' | ')})`);
        continue;
      }
      landed++;
      const said0 = r.skipped.some((l) => l.includes('The new usage sheet for badge is drawn, but Figma refused the last step. Run Update file again'));
      if (said0) said++;
      if (!r.drawn || now.length !== 1 || !(await panelUnedited(w.api, now[0]))) bad(`${now.length} new panels, drawn ${r.drawn}`);
      if (!edited && was.length === 1 && !was[0].removed) bad('the old panel is still under the new one');
      if (was.some((n) => !n.removed && tagOf(n).state === 'live') && !said0) bad('an earlier panel is still live, and the run does not say so');
      if (docPanelDue(w.api, w.set, plan) !== (said0 ? 1 : 0)) bad(`the next check reads the panel ${said0 ? 'up to date' : 'due'}`);
      // Named before the panel it copies went, so it is never the only live panel beside the set and taken for Prism3's.
      if (copy && was.some((n) => n.removed) && (tagOf(copy) as { id?: string }).id === undefined) bad("the designer's copy was not named");
      // The next update, with nothing refused: one panel, each of the designer's there, and none on another.
      await draw(w, 0);
      if (copy && (copy.removed || !w.p.children.includes(copy) || !texts(copy).includes('Copy.'))) bad("the designer's copy is gone");
      const end = panelsOn(w.p), mine = end.filter((n) => texts(n).includes('Mine.'));
      if (live(w.p).length !== 1 || mine.length !== edited || end.some((n, i) => end.slice(i + 1).some((m) => overlap(n, m)))) bad(`the next update leaves ${live(w.p).length} live and ${mine.length} of ${edited} edited, ${end.map((n) => JSON.stringify(boxOf(n))).join(' ')}`);
      w = await open(more);
    }
    ok(!wrong.length && stopped > 20 && (blocked || landed > 0) && (blocked ? said === 0 : said > 0),
      `#5898 sweep (${label}): of ${did.length} writes, ${points.length} refused one at a time: ${stopped} stopped the draw and left the page as it was, ${landed} left one new panel, ${said} of them saying to run it again`, wrong.slice(0, 5).join('; ') || `stopped ${stopped}, landed ${landed}, said ${said}`);
  };
  const edit = (n: N): void => { walk(n).find((c) => c.type === 'TEXT' && c.name === 'text' && String(c.characters).length > 20)!.characters = 'Mine.'; };
  await sweep('an unedited panel', undefined, 0);
  await sweep('edited, beside one set aside before and a spec panel', async (w) => {
    edit(live(w.p)[0]); await draw(w, 0); edit(live(w.p)[0]);
    const spec = mk('FRAME', 'Badge specs', [], { x: Number(live(w.p)[0].x) + 40, y: 0, _w: 200, _h: 100 });
    spec.setSharedPluginData!('prism3', 'specPanel', JSON.stringify({ v: 1, def: 'badge', set: w.set.id, state: 'live' }));
    w.p.appendChild!(spec);
  }, 2);
  await sweep('two earlier panels', async (w) => {
    const one = live(w.p)[0], tag = one.getSharedPluginData!('prism3', 'docPanel'), x = one.x;
    one.setSharedPluginData!('prism3', 'docPanel', ''); one.x = 9000;
    await draw(w, 0);
    one.setSharedPluginData!('prism3', 'docPanel', tag); one.x = x;
  }, 0);
  // Both tagged before a tag carried its frame's id, so only where each sits tells them apart (`surelyOwn`).
  await sweep("a designer's copy beside it, tagged before the id", async (w) => {
    const own = live(w.p)[0], { id: _id, ...tag } = JSON.parse(own.getSharedPluginData!('prism3', 'docPanel')) as Record<string, unknown>;
    const copy = mk('FRAME', 'Copy', [mk('TEXT', 'text', [], { characters: 'Copy.' })], { x: 9000, y: 0, _w: 200, _h: 100 });
    for (const n of [own, copy]) n.setSharedPluginData!('prism3', 'docPanel', JSON.stringify(tag));
    w.p.appendChild!(copy);
  }, 0);
  await sweep('a note in the way', async (w) => { const at = live(w.p)[0]; w.p.appendChild!(mk('FRAME', 'Review note', [], { x: at.x, y: at.y, _w: 200, _h: 80 })); }, 0, true);
  {
    // A template built before #5250 has no label cell: the draw adds one, and a refusal later must not take it back.
    const w = await open();
    const rows = (w.api.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as unknown as N[]).find((n) => n.name === '_Doc-block')!.children.flatMap((m) => m.children.filter((c) => c.name === 'row'));
    for (const row of rows) { const cell = row.children.find((c) => c.name === 'label-cell')!; row.insertChild!(0, cell.children[0]); cell.remove!(); }
    const { did } = await draw(await open(), 0);
    const r = await draw(w, did.length - 60);
    const kept = rows.filter((row) => row.children[0].name === 'label-cell' && !row.children[0].removed && row.children[0].children[0]?.name === 'label').length;
    ok(!r.r && rows.length > 0 && kept === rows.length, `#5898 template: a refused draw leaves the shared template's ${rows.length} repaired labels in their cells (${kept})`);
  }
  onWrite = undefined;
}

/** Labels as the furniture tests measure them: a Top label 37 high, a Left label 16 high, 7px a character. */
const label = (): N => { const t = mk('TEXT', 'text'); t.fontName = { family: 'Inter', style: 'Medium' }; const l = mk('INSTANCE', '_Label', [t], { _w: 60, _h: 37 }); l.layoutSizingHorizontal = 'HUG'; return l; };
const labelHost = (base: PanelApi & FurnitureApi): FurnitureApi => ({
  ...base,
  root: { findAllWithCriteria: (c: { types: string[] }) => [...base.root.findAllWithCriteria(c as never), mk('COMPONENT_SET', '_Label', [mk('COMPONENT', 'Text=Top, surface=default', [], { createInstance: label }), mk('COMPONENT', 'Text=Left, surface=default', [], { createInstance: label })])].filter((n) => c.types.includes(String((n as N).type))) },
} as FurnitureApi);
section('overlap/… — a panel lies on nothing');
{
  const p = page('↳ Badge and Tag');
  const api = host([p]);
  for (const id of ['badge', 'tag']) {
    const { plans, set } = await buildOn(p, id);
    // Placed as a build places a set: past everything already on the page.
    const others = p.children.filter((c) => c !== set);
    if (others.length) { set.x = Math.max(...others.map((c) => Number(c.x) + Number(c.width))) + 400; set.y = 0; }
    const f = await drawFurniture(labelHost(api), set as unknown as XNode, furnitureLayout(plans), id);
    const r = await drawDocPanel(api, set, componentDefs.find((d) => d.id === id)!, { names });
    withPanel(f, r);
    ok(r.drawn && f.panel === r, `overlap/${id} drawn beside its set (${r.sections.length} sections)`, r.skipped.join('; '));
    // Every listed number is drawn once, over the panel and outside its layout (#2916), on a set the shim built.
    const panel = panelsOn(p).slice(-1)[0];
    const got = panel.children.filter((c) => c.layoutPositioning === 'ABSOLUTE').map((m) => texts(m)[0]).sort((a, b) => Number(a) - Number(b));
    const want = listedNumbers(panel);
    ok(want.length > 0 && got.join() === want.join() && !r.misses.length, `anatomy/markers ${id}: markers ${got.join(', ')}, one per listed part`, `want ${want.join(', ')}; ${r.misses.join('; ')}`);
  }
  const panels = panelsOn(p);
  const clashes = panels.flatMap((pa) => p.children.filter((c) => c !== pa && overlap(pa, c)).map((c) => `${pa.name} on ${c.name}`));
  ok(panels.length === 2 && clashes.length === 0, `overlap/none: ${panels.length} panels, ${p.children.length} nodes on the page, no overlap`, clashes.join('; '));

  const q = page('↳ Blocked');
  const set = fakeSet(q, 'tag', 0, 0, 600, 400);
  q.appendChild!(mk('FRAME', 'Notes', [], { x: 700, y: 100, _w: 300, _h: 300 }));
  const r = await drawDocPanel(host([q]), set, componentDefs.find((d) => d.id === 'tag')!, { names });
  ok(!r.drawn && panelsOn(q).length === 0 && panelItems(r).join(' ') === 'No usage sheet for tag: "Notes" sits right of the set, where the sheet goes. Move it, then build again or run Update file',
    `overlap/blocked: no panel drawn, and the run says to move the layer, not to Update, which never moves it: "${panelItems(r).join(' ')}"`);
  // A backdrop reaching into the panel's spot (#2902): the set's own, tagged as Prism3 draws it, never blocks; one a
  // designer placed, untagged, blocks as Notes does (Q172.5), and so does another set's.
  const bg = (on: N, s: N, tag: string | null): N => {
    const b = mk('RECTANGLE', 'inverse-bg', [], { x: -12, y: -12, _w: 700, _h: 424 });
    if (tag) b.setSharedPluginData!('prism3', 'furniture', JSON.stringify({ v: 1, def: tag, set: String(s.id), kind: 'backdrop' }));
    on.insertChild!(0, b);
    return b;
  };
  const tagDef = componentDefs.find((d) => d.id === 'tag')!;
  const own = page('↳ Own backdrop');
  const ownSet = fakeSet(own, 'tag', 0, 0, 600, 400);
  bg(own, ownSet, 'tag');
  const ro = await drawDocPanel(host([own]), ownSet, tagDef, { names });
  ok(ro.drawn && panelsOn(own).length === 1, `overlap/own backdrop: the set's own tagged backdrop reaches into the spot and the panel is still drawn`, ro.skipped.join('; '));
  const hand = page('↳ Hand backdrop');
  const handSet = fakeSet(hand, 'tag', 0, 0, 600, 400);
  bg(hand, handSet, null);
  const rh = await drawDocPanel(host([hand]), handSet, tagDef, { names });
  ok(!rh.drawn && panelItems(rh).join(' ') === 'No usage sheet for tag: "inverse-bg" sits right of the set, where the sheet goes. Move it, then build again or run Update file',
    `overlap/hand backdrop: an untagged inverse-bg still blocks (Q172.5): "${panelItems(rh).join(' ')}"`);
  const other = page('↳ Other backdrop');
  const otherSet = fakeSet(other, 'tag', 0, 0, 600, 400);
  bg(other, fakeSet(other, 'badge', 0, 9000, 600, 400), 'badge');
  const rx = await drawDocPanel(host([other]), otherSet, tagDef, { names });
  ok(!rx.drawn && panelItems(rx).join(' ').includes('"inverse-bg" sits right'), `overlap/other backdrop: another set's tagged backdrop still blocks`, rx.skipped.join('; '));
  const ownPlan = planDocPanel(tagDef, { modes: ['light', 'dark'], names });
  ok(docPanelDue(host([hand]), handSet, ownPlan) === 0 && docPanelDue(host([own]), ownSet, ownPlan) === 0, 'due/backdrop: the dry run agrees with both draws');

  // The dry run's view of it: not due while Notes is there, so Update does not list it on every run; due once it moves.
  const plan = planDocPanel(componentDefs.find((d) => d.id === 'tag')!, { modes: ['light', 'dark'], names });
  ok(docPanelDue(host([q]), set, plan) === 0, 'due/blocked: a panel the draw found blocked is not due while the layer is still there');
  q.children.find((c) => c.name === 'Notes')!.x = 2000;
  ok(docPanelDue(host([q]), set, plan) === 1, 'due/unblocked: due again once the layer has moved');
  const r2 = await drawDocPanel(host([q]), set, componentDefs.find((d) => d.id === 'tag')!, { names });
  ok(r2.drawn && docPanelDue(host([q]), set, plan) === 0 && !String(q.getSharedPluginData!('prism3', 'docPanelBlocked')), 'due/drawn: drawn then, and the record is gone');
}

/* ── due: the dry run's check ──────────────────────────────────────────────────────────────────────────── */
section('due/… — the dry run reads the panel as the draw would draw it');
{
  const def = componentDefs.find((d) => d.id === 'divider')!;
  const p = page('↳ Divider');
  const set = fakeSet(p, 'divider');
  const api = host([p]);
  const plan = planDocPanel(def, { modes: ['light', 'dark'], names });
  ok(docPanelDue(api, set, plan) === 1, 'due/missing: a set with no panel is due');
  await drawDocPanel(api, set, def, { names });
  ok(docPanelDue(api, set, plan) === 0, 'due/current: not due once drawn');
  const changed = planDocPanel({ ...def, summary: `${def.summary} Revised.` }, { modes: ['light', 'dark'], names });
  ok(docPanelDue(api, set, changed) === 1, 'due/plan: due when the def\'s docs move');
  set.x = Number(set.x) + 50;
  ok(docPanelDue(api, set, plan) === 1, 'due/moved: due when the set moves');
  ok(docPanelDue(host([p], { template: false }), set, plan) === 0, 'due/no template: never due without _Doc-block');
}

/* ── last changed: the "Last changed in" block (#2889) ──────────────────────────────────────────────────── */
// #2889 and #2858 (piece 2) ride in each assertion's label, not in this heading (#4241): `section()` only prints, so a
// tag here kept both arms registered with every assertion under it deleted.
section('last changed/… — "Last changed in <version> · <date>" under the header, above Overview (Q479.3 A)');
{
  // The notes as the approved wireframe read them: every release up to 0.237.0, so a later fold does not move these arms.
  const num = (v: string) => v.split('.').map(Number);
  const upTo = (v: string) => ({ releases: RELEASES.releases.filter((r) => { const a = num(r.version), b = num(v); return (a[0] - b[0] || a[1] - b[1] || a[2] - b[2]) <= 0; }) });
  const base = { engine: '0.237.0', ix: upTo('0.237.0') };
  // A FOLD, typed here: one release after 0.237.0 whose only Figma item names Divider.
  const fold = { engine: '0.237.1', ix: { releases: [{ version: '0.237.1', from: '0.237.0', date: '2026-12-01', counts: { breaking: 0, new: 0, fix: 1 },
    items: [{ class: 'fix', area: 'figma', kind: 'set-rebuilt', component: 'divider', text: '`divider` builds differently.' }] }, ...base.ix.releases] } };
  const blockOf = (panel: N): N | undefined => panel.children.find((c) => c.name === 'last-changed');
  const drawWith = async (id: string, releases: { engine: string; ix: unknown }, p = page(`↳ Last changed ${id}`), set = fakeSet(p, id)) => {
    const api = host([p]);
    await drawDocPanel(api, set, componentDefs.find((d) => d.id === id)!, { names, releases: releases as never });
    return { p, set, api, panel: panelsOn(p).filter((n) => tagOf(n).state === 'live').slice(-1)[0] };
  };
  // The wireframe's two blocks, typed from it (#2858, 2026-10-20), and its "Unchanged since" for a set no release names.
  for (const [id, want] of [
    ['button', ['Last changed in 0.236.0 · 2026-10-10', 'Builds differently.']],
    ['text-field', ['Last changed in 0.236.0 · 2026-10-10', 'state has a new value, focus-visible-filled.']],
    ['link', ['Unchanged since 0.234.0']],
  ] as const) {
    const { panel } = await drawWith(id, base);
    const lc = panel && blockOf(panel);
    ok(!!lc && JSON.stringify(texts(lc)) === JSON.stringify(want), `#2858 last changed/${id}: the block reads the wireframe's release`, JSON.stringify(lc ? texts(lc) : null));
    // Under the header, above Overview: the header first, the block next, and Overview the first section after it.
    const kids = panel?.children ?? [];
    const at = lc ? kids.indexOf(lc) : -1;
    const next = kids.slice(at + 1).map((c) => c.getSharedPluginData!('prism3', 'docSection')).find(Boolean);
    ok(at === 1 && kids[0].name === 'header' && next === 'overview', `#2889 last changed/${id} placed: under the header, above Overview`, `at ${at}, next section ${next}`);
    // The items as a bulleted list, as the wireframe draws them.
    const items = lc?.children[1] && walk(lc.children[1]).find((c) => c.type === 'TEXT');
    if (want.length > 1) ok(!!items && JSON.stringify(items._lists) === `[{"s":0,"e":${String(items.characters).length},"o":{"type":"UNORDERED"}}]`, `#2858 last changed/${id} bullets: the items bulleted, as the wireframe draws them`);
  }
  // A FOLD THAT LEAVES A PANEL'S BLOCK ALONE LEAVES THE PANEL CURRENT (owner decision A on #2889); one that moves it makes
  // the panel due. Read twice: the dry run's own check (`docPanelDue`) and the as-built ledger's (`dueOf`).
  const tagDef = componentDefs.find((d) => d.id === 'tag')!, dividerDef = componentDefs.find((d) => d.id === 'divider')!;
  const t = await drawWith('tag', base), dv = await drawWith('divider', base);
  ok(docPanelDue(t.api, t.set, planDocPanel(tagDef, { modes: ['light', 'dark'], names, releases: fold as never })) === 0,
    '#2889 fold/unmoved panel not due: the fold names no Tag item, so Tag\'s panel stays current');
  ok(docPanelDue(dv.api, dv.set, planDocPanel(dividerDef, { modes: ['light', 'dark'], names, releases: fold as never })) === 1,
    '#2889 fold/moved panel due: the fold names Divider, so Divider\'s panel is due');
  const entry = (id: string, r: unknown): LedgerEntry => ({ def: `d:${id}`, rev: EXECUTOR_REVISION, engine: ENGINE_VERSION, panel: PANEL_FORMAT, changed: lastChangedKey(id, r as never) });
  const ledger = { tag: entry('tag', base), divider: entry('divider', base) };
  const read = dueOf(ledger, ['tag', 'divider'], (id) => entry(id, fold));
  ok(read.tag.state === 'current' && read.divider.state === 'due' && (read.divider as { reason?: string }).reason === 'panel',
    `#2889 fold/ledger: Tag current, Divider due for its panel (${JSON.stringify(read)})`);
  ok(dueOf(ledger, ['tag', 'divider'], (id) => entry(id, base)).divider.state === 'current', '#2889 fold/ledger unchanged: no fold, nothing due');
  // A write with the panels off keeps the block's record, as it keeps the panel format (#3205).
  const root = (() => { const d: Record<string, string> = {}; return { getPluginData: (k: string) => d[k] ?? '', setPluginData: (k: string, v: string) => { d[k] = v; } }; })();
  recordSets(root, ledger);
  recordSets(root, { divider: { def: 'd:divider', rev: EXECUTOR_REVISION, engine: ENGINE_VERSION } });
  ok(readLedger(root).divider?.changed === ledger.divider.changed, '#2889 fold/record keeps: a write with the panels off keeps the block\'s record');
  // #5250: and the first lines the panel was checked with (`line`, typed here), so a write with the panels off does not
  // make every lead set due for its panel on the next check.
  const lined = (() => { const d: Record<string, string> = {}; return { getPluginData: (k: string) => d[k] ?? '', setPluginData: (k: string, v: string) => { d[k] = v; } }; })();
  recordSets(lined, { divider: { ...ledger.divider, line: '13.8/21' } });
  recordSets(lined, { divider: { def: 'd:divider', rev: EXECUTOR_REVISION, engine: ENGINE_VERSION } });
  ok(readLedger(lined).divider?.line === '13.8/21', `#5250 first line/record keeps: a write with the panels off keeps the first lines' record (${String(readLedger(lined).divider?.line)})`);
  // The print covers the block: its line rewritten by hand keeps the panel aside on the next draw.
  const line = t.panel && blockOf(t.panel) && walk(blockOf(t.panel)!).find((c) => c.type === 'TEXT');
  if (line) line.characters = 'Last changed when we said so';
  await drawDocPanel(t.api, t.set, tagDef, { names, releases: base as never });
  const kept = panelsOn(t.p).find((n) => tagOf(n).state === 'kept');
  ok(kept === t.panel && texts(kept).includes('Last changed when we said so') && panelsOn(t.p).length === 2, '#2889 last changed/hand edit: an edited block keeps its panel aside');
}

/* ── room: the update spaces sets past the panel ───────────────────────────────────────────────────────── */
section('room/… — the update makes room for the panel, and a panel follows its set');
{
  const p = page('↳ Room');
  const a = await buildOn(p, 'badge');
  const b = await buildOn(p, 'divider');
  a.set.x = 0; a.set.y = 0;
  b.set.x = Number(a.set.width) + 400; b.set.y = 0;
  const found = [{ name: 'badge', set: a.set, blocked: false }, { name: 'divider', set: b.set, blocked: false }] as never;
  // The reach (#846, #2830 Q2830.1 B): 40 to the usage panel, its 560, 40 to the spec column, its 880.
  const withRoom = pageSetMoves(found, undefined, 40 + 560 + 40 + 880).get('divider');
  ok(withRoom?.to.x === Number(a.set.width) + 40 + 560 + 40 + 880 + 160, `room/with template: Divider moves to ${withRoom?.to.x}, 160 past Badge's spec column`, `want ${Number(a.set.width) + 1680}`);
  ok(pageSetMoves(found, undefined, 0).get('divider')?.to.x === Number(a.set.width) + 160,
    'room/without template: the old spacing closes to 160 from the frame, with no panel to clear');
  // #2927: a set that leads no family carries no panel, so the next set is spaced from its frame.
  const notLead = [{ name: 'badge', set: a.set, blocked: false, lead: false }, { name: 'divider', set: b.set, blocked: false }] as never;
  ok(pageSetMoves(notLead, undefined, 40 + 560 + 40 + 880).get('divider')?.to.x === Number(a.set.width) + 160,
    'room/not a lead: no room is made past a set that carries no panel');
}

// #2970 Q1 A: a set whose panel widens reaches as far as its panel.
{
  // UPDATE SPACES BY THE SAME WIDTH: Banner then Divider, built by the executor, 400 apart as before the panels. The dry
  // run moves Divider 160 past the spec column beside Banner's panel; moved there, the panel is drawn at exactly the
  // width the move allowed, and the next dry run moves nothing. Build seats a new Banner set by that width too.
  const p = page('↳ w room');
  const { sets: [a, b] } = await buildAll(p, ['banner', 'divider']);
  a.x = 0; a.y = 0; b.x = Number(a.width) + 400; b.y = 0;
  const found = [{ name: 'banner', set: a, blocked: false }, { name: 'divider', set: b, blocked: false }] as never;
  const move = pageSetMoves(found, undefined, docPanelReaches(host([p]))).get('divider');
  if (move) b.x = move.to.x;
  const r = await drawDocPanel(host([p]), a, componentDefs.find((x) => x.id === 'banner')!, { names });
  const panel = panelsOn(p)[0];
  const want = Number(a.width) + 40 + Number(panel?.width) + 40 + 880 + 160;
  ok(r.drawn && Number(panel.width) > 560 && move?.to.x === want, `width/room: Divider moves to ${move?.to.x}, 160 past the spec column beside Banner's ${panel?.width} panel, drawn there`, `want ${want}; ${r.skipped.join('; ')}`);
  ok(!pageSetMoves(found, undefined, docPanelReaches(host([p]))).get('divider'), 'width/room settled: drawn, the next dry run moves nothing');
  ok(docPanelReach(host([p]), a) === 40 + Number(panel.width) + 40 + 880, `width/seat: Build seats a new Banner set by its panel's ${panel.width} (reach ${docPanelReach(host([p]), a)})`);
}

/** Two sets on one page, Badge then Divider at the #2502 spacing (400 frame to frame), as a file built before the
 *  panels; Divider's panel drawn, Badge's blocked by Divider. And an update host over it, with `_Doc-block`. */
const roomPage = async (name: string, also?: (p: N, a: N) => void) => {
  const p = page(name);
  const { api, sets: [a, b] } = await buildAll(p, ['badge', 'divider']);
  a.x = 0; a.y = 0;
  b.x = Number(a.width) + 400; b.y = 0;
  also?.(p, a);
  const panels = host([p]);
  const uh = { ...api, root: { ...(api.root as object), findAllWithCriteria: (c: never) => labelHost(panels).root.findAllWithCriteria(c) } } as unknown as UpdateHost & PanelApi & FurnitureApi;
  // Drawn through the update host, so the blocked draw's record carries the plan the dry run reads.
  const rb = await drawDocPanel(uh, b, componentDefs.find((d) => d.id === 'divider')!, { names });
  const ra = await drawDocPanel(uh, a, componentDefs.find((d) => d.id === 'badge')!, { names });
  const doc = (id: string) => ({ def: componentDefs.find((d) => d.id === id)!, names });
  const targets: UpdateTarget[] = ['badge', 'divider'].map((id) => ({ def: id, plans: plansOf(id), doc: doc(id) }));
  const livePanel = (set: N) => panelsOn(p).find((n) => tagOf(n).state === 'live' && tagOf(n).set === set.id);
  return { p, a, b, ra, rb, uh, targets, livePanel };
};
{
  const { p, a, b, ra, rb, uh, targets, livePanel } = await roomPage('↳ Room apply');
  ok(rb.drawn && !ra.drawn && panelItems(ra).join(' ') === 'No usage sheet for badge: "divider" sits right of the set, where the sheet goes. Run Update file to make room, then the sheet is drawn',
    `overlap/blocked by a set: a Prism3 set later in the row is the one case the run sends to Update ("${panelItems(ra).join(' ')}")`);
  const pre = await previewUpdate(uh, targets);
  const pa = pre.sets.find((x) => x.set === 'badge'), pb = pre.sets.find((x) => x.set === 'divider');
  ok(!!JSON.parse(String(p.getSharedPluginData!('prism3', 'docPanelBlocked')) || '{}')[String(a.id)] && pb?.setMove?.to.x === Number(a.width) + 1680 && pa?.furniture?.panels === 1,
    `due/update makes room: the dry run moves Divider to ${pb?.setMove?.to.x} and lists Badge's blocked panel as due, since the move clears it (${JSON.stringify(pa?.furniture)})`);
  // ONE UPDATE, as `main.ts` runs it: each set's furniture redrawn with its panel (`furnishUpdate` with the panel hook).
  const furnish = async (def: string) => furnishUpdate(uh, { outcomes: [{ def }] }, targets, (set, id) => drawDocPanel(uh, set as unknown as PNode, componentDefs.find((d) => d.id === id)!, { names }));
  await applyUpdate(uh as never, uh as never, targets, previewHashOf(pre), { furnish });
  const pa2 = livePanel(a), pb2 = livePanel(b);
  const visibleLeft = Math.min(Number(b.x), ...p.children.filter((c) => { try { return JSON.parse(c.getSharedPluginData!('prism3', 'furniture') || 'null')?.set === b.id; } catch { return false; } }).map((c) => Number(c.x)));
  const clashes = panelsOn(p).flatMap((pa) => p.children.filter((c) => c !== pa && overlap(pa, c)).map((c) => `${pa.name} on ${c.name}`));
  // The spec column is reserved past the usage panel whether or not specs are drawn (Q2830.1 B).
  const specEdge = pa2 ? Number(pa2.x) + Number(pa2.width) + 40 + 880 : NaN;
  ok(!!pa2 && !!pb2 && Number(pa2.x) === Number(a.x) + Number(a.width) + 40 && Math.round(visibleLeft - specEdge) === 160 && !clashes.length,
    `room/apply: ONE Update draws Badge's panel and spaces Divider 160 past its spec column (${Math.round(visibleLeft - specEdge)}), no panel on anything (${clashes.join('; ')})`);
  // Q2830.3 A: specs are drawn on request only, so the Update's apply, panels redrawn and all, tags no spec panel.
  const specTagged = p.children.flatMap(walk).filter((n) => readSpecTag(n)).map((n) => String(n.name));
  ok(p.children.flatMap(walk).length > 100 && !specTagged.length, `specs/never on update: the Update's apply draws no spec panel (${specTagged.join(', ') || 'none tagged'})`);
  const next = await previewUpdate(uh, targets);
  ok(next.sets.every((x) => !x.setMove && !x.furniture), `room/settled: the next dry run lists no move and no panel (${JSON.stringify(next.sets.map((x) => [x.set, x.setMove ?? null, x.furniture ?? null]))})`);
}
{
  // No furniture redraw: the panel must move with its set, since nothing redraws it.
  const { a, b, uh, targets, livePanel } = await roomPage('↳ Room follow');
  await applyUpdate(uh as never, uh as never, targets, previewHashOf(await previewUpdate(uh, targets)));
  const pb2 = livePanel(b);
  ok(Number(b.x) === Number(a.width) + 1680 && !!pb2 && Number(pb2.x) === Number(b.x) + Number(b.width) + 40 && Number(pb2.y) === Number(b.y),
    `room/panel follows: Divider moves to ${Number(b.x)}, ${Number(a.width) + 1680} wanted, and its panel with it, to ${pb2?.x}`);
}

{
  // Two blockers: Divider, which the update moves, and a plain frame it does not. The draw would still be refused, so
  // the panel is not due (OWN2: `every` → `some` in `previewUpdate`'s post-move check lists it).
  const { rb, ra, uh, targets } = await roomPage('↳ Room mixed', (p, a) => p.appendChild!(mk('FRAME', 'Notes', [], { x: Number(a.width) + 100, y: 0, _w: 100, _h: 40 })));
  const pre = await previewUpdate(uh, targets);
  const pa = pre.sets.find((x) => x.set === 'badge'), pb = pre.sets.find((x) => x.set === 'divider');
  ok(rb.drawn && !ra.drawn && !!pb?.setMove && !pa?.furniture?.panels,
    `due/update leaves a blocker: Divider moves to ${pb?.setMove?.to.x}, but "Notes" stays in the way, so Badge's panel is not due (${JSON.stringify(pa?.furniture)})`);
}

// #6414 (owner decision A, 2026-12-24): the panel sends only a family's lead, so the set beside it is one the run was not asked
// about. It moves along to make room, and nothing else about it changes. MUTATION: `pageRiders` returning none → every arm.
{
  const { a, b, ra, uh, targets, livePanel } = await roomPage('↳ Room rides');
  const lead = [targets[0]], to = Number(a.width) + 1680;
  // Everything about Divider but its place: each layer's own fields and data, read before and after.
  const all = (n: N): string => JSON.stringify(walk(n).map((k) => [k.id, k.type, k.name, k.width, k.height, k === b ? null : [k.x, k.y], k.fills, k.boundVariables, k.characters, k.description, k.getSharedPluginData?.('prism3', 'memberStamp')]));
  const was = all(b), y = Number(b.y);
  const pre = await previewUpdate(uh, lead);
  ok(!ra.drawn && pre.sets.length === 1 && pre.rides?.length === 1 && pre.rides[0].set === 'divider' && pre.rides[0].to.x === to && pre.sets[0].furniture?.panels === 1,
    `#6414 rides/dry run: asked for Badge alone, the check lists Divider's move to ${to} and Badge's panel as due (${JSON.stringify([pre.rides ?? null, pre.sets[0].furniture ?? null])})`);
  ok(previewVerdict(pre).lines.includes('divider: the set moves to its place on the page.'), '#6414 rides/dry run said: the check names the set that moves');
  const furnish = async (def: string) => furnishUpdate(uh, { outcomes: [{ def }] }, lead, (set, id) => drawDocPanel(uh, set as unknown as PNode, componentDefs.find((d) => d.id === id)!, { names }));
  const res = await applyUpdate(uh as never, uh as never, lead, previewHashOf(pre), { furnish });
  const pa = livePanel(a), pb = livePanel(b);
  ok(!!pa && Number(b.x) === to && Number(b.y) === y && !!pb && Number(pb.x) === to + Number(b.width) + 40,
    `#6414 rides/apply: one run draws Badge's panel and moves Divider to ${Number(b.x)}, its own panel with it (${pb?.x})`);
  ok(all(b) === was && res.outcomes.every((o) => o.set !== 'divider'), '#6414 rides/place only: nothing about Divider changed but where it sits');
  ok(applyVerdict(res).lines.includes('divider: the set moved to its place on the page.') && !!res.version, `#6414 rides/said: the result names the set that moved, and a version was saved first (${JSON.stringify(res.rode ?? null)})`);
  const next = await previewUpdate(uh, lead);
  ok(!next.rides && next.sets.every((x) => !x.setMove && !x.furniture), '#6414 rides/settled: the next check lists no move and no panel');
}
{
  // A run that draws no panel still moves nothing it was not asked about (Q245.2 A).
  const { b, uh, targets } = await roomPage('↳ Room no panel');
  const plain = [{ ...targets[0], doc: undefined }] as UpdateTarget[], x = Number(b.x);
  const pre = await previewUpdate(uh, plain);
  await applyUpdate(uh as never, uh as never, plain, previewHashOf(pre));
  ok(!pre.rides && Number(b.x) === x, `#6414 rides/no panel: with no panel to draw, the set beside it stays at ${x}`);
}
for (const drawn of ['refused before', 'never drawn'] as const) {
  // A person's frame is in the way too, so the panel still can't be drawn, and nothing is moved for it (review of #6485). By
  // the last draw's record, and by the page alone when no draw was tried. MUTATION: `clears` always true → both.
  const { p, b, uh, targets } = await roomPage('↳ Room rides mixed', (q, a) => q.appendChild!(mk('FRAME', 'Notes', [], { x: Number(a.width) + 100, y: 0, _w: 100, _h: 40 })));
  if (drawn === 'never drawn') p.setSharedPluginData!('prism3', 'docPanelBlocked', '');
  const lead = [targets[0]], x = Number(b.x);
  const pre = await previewUpdate(uh, lead);
  await applyUpdate(uh as never, uh as never, lead, previewHashOf(pre));
  ok(!pre.rides && !pre.roomFor && Number(b.x) === x, `#6414 rides/in the way (${drawn}): "Notes" stays in the way of Badge's panel, so Divider stays at ${x} (${Number(b.x)})`);
}
{
  // The move is in the hash: Divider placed somewhere else since the check refuses the confirm. MUTATION: `rides` left out of
  // `previewHashOf` → this.
  const { b, uh, targets } = await roomPage('↳ Room rides hash');
  const lead = [targets[0]], hash = previewHashOf(await previewUpdate(uh, lead));
  b.x = Number(b.x) + 30;
  const x = Number(b.x), res = await applyUpdate(uh as never, uh as never, lead, hash);
  ok(!!res.refusedAll && Number(b.x) === x, `#6414 rides/hash: a set moved by hand since the check refuses the confirm and stays at ${x} (${res.refusedAll ?? 'not refused'})`);
}
{
  // A set whose updates are off holds the page still (#2956), and the draw no longer sends the reader back to Update.
  const { a, b, uh, targets } = await roomPage('↳ Room off');
  writeUpdatesOff(b as never, 'designer');
  const pre = await previewUpdate(uh, [targets[0]]);
  const again = await drawDocPanel(uh, a, componentDefs.find((d) => d.id === 'badge')!, { names });
  ok(!pre.rides && !pre.sets[0].furniture?.panels && /Move it, then build again or run Update file$/.test(panelItems(again).join(' ')),
    `#6414 rides/off: Divider's updates are off, so it stays, and the line says to move it ("${panelItems(again).join(' ')}")`);
}

// #3205 item 4: Update redraws a collapsed usage panel in place.
{
  // UPDATE REDRAWS AN AFFECTED PANEL IN PLACE (#3205 item 4): Dialog built by the executor, its panel drawn, then aged to
  // what the fix replaces, drawn by the earlier format with its examples collapsed. The dry run lists it as due; one
  // Update, as `main.ts` runs it, replaces it where it was, not kept as "(edited)", every example 560 wide.
  const p = page('↳ c update');
  const { api, sets } = await buildAll(p, ['button', 'button-group', 'divider', 'flush-icon-button', 'dialog']);
  const set = sets[sets.length - 1];
  // The close glyph the plan swaps to, which the shim holds off the page: here on the page, where the update finds it.
  p.appendChild!(mk('COMPONENT', 'icon/close', [], { x: -4000, y: 0, _w: 24, _h: 24 }));
  // Each shim numbers its nodes from 1: the swap finds this set's members here first, not another page's namesakes.
  for (const m of set.children) members.set(String(m.id), m);
  const panels = host([p]);
  const uh = { ...api, root: { ...(api.root as object), findAllWithCriteria: (c: never) => labelHost(panels).root.findAllWithCriteria(c) } } as unknown as UpdateHost & PanelApi & FurnitureApi;
  const d = componentDefs.find((x) => x.id === 'dialog')!;
  await drawDocPanel(uh, set, d, { names });
  const old = panelsOn(p)[0];
  const at = { x: Number(old.x), y: Number(old.y) };
  old.setSharedPluginData!('prism3', 'docPanelPlan', old.getSharedPluginData!('prism3', 'docPanelPlan').replace(/^\d+:/, '6:'));
  for (const sp of walk(old).filter((c) => c.name === 'specimen')) { sp.layoutSizingHorizontal = 'HUG'; hostWrite(() => { sp.minWidth = undefined; }); }
  const was = walk(old).find((c) => c.name === 'specimen')!.absoluteBoundingBox!.width;
  const targets: UpdateTarget[] = [{ def: 'dialog', plans: plansOf('dialog'), doc: { def: d, names } }];
  const pre = await previewUpdate(uh, targets);
  const due = pre.sets.find((x) => x.set === 'dialog')?.furniture?.panels;
  // #4954 (review B1): A PANEL THE DRAW RETURNED AND DID NOT DRAW IS NOT REPORTED AS DRAWN. The draw's outcome for
  // Dialog's own set drew its 24 labels (8 before #5475's `title` axis) and names its panel with `drawn: false`, as `drawDocPanel` returns for a panel it
  // skipped (a hand-built outcome: nothing is written); the apply
  // draws nothing, so the page and the check's hash are as they were and the real Update below still runs. Expected
  // line and headline typed here. Mutation: `drawnOfDue` crediting a panel without `panel.drawn` (`o.panel ? 1 : 0`)
  // → `#4954 panel not drawn`.
  {
    const skipped = { def: 'dialog', parent: '', columns: 2, rows: 22, backdrops: 0, scrims: 0, cleared: 0, skipped: [], fontMisses: [],
      panel: { def: 'dialog', drawn: false, sections: [], replaced: 0, kept: [], skipped: ['No usage sheet for dialog: skipped'], misses: [] } };
    const v = applyVerdict(await applyUpdate(uh as never, uh as never, targets, previewHashOf(pre), { furnish: async () => [skipped] }));
    ok(JSON.stringify(pre.sets.find((x) => x.set === 'dialog')?.furniture) === JSON.stringify({ labels: 24, backdrops: 0, clear: 0, panels: 1 })
      && v.lines[0] === 'dialog: 24 canvas labels drawn, 1 usage sheet to draw.' && v.headline === '⚠ 1 to draw' && panelsOn(p).length === 1 && panelsOn(p)[0] === old,
      `#4954 panel not drawn: a usage panel the draw returned with drawn: false reads "to draw", never "drawn" (${JSON.stringify(pre.sets.find((x) => x.set === 'dialog')?.furniture)}; ${v.lines[0]}; ${v.headline})`);
  }
  const furnish = async (def: string) => furnishUpdate(uh, { outcomes: [{ def }] }, targets, (s, id) => drawDocPanel(uh, s as unknown as PNode, componentDefs.find((x) => x.id === id)!, { names }));
  await applyUpdate(uh as never, uh as never, targets, previewHashOf(pre), { furnish });
  const all = panelsOn(p), live = all.filter((n) => tagOf(n).state === 'live');
  const now = live[0];
  const widths = now ? walk(now).filter((c) => c.name === 'specimen').map((c) => c.absoluteBoundingBox!.width) : [];
  ok(was < DIALOG_WIDTH / 2 && due === 1 && all.length === 1 && live.length === 1 && now !== old && Number(now.x) === at.x && Number(now.y) === at.y
    && !String(now.name).endsWith('(edited)') && widths.length > 0 && widths.every((w) => w === DIALOG_WIDTH) && !collapses(now).length,
    `update/redraw in place: Dialog's collapsed panel (${was}px example) is due (${due}) and one Update redraws it at (${now?.x}, ${now?.y}), examples ${[...new Set(widths)].join(', ')} wide`,
    `panels ${all.length}, live ${live.length}, at (${at.x}, ${at.y}), names ${all.map((n) => n.name).join(' | ')}; ${now ? collapses(now).slice(0, 2).join('; ') : ''}`);
}

/* ── own draw: an untouched panel is Prism3's own, whatever the components it nests became (#3303) ───────── */
section('own draw/… — Update redraws a panel nobody touched in place, the components it nests rebuilt (#3303)');
{
  liveInstances = true;
  // Tag's panel drawn by engine N; engine N+1 changes the panel's plan (due) and rebuilds the components its blocks
  // nest. Update, as `main.ts` runs it on the strict host, replaces the panel where it was: one panel, no "(edited)".
  const run = async (label: string, edit?: (old: N) => void, age?: (old: N) => Promise<void>) => {
    const p = page(`↳ own ${label}`);
    const { api, sets } = await buildAll(p, ['tag']);
    const set = sets[0];
    // The components the plan nests, which the shim holds off the page: here on the page, where the update finds them.
    for (const [k, name] of [SWAP_TARGET, 'focus-ring', 'icon/check', 'icon/close'].entries()) p.appendChild!(mk('COMPONENT', name, [], { x: -4000, y: k * 40, _w: 24, _h: 24 }));
    for (const m of set.children) members.set(String(m.id), m);
    const panels = host([p]);
    const uh = fixHostMethods({ ...api, root: fixHostMethods({ ...(api.root as object), findAllWithCriteria: (c: never) => labelHost(panels).root.findAllWithCriteria(c) }) }) as unknown as UpdateHost & PanelApi & FurnitureApi;
    const d = componentDefs.find((x) => x.id === 'tag')!;
    await drawDocPanel(uh, set, d, { names });
    const old = panelsOn(p)[0];
    await age?.(old);
    const at = { x: Number(old.x), y: Number(old.y) };
    // Engine N+1: the plan the panel was drawn from is not the one the engine draws now.
    old.setSharedPluginData!('prism3', 'docPanelPlan', `${old.getSharedPluginData!('prism3', 'docPanelPlan')}-engine-n`);
    const moved = edit === keepMains ? 0 : mainMoves(old);
    if (edit !== keepMains) edit?.(old);
    const targets: UpdateTarget[] = [{ def: 'tag', plans: plansOf('tag'), doc: { def: d, names } }];
    const pre = await previewUpdate(uh, targets);
    const due = pre.sets.find((x) => x.set === 'tag')?.furniture?.panels;
    const furnish = async (def: string) => furnishUpdate(uh, { outcomes: [{ def }] }, targets, (s0, id) => drawDocPanel(uh, s0 as unknown as PNode, componentDefs.find((x) => x.id === id)!, { names }));
    await applyUpdate(uh as never, uh as never, targets, previewHashOf(pre), { furnish });
    const all = panelsOn(p);
    return { all, old, at, moved, due, live: all.filter((n) => tagOf(n).state === 'live'), kept: all.filter((n) => tagOf(n).state === 'kept') };
  };
  const a = await run('untouched');
  ok(a.moved > 20 && a.due === 1 && a.all.length === 1 && a.live.length === 1 && a.live[0] !== a.old && a.old.removed === true
    && Number(a.live[0].x) === a.at.x && Number(a.live[0].y) === a.at.y && !a.all.some((n) => String(n.name).endsWith('(edited)')),
    `own draw/untouched: ${a.moved} inherited layers moved under the panel, one Update replaces it in place, no "(edited)" copy`,
    `due ${a.due}, panels ${a.all.length} [${a.all.map((n) => n.name).join(' | ')}]`);
  // A real hand edit is still kept, whatever it is: a line rewritten, a fill set on a nested item, a layer hidden.
  const line = (old: N) => walk(old).find((c) => c.type === 'TEXT' && c.name === 'text' && String(c.characters).length > 20)!;
  const b = await run('text edit', (old) => { line(old).characters = 'Our team uses tags for filters only.'; });
  ok(b.all.length === 2 && b.live.length === 1 && b.kept.length === 1 && b.kept[0] === b.old && String(b.old.name).endsWith(' (edited)') && texts(b.old).includes('Our team uses tags for filters only.'),
    `own draw/text edit: a rewritten line keeps the panel aside as "${b.old.name}", its edit intact`, `panels ${b.all.map((n) => n.name).join(' | ')}`);
  const c = await run('fill edit', (old) => { walk(old).find((q) => q.type === 'INSTANCE' && /^item\d$/.test(String(q.name)))!.fills = [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 } }]; });
  ok(c.kept.length === 1 && c.kept[0] === c.old && c.live.length === 1, `own draw/fill edit: a fill set on a nested item keeps the panel aside`, `panels ${c.all.map((n) => n.name).join(' | ')}`);
  const e = await run('hidden layer', (old) => { walk(old).find((q) => q.name === 'heading' && q._inh)!.visible = false; });
  ok(e.kept.length === 1 && e.kept[0] === e.old && e.live.length === 1, `own draw/hidden layer: a layer hidden inside a block keeps the panel aside`, `panels ${e.all.map((n) => n.name).join(' | ')}`);
  // #4070: A SPECIMEN'S OWN ROOT. `own draw/untouched` moves every specimen's inherited fill and corner (the member's root
  // redrawn, as Control shape redrew Wallet and Sign-in buttons') and must still read untouched; a fill a designer sets
  // on a specimen itself is theirs, and keeps the panel aside.
  const specimens = (old: N) => walk(old).filter((q) => q.type === 'INSTANCE' && q.name === 'specimen');
  const h = await run('specimen fill', (old) => { specimens(old)[0].fills = [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 } }]; });
  ok(specimens(h.old).length > 0 && specimens(h.old).every((q) => q._inh) && h.kept.length === 1 && h.kept[0] === h.old && h.live.length === 1,
    `own draw/specimen fill (#4070): a fill set on a specimen itself keeps the panel aside`, `${specimens(h.old).length} specimens; panels ${h.all.map((n) => n.name).join(' | ')}`);
  // A PANEL PRINTED IN THE THIRD FORM (before #4070), untouched and its components as drawn, still matches in that form.
  const v3 = (old: N) => printV3(old).then((pr) => old.setSharedPluginData!('prism3', 'docPanelPrint', pr));
  const i3 = await run('v3 unchanged', keepMains, v3);
  ok(i3.all.length === 1 && i3.live.length === 1 && i3.old.removed === true, `own draw/v3 unchanged (#4070): a panel printed in the third form, untouched and its components as drawn, is replaced`,
    `panels ${i3.all.map((n) => n.name).join(' | ')}`);
  // THE SAFE RULE FOR A PANEL DRAWN BEFORE #3303 (its print in the second form): unchanged since, it is replaced; once a
  // component it nests is rebuilt, the second form cannot tell that from a hand edit, so it is kept, as before.
  const v2 = (old: N) => printV2(old).then((pr) => old.setSharedPluginData!('prism3', 'docPanelPrint', pr));
  const f = await run('v2 unchanged', keepMains, v2);
  ok(f.all.length === 1 && f.live.length === 1 && f.old.removed === true, `own draw/v2 unchanged: a panel printed before #3303, untouched and its components as drawn, is replaced`,
    `panels ${f.all.map((n) => n.name).join(' | ')}`);
  const g = await run('v2 rebuilt', undefined, v2);
  ok(g.moved > 20 && g.all.length === 2 && g.kept.length === 1 && g.kept[0] === g.old, `own draw/v2 rebuilt: once a component it nests is rebuilt, it is kept, as before #3303 (the safe rule)`,
    `panels ${g.all.map((n) => n.name).join(' | ')}`);
  liveInstances = false;
}

/* ── List item gains a nested Title (#2456) ─────────────────────────────────────────────────────────────── */
section('item title/… — List item rebuilt around a nested Title drops every Do and Don\'t line, and one Update writes them again in place (#2456)');
{
  liveInstances = true;
  // A sheet duplicated in Figma (Cmd+D): new layers with ids of their own, each with what the original had when it was copied, its
  // plugin data and what was set on it. Reads the original's fields as they are, so the original is not written after.
  const duplicate = (n: N): N => {
    const at = { id: `${n.type[0]}:copy${++copies}`, name: n.name, characters: n.characters, fills: n.fills, x: n.x, y: n.y, removed: false } as Record<string, unknown>, data = new Map<string, string>();
    const self: N = new Proxy(n, {
      get: (t, k) => (k in at ? at[k as string] : Reflect.get(t, k)),
      set: (_t, k, v) => { at[k as string] = v; return true; },
    });
    const kids = n.children.map(duplicate);
    for (const c of kids) c.parent = self;
    Object.assign(at, { children: kids, parent: undefined,
      appendChild: (c: N) => { c.parent = self; kids.push(c); },
      remove: () => { const p = self.parent as N; p.children.splice(p.children.indexOf(self), 1); at.removed = true; },
      getSharedPluginData: (ns: string, k: string) => data.get(`${ns}/${k}`) ?? n.getSharedPluginData!(ns, k),
      setSharedPluginData: (ns: string, k: string, v: string) => { data.set(`${ns}/${k}`, v); } });
    if (n.type === 'INSTANCE' && n._ovr) Object.defineProperty(at, 'overrides', { get: () => walk(self).filter((x) => (x._ovr as Set<string> | undefined)?.size).map((x) => ({ id: String(x.id), overriddenFields: [...(x._ovr as Set<string>)] })) });
    return self;
  };
  let copies = 0;
  // Tag's panel, drawn while List item had a text of its own. `alone`: the first run updates List item by itself, and Tag's set
  // comes due after it. EXPECTED is typed: one panel where it was, no "(edited)", every line of the plan on it.
  const run = async (label: string, o: { edit?: (old: N) => void; later?: (old: N) => void; alone?: boolean; twice?: boolean; then?: (old: N, p: N) => void; last?: (old: N, p: N) => void } = {}) => {
    titledItems = false;
    const waits: string[] = [];
    const p = page(`↳ item title ${label}`), q = page(`↳ item title ${label} list`);
    const { api, sets: [set, titles, items] } = await buildAll(p, ['tag', 'title', 'list-item'], { 'list-item': figmaAnatomySet(listItemOwnText, { swapTarget: SWAP_TARGET }) });
    for (const x of [titles, items]) { p.children.splice(p.children.indexOf(x), 1); q.appendChild!(x); }
    // This host's search answers with the nodes themselves, so each Title makes its own instance, with the one text it lets a host set.
    for (const m of titles.children) (m as Record<string, unknown>).createInstance = () => {
      const props = { 'title text#1:0': { type: 'TEXT', value: 'Title' } }, i = mk('INSTANCE', 'title', [mk('TEXT', LIST_ITEM_TEXT)], { componentProperties: props, mainComponent: m });
      i.setProperties = (v: Record<string, unknown>) => { props['title text#1:0'].value = String(v['title text#1:0']); };
      return i;
    };
    for (const [k, name] of [SWAP_TARGET, 'focus-ring', 'icon/check', 'icon/close'].entries()) p.appendChild!(mk('COMPONENT', name, [], { x: -4000, y: k * 40, _w: 24, _h: 24, createInstance: () => mk('INSTANCE', name) }));
    for (const m of set.children) members.set(String(m.id), m);
    const panels = host([p, q]);
    const uh = fixHostMethods({ ...api, root: fixHostMethods({ ...(api.root as object), findAllWithCriteria: (c: never) => labelHost(panels).root.findAllWithCriteria(c) }) }) as unknown as UpdateHost & PanelApi & FurnitureApi;
    const d = componentDefs.find((x) => x.id === 'tag')!;
    await drawDocPanel(uh, set, d, { names });
    const old = panelsOn(p)[0], at = { x: Number(old.x), y: Number(old.y) }, key = firstLineKey(uh);
    const want = planDocPanel(d, { modes: ['light', 'dark'], names }).sections.flatMap((x) => x.blocks).flatMap((b) => (b.type === 'Do-Dont' ? [...b.do, ...b.dont] : [])).map((t) => t.replace(/`/g, ''));
    const lost = (n: N | undefined): number => { const shown = n ? texts(n) : []; return want.filter((t) => !shown.includes(t)).length; };
    // Drawn by the format before.
    old.setSharedPluginData!('prism3', 'docPanelPlan', old.getSharedPluginData!('prism3', 'docPanelPlan').replace(/^\d+:/, '11:'));
    o.edit?.(old);
    const tag: UpdateTarget = { def: 'tag', plans: plansOf('tag'), doc: { def: d, names } }, item: UpdateTarget = { def: 'list-item', plans: plansOf('list-item') };
    const template = labelHost(panels).root.findAllWithCriteria({ types: ['COMPONENT_SET'] } as never) as unknown as N[];
    let rows = 0, gone = 0, held = '';
    const titled = (): number => items.children.filter((m) => walk(m).some((c) => c.type === 'INSTANCE' && c.name === 'title')).length;
    const apply = async (targets: UpdateTarget[]) => {
      const pre = await previewUpdate(uh, targets);
      // Figma rebuilds the rows as List item is written, before any panel is drawn: `furnish` runs once every set is written.
      const settle = () => { if (rows || !titled()) return; rows = itemsTitled([...template.filter((n) => n.name === '_Doc-block'), ...panelsOn(p)]); gone = lost(old); o.later?.(old); };
      const furnish = async (def: string) => { settle(); return furnishUpdate(uh, { outcomes: [{ def }] }, targets, (s0, id) => drawDocPanel(uh, s0 as unknown as PNode, componentDefs.find((x) => x.id === id)!, { names })); };
      const res = await applyUpdate(uh as never, uh as never, targets, previewHashOf(pre), { furnish });
      if (!res.outcomes.length || res.refusedAll) throw new Error(`premise: the update ran (${JSON.stringify(res.refusedAll ?? null)})`);
      settle();
      held = res.outcomes.find((x) => x.def === 'list-item')?.refused ?? '';
      waits.push(held);
      return pre.sets.find((x) => x.set === 'tag')?.furniture?.panels;
    };
    let due: number | undefined;
    if (o.alone) { await apply([item]); old.setSharedPluginData!('prism3', 'docPanelPlan', planDocPanel(d, { modes: ['light', 'dark'], names }).hash); due = await apply([tag]); } else due = await apply([item, tag]);
    if (o.twice) await apply([item, tag]);
    const first = { held, titled: titled(), left: lost(old), panels: panelsOn(p).length };
    if (o.then) { o.then(old, p); await apply([item, tag]); }
    const mid = titled();
    if (o.last) { o.last(old, p); await apply([item, tag]); }
    const all = panelsOn(p), now = all.filter((n) => tagOf(n).state === 'live');
    return { first, held, waits, mid, page: p, all, old, at, due, rows, gone, titled: titled(), want: want.length, key: [key, firstLineKey(uh)], now, left: lost(now[0]), kept: all.filter((n) => tagOf(n).state === 'kept'), again: (await previewUpdate(uh, [tag])).sets[0].furniture?.panels ?? 0 };
  };
  const what = (x: Awaited<ReturnType<typeof run>>): string => `due ${x.due}, ${x.titled} variants titled, ${x.rows} rows rebuilt, ${x.gone} of ${x.want} lines lost, ${x.left} missing after, ${x.again} due after; panels ${x.all.map((n) => n.name).join(' | ')}`;
  const inPlace = (x: Awaited<ReturnType<typeof run>>): boolean => x.all.length === 1 && x.now.length === 1 && x.now[0] !== x.old && x.old.removed === true && Number(x.now[0].x) === x.at.x && Number(x.now[0].y) === x.at.y && !String(x.now[0].name).endsWith('(edited)');
  const a = await run('one update');
  ok(a.titled === 12 && a.want >= 4 && a.gone === a.want && a.due === 1 && inPlace(a) && a.left === 0 && a.again === 0,
    `item title/one update: List item's update drops all ${a.want} Do and Don't lines, and the same run draws the panel again in place, every line on it, nothing due after`, what(a));
  const b = await run('list item alone', { alone: true });
  ok(b.key[0] !== b.key[1] && b.key[1] === `${b.key[0]}/title` && b.gone === b.want && b.due === 1 && inPlace(b) && b.left === 0 && b.again === 0,
    `item title/List item alone: updated by itself, it leaves the panel due though drawn by today's format, and the next Update draws it in place`, `${what(b)}; ${b.key.join(' → ')}`);
  const line = (old: N) => walk(old).find((c) => c.type === 'TEXT' && c.name === 'text' && String(c.characters).length > 20)!;
  // A PANEL SOMEBODY EDITED holds every line on List item's own text, so List item waits and the panel is set aside whole: the
  // rewritten line and the others with it, however often the update runs. Once that copy is deleted, List item follows.
  // Mutation: the panels left out of `editsHeld` → `item title/edited before`.
  const row = (old: N) => walk(old).find((x) => x.type === 'INSTANCE' && x.name === 'item1')!, inRow = (old: N) => walk(row(old)).find((x) => x.type === 'TEXT')!;
  const RED = [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 } }];
  for (const [label, off, edit, stays] of [
    ['a description', 0, (old) => { line(old).characters = 'Our team uses tags for filters only.'; }, (old) => texts(old).includes('Our team uses tags for filters only.')],
    ['a Do line', 1, (old) => { inRow(old).characters = 'Our own rule'; }, (old) => inRow(old).characters === 'Our own rule'],
    ['a recolored Do line', 0, (old) => { inRow(old).fills = RED; }, (old) => JSON.stringify(inRow(old).fills) === JSON.stringify(RED)],
  ] as [string, number, (old: N) => void, (old: N) => boolean][]) {
    const c = await run(`edited before, ${label}`, { edit, twice: true });
    ok(c.first.titled === 0 && c.held.startsWith('It waits, because it would lose lines on a sheet edited by hand: "') && c.held.includes(`"${c.old.name}"`) && c.kept.length === 1 && c.kept[0] === c.old && c.first.left === off && stays(c.old) && c.now.length === 1 && c.left === 0,
      `item title/edited before, ${label}: two runs leave List item as it was and name the copy kept aside, the edit and every other line still on it, beside a fresh one`, `${what(c)}; ${c.first.left} lines gone from the copy; ${c.held || 'not held'}`);
  }
  const d = await run('edited, then deleted', { edit: (old) => { inRow(old).characters = 'Our own rule'; }, then: (old) => old.remove!() });
  ok(d.first.titled === 0 && d.titled === 12 && d.held === '' && d.all.length === 1 && d.now.length === 1 && d.left === 0 && d.again === 0,
    `item title/edited, then deleted: once the copy is gone, one Update gives List item its Title and draws the panel again with every line`, `${what(d)}; ${d.held || 'not held'}`);
  // THE SHEET THE RESULT NAMES IS THE ONE TO DELETE: the run that first finds the edit draws a fresh sheet under the old name, so its
  // own result names the copy it set aside. Mutation: the line not read again after the draw → `item title/first run names it`.
  const n = await run('first run names it', { edit: (old) => { inRow(old).characters = 'Our own rule'; } });
  ok(n.waits.length === 1 && String(n.old.name) === 'Tag usage (edited)' && n.now[0]?.name === 'Tag usage' && n.waits[0].includes('edited by hand: "Tag usage (edited)". '),
    `item title/first run names it: the sheet the first result says to delete is the one it set aside, not the fresh one`, `${what(n)}; ${n.held}`);
  // A DUPLICATE OF THE EDITED SHEET holds List item as the sheet did, named as a copy, until it is gone too. One of a sheet nobody
  // edited holds nothing. Mutation: a duplicate read as no panel (`tagIsOwn`) → `item title/duplicated`.
  let twin: N | undefined;
  const g = await run('duplicated', { edit: (old) => { inRow(old).characters = 'Our own rule'; }, then: (old, p) => { twin = duplicate(old); p.appendChild!(twin); old.remove!(); }, last: () => twin!.remove!() });
  ok(g.mid === 0 && g.waits[1].startsWith('It waits, because it would lose lines on a sheet edited by hand: "Tag usage (edited)" (a copy, on the page ↳ item title duplicated).') && texts(twin!).includes('Our own rule') && g.titled === 12 && g.held === '' && g.left === 0,
    `item title/duplicated: with the original deleted, the duplicate and its page are named and its line stays; once it is gone, List item gets its Title`, `${g.mid} titled while the duplicate stood; ${g.waits.join(' → ')}; ${what(g)}`);
  const u = await run('duplicated untouched', { edit: (old) => { const c = duplicate(old); c.x = 9000; (old.parent as N).appendChild!(c); } });
  ok(u.titled === 12 && u.held === '', 'item title/duplicated untouched: a duplicate of a sheet nobody edited holds nothing', `${what(u)}; ${u.held || 'not held'}`);
  // A SPEC SHEET holds it by the text typed on its item, the sheet or a duplicate of it, and an untouched one holds nothing.
  {
    const own = mk('COMPONENT', 'size=medium', [mk('TEXT', 'label', [], { characters: 'List item' })]), p = page('↳ item title specs');
    const sheet = (typed: string, id?: string): N => {
      const f = mk('FRAME', 'List specs', [mk('INSTANCE', 'item1', [mk('TEXT', 'label', [], { characters: typed })], { getMainComponentAsync: async () => own, overrides: [] })]), item = f.children[0];
      item.findAll = (t: (n: never) => boolean) => walk(item).filter((n) => t(n as never)) as never;
      f.setSharedPluginData!('prism3', 'specPanel', JSON.stringify({ v: 1, def: 'list', set: 'S:1', state: 'live', id: id ?? f.id }));
      return f;
    };
    const said: string[][] = [];
    for (const f of [sheet('List item'), sheet('Ours'), sheet('Ours', 'F:gone')]) { p.children.splice(0); p.appendChild!(f); said.push(await editsHeld(host([p]), 'list-item', mk('COMPONENT_SET', 'list-item', [own]))); }
    ok(said[0].length === 0 && said[1].join().includes('edited by hand: "List specs". ') && said[2].join().includes('edited by hand: "List specs" (a copy, on the page ↳ item title specs). '),
      'item title/spec sheet: one typed on holds List item, a duplicate of it too, and an untouched one does not', JSON.stringify(said));
  }
  const e = await run('edited after', { later: (old) => { walk(old).find((x) => x.type === 'TEXT' && x.name === LIST_ITEM_TEXT && String(x.characters) === 'List item')!.characters = 'Our own rule'; } });
  ok(e.kept.length === 1 && e.kept[0] === e.old && texts(e.old).includes('Our own rule') && e.now.length === 1 && e.left === 0,
    `item title/edited after: a line typed on the panel once List item changed keeps it aside too`, what(e));
  titledItems = false;
  liveInstances = false;
}

/* ── #2456: a banner somebody edited on a sheet ─────────────────────────────────────────────────────────────────── */
section('banner title/… — Banner\'s own title layer goes, so Banner waits while a sheet shows one somebody edited (#2456)');
{
  // Prism3 puts a Banner in two places, the examples on its usage and spec sheets. Figma drops what was set on a layer that goes, so
  // the model (`rebuilt`) puts a fresh Title in each example once the set's variants hold one. EXPECTED is typed: while an edit
  // would go, no variant changes, the run names the sheet, and the edit is still on it; else the sheet is drawn again in place.
  // Mutation: `editsHeld` answering none for Banner → `banner title/typed`, `recolored`, `hidden`, `kept aside` and `copy`.
  liveInstances = true;
  const RED = [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 } }];
  const d = componentDefs.find((x) => x.id === 'banner')!, HOLDS = ['button', 'flush-icon-button', 'link', 'title', ...['info', 'success', 'warning', 'danger'].map((t) => `icon/status-${t}-solid`)];
  const examples = (panel: N): N[] => walk(panel).filter((n) => n.type === 'INSTANCE' && n.name === 'specimen');
  const titleIn = (sp: N): N => walk(sp).find((n) => n.name === 'title')!;
  const run = async (label: string, edit: (panel: N, p: N) => void, reset?: (panel: N, p: N) => void, during?: (panel: N) => void) => {
    const p = page(`↳ banner title ${label}`);
    const { api, sets: [set] } = await buildAll(p, ['banner'], { banner: figmaAnatomySet(bannerOwnText, { swapTarget: SWAP_TARGET }) }, HOLDS);
    for (const [k, name] of [SWAP_TARGET, 'focus-ring', 'icon/check', 'icon/close', ...HOLDS].entries()) p.appendChild!(mk('COMPONENT', name, [], { x: -4000, y: k * 40, _w: 24, _h: 24, createInstance: () => mk('INSTANCE', name) }));
    for (const m of set.children) members.set(String(m.id), m);
    const panels = host([p]);
    const uh = fixHostMethods({ ...api, root: fixHostMethods({ ...(api.root as object), findAllWithCriteria: (c: never) => labelHost(panels).root.findAllWithCriteria(c) }) }) as unknown as UpdateHost & PanelApi & FurnitureApi;
    await drawDocPanel(uh, set, d, { names });
    const old = panelsOn(p)[0], at = [Number(old.x), Number(old.y)].join();
    for (const sp of examples(old)) {
      sp.findAll = (t: (n: never) => boolean) => walk(sp).filter((n) => t(n as never)) as never;
      // What is set on the title is listed under its id, as Figma lists a nested layer's overrides on the instance.
      const set0 = Object.getOwnPropertyDescriptor(sp, 'overrides')!.get!;
      Object.defineProperty(sp, 'overrides', { configurable: true, get: () => [...set0() as object[], ...(titleIn(sp)._set ? [{ id: String(titleIn(sp).id), overriddenFields: [String(titleIn(sp)._set)] }] : [])] });
    }
    const premise = [examples(old).length, examples(old).every((sp) => titleIn(sp).type === 'TEXT' && titleIn(sp).characters === 'Title'), await panelUnedited(uh, old)].join();
    edit(old, p);
    const target: UpdateTarget[] = [{ def: 'banner', plans: plansOf('banner'), doc: { def: d, names } }];
    const titled = (): number => set.children.filter((m) => titleIn(m)?.type === 'INSTANCE').length;
    const rebuilt = (): void => { if (titled()) for (const sp of panelsOn(p).flatMap(examples)) { const t = titleIn(sp), up = t.parent as N; if (t.type === 'TEXT') { t.remove!(); up.appendChild!(mk('INSTANCE', 'title', [mk('TEXT', 'label', [], { characters: 'Title' })])); } } };
    const once = async () => {
      const pre = await previewUpdate(uh, target);
      const furnish = async (def: string) => { rebuilt(); return furnishUpdate(uh, { outcomes: [{ def }] }, target, (s0, id) => drawDocPanel(uh, s0 as unknown as PNode, componentDefs.find((x) => x.id === id)!, { names })); };
      let late = during;
      const res = await applyUpdate(uh as never, uh as never, target, previewHashOf(pre), { furnish, ...(during ? { stop: () => { late?.(old); late = undefined; return false; } } : {}) } as never);
      rebuilt();
      return { blocked: pre.sets[0].blockers.join('; '), said: res.outcomes[0]?.refused ?? res.refusedAll ?? '', titled: titled() };
    };
    const runs = [await once(), await once()], all = panelsOn(p);
    const after = reset && (reset(old, p), await once());
    return { p, old, at, premise, runs, after, all, live: all.filter((n) => tagOf(n).state === 'live') };
  };
  type R = Awaited<ReturnType<typeof run>>;
  const what = (x: R): string => `${x.premise}; ${x.runs.map((r) => `${r.titled} titled, ${r.said || r.blocked || 'not held'}`).join(' → ')}${x.after ? ` → ${x.after.titled} titled, ${x.after.said || 'not held'}` : ''}; sheets ${x.all.map((n) => `${n.name}${n === x.old ? ' (old)' : ''}`).join(' | ')}`;
  const heldBy = (x: R, name: string): boolean => x.runs.every((r) => r.titled === 0 && [r.blocked, r.said].some((l) => l === `It waits, because it would lose text edited by hand on the banners in ${name}. Reset that text, then run Update file again`));
  const plain = await run('untouched', () => undefined);
  ok(/^[1-9]\d*,true,true$/.test(plain.premise) && plain.runs[0].titled === 10 && plain.runs[0].said === '' && plain.all.length === 1 && plain.live.length === 1 && [plain.live[0].x, plain.live[0].y].map(Number).join() === plain.at && !String(plain.live[0].name).endsWith('(edited)'),
    'banner title/untouched: one Update gives all 10 variants the Title, and the sheet nobody touched stays one sheet, where it was', what(plain));
  for (const [label, put, reads, back] of [
    ['typed', (t) => { t.characters = 'Our own title'; }, (t) => t.characters === 'Our own title', (t) => { t.characters = 'Title'; }],
    ['recolored', (t) => { t.fills = RED; t._set = 'fills'; }, (t) => t.fills === RED, (t) => { delete t._set; }],
    ['hidden', (t) => { t.visible = false; t._set = 'visible'; }, (t) => t.visible === false, (t) => { t.visible = true; delete t._set; }],
  ] as [string, (t: N) => void, (t: N) => boolean, (t: N) => void][]) {
    let stays = false;
    const x = await run(label, (o) => put(titleIn(examples(o)[0])), (o) => { stays = !o.removed && reads(titleIn(examples(o)[0])); back(titleIn(examples(o)[0])); });
    ok(heldBy(x, '"Banner usage"') && stays && x.after!.titled === 10 && x.after!.said === '', `banner title/${label}: with one example's title ${label} by hand, two runs leave Banner as it was, name the sheet and keep the edit; once it is reset, the next gives all 10 variants the Title`, what(x));
  }
  {
    // Another line edited too, which is what would set the sheet aside and call it kept (#6701).
    const x = await run('typed, and a line', (o) => { titleIn(examples(o)[0]).characters = 'Our own title'; walk(o).find((c) => c.type === 'TEXT' && c.name === 'text' && String(c.characters).length > 20)!.characters = 'Our own line.'; });
    ok(heldBy(x, '"Banner usage"') && x.all.length === 1 && titleIn(examples(x.old)[0]).characters === 'Our own title' && texts(x.old).includes('Our own line.'), 'banner title/typed, and a line: a sheet with both edited keeps both, and is not said to be kept with the words gone', what(x));
  }
  {
    const x = await run('a line alone', (o) => { walk(o).find((c) => c.type === 'TEXT' && c.name === 'text' && String(c.characters).length > 20)!.characters = 'Our own line.'; });
    ok(x.runs[0].titled === 10 && x.runs[0].said === '' && x.all.length === 2 && x.old.name === 'Banner usage (edited)' && texts(x.old).includes('Our own line.'), 'banner title/a line alone: Prism3 types nothing on an example, so a sheet with another line edited is set aside with that line, and Banner is updated', what(x));
  }
  {
    // Edited once the check has read the sheet, before Banner is written. Mutation: the read in `applyUpdate` dropped → this arm.
    const x = await run('while it starts', () => undefined, undefined, (o) => { titleIn(examples(o)[0]).characters = 'Our own title'; });
    ok(x.runs[0].blocked === '' && x.runs[0].said.includes('on the banners in "Banner usage". ') && x.runs[1].titled === 0 && titleIn(examples(x.old)[0]).characters === 'Our own title', 'banner title/while it starts: an edit made after the check holds Banner too, and stays', what(x));
  }
  {
    // A sheet set aside earlier, and a copy on another frame's tag: each is read, and the copy is named as one with its page.
    const aside = await run('kept aside', (o) => { titleIn(examples(o)[0]).characters = 'Our own title'; o.name = 'Banner usage (edited)'; o.setSharedPluginData!('prism3', 'docPanel', JSON.stringify({ ...tagOf(o), state: 'kept' })); });
    ok(heldBy(aside, '"Banner usage (edited)"') && titleIn(examples(aside.old)[0]).characters === 'Our own title', 'banner title/kept aside: a sheet set aside earlier holds Banner as well', what(aside));
    const copy = await run('copy', (o) => { titleIn(examples(o)[0]).characters = 'Our own title'; o.setSharedPluginData!('prism3', 'docPanel', JSON.stringify({ ...tagOf(o), id: 'F:gone' })); });
    ok(heldBy(copy, '"Banner usage" (a copy, on the page ↳ banner title copy)') && titleIn(examples(copy.old)[0]).characters === 'Our own title', 'banner title/copy: a duplicate of the sheet is named as a copy, with its page, and keeps its words', what(copy));
  }
  {
    const own = mk('COMPONENT', 'tone=info, edge=contained', [mk('TEXT', 'title', [], { characters: 'Title' })]), p = page('↳ banner title specs');
    const said: string[] = [];
    for (const [typed, id] of [['Title', ''], ['Ours', ''], ['Ours', 'F:gone']]) {
      const sp = mk('INSTANCE', 'specimen', [mk('TEXT', 'title', [], { characters: typed })], { getMainComponentAsync: async () => own, overrides: [] }), f = mk('FRAME', 'Banner specs', [sp]);
      sp.findAll = (t: (n: never) => boolean) => walk(sp).filter((n) => t(n as never)) as never;
      f.setSharedPluginData!('prism3', 'specPanel', JSON.stringify({ v: 1, def: 'banner', set: 'S:1', state: 'live', id: id || f.id }));
      p.children.splice(0); p.appendChild!(f);
      said.push((await editsHeld(host([p]), 'banner', mk('COMPONENT_SET', 'banner', [own]))).join());
    }
    ok(said[0] === '' && said[1].includes('on the banners in "Banner specs". ') && said[2].includes('on the banners in "Banner specs" (a copy, on the page ↳ banner title specs). '), 'banner title/spec sheet: one typed on holds Banner, a duplicate of it too, and an untouched one does not', JSON.stringify(said));
  }
  liveInstances = false;
}

/* ── theme font: a family the theme changes is not a hand edit (#4470) ───────────────────────────────────────────── */
section('theme font/… — Update redraws a panel nobody touched in place after the theme changed its type families (#4470)');
{
  // The owner's run (2026-11-22): the template's title and display family changed through the theme, then Update file
  // kept about 35 usage panels aside as "(edited)". Button built by the executor (its Do item carries a code span), its panel drawn on a host whose texts sit
  // in their styles (`styleText`), the panel made due, then THE THEME: each style's family moves, and every styled text
  // re-resolves, the code style's runs included. Nobody touches the panel. Update, as `main.ts` runs it, must replace it
  // in place. Twice: on a host that lists each instance's overrides (`live`), and on one that lists none, where the print
  // reads each block whole. Mutation: `panelPrint` reads without `bindings` (the resolved fonts, as the fourth form did) →
  // `theme font/untouched`.
  const run = async (label: string, listed: boolean, o: { edit?: (old: N) => void; age?: (old: N) => Promise<void>; theme?: boolean } = {}) => {
    liveInstances = listed;
    styledTexts = true;
    for (const k of Object.keys(THEME_FONTS)) delete THEME_FONTS[k];
    try {
      const p = page(`↳ theme font ${label}`);
      const { api, sets } = await buildAll(p, ['button']);
      const set = sets[0];
      // The components the plan nests or swaps to, which the shim holds off the page: here on the page, where the update finds them.
      for (const [k, name] of [SWAP_TARGET, 'focus-ring', 'icon/check', 'icon/close', 'spinner/2x-small', 'spinner/x-small', 'spinner/small'].entries()) p.appendChild!(mk('COMPONENT', name, [], { x: -4000, y: k * 40, _w: 24, _h: 24 }));
      for (const m of set.children) members.set(String(m.id), m);
      const panels = host([p]);
      // The file's styles, the brand's inline code style among them (#3552), so the Do item's code span is drawn in it.
      const shimStyles = (api as { getLocalTextStylesAsync: () => Promise<unknown[]> }).getLocalTextStylesAsync;
      const uh = fixHostMethods({ ...api, getLocalTextStylesAsync: async () => [...await shimStyles(), CODE_TEXT_STYLE], root: fixHostMethods({ ...(api.root as object), findAllWithCriteria: (c: never) => labelHost(panels).root.findAllWithCriteria(c) }) }) as unknown as UpdateHost & PanelApi & FurnitureApi;
      const d = componentDefs.find((x) => x.id === 'button')!;
      await drawDocPanel(uh, set, d, { names });
      const old = panelsOn(p)[0];
      await o.age?.(old);
      const at = { x: Number(old.x), y: Number(old.y) };
      old.setSharedPluginData!('prism3', 'docPanelPlan', `${old.getSharedPluginData!('prism3', 'docPanelPlan')}-engine-n`);
      const styled = walk(old).filter((q) => q.type === 'TEXT' && q.textStyleId);
      const runs = walk(old).filter((q) => q.type === 'TEXT' && typeof q.textStyleId === 'symbol');
      const before = await panelUnedited(uh, old);
      // THE THEME: the title, display and body families move; every text in those styles follows (`themeFont`).
      if (o.theme !== false) for (const s of ['S:title/md/strong', 'S:body/md/default']) THEME_FONTS[s] = { family: 'Display Serif', style: s.includes('strong') ? 'Semi Bold' : 'Regular' };
      o.edit?.(old);
      const targets: UpdateTarget[] = [{ def: 'button', plans: plansOf('button'), doc: { def: d, names } }];
      const pre = await previewUpdate(uh, targets);
      const due = pre.sets.find((x) => x.set === 'button')?.furniture?.panels;
      const furnish = async (def: string) => furnishUpdate(uh, { outcomes: [{ def }] }, targets, (s0, id) => drawDocPanel(uh, s0 as unknown as PNode, componentDefs.find((x) => x.id === id)!, { names }));
      await applyUpdate(uh as never, uh as never, targets, previewHashOf(pre), { furnish });
      const all = panelsOn(p);
      return { all, old, at, due, before, styled: styled.length, runs: runs.length, live: all.filter((n) => tagOf(n).state === 'live'), kept: all.filter((n) => tagOf(n).state === 'kept') };
    } finally { styledTexts = false; liveInstances = false; }
  };
  const line = (old: N) => walk(old).find((c) => c.type === 'TEXT' && c.name === 'text' && String(c.characters).length > 20 && typeof c.textStyleId === 'string')!;
  for (const listed of [true, false]) {
    const host0 = listed ? 'overrides listed' : 'no overrides';
    const a = await run(`untouched ${host0}`, listed);
    ok(a.styled > 10 && a.runs > 0 && a.before, `theme font premise (${host0}): the panel holds ${a.styled} styled texts, ${a.runs} of them with a code run, and reads unedited before the theme`);
    ok(a.due === 1 && a.all.length === 1 && a.live.length === 1 && a.live[0] !== a.old && a.old.removed === true
      && Number(a.live[0].x) === a.at.x && Number(a.live[0].y) === a.at.y && !a.all.some((n) => String(n.name).endsWith('(edited)')),
      `theme font/untouched (${host0}): the theme moved the families, and one Update replaces the panel in place, no "(edited)" copy`,
      `due ${a.due}, panels ${a.all.length} [${a.all.map((n) => n.name).join(' | ')}]`);
    // A REAL HAND EDIT IS STILL ONE, beside the theme's change: a line rewritten, and a font set by hand on a styled text.
    const b = await run(`text edit ${host0}`, listed, { edit: (old) => { line(old).characters = 'Our team uses buttons for forms only.'; } });
    ok(b.all.length === 2 && b.live.length === 1 && b.kept.length === 1 && b.kept[0] === b.old && String(b.old.name).endsWith(' (edited)') && texts(b.old).includes('Our team uses buttons for forms only.'),
      `theme font/text edit (${host0}): a rewritten line still keeps the panel aside as "${b.old.name}", its edit intact`, `panels ${b.all.map((n) => n.name).join(' | ')}`);
  }
  // A FONT SET BY HAND detaches the text from its style: that is the designer's, theme or not. Read on the host with no
  // overrides listed, where the text is read whole (on a listed host the font is an override the print reads the same way).
  const c = await run('hand font', false, { theme: false, edit: (old) => { line(old).fontName = { family: 'Comic Neue', style: 'Bold' }; } });
  ok(c.kept.length === 1 && c.kept[0] === c.old && c.live.length === 1, `theme font/hand font: a font set by hand on a styled text keeps the panel aside`, `panels ${c.all.map((n) => n.name).join(' | ')}`);
  // #4513: A BOLD OR ITALIC OVER A WHOLE STYLED LINE (Cmd+B, Cmd+I): the face moves, the text keeps its style, and the
  // host lists the override (`_emphasis`). The worst host for it: no field of the line newly overridden, so the print
  // reads as drawn. Kept aside on both hosts and in each older form, its emphasis intact, and Clean up leaves it. The
  // draw's own links list overrides too, and are not one. Mutations: `emphasized` always false → every `#4513 …` arm but
  // the control and `#4513 inherited …`; it reading any override → `#4513 links`; the older forms not read with it (`emphasized`
  // dropped from `printMatches`) → `#4513 recorded again` and `#4513 spec panel`.
  for (const [face, listed] of [['Bold', true], ['Bold', false], ['Italic', true], ['Italic', false]] as const) {
    const m = await run(`emphasis ${face} ${listed}`, listed, { theme: false, edit: (old) => { line(old)._emphasis = face; } });
    ok(m.kept.length === 1 && m.kept[0] === m.old && m.live.length === 1 && line(m.old)._emphasis === face && line(m.old).textStyleId !== '',
      `#4513 ${face.toLowerCase()} (${listed ? 'overrides listed' : 'no overrides'}): set over a whole styled line, its style kept, it keeps the panel aside`, `panels ${m.all.map((n) => n.name).join(' | ')}`);
  }
  {
    const p = page('↳ emphasis');
    const set = fakeSet(p, 'button');
    for (const [k, id] of ['icon-button', 'link', 'toggle-button', 'radio-group'].entries()) fakeSet(p, id, 6000, 1000 * k);
    const d = componentDefs.find((x) => x.id === 'button')!;
    styledTexts = true;
    await drawDocPanel(host([p]), set as never, d, { names });
    styledTexts = false;
    const drawn = panelsOn(p)[0];
    const linked = walk(drawn).filter((q) => q.type === 'TEXT' && q._linked).length;
    ok(linked > 0 && await panelUnedited(host([p]), drawn), `#4513 links: a panel as drawn, ${linked} of its texts linked, reads unedited`);
    // As a panel in an older form holds it: the edit is not recorded into the current form as if it were the draw's.
    line(drawn)._emphasis = 'Bold';
    drawn.setSharedPluginData!('prism3', 'docPanelPrint', await printV3(drawn));
    const was = drawn.getSharedPluginData!('prism3', 'docPanelPrint');
    const wrote = await rerecordDocPanels(set as never);
    ok(wrote === 0 && drawn.getSharedPluginData!('prism3', 'docPanelPrint') === was && !(await panelUnedited(host([p]), drawn)),
      `#4513 recorded again: a panel in an older form with a bold line is not recorded as Prism3's own (${wrote} written)`);
    // A spec panel is read by the same rule, through its own check and its own record.
    drawn.setSharedPluginData!('prism3', SPEC_PANEL_PRINT, await panelPrint(drawn));
    const bold = await specPanelUnedited(drawn as never);
    line(drawn)._emphasis = undefined;
    drawn.setSharedPluginData!('prism3', SPEC_PANEL_PRINT, await panelPrint(drawn));
    ok(!bold && await specPanelUnedited(drawn as never), `#4513 spec panel: a bold line reads as edited, and the same panel without it as drawn (bold ${bold})`);
  }
  // A TEXT IN NO STYLE reads its font: the part marker's numeral, which the panel sets in Inter itself (`disc`). A font set
  // on it by hand is the designer's; the same text with its family bound to a font variable reads the variable, so the
  // theme moving that variable's value is not. Mutation: an unstyled text's font left out of `typeByBinding` →
  // `theme font/unstyled hand font`; the binding read as its value → `theme font/font variable`.
  const numeral = (old: N) => walk(old).find((q) => q.type === 'TEXT' && q.name === 'count' && !q.textStyleId && typeof q.fontName === 'object')!;
  const g = await run('unstyled hand font', false, { theme: false, edit: (old) => { numeral(old).fontName = { family: 'Comic Neue', style: 'Bold' }; } });
  ok(g.kept.length === 1 && g.kept[0] === g.old && g.live.length === 1, `theme font/unstyled hand font: a font set by hand on a text in no style keeps the panel aside`, `panels ${g.all.map((n) => n.name).join(' | ')}`);
  const bindFamily = async (old: N) => {
    const t = numeral(old);
    // A TextNode lists each bound text field as an array of aliases (`VariableAlias[]`, plugin-api.d.ts); only a styled
    // segment's `boundVariables` holds one alias. Mutation: `boundOf` reading `.id` only → `theme font/font variable`.
    t.boundVariables = { ...((t.boundVariables ?? {}) as object), fontFamily: [{ type: 'VARIABLE_ALIAS', id: 'V:font/family/display' }] };
    old.setSharedPluginData!('prism3', 'docPanelPrint', await panelPrint(old));
  };
  const h = await run('font variable', false, { theme: false, age: bindFamily, edit: (old) => { const t = numeral(old); t.fontName = { ...(t.fontName as { style: string }), family: 'Display Serif' }; } });
  ok(h.all.length === 1 && h.live.length === 1 && h.old.removed === true && numeral(h.old).fontName && (numeral(h.old).fontName as { family: string }).family === 'Display Serif',
    `theme font/font variable: a family bound to a font variable whose value the theme moved is not a hand edit; one Update replaces the panel`, `panels ${h.all.map((n) => n.name).join(' | ')}`);
  // A PANEL PRINTED IN THE FOURTH FORM (before #4470) is compared in that form: untouched and no theme change, it is
  // replaced; after the theme moves its fonts, that form cannot tell the theme from a designer, so it is kept, as before.
  const v4 = (old: N) => printV4(old).then((pr) => old.setSharedPluginData!('prism3', 'docPanelPrint', pr));
  const e = await run('v4 unchanged', false, { theme: false, age: v4 });
  ok(e.all.length === 1 && e.live.length === 1 && e.old.removed === true, `theme font/v4 unchanged: a panel printed in the fourth form, untouched and its fonts as drawn, is replaced`,
    `panels ${e.all.map((n) => n.name).join(' | ')}`);
  const f = await run('v4 themed', false, { age: v4 });
  ok(f.all.length === 2 && f.kept.length === 1 && f.kept[0] === f.old, `theme font/v4 themed: a fourth-form panel whose fonts the theme moved is kept, as before #4470 (the stated limit)`,
    `panels ${f.all.map((n) => n.name).join(' | ')}`);
}

/* ── #4513: a bold or italic is a person's only when a person set it on the panel ───────────────────────────────── */
section('#4513 … — a bold a panel inherits from a component is not a hand edit, and one set on the panel is, whatever its record');
{
  // Tag's panel, its blocks following their main components (`followMain`), redrawn three times: the review of #5925 found a
  // copy at every redraw once List item's label, or a text of `_Doc-block`, was bold in the component itself. The oldest
  // record (no form, #2968) is read by its words, so its panel's set is rebuilt first, and its bold rests on this check alone.
  // Mutations: the main component not read → every `#4513 inherited …`; an emphasis of any kind in the main excusing the
  // text → `#4513 own (italic over …)`; `emphasized` dropped from `panelUnedited` → `#4513 own (no form)`; the specimen
  // read → `#4513 specimen`.
  type Change = (old: N) => unknown;
  const d = componentDefs.find((x) => x.id === 'tag')!;
  const redraw = async (o: { listed?: boolean; codeStyle?: boolean; age?: (n: N) => Promise<string>; rebuilt?: boolean; theme?: boolean }, change: Change) => {
    liveInstances = o.listed !== false; styledTexts = true; blockMains = new Map();
    for (const k of Object.keys(THEME_FONTS)) delete THEME_FONTS[k];
    try {
      const p = page('\u21b3 #4513'), set = fakeSet(p, 'tag'), api = host([p], { codeStyle: o.codeStyle });
      await drawDocPanel(api, set, d, { names });
      const old = panelsOn(p)[0];
      if (o.age) old.setSharedPluginData!('prism3', 'docPanelPrint', await o.age(old));
      if (o.rebuilt) for (const sp of walk(old).filter((c) => c.name === 'specimen')) { const m = planMember(planCache.get('tag')![0] as never); m.children[0].children.push(mk('FRAME', 'added in the rebuild')); sp.children.splice(0); instanceOf(sp, m); sp.swapped = m.id; }
      if (o.theme) for (const s of ['S:title/md/strong', 'S:body/md/default']) THEME_FONTS[s] = { family: 'Display Serif', style: 'Regular' };
      const changed = change(old);
      let kept = 0;
      for (let k = 0; k < 3; k++) kept += (await drawDocPanel(api, set, d, { names })).kept.length;
      const all = panelsOn(p), live = all.filter((n) => tagOf(n).state === 'live');
      return { old, all, kept, changed, shown: live.flatMap(walk).filter((q) => q.type === 'TEXT' && q._emphasis).length };
    } finally { styledTexts = false; liveInstances = false; blockMains = undefined; for (const k of Object.keys(THEME_FONTS)) delete THEME_FONTS[k]; }
  };
  const nested = (n: N) => walk(n).filter((q) => q.type === 'INSTANCE' && q !== n && q.name !== 'specimen').flatMap(walk).filter((q) => q.type === 'TEXT');
  /** List item's label made `face` in its own component, as every block that nests one shows it. */
  const inItem = (face: string) => { for (const t of nested(blockMains!.get('Do-Dont')!)) t._emphasis = face; };
  /** `_Doc-block`'s own texts made `face`, its nested instances' left as they are. */
  const inBlock = (face: string) => { for (const m of blockMains!.values()) { const inner = new Set(nested(m)); for (const t of walk(m)) if (t.type === 'TEXT' && !inner.has(t)) t._emphasis = face; } };
  const both: Change = () => { inItem('Bold'); inBlock('Bold'); };
  const noForm = (n: N) => fingerprintOf(n as never);
  for (const [what, o, change] of [
    ['List item, overrides listed', {}, () => inItem('Bold')],
    ['List item, no overrides', { listed: false }, () => inItem('Bold')],
    ['_Doc-block, overrides listed', {}, () => inBlock('Bold')],
    ['_Doc-block in italic, no overrides', { listed: false }, () => inBlock('Italic')],
    ['third form', { age: printV3 }, both],
    ['fourth form', { age: printV4 }, both],
    ['no form', { listed: false, age: noForm, rebuilt: true }, both],
    ['a brand whose theme moved its fonts', { theme: true }, both],
    ['a brand with no code style', { codeStyle: false }, both],
  ] as [string, Parameters<typeof redraw>[0], Change][]) {
    const m = await redraw(o, change);
    ok(m.old.removed === true && m.all.length === 1 && m.kept === 0 && m.shown > 0, `#4513 inherited (${what}): redrawn three times, one panel and no copy, ${m.shown} of its texts showing the component's own`,
      `kept ${m.kept}; panels ${m.all.map((n) => n.name).join(' | ')}`);
  }
  const line = (old: N) => walk(old).find((c) => c.type === 'TEXT' && c.name === 'text' && String(c.characters).length > 20 && typeof c.textStyleId === 'string')!;
  const item = (old: N) => walk(old).filter((q) => /^item\d$/.test(String(q.name))).flatMap(walk).find((q) => q.type === 'TEXT' && typeof q.textStyleId === 'string')!;
  const setOn = (t: N, face: string): N => { t._emphasis = face; return t; };
  for (const [what, o, change] of [
    ['beside an inherited bold', {}, (old) => { inItem('Bold'); return setOn(line(old), 'Bold'); }],
    ['on an item, `_Doc-block` bold', {}, (old) => { inBlock('Bold'); return setOn(item(old), 'Bold'); }],
    ['italic over an inherited bold', {}, (old) => { inItem('Bold'); return setOn(item(old), 'Italic'); }],
    ['no form', { listed: false, age: noForm, rebuilt: true }, (old) => setOn(line(old), 'Bold')],
    ['no form, italic', { listed: false, age: noForm, rebuilt: true }, (old) => setOn(line(old), 'Italic')],
  ] as [string, Parameters<typeof redraw>[0], (old: N) => N][]) {
    const m = await redraw(o, change);
    ok(m.kept === 1 && m.all.length === 2 && m.all.includes(m.old) && tagOf(m.old).state === 'kept' && !!(m.changed as N)._emphasis,
      `#4513 own (${what}): set by hand, it keeps the panel aside once, "${m.old.name}"`, `kept ${m.kept}; panels ${m.all.map((n) => n.name).join(' | ')}`);
  }
  // The template's own words, bold in part there: the panel shows the same part, and the whole line bold is a person's.
  // Mutation: where an emphasis sits not read → `#4513 part`.
  {
    liveInstances = styledTexts = true; blockMains = new Map();
    const p = page('\u21b3 #4513 part'), set = fakeSet(p, 'tag'), api = host([p]);
    await drawDocPanel(api, set, d, { names });
    const find = (n: N) => walk(n).find((q) => q.type === 'TEXT' && q.name === 'heading')!;
    const t = find(panelsOn(p)[0]), twin = find(blockMains.get('Do-Dont')!);
    liveInstances = styledTexts = false; blockMains = undefined;
    const bold = (n: N, end: number) => { n.getStyledTextSegments = () => [{ start: 0, end, textStyleOverrides: textStyleOverrides('SEMANTIC_WEIGHT') }, { start: end, end: 7, textStyleOverrides: textStyleOverrides() }]; };
    bold(twin, 2); bold(t, 2);
    const same = await panelUnedited(api, panelsOn(p)[0]);
    bold(t, 7);
    ok(t.characters === twin.characters && same && !(await panelUnedited(api, panelsOn(p)[0])), `#4513 part: a word bold in the template is not an edit, and the whole line made bold is`);
  }
  let labels = 0;
  const m = await redraw({}, (old) => { for (const t of walk(old).filter((q) => q.name === 'specimen').flatMap(walk)) if (t.type === 'TEXT') { styleText(t, 'S:body/md/default'); t._emphasis = 'Bold'; labels++; } });
  ok(labels > 0 && m.old.removed === true && m.all.length === 1 && m.kept === 0, `#4513 specimen: ${labels} bold labels in the example components are the set's, and leave no copy`, `kept ${m.kept}`);
}

/* ── format due: a panel behind PANEL_FORMAT on a set otherwise current (#3205) ───────────────────────────── */
section('format due/… — Update file offers and redraws a panel drawn by an older format, its set current (#3205)');
{
  // The template file after #3318 (2026-11-02): Dialog's set up to date, its ledger entry written before entries carried
  // a panel format, its panel drawn by format 6 (2026-11-13) with every specimen collapsed. Update file's own path, on the strict host:
  // the ledger read decides which sets are due, the scoped check reads only those, and the apply acts on what it read.
  const run = async (label: string, edit?: (old: N) => void, block = false) => {
    const p = page(`↳ format due ${label}`);
    const { api, sets } = await buildAll(p, ['button', 'button-group', 'divider', 'flush-icon-button', 'dialog']);
    const set = sets[sets.length - 1];
    p.appendChild!(mk('COMPONENT', 'icon/close', [], { x: -4000, y: 0, _w: 24, _h: 24 }));
    for (const m of set.children) members.set(String(m.id), m);
    const panels = host([p]);
    const uh = fixHostMethods({ ...api, root: fixHostMethods({ ...(api.root as object), findAllWithCriteria: (c: never) => labelHost(panels).root.findAllWithCriteria(c) }) }) as unknown as UpdateHost & PanelApi & FurnitureApi;
    const d = componentDefs.find((x) => x.id === 'dialog')!;
    await drawDocPanel(uh, set, d, { names });
    const old = panelsOn(p)[0];
    const at = { x: Number(old.x), y: Number(old.y) };
    // Aged to what the template holds: format 6, the last draw that wrote widths Figma drops, its specimens hugging with
    // no floor, as the owner found them on 2026-11-13.
    old.setSharedPluginData!('prism3', 'docPanelPlan', old.getSharedPluginData!('prism3', 'docPanelPlan').replace(/^\d+:/, '6:'));
    for (const sp of walk(old).filter((c) => c.name === 'specimen')) { sp.layoutSizingHorizontal = 'HUG'; hostWrite(() => { sp.minWidth = undefined; }); }
    const was = walk(old).find((c) => c.name === 'specimen')!.absoluteBoundingBox!.width;
    edit?.(old);
    // #3349 review: a panel whose last draw was BLOCKED. A layer sits where the sheet goes, so the redraw that tried to
    // replace the format-5 panel was refused: no panel on the page, the blocked record written (`writeBlocked`).
    if (block) {
      p.appendChild!(mk('FRAME', 'Notes', [], { x: at.x, y: at.y, _w: 400, _h: 200 }));
      old.remove!();
      const rb = await drawDocPanel(uh, set, d, { names });
      if (rb.drawn || !String(p.getSharedPluginData!('prism3', 'docPanelBlocked'))) throw new Error(`premise: the blocked draw was not refused (${rb.skipped.join('; ')})`);
    }
    // The file's ledger: Dialog's entry as the plugin wrote it before #3205's fix, its set's def and engine today's.
    const data = new Map<string, string>();
    const file = { getPluginData: (k: string) => data.get(k) ?? '', setPluginData: (k: string, v: string) => { data.set(k, v); } };
    recordSets(file, { dialog: entryFor(d) });
    // Today's entry, as `main.ts`'s `ledgerNow` makes it with the panels on: Dialog leads its family, so it carries the
    // panel format.
    const now = (id: string): LedgerEntry | null => (id === 'dialog' ? { ...entryFor(d), panel: PANEL_FORMAT } : null);
    const read = dueOf(readLedger(file), ['dialog'], now);
    // The checklist ticks the due sets (`defaultTicks`), and the scoped check reads only those.
    const ticked = Object.keys(read).filter((id) => read[id].state === 'due');
    const targets: UpdateTarget[] = ticked.map((id) => ({ def: id, plans: plansOf(id), doc: { def: componentDefs.find((x) => x.id === id)!, names } }));
    const pre = await previewUpdate(uh, targets);
    const checked = pre.sets.map((x, i) => checkedSetOf(x, targets[i].def));
    const furnish = async (def: string) => furnishUpdate(uh, { outcomes: [{ def }] }, targets, (s0, id) => drawDocPanel(uh, s0 as unknown as PNode, componentDefs.find((x) => x.id === id)!, { names }));
    // The apply runs on the sets the check read and did not block (`updatableOf`); none, and Update file runs no apply.
    let outcomes: { def: string; refused: boolean }[] = [];
    if (checked.some((c) => !c.blocked)) {
      const r = await applyUpdate(uh as never, uh as never, targets, previewHashOf(pre), { furnish });
      outcomes = r.outcomes.map((o) => ({ def: o.def, refused: !!o.refused }));
      // And records each set it acted on with today's entry, as `main.ts` does.
      recordSets(file, Object.fromEntries(r.outcomes.filter((o) => !o.refused).map((o) => [o.def, now(o.def)!])));
    }
    const after = dueOf(readLedger(file), ['dialog'], now);
    const blockedRec = String(p.getSharedPluginData!('prism3', 'docPanelBlocked'));
    const all = panelsOn(p);
    const live = all.filter((n) => tagOf(n).state === 'live');
    const specs = live[0] ? walk(live[0]).filter((c) => c.name === 'specimen') : [];
    return { read, checked, due: pre.sets[0]?.furniture?.panels, all, live, kept: all.filter((n) => tagOf(n).state === 'kept'), old, at, was, specs, after, outcomes, blockedRec };
  };
  const a = await run('untouched');
  ok(a.was < DIALOG_WIDTH / 2 && JSON.stringify(a.read.dialog) === '{"state":"due","reason":"panel"}'
    && a.checked.length === 1 && a.checked[0].def === 'dialog' && a.checked[0].blocked === false && a.checked[0].upToDate === false && a.due === 1,
    `format due/offered: Dialog's set current, its panel at format 6 (${a.was}px example): the ledger read lists it due for its panel, and the check offers its panel`,
    `read ${JSON.stringify(a.read)}, checked ${JSON.stringify(a.checked)}, panels ${a.due}`);
  ok(a.all.length === 1 && a.live.length === 1 && a.live[0] !== a.old && a.old.removed === true && Number(a.live[0].x) === a.at.x && Number(a.live[0].y) === a.at.y
    && !String(a.live[0].name).endsWith('(edited)') && a.specs.length > 0
    && a.specs.every((c) => c.layoutSizingHorizontal === 'FILL' && c.absoluteBoundingBox!.width === 560 && !Number(c._dropped ?? 0))
    && a.live[0].getSharedPluginData!('prism3', 'docPanelPlan').startsWith(`${PANEL_FORMAT}:`),
    `format due/redrawn: one apply redraws it in place, each of its ${a.specs.length} specimens 560 wide, filling its stage, no width written to it`,
    `panels ${a.all.map((n) => n.name).join(' | ')}; specimens ${a.specs.map((c) => `${c.layoutSizingHorizontal} ${c.absoluteBoundingBox!.width} min ${c.minWidth}`).join(', ')}`);
  ok(JSON.stringify(a.after.dialog) === '{"state":"current"}', `format due/recorded: after the apply, the ledger reads the set current (${JSON.stringify(a.after.dialog)})`);
  // A panel edited by hand is offered too, and kept (#3317): the redraw draws a new one beside it, the edit intact.
  const b = await run('edited', (old) => { walk(old).find((c) => c.type === 'TEXT' && String(c.characters).length > 20)!.characters = 'Our dialogs always confirm before deleting.'; });
  ok(JSON.stringify(b.read.dialog) === '{"state":"due","reason":"panel"}' && b.due === 1 && b.all.length === 2 && b.live.length === 1 && b.kept.length === 1 && b.kept[0] === b.old
    && String(b.old.name).endsWith(' (edited)') && texts(b.old).includes('Our dialogs always confirm before deleting.'),
    `format due/edited kept: a hand-edited panel at format 6 is offered, and the apply keeps it as "${b.old.name}", its edit intact`,
    `read ${JSON.stringify(b.read)}, panels ${b.all.map((n) => n.name).join(' | ')}`);
  // #3349 review, "due forever": a lead set with no recorded format whose last panel draw was blocked, the blocker still
  // there. The ledger read lists it due for its panel, and the check finds no panel to draw (`docPanelDue` is 0 while
  // blocked), so it offers no panel, and the set is not blocked. Update file's apply runs on every ticked set the check did not
  // block (`updatableOf`), so it acts on this one, and `main.ts` records it with today's format (`test-build-completed.ts`,
  // `format due/recorded by main`). The next read is current: offered once, never again while the blocker stays.
  // Mutation: the check blocking a set whose panel draw is blocked (a blocker pushed to `preview.blockers`), so Update
  // file runs no apply on it and it reads due on every check → `format due/blocked`.
  const c = await run('blocked', undefined, true);
  const again = Object.keys(c.after).filter((id) => c.after[id].state === 'due');
  ok(JSON.stringify(c.read.dialog) === '{"state":"due","reason":"panel"}' && c.checked.length === 1 && c.checked[0].blocked === false
    && !c.due && c.all.length === 0 && c.blockedRec !== '' && JSON.stringify(c.outcomes) === '[{"def":"dialog","refused":false}]'
    && JSON.stringify(c.after.dialog) === '{"state":"current"}' && again.length === 0,
    `format due/blocked: a lead set whose panel draw is still blocked is offered once, the apply acts on it without drawing, and the next read is current, so it is not offered again`,
    `read ${JSON.stringify(c.read)}, checked ${JSON.stringify(c.checked)}, panels ${c.due}, on page ${c.all.length}, outcomes ${JSON.stringify(c.outcomes)}, after ${JSON.stringify(c.after)}`);
}

/* ── #4097: a panel that reads unedited is recorded again in the current print form by an Update ─────────────── */
section('#4097/… — Update records an unedited older-form panel again, and never one a designer edited');
{
  // A usage panel drawn from today's plan (so not due, and never redrawn) whose print is in the fourth form, as every panel
  // drawn before #4470 is. An Update that runs on its set writes the fifth form beside it, in place: the same node, its
  // plan and name untouched. An edited panel's print is left as recorded, so the edit still reads. Mutations
  // (`update-apply.ts`, the pre-pass before the first write): the `rerecordDocPanels` call dropped → `#4097/rerecorded`;
  // (`doc-panel.ts`) `rerecordPrint`'s `printMatches` guard dropped → `#4097/edited kept`.
  // The spec panel's call and which set's panels are re-recorded are held by the next section (`#4097/spec…`).
  const run = async (label: string, edit?: (old: N) => void) => {
    const p = page(`↳ #4097 ${label}`);
    const { api, sets } = await buildAll(p, ['button', 'button-group', 'divider', 'flush-icon-button', 'dialog']);
    const set = sets[sets.length - 1];
    p.appendChild!(mk('COMPONENT', 'icon/close', [], { x: -4000, y: 0, _w: 24, _h: 24 }));
    for (const m of set.children) members.set(String(m.id), m);
    const panels = host([p]);
    const uh = fixHostMethods({ ...api, root: fixHostMethods({ ...(api.root as object), findAllWithCriteria: (c: never) => labelHost(panels).root.findAllWithCriteria(c) }) }) as unknown as UpdateHost & PanelApi & FurnitureApi;
    const d = componentDefs.find((x) => x.id === 'dialog')!;
    await drawDocPanel(uh, set, d, { names });
    const old = panelsOn(p)[0];
    const v4 = await printV4(old);
    old.setSharedPluginData!('prism3', 'docPanelPrint', v4);
    edit?.(old);
    const targets: UpdateTarget[] = [{ def: 'dialog', plans: plansOf('dialog'), doc: { def: d, names } }];
    const pre = await previewUpdate(uh, targets);
    const res = await applyUpdate(uh as never, uh as never, targets, previewHashOf(pre), {});
    return { old, v4, pre, res, all: panelsOn(p), now: String(old.getSharedPluginData!('prism3', 'docPanelPrint')) };
  };
  const a = await run('unedited');
  ok(a.v4.startsWith('4:') && !a.pre.sets[0]?.furniture?.panels,
    `#4097 premise: the panel is in the fourth form and its plan is current, so the check offers no panel (${a.v4.slice(0, 2)}, ${a.pre.sets[0]?.furniture?.panels})`);
  ok(a.now.startsWith('5:') && a.now === await panelPrint(a.old) && a.old.removed !== true && a.all.length === 1 && a.all[0] === a.old && a.res.rerecorded === 1,
    `#4097/rerecorded: an Update that reads the panel unedited writes its print in the fifth form, in place, on the same node (${a.now.slice(0, 2)}, ${a.all.length} panel(s), rerecorded ${a.res.rerecorded})`);
  ok(a.res.outcomes.every((o) => o.updated.length === 0 && !o.refused) && !String(a.old.name).endsWith('(edited)'),
    `#4097/no claim: the re-record is not counted as a write: no member updated, no outcome refused, the panel's name unchanged (${JSON.stringify(a.res.outcomes.map((o) => o.updated.length))})`);
  const b = await run('edited', (old) => { walk(old).find((c) => c.type === 'TEXT' && String(c.characters).length > 20)!.characters = 'Our dialogs always confirm before deleting.'; });
  ok(b.now === b.v4 && !b.res.rerecorded && texts(b.old).includes('Our dialogs always confirm before deleting.'),
    `#4097/edited kept: a panel a designer edited keeps the print it was recorded with, so the edit still reads (${b.now.slice(0, 2)}, rerecorded ${b.res.rerecorded})`);
}

/* ── #4097 (review of #5512): the spec panel's half, and only the written set's panels ─────────────────────── */
section('#4097/spec… — Update records a spec panel again, and only the panels of a set it writes');
{
  // Both halves of the pre-pass, on one page of two sets (Button, whose updates the designer turned off or not, and Dialog,
  // which the Update writes): each set holds a usage panel and a spec panel whose prints are aged to the fourth form.
  // EXPECTED is stated from the claim, not read from the code: after one Update, Dialog's two panels hold the fifth form
  // on the same nodes and Button's, a set the run does not write, keep the fourth. Mutations: the `rerecordSpecPanels`
  // call dropped (`update-apply.ts`) → `#4097/spec rerecorded`; the `tag.set === String(set.id ?? '')` check dropped from
  // `rerecordDocPanels` → `#4097/only written`; the same check dropped from `rerecordSpecPanels` → `#4097/only written` too (Button's spec panel).
  const specPanelsOn = (pg: N): N[] => pg.children.filter((c) => c.getSharedPluginData!('prism3', 'specPanel'));
  const specTag = (n: N) => JSON.parse(n.getSharedPluginData!('prism3', 'specPanel')) as { def: string; set: string; state: string };
  const run = async (edit?: (spec: N) => void) => {
    const p = page(`↳ #4097 spec${edit ? ' edited' : ''}`);
    const { api, sets } = await buildAll(p, ['button', 'button-group', 'divider', 'flush-icon-button', 'dialog']);
    const dialogSet = sets[sets.length - 1], buttonSet = sets[0];
    p.appendChild!(mk('COMPONENT', 'icon/close', [], { x: -4000, y: 0, _w: 24, _h: 24 }));
    for (const m of dialogSet.children) members.set(String(m.id), m);
    const panels = host([p]);
    const uh = fixHostMethods({ ...api, root: fixHostMethods({ ...(api.root as object), findAllWithCriteria: (c: never) => labelHost(panels).root.findAllWithCriteria(c) }) }) as unknown as UpdateHost & PanelApi & FurnitureApi;
    const d = componentDefs.find((x) => x.id === 'dialog')!, bd = componentDefs.find((x) => x.id === 'button')!;
    await drawDocPanel(uh, dialogSet, d, { names });
    // Button's panel goes right of its set: the sets after it are moved out of the way, as Update file's room-making does.
    for (const x of sets.slice(1, -1)) x.x = Number(x.x) + 20000;
    await drawDocPanel(uh, buttonSet, bd, { names });
    await drawSpecPanel(uh as unknown as SpecApi, dialogSet, d);
    await drawSpecPanel(uh as unknown as SpecApi, buttonSet, bd);
    const usageOf = (set: N) => panelsOn(p).find((n) => tagOf(n).set === set.id && tagOf(n).state === 'live')!;
    const specOf = (set: N) => specPanelsOn(p).find((n) => specTag(n).set === set.id && specTag(n).state === 'live')!;
    const aged = { du: usageOf(dialogSet), ds: specOf(dialogSet), bu: usageOf(buttonSet), bs: specOf(buttonSet) };
    const was: Record<string, string> = {};
    for (const [k, [n, key]] of Object.entries({ du: [aged.du, 'docPanelPrint'], ds: [aged.ds, 'specPanelPrint'], bu: [aged.bu, 'docPanelPrint'], bs: [aged.bs, 'specPanelPrint'] } as Record<string, [N, string]>)) {
      was[k] = await printV4(n);
      n.setSharedPluginData!('prism3', key, was[k]);
    }
    edit?.(aged.ds);
    writeUpdatesOff(buttonSet, 'designer');
    const targets: UpdateTarget[] = [{ def: 'button', plans: plansOf('button'), doc: { def: bd, names } }, { def: 'dialog', plans: plansOf('dialog'), doc: { def: d, names } }];
    const pre = await previewUpdate(uh, targets);
    const res = await applyUpdate(uh as never, uh as never, targets, previewHashOf(pre), {});
    const now = (n: N, key: string) => String(n.getSharedPluginData!('prism3', key));
    return { aged, was, res, du: now(aged.du, 'docPanelPrint'), ds: now(aged.ds, 'specPanelPrint'), bu: now(aged.bu, 'docPanelPrint'), bs: now(aged.bs, 'specPanelPrint'), usage: panelsOn(p).length, spec: specPanelsOn(p).length };
  };
  const a = await run();
  ok(a.was.ds.startsWith('4:') && a.was.bs.startsWith('4:') && a.usage === 2 && a.spec === 2,
    `#4097 spec premise: both sets hold a usage and a spec panel, their prints in the fourth form (${a.was.ds.slice(0, 2)}, ${a.usage} usage, ${a.spec} spec)`);
  ok(a.ds.startsWith('5:') && a.ds === await panelPrint(a.aged.ds) && a.aged.ds.removed !== true && a.spec === 2,
    `#4097/spec rerecorded: an Update that reads the spec panel unedited writes its print in the fifth form, in place, on the same node (${a.ds.slice(0, 2)}, ${a.spec} spec panels)`);
  ok(a.du.startsWith('5:') && a.bu === a.was.bu && a.bs === a.was.bs,
    `#4097/only written: with Button's updates off, only Dialog's usage panel is recorded again; Button's usage panel and spec panel keep the fourth form (${a.du.slice(0, 2)}, ${a.bu.slice(0, 2)}, ${a.bs.slice(0, 2)})`);
  const b = await run((sp) => { walk(sp).find((c) => c.type === 'TEXT' && String(c.characters).length > 20)!.characters = 'Our specs always list the focus ring.'; });
  ok(b.ds === b.was.ds && b.du.startsWith('5:'),
    `#4097/spec edited kept: a spec panel a designer edited keeps the print it was recorded with, so the edit still reads (${b.ds.slice(0, 2)})`);
}

/* ── orphan: a deleted set's panels before its def is built again ─────────────────────────────────────── */
section('orphan/… — a set deleted, its def built again');
{
  const def = componentDefs.find((d) => d.id === 'tag')!;
  const p = page('↳ Orphans');
  const api = host([p]);
  const one = fakeSet(p, 'tag', 0, 0);
  await drawDocPanel(api, one, def, { names });
  const two = fakeSet(p, 'tag', 0, 4000);
  await drawDocPanel(api, two, def, { names });
  const [plain, edited] = panelsOn(p);
  const line = walk(edited).find((c) => c.type === 'TEXT' && c.name === 'text' && String(c.characters).length > 20)!;
  line.characters = 'Our team uses tags for filters only.';
  one.remove!(); two.remove!();
  const n = await clearOrphanPanels(api, p, 'tag');
  ok(n === 1 && plain.removed === true && !edited.removed && panelsOn(p).length === 1 && texts(edited).includes('Our team uses tags for filters only.'),
    `orphan/edited kept: the unedited panel goes (${n}), the one a designer edited stays, its edit intact`);
}

/* ── seat: a new set is seated with room for its panel ─────────────────────────────────────────────────── */
section('seat/… — a new set is seated where its panel fits');
{
  const p = page('↳ Seat');
  p.appendChild!(mk('FRAME', '_section-header', [], { x: 0, y: -300, _w: 3000, _h: 200 }));
  fakeSet(p, 'badge', 0, 0, 600, 400);
  fakeSet(p, 'divider', 1400, 0, 600, 400);
  const set = fakeSet(p, 'tag', 760, 0, 300, 400);
  seatNewSet(set as unknown as XNode, 'tag', 600);
  const r = await drawDocPanel(host([p]), set, componentDefs.find((d) => d.id === 'tag')!, { names });
  ok(r.drawn && Number(set.x) === 2160, `seat/room for the panel: the set skips the gap its panel would not fit in, to ${set.x}, and its panel is drawn (${r.skipped.join('; ')})`);
}

/* ── template: `_Doc-block` as Set up file builds it ───────────────────────────────────────────────────── */
section('template/… — `_Doc-block`');
{
  /** THE BRAND'S TYPE, AS THE HOST HOLDS IT (#5250): a styled text reads its style's size and line height live, as a
   *  Figma text in a text style does, so changing a style here moves every text in it. Typed from the default brand's
   *  emission (`out/prism3.tokens.json`): label 12/14/18px at 115% (snug), body 12/14/16/18px at 150% (normal). */
  const TYPE: Record<string, { fontSize: number; lineHeight: { unit: string; value: number } }> = Object.fromEntries([
    ...[['xs', 12], ['sm', 14], ['md', 16], ['lg', 18]].map(([z, px]) => [`body/${z}/default`, { fontSize: px as number, lineHeight: { unit: 'PERCENT', value: 150 } }]),
    ...[['sm', 12], ['md', 14], ['lg', 18]].map(([z, px]) => [`label/${z}/emphasis`, { fontSize: px as number, lineHeight: { unit: 'PERCENT', value: 115 } }]),
  ]);
  const liveType = (t: N, id: string): void => {
    const name = id.replace(/^S:/, '');
    for (const f of ['fontSize', 'lineHeight'] as const) Object.defineProperty(t, f, { configurable: true, enumerable: true, get: () => TYPE[name]?.[f], set: () => { throw new Error(`${String(t.name)}: ${f} set over its text style`); } });
  };
  const made: N[] = [];
  const memberSet = (name: string, member: string, text: string) => mk('COMPONENT_SET', name, [mk('COMPONENT', member, [], { createInstance: () => { const i = prism3Instance(text); i.main = name; return i; } })]);
  const libs = [memberSet('badge', 'type=count, emphasis=bold, tone=neutral', 'count'), memberSet('tag', 'type=select, selection=unselected, size=small, state=rest', 'label'), memberSet('list-item', 'type=unordered, size=small', LIST_ITEM_TEXT), memberSet('divider', 'orientation=horizontal, inset=none', 'rule')];
  const props: { name: string; type: string; value: unknown }[] = [];
  // The host's rule (#2902): a node is FILL only inside an auto-layout parent, so FILL set before the append throws.
  const fillRule = (n: N): N => {
    let v: unknown;
    Object.defineProperty(n, 'layoutSizingHorizontal', {
      get: () => v, enumerable: true,
      set: (x: unknown) => { if (x === 'FILL' && !(n.parent as N | undefined)?.layoutMode) throw new Error(`${String(n.name)}: FILL outside an auto-layout parent`); v = x; },
    });
    return n;
  };
  const api = (sets: N[], themed: boolean) => ({
    root: { findAllWithCriteria: () => sets },
    createComponent: () => { const c = mk('COMPONENT', 'Component'); made.push(c); return c; },
    createFrame: () => fillRule(mk('FRAME', 'Frame')),
    createText: () => { const t = fillRule(mk('TEXT', 'Text')); t.setTextStyleIdAsync = async (id: string) => { t.textStyleId = id; liveType(t, id); }; return t; },
    loadFontAsync: async () => {},
    combineAsVariants: (nodes: N[], parent: N) => { const s = mk('COMPONENT_SET', 'Set', nodes); parent.appendChild!(s); s.addComponentProperty = (name: string, type: string, value: unknown) => { props.push({ name, type, value }); return `${name}#${props.length}`; }; return s; },
    getLocalTextStylesAsync: async () => ['title/xs/strong', 'title/sm/strong', 'title/md/strong', 'body/xs/default', 'body/sm/default', 'body/md/default', 'body/lg/default', 'label/sm/emphasis', 'label/md/emphasis', 'label/lg/emphasis'].map((n) => ({ id: `S:${n}`, name: n, fontName: { family: 'Inter', style: 'Regular' } })),
    variables: { getLocalVariablesAsync: async () => (themed ? VARS : []), setBoundVariableForPaint: (p: object, _f: string, v: { id: string }) => ({ ...p, boundVariables: { color: { id: v.id } } }) },
  }) as unknown as DocBlockApi;
  const empty = page('↳ File Components');
  const none = await ensureDocBlock(api([], false), empty as never);
  ok(none.status === 'skipped' && ['badge', 'tag', 'list-item', 'divider', 'theme'].every((m) => none.missing.includes(m)) && !empty.children.length,
    `template/needs: nothing built, missing ${none.missing.join(', ')}`);
  const fc = page('↳ File Components');
  const r = await ensureDocBlock(api(libs, true), fc as never);
  const set = fc.children.find((c) => c.type === 'COMPONENT_SET');
  const variants = (set?.children ?? []).map((c) => String(c.name));
  const want = TYPES.flatMap((t) => SIZES.map((s) => `Type=${t}, Size=${s}`));
  ok(r.status === 'built' && set?.name === '_Doc-block' && variants.join('|') === want.join('|'), `template/variants: ${variants.length} variants, Type × Size`);
  ok(['Top padding:BOOLEAN', 'Bottom padding:BOOLEAN', 'Caption:BOOLEAN', 'Specimen:INSTANCE_SWAP'].every((x) => props.some((p) => `${p.name}:${p.type}` === x)), `template/properties: ${props.map((p) => `${p.name} (${p.type})`).join(', ')}`);
  for (const t of TYPES) {
    const v = set?.children.find((c) => c.name === `Type=${t}, Size=sm`);
    const layers = new Set(v ? walk(v).map((c) => String(c.name)) : []);
    const lacking = LAYERS[t].filter((l) => !layers.has(l));
    ok(!!v && !lacking.length, `template/${t}: layers ${LAYERS[t].join(', ')}`, `missing ${lacking.join(', ')}`);
  }
  const nested = (t: string) => walk(set!.children.find((c) => c.name === `Type=${t}, Size=sm`)!).filter((c) => c.type === 'INSTANCE').map((c) => String(c.main ?? ''));
  ok(nested('Part-marker').includes('badge') && nested('Chips').filter((m) => m === 'tag').length === 16 && nested('Do-Dont').filter((m) => m === 'list-item').length === 8 && nested('Divider').includes('divider'),
    'template/prism3: Badge, Tag, List.Item and Divider instances');
  // #2944: the build reads the sets it nests and adds nothing to them. Each still holds its one member, by the name
  // the fixture gave it, and nothing else.
  const libMembers = libs.map((l) => `${String(l.name)}: ${l.children.map((c) => String(c.name)).join(' | ')}`);
  ok(JSON.stringify(libMembers) === JSON.stringify(['badge: type=count, emphasis=bold, tone=neutral', 'tag: type=select, selection=unselected, size=small, state=rest', 'list-item: type=unordered, size=small', 'divider: orientation=horizontal, inset=none']),
    `template/reads only: the Badge, Tag, List.Item and Divider sets each keep their one member (${libMembers.join('; ')})`);
  // The template's own text, not the nested components' (they bind their own).
  const own = (n: N): N[] => [n, ...(n.type === 'INSTANCE' ? [] : n.children.flatMap(own))];
  const ownTexts = own(set!).filter((c) => c.type === 'TEXT');
  const unbound = ownTexts.filter((c) => !(c.fills as { boundVariables?: unknown }[])[0]?.boundVariables || !c.textStyleId);
  ok(ownTexts.length >= 24 && !unbound.length, `template/tokens: each of ${ownTexts.length} texts binds a color variable and takes a text style`, unbound.slice(0, 3).map((c) => String(c.name)).join(', '));
  // #5205 (owner decision A, 2026-12-09): THE HEADING BINDS BY WEIGHT INTENT, NOT BY NAME. `bold`, the heaviest title role
  // the file ships at or above default, through the engine's `resolveWeightIntent` (the rule `code-input` uses). Three
  // files, three answers, as literals: one shipping title at 400/500/600 binds strong; a Prism3 file, whose Instrument
  // Serif title ships 400 only (decision 3), binds default and reports no miss; one whose heaviest title is 500 binds
  // emphasis. Mutations that fail here BY NAME: binding `STYLE.heading` by name → the prism3 and emphasis rows; the
  // lightest role picked instead of the heaviest → the strong and emphasis rows.
  {
    const TIERS = ['xs', 'sm', 'md'];
    const OTHER = ['body/xs/default', 'body/sm/default', 'body/md/default', 'body/lg/default', 'label/sm/emphasis', 'label/md/emphasis', 'label/lg/emphasis'];
    const headingsWith = async (titleRoles: string[]): Promise<{ bound: string; misses: string[] }> => {
      const names = [...TIERS.flatMap((t) => titleRoles.map((r) => `title/${t}/${r}`)), ...OTHER];
      const a = api(libs, true) as unknown as Record<string, unknown>;
      a.getLocalTextStylesAsync = async () => names.map((n) => ({ id: `S:${n}`, name: n, fontName: { family: 'Inter', style: 'Regular' } }));
      const pg = page('↳ File Components');
      const res = await ensureDocBlock(a as unknown as DocBlockApi, pg as never);
      const st = pg.children.find((c) => c.type === 'COMPONENT_SET');
      const bound = ['sm', 'md', 'lg'].map((z) => String(st?.children.find((c) => c.name === `Type=Heading, Size=${z}`)?.children.find((c) => c.name === 'text')?.textStyleId ?? 'none').replace(/^S:/, '')).join(', ');
      return { bound, misses: res.misses };
    };
    const strong = await headingsWith(['default', 'emphasis', 'strong']);
    ok(strong.bound === 'title/xs/strong, title/sm/strong, title/md/strong' && !strong.misses.length,
      `#5205 template/heading weight: a file shipping title at 400/500/600 still binds strong — bound ${strong.bound}; misses ${strong.misses.join(', ') || 'none'}`);
    const p3 = await headingsWith(['default']);
    ok(p3.bound === 'title/xs/default, title/sm/default, title/md/default' && !p3.misses.length,
      `#5205 template/heading weight: a Prism3 file, title at 400 only, binds default with no miss — bound ${p3.bound}; misses ${p3.misses.join(', ') || 'none'}`);
    const medium = await headingsWith(['default', 'emphasis']);
    ok(medium.bound === 'title/xs/emphasis, title/sm/emphasis, title/md/emphasis' && !medium.misses.length,
      `#5205 template/heading weight: a file whose heaviest title is emphasis binds emphasis — bound ${medium.bound}; misses ${medium.misses.join(', ') || 'none'}`);
  }
  const rules = own(set!).filter((c) => c.name === 'rule' || c.name === 'stage');
  ok(rules.length && rules.every((c) => (c.fills as { boundVariables?: unknown }[])[0]?.boundVariables), `template/tokens: the Do / Don't rules and the specimen stage bind theirs (${rules.length})`);
  // The layers that fill the block's width (#2902), written out here, and Field's label, which grows to its text.
  const FILLS: Record<string, string[]> = { Field: ['row'], 'Do-Dont': ['columns'], Chips: ['chips'] };
  const notFilled = (): string[] => (set?.children ?? []).flatMap((v) => {
    const t = String(v.name).replace(/^Type=([^,]+),.*$/, '$1');
    const bad = ['top-padding', 'bottom-padding', ...(FILLS[t] ?? [])].filter((l) => v.children.find((c) => c.name === l)?.layoutSizingHorizontal !== 'FILL').map((l) => `${String(v.name)} ${l}`);
    const label = t === 'Field' ? v.children.find((c) => c.name === 'row')?.children.find((c) => c.name === 'label-cell')?.children.find((c) => c.name === 'label') : undefined;
    return [...bad, ...(t === 'Field' && (label?.textAutoResize !== 'HEIGHT' || label?.width !== 120) ? [`${String(v.name)} label (${String(label?.textAutoResize)}, ${String(label?.width)})`] : [])];
  });
  const built = notFilled();
  ok(!built.length, 'template/fill: the padding spacers, Field\'s row, Do-Dont\'s columns and Chips\' chips FILL the block in every variant, and Field\'s label grows to its text at the label column', built.slice(0, 4).join('; '));
  const ids = (set?.children ?? []).map((c) => c.id).join('|');
  // A set built before #2902: those layers at their old sizing, the label at a fixed 1px; and before #5250, the label
  // straight in its row, with no cell.
  for (const v of set?.children ?? []) for (const c of v.children) {
    if (['top-padding', 'bottom-padding'].includes(String(c.name))) c.layoutSizingHorizontal = 'FIXED';
    if (['row', 'columns', 'chips'].includes(String(c.name))) c.layoutSizingHorizontal = 'HUG';
    const cell = c.name === 'row' ? c.children.find((k) => k.name === 'label-cell') : undefined;
    const label = cell?.children.find((k) => k.name === 'label');
    if (cell && label) { c.insertChild!(0, label); cell.remove!(); label.textAutoResize = 'NONE'; }
  }
  // And hand edits the repair must leave alone: a fill and a vertical sizing on each layer it repairs, and a decoy `row`
  // and `columns` inside a nested List.Item instance, which is that component's, not the block's.
  const HAND = [{ type: 'SOLID', hand: true }];
  const handEdited: N[] = [];
  for (const v of set?.children ?? []) for (const c of v.children) {
    if (![...['top-padding', 'bottom-padding'], 'row', 'columns', 'chips'].includes(String(c.name))) continue;
    c.fills = HAND; c.layoutSizingVertical = 'FIXED'; handEdited.push(c);
  }
  const nestedItem = walk(set!).find((c) => c.type === 'INSTANCE' && c.main === 'list-item')!;
  const decoys = ['row', 'columns'].map((name) => { const d = mk('FRAME', name, [], { layoutSizingHorizontal: 'HUG' }); nestedItem.appendChild!(d); return d; });
  const again = await ensureDocBlock(api(libs, true), fc as never);
  ok(again.status === 'present' && fc.children.filter((c) => c.type === 'COMPONENT_SET').length === 1, 'template/idempotent: a second run builds nothing');
  const repaired = notFilled();
  ok(!repaired.length && (again.repaired ?? 0) > 0 && fc.children.find((c) => c.type === 'COMPONENT_SET') === set && (set?.children ?? []).map((c) => c.id).join('|') === ids,
    `template/repair: a set built before the fix is brought up to date in place, the same set and members (${again.repaired} layers)`, repaired.slice(0, 4).join('; '));
  const touched = handEdited.filter((c) => c.fills !== HAND || c.layoutSizingVertical !== 'FIXED').map((c) => `${String((c.parent as N).name)} ${String(c.name)}`);
  ok(handEdited.length >= 48 && !touched.length, `template/repair leaves hand edits: the fill and vertical sizing on all ${handEdited.length} repaired layers survive`, touched.slice(0, 3).join('; '));
  ok(decoys.every((d) => d.layoutSizingHorizontal === 'HUG'), 'template/repair stays out of nested instances: a "row" and a "columns" inside List.Item are untouched');
  const third = await ensureDocBlock(api(libs, true), fc as never);
  ok(third.status === 'present' && third.repaired === 0, `template/repair idempotent: a set already right is left as it is (${third.repaired})`);

  /* ── first line: the label, the disc and the description's first line on one center (#5250) ─────────────── */
  section('first line/… — the part label, its disc and the description\'s first line share one center (#5250, owner decision C)');
  {
    // THE ORACLE, typed here and never read off the plugin: each style's line box in px (size × line height, from `TYPE`'s
    // literals) and its font size; the label column 120, the disc 20, the gaps 8 (disc to block) and 16 (label to
    // description), the panel's 24 padding. The layout is this file's own: a horizontal frame's child starts at the top
    // padding, moved down by half (CENTER) or all (MAX) of the spare height; a vertical frame's after its shown siblings.
    // A text's height is its lines (`wrapOf`) times its line box. Only the first line counts: its center is the text's top
    // plus half a line box.
    const LINE: Record<string, number> = { 'label/sm/emphasis': 13.8, 'label/md/emphasis': 16.1, 'label/lg/emphasis': 20.7, 'body/sm/default': 21, 'body/md/default': 24, 'body/lg/default': 27 };
    const EM: Record<string, number> = { 'label/sm/emphasis': 12, 'label/md/emphasis': 14, 'label/lg/emphasis': 18, 'body/sm/default': 14, 'body/md/default': 16, 'body/lg/default': 18 };
    const COLUMN = 120, DISC = 20, ENTRY = 8, FIELD = 16, PAD = 24, TOL = 0.5;
    const styleOf = (n: N): string => String(n.textStyleId ?? '').replace(/^S:/, '');
    const shown = (n: N): N[] => n.children.filter((c) => c.visible !== false && c.layoutPositioning !== 'ABSOLUTE');
    let room = new Map<N, number>();
    const hOf = (n: N): number => {
      if (n.type === 'TEXT') return wrapOf(String(n.characters), room.get(n) ?? COLUMN, EM[styleOf(n)]).lines * LINE[styleOf(n)];
      const kids = shown(n);
      if (!n.layoutMode || !kids.length) return Number(n.height ?? 0);
      const pad = Number(n.paddingTop ?? 0) + Number(n.paddingBottom ?? 0);
      return pad + (n.layoutMode === 'VERTICAL' ? kids.reduce((a, c) => a + hOf(c), 0) + Number(n.itemSpacing ?? 0) * (kids.length - 1) : Math.max(...kids.map(hOf)));
    };
    const yIn = (n: N): number => {
      const p = n.parent as N;
      const top = Number(p.paddingTop ?? 0);
      if (p.layoutMode === 'HORIZONTAL') {
        const spare = hOf(p) - top - Number(p.paddingBottom ?? 0) - hOf(n);
        return top + (p.counterAxisAlignItems === 'CENTER' ? spare / 2 : p.counterAxisAlignItems === 'MAX' ? spare : 0);
      }
      const kids = shown(p);
      return top + kids.slice(0, kids.indexOf(n)).reduce((a, c) => a + hOf(c) + Number(p.itemSpacing ?? 0), 0);
    };
    const yAt = (n: N, top: N): number => { let y = 0; for (let q = n; q !== top; q = q.parent as N) y += yIn(q); return y; };
    const lineOf = (t: N): number => LINE[styleOf(t)];
    const firstLine = (t: N, top: N): number => yAt(t, top) + lineOf(t) / 2;
    const fmt = (x: number): string => String(Math.round(x * 100) / 100);
    /** A Field row's label and description, read by name, and how many lines each runs to at its room. */
    const fieldOf = (block: N) => {
      const row = walk(block).find((c) => c.name === 'row')!;
      const label = walk(row).find((c) => c.type === 'TEXT' && c.name === 'label')!, text = walk(row).find((c) => c.type === 'TEXT' && c.name === 'text')!;
      return { row, label, text };
    };

    // AN INSTANCE OF THE REAL TEMPLATE'S FIELD, as the host keeps one: each layer reads its main's padding and type live
    // until the panel writes its own (an override), and the padding toggles are hidden, their property's default. A size or
    // line height written on the label or the description is recorded: the label keeps its text style (owner decision C).
    const typeWrites: string[] = [];
    const instanceOfMain = (src: N): N => {
      const c = mk(src.type === 'COMPONENT' ? 'INSTANCE' : String(src.type), String(src.name), src.children.map(instanceOfMain));
      for (const f of ['layoutMode', 'itemSpacing', 'counterAxisAlignItems', 'layoutSizingHorizontal', 'layoutSizingVertical', 'layoutAlign', 'layoutGrow', 'textAutoResize', 'characters', 'textStyleId', 'fills', '_w', '_h']) if (src[f] !== undefined) c[f] = src[f];
      for (const f of ['paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight', 'fontSize', 'lineHeight']) {
        let own: unknown, set = false;
        Object.defineProperty(c, f, { configurable: true, enumerable: true, get: () => (set ? own : src[f]), set: (v: unknown) => { set = true; own = v; if (c.type === 'TEXT') typeWrites.push(`${String(c.name)}.${f}`); } });
      }
      if (src.name === 'top-padding' || src.name === 'bottom-padding') c.visible = false;
      return c;
    };
    const tplPage = page('↳ File Components first line');
    await ensureDocBlock(api(libs, true), tplPage as never);
    const real = tplPage.children.find((c) => c.type === 'COMPONENT_SET')!;
    const realField = (size: string) => real.children.find((c) => c.name === `Type=Field, Size=${size}`)!;

    // THE TEMPLATE: in every Field variant, the label's first line on the description's, for a one-line label and
    // description, a wrapping description, and a two-line label, each typed at its size's room.
    const templateOff = (): string[] => ['sm', 'md', 'lg'].flatMap((z) => {
      const { row, label, text } = fieldOf(realField(z));
      const was = [label.characters, text.characters];
      const cases: [string, string, string][] = [['one line', 'Label', 'Value'], ['wrapping description', 'Label', 'The provider\'s logo, in its own colors and proportion, centered: for a style, exactly as the provider draws it on that style\'s button.'], ['two-line label', 'Ring value complete (optional)', 'The ring\'s value at complete.']];
      const bad = cases.flatMap(([what, l, t]) => {
        label.characters = l; text.characters = t;
        room = new Map([[label, COLUMN], [text, 512 - COLUMN - FIELD]]);
        const d = firstLine(label, row) - firstLine(text, row);
        return Math.abs(d) <= TOL ? [] : [`${z} ${what}: label ${fmt(d)}`];
      });
      [label.characters, text.characters] = was;
      return bad;
    });
    const built = templateOff();
    ok(!built.length, '#5250 first line/template: in every Field variant the label\'s first line centers on the description\'s, one-line, wrapping and two-line', built.join('; '));
    ok(['sm', 'md', 'lg'].every((z) => { const { label } = fieldOf(realField(z)); return label.textStyleId === `S:label/${z}/emphasis` && (label.parent as N).name === 'label-cell'; }),
      '#5250 first line/template style: each label sits in its label-cell and keeps its label style');

    // THE PANEL, drawn from that template: the Field variants are the real ones, every other block this file's own.
    const blocks = mk('COMPONENT_SET', '_Doc-block', TYPES.flatMap((t) => SIZES.map((z) => {
      if (t !== 'Field') return mk('COMPONENT', `Type=${t}, Size=${z}`, [...blockInstance(t).children], { createInstance: () => blockInstance(t) });
      const m = realField(z);
      m.createInstance = () => instanceOfMain(m);
      return m;
    })));
    const base = host([]);
    const lineHost = (pages: N[]): PanelApi & FurnitureApi => ({ ...base, root: { findAllWithCriteria: (c: { types: string[]; sharedPluginData?: { namespace: string; keys: string[] } }) =>
      [blocks, ...pages.flatMap((p) => p.children.flatMap(walk))].filter((n) => c.types.includes(String(n.type)) && !n.removed && (!c.sharedPluginData || c.sharedPluginData.keys.some((k) => n.getSharedPluginData!(c.sharedPluginData!.namespace, k)))) } }) as never;
    // The defs drawn: the first lead (by catalog order) whose anatomy has a label that wraps at the column, and the
    // first with a description that wraps and one that does not, read from the plan by this file's wrap model.
    const anat = (d: ComponentDef) => planDocPanel(d, { modes: ['light', 'dark'], names }).sections.find((x) => x.id === 'anatomy')?.blocks.flatMap((b) => (b.type === 'Field' ? [b] : [])) ?? [];
    const pick = (f: (b: { label: string; text: string }) => boolean) => leads.find((d) => anat(d).some(f))!;
    const drawn = [...new Set([pick((b) => wrapOf(b.label, COLUMN, 12).lines > 1), pick((b) => wrapOf(b.text, 512 - DISC - ENTRY - COLUMN - FIELD).lines > 1), pick((b) => wrapOf(b.text, 512 - DISC - ENTRY - COLUMN - FIELD).lines === 1)])];
    const panels: { def: ComponentDef; p: N; set: N; panel: N }[] = [];
    const lp = page('↳ first line panels');
    // Every set first, so no panel's Related links move under it when a later set lands.
    const sets = drawn.map((d, k) => fakeSet(lp, d.id, 0, k * 4000));
    for (const [k, d] of drawn.entries()) {
      await drawDocPanel(lineHost([lp]), sets[k], d, { names });
      panels.push({ def: d, p: lp, set: sets[k], panel: panelsOn(lp).find((x) => tagOf(x).def === d.id)! });
    }
    /** Every anatomy entry's three centers, from its row's top, and every Overview row's two, against the description's. */
    const measure = () => {
      const off: string[] = [], over: string[] = [], seen = { oneLine: 0, wraps: 0, twoLineLabel: 0, overview: 0 };
      for (const { def, panel } of panels) {
        const inner = Number(panel.width) - 2 * PAD;
        for (const e of partEntries(panel)) {
          const block = e.row.children[1];
          const { label, text } = fieldOf(block);
          room = new Map([[label, COLUMN], [text, inner - DISC - ENTRY - COLUMN - FIELD]]);
          const at = firstLine(text, e.row), l = firstLine(label, e.row) - at, dc = yAt(e.disc, e.row) + DISC / 2 - at;
          const dl = wrapOf(String(text.characters), room.get(text)!).lines, ll = wrapOf(String(label.characters), COLUMN, 12).lines;
          if (dl > 1) seen.wraps++; else seen.oneLine++;
          if (ll > 1) seen.twoLineLabel++;
          if (Math.abs(l) > TOL || Math.abs(dc) > TOL) off.push(`${def.id} ${e.num} "${e.label}" (${ll}-line label, ${dl}-line description): label ${fmt(l)}, disc ${fmt(dc)}`);
        }
        const sec = walk(panel).find((c) => c.getSharedPluginData!('prism3', 'docSection') === 'overview');
        for (const block of (sec ? walk(sec) : []).filter((c) => c.type === 'INSTANCE' && c.children.some((k) => k.name === 'row'))) {
          const { label, text } = fieldOf(block);
          room = new Map([[label, COLUMN], [text, inner - COLUMN - FIELD]]);
          seen.overview++;
          const d = firstLine(label, block) - firstLine(text, block);
          if (Math.abs(d) > TOL) over.push(`${def.id} "${String(label.characters)}": label ${fmt(d)}`);
        }
      }
      return { off, over, seen };
    };
    const now = measure();
    ok(!now.off.length && now.seen.oneLine > 0, `#5250 first line/entries: each anatomy entry's label, disc and description first line agree within ${TOL}px (${drawn.map((d) => d.id).join(', ')})`, now.off.slice(0, 4).join('; '));
    ok(now.seen.oneLine > 0 && now.seen.wraps > 0 && now.seen.twoLineLabel > 0, `#5250 first line/covered: one-line descriptions (${now.seen.oneLine}), wrapping ones (${now.seen.wraps}) and two-line labels (${now.seen.twoLineLabel}) are all drawn`);
    ok(!now.over.length && now.seen.overview > 0, `#5250 first line/overview: each of ${now.seen.overview} Overview rows' label centers on its description's first line`, now.over.slice(0, 4).join('; '));
    ok(!typeWrites.filter((w) => /^(label|text)\./.test(w)).length, '#5250 first line/style kept: no label or description has a size or line height written over its text style', typeWrites.slice(0, 4).join(', '));

    // A TYPE CHANGE (Update file after the brand's type moved): body/sm to 14px at 140%, a 19.6px line now under the disc,
    // and label/sm to 13px at 120% (15.6px). Typed. The panel reads due, the ledger names the set due for its panel, and
    // the redraw lines all three up again: the template's label cell worked out again, the Field block padded down 0.2 to
    // the disc (the shorter line pads down).
    const lead = panels[0];
    const plan = planDocPanel(lead.def, { modes: ['light', 'dark'], names });
    const was = firstLineKey(lineHost([lp]));
    ok(was === '13.8/21' && docPanelDue(lineHost([lp]), lead.set, plan) === 0, `#5250 first line/key: the panel records the template's first lines (${was}) and is not due as drawn`);
    TYPE['body/sm/default'] = { fontSize: 14, lineHeight: { unit: 'PERCENT', value: 140 } };
    TYPE['label/sm/emphasis'] = { fontSize: 13, lineHeight: { unit: 'PERCENT', value: 120 } };
    LINE['body/sm/default'] = 19.6; LINE['label/sm/emphasis'] = 15.6; EM['label/sm/emphasis'] = 13;
    const moved = firstLineKey(lineHost([lp]));
    ok(moved === '15.6/19.6' && docPanelDue(lineHost([lp]), lead.set, plan) === 1, `#5250 first line/due: the brand's type moved (${moved}), so the panel is due`);
    const entry = (line: string): LedgerEntry => ({ def: 'd', rev: EXECUTOR_REVISION, engine: ENGINE_VERSION, panel: PANEL_FORMAT, changed: 'c', line });
    const read = dueOf({ [lead.def.id]: entry(was) }, [lead.def.id], () => entry(moved))[lead.def.id] as { state: string; reason?: string };
    ok(read.state === 'due' && read.reason === 'panel' && dueOf({ x: entry(was) }, ['x'], () => entry(was)).x.state === 'current',
      `#5250 first line/ledger: a lead set recorded at the old type reads due for its panel, and at the same type current (${JSON.stringify(read)})`);
    const stale = measure();
    ok(stale.off.length > 0, `#5250 first line/stale premise: before the redraw the entries no longer line up (${stale.off.length})`);
    for (const x of panels) await drawDocPanel(lineHost([lp]), x.set, x.def, { names });
    for (const x of panels) x.panel = panelsOn(lp).find((q) => tagOf(q).def === x.def.id && tagOf(q).state === 'live')!;
    const after = measure();
    ok(!after.off.length && !after.over.length && after.seen.twoLineLabel > 0, '#5250 first line/repair: redrawn after the type change, every entry and Overview row lines up again, the template\'s label offset worked out anew',
      [...after.off, ...after.over].slice(0, 4).join('; '));
    const field = partEntries(panels[0].panel)[0]?.row.children[1];
    ok(Math.abs(Number(field?.paddingTop ?? 0) - 0.2) <= 0.01 && Math.abs(Number(partEntries(panels[0].panel)[0]?.row.children[0].paddingTop ?? 0)) <= 0.01,
      `#5250 first line/short line: a description line under the disc pads the Field block down (${fmt(Number(field?.paddingTop ?? 0))}), not the disc`);
    ok(docPanelDue(lineHost([lp]), lead.set, plan) === 0, '#5250 first line/settled: once redrawn at the new type the panel is no longer due');
    // AND A LINE WELL OVER THE DISC: body/sm to 16px at 150%, a 24px line, typed. The disc pads down 2px, past the 0.5px
    // the default type leaves it (where its own offset sits at the tolerance), so a disc left at the top fails here.
    TYPE['body/sm/default'] = { fontSize: 16, lineHeight: { unit: 'PERCENT', value: 150 } };
    LINE['body/sm/default'] = 24; EM['body/sm/default'] = 16;
    for (const x of panels) await drawDocPanel(lineHost([lp]), x.set, x.def, { names });
    for (const x of panels) x.panel = panelsOn(lp).find((q) => tagOf(q).def === x.def.id && tagOf(q).state === 'live')!;
    const tall = measure();
    ok(!tall.off.length && !tall.over.length && tall.seen.wraps > 0, '#5250 first line/tall line: at a 24px description line every disc pads down to it, and every label', [...tall.off, ...tall.over].slice(0, 4).join('; '));

    // #5270: AN AUTO LINE AFTER THE BUILD. label/sm switched to an AUTO line height, typed: the repair at each draw can't
    // work the label offset out, so it names the miss in the build's words, typed here, and the run says it once for the
    // shared template, never in a panel's own clause, however many panels it drew. The cell keeps its padding.
    const keptPad = Number(fieldOf(blocks.children.find((c) => c.name === 'Type=Field, Size=sm')!).label.parent?.paddingTop ?? NaN);
    TYPE['label/sm/emphasis'] = { fontSize: 12, lineHeight: { unit: 'AUTO' } as never };
    const autoOuts = [];
    for (const x of panels) autoOuts.push(await drawDocPanel(lineHost([lp]), x.set, x.def, { names }));
    const AUTO_MISS = 'a px line height on label/sm/emphasis or body/sm/default';
    const AUTO_CLAUSE = `_Doc-block kept (⚠ not found: ${AUTO_MISS})`;
    const furn = autoOuts.map((o) => ({ def: o.def, parent: '', columns: 0, rows: 0, backdrops: 0, scrims: 0, cleared: 0, skipped: [], fontMisses: [], panel: o }));
    const said = furnitureItems(furn, 'update');
    ok(autoOuts.length > 1 && autoOuts.every((o) => JSON.stringify(o.template) === JSON.stringify([AUTO_MISS])),
      `#5270 auto line/repair: each draw's repair names "${AUTO_MISS}" (${JSON.stringify(autoOuts.map((o) => o.template))})`);
    ok(said.filter((x) => x === AUTO_CLAUSE).length === 1 && !said.some((x) => x !== AUTO_CLAUSE && x.includes(AUTO_MISS)) && autoOuts.every((o) => !panelItems(o).some((x) => x.includes(AUTO_MISS))),
      `#5270 auto line/once: the run names the template's miss once across ${autoOuts.length} panels, as "${AUTO_CLAUSE}" (${JSON.stringify(said)})`);
    ok(Math.abs(Number(fieldOf(blocks.children.find((c) => c.name === 'Type=Field, Size=sm')!).label.parent?.paddingTop ?? NaN) - keptPad) <= 0.01,
      `#5270 auto line/kept: the cell keeps its padding (${fmt(keptPad)}); no number is guessed for AUTO`);
    // And Set up file on that template, already there: `ensureDocBlock` repairs it in place, and `docBlockNote` says what
    // the repair missed in the owner's words (2026-12-11), typed here.
    const kept = await ensureDocBlock(api(libs, true), { findOne: (f: (n: unknown) => boolean) => (f(blocks) ? blocks : null) } as never);
    const SETUP_CLAUSE = `, _Doc-block kept (⚠ not found: ${AUTO_MISS})`;
    ok(kept.status === 'present' && docBlockNote(kept) === SETUP_CLAUSE,
      `#5270 auto line/set up: Set up file on the template already there says "${SETUP_CLAUSE}" (${kept.status}, "${docBlockNote(kept)}")`);

    // #5269: A LABEL LINE TALLER THAN THE DESCRIPTION'S. label/sm at 12px with a 30px line, typed, over body/sm's 24px
    // (16 at 150%, from the arm above). `firstLinePad` clamps at 0, so the description's first line sits high; the build
    // and the repair both name it, in one wording typed here, and the run says the repair's once for the template.
    TYPE['label/sm/emphasis'] = { fontSize: 12, lineHeight: { unit: 'PIXELS', value: 30 } };
    const TALL_MISS = "a label line no taller than the description's (label/sm/emphasis is 30px, body/sm/default 24px)";
    const tallBuilt = await ensureDocBlock(api(libs, true), page('↳ File Components tall label') as never);
    ok(tallBuilt.status === 'built' && tallBuilt.misses.includes(TALL_MISS),
      `#5269 tall label/build: the template build names "${TALL_MISS}" (${JSON.stringify(tallBuilt.misses)})`);
    const tallOuts = [];
    for (const x of panels) tallOuts.push(await drawDocPanel(lineHost([lp]), x.set, x.def, { names }));
    const tallSaid = furnitureItems(tallOuts.map((o) => ({ def: o.def, parent: '', columns: 0, rows: 0, backdrops: 0, scrims: 0, cleared: 0, skipped: [], fontMisses: [], panel: o })), 'update');
    ok(tallOuts.length > 1 && tallOuts.every((o) => JSON.stringify(o.template) === JSON.stringify([TALL_MISS])) && tallSaid.filter((x) => x === `_Doc-block kept (⚠ not found: ${TALL_MISS})`).length === 1,
      `#5269 tall label/repair: each draw's repair names it, and the run says it once (${JSON.stringify(tallOuts.map((o) => o.template))}; ${JSON.stringify(tallSaid)})`);
  }
}

/* ── line: the missing template, once ──────────────────────────────────────────────────────────────────── */
/* ── code: a backtick span drawn as code (#3552 Q-UG2 A) ──────────────────────────────────────────────────── */
section('code/… — a code span is written without its backticks and drawn in the brand\'s inline code style (#3552 Q-UG2 A)');
{
  // A panel line with a code span, typed from Button's def: its inverse-surface Do item. (Its first Do item with code
  // spans, the `buttonIcons` line, moved to `docs.implementation` with #2778, and the panel leaves that section out.)
  const want = 'Set surface=inverse for a button on a band filled with inverse.background.primary, so its fill, label, border and disabled treatment bind the inverse counterparts instead of losing contrast against the flipped ground';
  const drawButton = async (o: { codeStyle?: boolean } = {}) => {
    const p = page(`↳ code ${o.codeStyle === false ? 'none' : 'style'}`);
    const r = await drawDocPanel(host([p], o), fakeSet(p, 'button'), componentDefs.find((d) => d.id === 'button')!, { names });
    const t = walk(panelsOn(p)[0]).find((c) => c.type === 'TEXT' && String(c.characters).startsWith('Set surface=inverse for a button'));
    return { r, t };
  };
  const a = await drawButton();
  ok(a.t?.characters === want && JSON.stringify(a.t?._codes) === JSON.stringify([{ text: 'surface=inverse', id: 'S:code' }]),
    'code/button: Button\'s Do item reads without backticks, surface=inverse in code/inline/default', `${String(a.t?.characters)} ${JSON.stringify(a.t?._codes)}`);
  // #4806: a brand that names no code face ships no code style. Its code spans are drawn in the tool's own mono, the
  // first TOOL_MONO face the host loads, and that is the design, not a miss.
  const b = await drawButton({ codeStyle: false });
  ok(b.t?.characters === want && JSON.stringify(b.t?._codes) === JSON.stringify([{ text: 'surface=inverse', font: 'Menlo Regular' }]) && !b.r.misses.some((m) => /code|mono/i.test(m)),
    'code/no style (#4806): a file without the code style draws surface=inverse in the tool\'s system mono, Menlo, and names no miss', `${JSON.stringify(b.t?._codes)} misses ${b.r.misses.join('; ')}`);
  {
    const draw = async (refuse: string[]) => {
      const p = page(`↳ code tool mono ${refuse.length}`);
      const api = host([p], { codeStyle: false });
      api.loadFontAsync = async (f) => { if (refuse.includes(f.family)) throw new Error('no font'); };
      const r = await drawDocPanel(api, fakeSet(p, 'button'), componentDefs.find((d) => d.id === 'button')!, { names });
      return { r, t: walk(panelsOn(p)[0]).find((c) => c.type === 'TEXT' && String(c.characters).startsWith('Set surface=inverse for a button')) };
    };
    const c = await draw(['Menlo', 'Consolas']);
    ok(JSON.stringify(c.t?._codes) === JSON.stringify([{ text: 'surface=inverse', font: 'Roboto Mono Regular' }]),
      'code/tool mono order (#4806): a host without Menlo or Consolas draws the span in Roboto Mono', JSON.stringify(c.t?._codes));
    const d = await draw(TOOL_MONO.map((f) => f.family));
    ok(d.t?.characters === want && !(d.t?._codes as unknown[]).length && d.r.misses.some((m) => m.includes('no monospace face')),
      'code/no mono (#4806): a host that loads no tool mono writes the text plain and names the miss', `${JSON.stringify(d.t?._codes)} misses ${d.r.misses.join('; ')}`);
  }
  // The code style's font won't load: the text is written plain, no range points at the unloaded font, the miss names it.
  {
    const p = page('↳ code font');
    const api = host([p]);
    api.loadFontAsync = async (f) => { if (f.family === CODE_TEXT_STYLE.fontName.family) throw new Error('no font'); };
    const r = await drawDocPanel(api, fakeSet(p, 'button'), componentDefs.find((d) => d.id === 'button')!, { names });
    const t = walk(panelsOn(p)[0]).find((c) => c.type === 'TEXT' && String(c.characters).startsWith('Set surface=inverse for a button'));
    ok(t?.characters === want && !(t?._codes as unknown[]).length && r.misses.some((m) => m.includes('JetBrains Mono Regular unavailable')),
      'code/no font: the code style\'s font won\'t load, so the text is plain, no code range is set, and the miss names the font', `${JSON.stringify(t?._codes)} misses ${r.misses.join('; ')}`);
  }
  // Related's links are placed in the written text: a code-bearing entry ahead of a linked one can't shift the link.
  // Tag's def, with Badge's name typed as code here; Badge and Button have sets in the file.
  {
    const p = page('↳ code related');
    const set = fakeSet(p, 'tag');
    const badge = fakeSet(p, 'badge', 0, 3000), button = fakeSet(p, 'button', 0, 4000);
    await drawDocPanel(host([p]), set, componentDefs.find((d) => d.id === 'tag')!, { names: (id) => (id === 'badge' ? '`Badge`' : names(id)) });
    const texts = walk(panelsOn(p)[0]).filter((c) => c.type === 'TEXT');
    const list = texts.find((t) => String(t.characters).startsWith('Badge\nButtons'));
    const links = (list?._links ?? []) as { text: string; link: { value: string } }[];
    const decos = ((list?._decos ?? []) as { text: string }[]).map((d) => d.text);
    ok(JSON.stringify(links.map((l) => `${l.text}>${l.link.value}`)) === JSON.stringify([`Badge>${badge.id}`, `Buttons>${button.id}`]) && JSON.stringify(decos) === '["Badge","Buttons"]'
      && JSON.stringify(list?._codes) === JSON.stringify([{ text: 'Badge', id: 'S:code' }]),
      'code/related links: past a code-bearing entry, the link and underline land on "Badge" and "Buttons" exactly', `${String(list?.characters).split('\n').join(' / ')} links ${JSON.stringify(links)} decos ${JSON.stringify(decos)}`);
  }
  // Over every lead: no drawn text carries a backtick, and every code range is a whole word of its text.
  const ticks: string[] = [];
  for (const def of leads) {
    const p = page(`↳ code ${def.id}`);
    await drawDocPanel(host([p]), fakeSet(p, def.id), def, { names });
    for (const t of walk(panelsOn(p)[0]).filter((c) => c.type === 'TEXT')) {
      if (String(t.characters).includes('`')) ticks.push(`${def.id}: ${String(t.characters).slice(0, 60)}`);
      for (const c of t._codes as { text: string }[]) if (!c.text.trim() || c.text !== c.text.trim()) ticks.push(`${def.id}: code range "${c.text}"`);
    }
  }
  ok(ticks.length === 0, `code/every lead: no drawn text in ${leads.length} panels carries a backtick, and no code range is empty or padded`, ticks.slice(0, 3).join('; '));
  // The split, typed: a pair is a span, a backtick with no partner is dropped.
  const cr = codeRuns('Use `type="number"` or `step` (3`)');
  ok(cr.text === 'Use type="number" or step (3)' && JSON.stringify(cr.runs) === '[[4,17],[21,25]]', `code/runs: spans by pairs, an unpaired backtick dropped (${JSON.stringify(cr)})`);

  // CODE THE DEFS MARK (#3552 Q-UG2b A): the def prose wraps its code in backticks, so the panel draws it as code. Every
  // line a lead's panel plans (its anatomy aside: a note with a code span is held back from the caption), as written.
  const written = (def: ComponentDef): { text: string; runs: [number, number][] }[] => {
    const plan = planDocPanel(def, { modes: ['light', 'dark'], names });
    const strs = (v: unknown): string[] => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(strs) : v && typeof v === 'object' ? Object.values(v).flatMap(strs) : []);
    return [plan.lede, ...(plan.family ?? []).map((f) => f.note ?? ''), ...plan.sections.filter((s) => s.id !== 'anatomy').flatMap((s) => strs(s.blocks))].map(codeRuns);
  };
  const inRun = (runs: [number, number][], s: number, e: number): boolean => runs.some(([a, b]) => a <= s && e <= b);
  // The issue's named identifiers (N5) and a sample of its code syntax, typed by hand with the lead whose panel draws each.
  const MARKED: [string, string][] = [
    ['field-label', 'htmlFor'], ['radio-row', 'onChange'], ['text-field', 'readOnly'], ['textarea', 'maxRows'],
    // #2778: Password field's autoComplete, Card number field's brandName and renderInput, Slider's onChangeEnd and
    // Button's buttonIcons left the panel with the build rules (the panel does not draw "Building it in code").
    ['icon-button', 'isInactive'], ['button', 'surface=inverse'],
    ['button', '<button>'], ['icon-button', 'div[role=button]'], ['text-field', 'type="number"'],
    ['checkbox-row', '<input type="checkbox">'], ['checkbox-row', 'aria-label'], ['switch-row', 'aria-pressed'],
  ];
  for (const [id, code] of MARKED) {
    const lines = written(componentDefs.find((d) => d.id === id)!);
    const at = lines.flatMap((l) => [...l.text.matchAll(new RegExp(code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'))].map((m) => ({ l, s: m.index!, e: m.index! + code.length })));
    const bare = at.filter((x) => !inRun(x.l.runs, x.s, x.e));
    ok(at.length > 0 && bare.length === 0, `code/marked ${id}: ${code} is drawn as code on every line of its panel that names it`,
      at.length ? `plain in: ${bare.map((x) => x.l.text.slice(0, 80)).join(' / ')}` : 'not on the panel');
  }
  // Over every lead, no planned line carries one of these code shapes outside a code span. The shapes are typed here,
  // not read from any def: an HTML tag, an ARIA attribute, an attribute with a quoted value, an attribute selector, the
  // focus pseudo-classes, and the component props N5 named.
  const SHAPES: [string, RegExp][] = [
    ['tag', /<\/?[a-z][a-z0-9]*(?:\s[^<>]*)?>/g], ['aria', /\baria-[a-z]+/g], ['attr', /\b[a-z][\w-]*="[^"]*"/g],
    ['selector', /\b[a-z]+\[[^\]]+\]/g], ['pseudo', /::?(?:focus-visible|focus|before)\b/g],
    ['prop', /\b(?:htmlFor|onChange|onChangeEnd|readOnly|maxRows|autoComplete|brandName|renderInput|isInactive|buttonIcons|forwardRef|submitOnEnter)\b/g],
  ];
  // Left plain on purpose: the Markdown page escapes a `|` inside a code span (`mdEscape`, for table cells), which a
  // list item would print as a backslash.
  const PLAIN = ['input[type=button|submit]'];
  const unmarked: string[] = [];
  for (const def of leads)
    for (const l of written(def))
      for (const [k, re] of SHAPES)
        for (const m of l.text.matchAll(re)) if (!PLAIN.includes(m[0]) && !inRun(l.runs, m.index!, m.index! + m[0].length)) unmarked.push(`${def.id} ${k} "${m[0]}": ${l.text.slice(0, 70)}`);
  ok(unmarked.length === 0, `code/unmarked: no planned line in ${leads.length} panels carries a typed code shape outside a code span`, `${unmarked.length}: ${unmarked.slice(0, 4).join('; ')}`);
}

section('qa/… — usage panels QA round 1 (#2970): titles, the space above Do and Don\'t, Related as linked lists');
{
  const p = page('↳ QA r1');
  const set = fakeSet(p, 'tag');
  // Two of Tag's related components have a set in the file; the rest do not.
  const badge = fakeSet(p, 'badge', 0, 3000), button = fakeSet(p, 'button', 0, 4000);
  const api = host([p]);
  const def = componentDefs.find((d) => d.id === 'tag')!;
  const r = await drawDocPanel(api, set, def, { names });
  const panel = panelsOn(p)[0];
  const all = panel ? walk(panel) : [];
  // Item 5: the title 18px at −4%, each section title 16px at −3% (the studio's `ls-tightest` and `ls-tighter`).
  const title = all.find((n) => n.type === 'TEXT' && n.characters === 'Tag');
  ok(r.drawn && title?.fontSize === 18 && JSON.stringify(title?.letterSpacing) === '{"value":-4,"unit":"PERCENT"}',
    'qa/title: "Tag" at 18px, letter-spacing −4%', `got ${String(title?.fontSize)} ${JSON.stringify(title?.letterSpacing)}`);
  const heads = all.filter((n) => n.getSharedPluginData!('prism3', 'docSection')).map((sec) => sec.children.flatMap(walk).find((t) => t.type === 'TEXT'));
  const wantHeads = ['Overview', 'Anatomy', 'Styles', 'Usage guidelines', 'Accessibility', 'Content guidelines', 'Theming', 'Related components'];
  ok(heads.map((h) => h?.characters).join('|') === wantHeads.join('|') && heads.every((h) => h?.fontSize === 16 && JSON.stringify(h?.letterSpacing) === '{"value":-3,"unit":"PERCENT"}'),
    'qa/section titles: all 8 at 16px, letter-spacing −3%', heads.map((h) => `${String(h?.characters)} ${String(h?.fontSize)} ${JSON.stringify(h?.letterSpacing)}`).join('; '));
  // Item 2: the Do and Don't block turns on its own Top padding.
  const dd = all.find((n) => n.name === '_Doc-block' && n.children.some((c) => c.name === 'columns'));
  ok((dd?.componentProperties as Record<string, { value: unknown }> | undefined)?.['Top padding#1:0']?.value === true, 'qa/do-dont padding: Top padding on above the Do and Don\'t columns');
  // Item 3: each list one bulleted line per name; the names whose set is in the file link to it by node, underlined.
  const related = all.find((n) => n.getSharedPluginData!('prism3', 'docSection') === 'related')!;
  const rows = related.children.filter((c) => c.name === '_Doc-block' && c.children.some((k) => k.name === 'row')).map((b) => ({ label: walk(b).find((t) => t.name === 'label')!, text: walk(b).find((t) => t.name === 'text')! }));
  const lists = rows.map((x) => `${String(x.label.characters)}: ${String(x.text.characters).split('\n').join(' / ')}`);
  ok(lists.join('\n') === [
    'Built from: FocusRing',
    'Instead, consider: Badge / Buttons / Checkbox / Radio / Toggle button',
    'Often used with: Icon / Avatar / Popover',
    'Replaces: a removable token list built as a listbox / a clickable div styled as a pill / a bare × glyph with no accessible name',
  ].join('\n'), 'qa/related lists: 4 lists, one line per name, no chips', lists.join(' | '));
  ok(!related.children.some((b) => walk(b).some((c) => /^chip\d/.test(String(c.name)))) && rows.every((x) => JSON.stringify(x.text._lists) === `[{"s":0,"e":${String(x.text.characters).length},"o":{"type":"UNORDERED"}}]`),
    'qa/related bullets: every list is one UNORDERED list over its whole text');
  const links = rows.flatMap((x) => x.text._links as { text: string; link: { type: string; value: string } }[]);
  ok(JSON.stringify(links) === JSON.stringify([
    { text: 'Badge', link: { type: 'NODE', value: badge.id } }, { text: 'Buttons', link: { type: 'NODE', value: button.id } },
  ]), 'qa/related links: Badge, and Buttons to its lead Button\'s set, link by node; FocusRing, Icon, the families with no set here and Replaces stay plain', JSON.stringify(links));
  ok(JSON.stringify(rows.flatMap((x) => (x.text._decos as { text: string }[]).map((d) => d.text))) === '["Badge","Buttons"]', 'qa/related underline: exactly the 2 linked names are underlined');
  // A set built after the draw: the panel is due, so its name is linked on the next update; drawn again, it is not.
  ok(docPanelDue(api, set, planDocPanel(def, { modes: ['light', 'dark'], names })) === 0, 'qa/links current: not due right after the draw');
  const icon = mk('COMPONENT_SET', 'icon', [], { x: 0, y: 5000 }); p.appendChild!(icon);
  ok(docPanelDue(api, set, planDocPanel(def, { modes: ['light', 'dark'], names })) === 1, 'qa/links due: Icon\'s set built since the draw makes the panel due');
  await drawDocPanel(api, set, def, { names });
  const again = walk(panelsOn(p)[0]).filter((n) => n.type === 'TEXT').flatMap((t) => (t._links as { text: string; link: { value: string } }[] | undefined) ?? []);
  ok(again.some((l) => l.text === 'Icon' && l.link.value === icon.id) && docPanelDue(api, set, planDocPanel(def, { modes: ['light', 'dark'], names })) === 0,
    'qa/links redrawn: Icon now links to its set, and the panel is current again');
}

section('line/… — a file without `_Doc-block`');
{
  const p = page('↳ No template');
  const outs = [];
  for (const id of ['badge', 'tag']) {
    const set = fakeSet(p, id, outs.length * 2000);
    const r = await drawDocPanel(host([p], { template: false }), set, componentDefs.find((d) => d.id === id)!, { names });
    outs.push(withPanel({ def: id, parent: p.name as string, columns: 0, rows: 0, backdrops: 0, scrims: 0, cleared: 0, skipped: [], fontMisses: [] }, r));
  }
  // #3467 (Q2 A): the usage panels have their own line now; the warning templates' line leaves them out.
  const line = docBlockLine(outs, 'build', null);
  ok(panelsOn(p).length === 0 && line === 'No usage sheets drawn: this file has no _Doc-block component. Run Set up file, then build again', `line/once: "${line}"`);
  ok(templatesLine(outs, 'build') === '', `line/not a warning: the missing-template warning line does not name _Doc-block ("${templatesLine(outs, 'build')}")`);
}


/* ── specs: the spec panel in its column beside the usage panel (#2830 phase 2, Q2830.1 B) ───────────────── */
// THE ORACLE, written here: Button's numbers as the 2026-10-19 wireframe and the usage panel show them, its slot-aware
// padding and floor, and Text field's literals, as literals; the spec column's place (Q2830.1 B: 40 right of the usage
// panel, top-aligned, 880 wide) and the color table's measured columns (Q2830.8 A, the 2026-10-25 wireframe), as
// literals; and the font, `INTER_14`. Never read through `spec-panel.ts`.
const SPEC_COLUMN = { x: 40, width: 880 };
const TABLE_COLUMNS = { state: 128, part: 192, variable: 368, value: 120 };
const specPanelsOn = (p: N): N[] => p.children.filter((c) => c.getSharedPluginData!('prism3', 'specPanel'));
const specTag = (n: N) => JSON.parse(n.getSharedPluginData!('prism3', 'specPanel')) as { def: string; set: string; state: string };
const def = (id: string) => componentDefs.find((d) => d.id === id)!;
section('specs/plan — the spec panel\'s content, from the spec model');
{
  const btn = planSpecPanel(def('button'));
  const b0 = btn.defs[0];
  const fields = (id: string) => b0.sections.find((x) => x.id === id)!.blocks.flatMap((b) => (b.type === 'Field' ? [`${b.label} | ${b.text}`] : []));
  const anat = fields('anatomy');
  const want = ['1  Leading visual', '2  Label', '3  Trailing visual', '4  Spinner', '5  Focus ring', '·  Container'];
  ok(want.every((w) => anat.some((f) => f.startsWith(`${w} |`))), `specs/plan anatomy: Button's parts carry the usage panel's numbers (${anat.map((f) => f.split(' | ')[0]).join(', ')})`);
  ok(btn.defs.map((d) => d.def).slice(0, 3).join() === 'button,button-destructive,button-neutral', `specs/plan family: one panel for the Buttons page, a section per set, the lead first (${btn.defs.map((d) => d.def).join(', ')})`);
  const reds = b0.sections.find((x) => x.id === 'spacing')!.blocks.flatMap((b) => (b.type === 'Redline' ? [b] : []));
  const med = (leading: boolean) => reds.find((r) => r.where.size === 'medium' && r.where.leading === String(leading));
  const lab = (r: typeof reds[number] | undefined, prop: string) => r?.marks.find((m) => m.prop === prop && !m.path.length)?.label;
  ok(lab(med(false), 'paddingLeft') === 'space/200' && lab(med(true), 'paddingLeft') === 'space/150' && lab(med(false), 'minHeight') === 'min height size/md/height' && lab(med(false), 'height') === undefined,
    `specs/plan redlines: medium pads space/200, space/150 on the icon side, at a minimum of size/md/height and no set height (${lab(med(false), 'paddingLeft')}, ${lab(med(true), 'paddingLeft')}, ${lab(med(false), 'minHeight')}, ${lab(med(false), 'height')})`);
  ok(lab(med(false), 'minWidth') === 'min width 104 · derived' && reds.length === 6 && med(false)?.where.state === 'rest' && med(false)?.where.appearance === 'filled',
    `specs/plan members: each size at rest in the default appearance, without and with a leading visual (${reds.length} specimens; "${lab(med(false), 'minWidth')}")`);
  const tables = b0.sections.find((x) => x.id === 'color')!.blocks.flatMap((b) => (b.type === 'Colors' ? [b] : []));
  const filled = tables.find((t) => t.title === 'Appearance filled, surface default, inset default');
  const row = (st: string) => filled?.rows.find((r) => r.state === st)?.bindings.map((x) => `${x.part} ${x.role} · ${x.variable}`) ?? [];
  ok(tables.length === 8 && row('rest').includes('Container fill · color/interactive/primary/fill/rest') && row('rest').length === 4,
    `specs/plan colors rest: 8 tables; filled rest in full (${row('rest').join('; ')})`);
  ok(JSON.stringify(row('hover')) === JSON.stringify(['Container fill · color/interactive/primary/fill/hover']),
    `specs/plan colors delta: hover lists only what moves from rest (${row('hover').join('; ')})`);
  // A (part, role) bound at rest that a state leaves unbound is a change too (Q2994.1 A): a disabled selected tag is a
  // dimmed outline, so its fill row reads "none", with no swatch, beside what it rebinds.
  const tagSel = planSpecPanel(def('tag')).defs[0].sections.find((x) => x.id === 'color')!.blocks
    .flatMap((b) => (b.type === 'Colors' && b.title === 'Type select, selection selected' ? [b] : []))[0];
  const tagRow = (st: string) => tagSel?.rows.find((r) => r.state === st);
  const tagDis = tagRow('disabled')?.bindings ?? [];
  const tagFill = tagDis.filter((x) => x.part === 'Container' && x.role === 'fill');
  ok(tagRow('rest')?.bindings.some((x) => x.part === 'Container' && x.role === 'fill' && x.variable === 'color/interactive/primary/subtle-fill/selected')
    && tagFill.length === 1 && tagFill[0].variable === 'none' && tagFill[0].dropped === true
    && tagDis.some((x) => x.part === 'Container' && x.role === 'stroke' && x.variable === 'color/disabled/border')
    && !tagRow('hover')?.bindings.some((x) => x.dropped) && !tagRow('rest')?.bindings.some((x) => x.dropped),
    `specs/plan colors delta: a binding a state drops is a row reading "none" — Tag selected, disabled (${tagDis.map((x) => `${x.part} ${x.role} · ${x.variable}`).join('; ')})`);
  // #4081 (owner decision A, 2026-12-22): Accordion's panel is on every member and hidden while collapsed, and the line says both.
  const acc = planSpecPanel(def('accordion')).defs[0].sections.find((x) => x.id === 'anatomy')!.blocks.flatMap((b) => (b.type === 'Field' && b.text.includes('hidden') ? [b.text] : []));
  ok(JSON.stringify(acc) === JSON.stringify(['content · slot · every member, hidden at expansion collapsed', 'content / placeholder · text · every member, hidden at expansion collapsed']),
    `specs/plan hidden: Accordion's panel and its text read "every member, hidden at expansion collapsed" (${acc.join('; ') || 'no line says hidden'})`);
  const tf = planSpecPanel(def('text-field')).defs[0];
  const tfReds = tf.sections.find((x) => x.id === 'spacing')!.blocks.flatMap((b) => (b.type === 'Redline' ? [b] : []));
  const ctl = tfReds.find((r) => r.where.size === 'medium')?.marks ?? [];
  ok(tfReds.length === 3 && ctl.some((m) => m.path.join('/') === 'control' && m.prop === 'paddingLeft' && m.label === 'space/200') && ctl.some((m) => m.prop === 'buildWidth' && m.label === 'build width 320 · literal')
    && ctl.some((m) => m.path.join('/') === 'control' && m.prop === 'minWidth' && m.label === 'min width 120 · literal'),
    `specs/plan text field: one specimen per size; the control pads space/200; 320 build width and 120 floor are literals (${ctl.map((m) => `${m.path.join('/') || 'root'}.${m.prop}=${m.label}`).join(', ')})`);
}

section('specs/transparent border — the border a box keeps where it draws none is named once per box, in words (#5637, owner decision 2026-12-22)');
{
  // THE ORACLE, typed here: the box that keeps one in each of the 18 sets (one Flush icon button since #5629), the sentence, and the three states that lose a
  // visible border. Mutations: the lines dropped from `planSpecDef` → `specs/transparent border sets`; the variable no longer
  // filtered from the tables → `specs/transparent border once`; the lost border back to "none" → `specs/transparent border lost`.
  const EDGE = 'color/border/transparent';
  const SAYS = `${EDGE} wherever the box has no visible border. It holds the border's width, so the box keeps one size across its variants and states.`;
  const BOX: Record<string, string> = {
    ...Object.fromEntries(['button', 'button-destructive', 'button-neutral', 'wallet-button', 'sign-in-button', 'icon-button', 'icon-button-destructive', 'icon-button-neutral',
      'flush-icon-button', 'toggle-button', 'toggle-icon-button', 'pagination-item', 'nav-item'].map((id) => [id, 'Container stroke'])),
    'checkbox-control': 'Control stroke', counter: 'Control stroke', 'switch-control': 'Track stroke', '_slider-thumb': 'Hover halo stroke', 'step-item': 'Marker stroke',
  };
  const got: Record<string, string[]> = {}, listed: string[] = [], untrue: string[] = [];
  let boxes = 0;
  type P = { name: string; paints?: { strokes?: string }; literalPaints?: { strokes?: unknown }; children?: P[] };
  const walk = (n: P, path = n.name): [string, P][] => [[path, n], ...(n.children ?? []).flatMap((c) => walk(c, `${path}/${c.name}`))];
  for (const d of componentDefs.filter((x) => x.figmaProperties)) {
    const blocks = planSpecDef(d).sections.find((x) => x.id === 'color')!.blocks;
    const lines = blocks.flatMap((b) => (b.type === 'Field' ? [`${b.label} | ${b.text}`] : []));
    if (lines.length) got[d.id] = lines;
    for (const b of blocks) if (b.type === 'Colors') for (const r of b.rows) for (const x of r.bindings) if (x.variable === EDGE) listed.push(`${d.id}, ${b.title}, ${r.state}: ${x.part} ${x.role}`);
    // The sentence is true of every member the executor builds: the box paints this variable or a visible stroke, never nothing.
    const nodes = figmaAnatomySet(d, { swapTarget: SWAP_TARGET }).flatMap((pl) => walk(pl.root as unknown as P));
    const held = new Set(nodes.filter(([, n]) => n.paints?.strokes === EDGE).map(([path]) => path));
    for (const [path, n] of nodes) if (held.has(path)) { boxes++; if (!n.paints?.strokes && !n.literalPaints?.strokes) untrue.push(`${d.id} ${path}`); }
  }
  const off = [...new Set([...Object.keys(BOX), ...Object.keys(got)])].filter((id) => JSON.stringify(got[id]) !== JSON.stringify(BOX[id] ? [`${BOX[id]} | ${SAYS}`] : undefined));
  ok(Object.keys(BOX).length === 18 && !off.length, `specs/transparent border sets: 18 sets name the box that keeps one, once, and say why, and no other set does${off.length ? ` — off: ${off.map((id) => `${id} (${(got[id] ?? ['no line']).join(' / ')})`).slice(0, 3).join('; ')}` : ''}`);
  ok(boxes > 2171 && !untrue.length, `specs/transparent border true: on all ${boxes} built boxes there is this border or a visible one (${untrue.slice(0, 3).join(', ') || 'none without'})`);
  const LOST = ['checkbox-control, Selection checked, status error, disabled: Control stroke', 'checkbox-control, Selection indeterminate, status error, disabled: Control stroke', 'switch-control, Selection on, status error, disabled: Track stroke'];
  const missing = LOST.filter((l) => !listed.includes(l)), extra = listed.filter((l) => !LOST.includes(l));
  ok(!missing.length, `specs/transparent border lost: a state that loses its visible border reads the variable, never "none"${missing.length ? ` — missing: ${missing.join('; ')}` : ''}`);
  ok(!extra.length, `specs/transparent border once: no other state gains a row (${extra.length} extra${extra.length ? `: ${extra.slice(0, 2).join('; ')}` : ''})`);
  const wallet = planSpecDef(def('wallet-button')).sections.find((x) => x.id === 'color')!.blocks.flatMap((b) => (b.type === 'Paragraph' ? [b.text] : []))[1];
  ok(wallet === '15 members bind no visible color of their own; their nested parts carry theirs, in their own tables.', `specs/transparent border bare: a set with this border speaks of visible color (${wallet})`);
}

section('specs/min height — every def that binds a minimum height shows it, labeled as one (#1758, owner decision 2026-12-21)');
{
  // THE ORACLE, typed from the defs: each size's minimum on each part the panel draws (`mark`), or lists under the
  // specimen (`row`). `—` is a set with no size axis.
  const HEIGHTS = { small: 'size/sm/height', medium: 'size/md/height', large: 'size/lg/height' };
  const SHARED = { small: 'size/md/min-height', medium: 'size/md/min-height', large: 'size/lg/height' };
  // #4017, #5976: a field is the same-size Button's height.
  const FIELDS = HEIGHTS;
  const CELL = { small: 'type/body/xs/line-box', medium: 'type/body/sm/line-box', large: 'type/body/md/line-box' };
  const marks = (part: string, by: Record<string, string>) => Object.entries(by).map(([size, v]) => `${size} mark ${part}: min height ${v}`);
  const rows = (part: string, by: Record<string, string>) => Object.entries(by).map(([size, v]) => `${size} row ${part}: min height ${v}`);
  const WANT: Record<string, string[]> = {
    button: marks('root', HEIGHTS), 'button-destructive': marks('root', HEIGHTS), 'button-neutral': marks('root', HEIGHTS), 'toggle-button': marks('root', HEIGHTS), 'sign-in-button': marks('root', HEIGHTS),
    'tab-item': marks('root', HEIGHTS), 'segmented-control-segment': marks('root', HEIGHTS),
    'checkbox-row': [...marks('root', HEIGHTS), ...rows('Control cell', CELL)], 'radio-row': [...marks('root', HEIGHTS), ...rows('Control cell', CELL)],
    'choice-tile': [...marks('root', { ...HEIGHTS, medium: 'size/md/min-height' }), ...rows('Control cell', CELL)],
    'switch-row': marks('root', { small: HEIGHTS.small, medium: HEIGHTS.medium }),
    'text-field': marks('control', FIELDS), 'password-field': marks('control', FIELDS), 'search-field': marks('control', FIELDS), 'card-number-field': marks('control', FIELDS), 'number-input': marks('control', FIELDS),
    counter: marks('control', HEIGHTS),
    select: marks('control', FIELDS), accordion: marks('header', SHARED),
    toast: marks('root', { '—': 'size/md/height' }),
    'nav-item': marks('root', { '—': 'size/md/min-height' }),
    'pagination-item': marks('root', HEIGHTS),
    'menu-item': [...marks('root', { '—': 'size/md/min-height' }), ...marks('leadCell', { '—': 'icon/size/sm' }), ...rows('Trail cell', { '—': 'icon/size/sm' }), ...rows('Chevron cell', { '—': 'icon/size/sm' })],
    'field-message': marks('root', { '—': 'icon/size/2xs' }),
    progress: rows('Header', { medium: 'icon/size/md' }),
  };
  const binds = (n: Record<string, unknown>): boolean => typeof (n.bound as Record<string, unknown> | undefined)?.minHeight === 'string' || ((n.children ?? []) as Record<string, unknown>[]).some(binds);
  for (const d of componentDefs.filter((x) => x.figmaProperties)) {
    // Which defs bind one is read off the plan the executor builds, so a def that starts to bind one owes a line above.
    const bound = figmaAnatomySet(d, { swapTarget: SWAP_TARGET }).some((pl) => binds(pl.root as never));
    if (!bound && !WANT[d.id]) continue;
    const got = new Set<string>();
    let size = '—';
    for (const b of planSpecDef(d).sections.find((x) => x.id === 'spacing')!.blocks) {
      if (b.type === 'Redline') {
        size = b.where.size ?? '—';
        for (const m of b.marks) if (m.prop === 'minHeight') got.add(`${size} mark ${m.path.join('/') || 'root'}: ${m.label}`);
      } else if (b.type === 'Field') for (const t of b.text.split(' · ')) if (t.startsWith('min height')) got.add(`${size} row ${b.label}: ${t}`);
    }
    const want = WANT[d.id] ?? [];
    const missing = want.filter((w) => !got.has(w)), extra = [...got].filter((g) => !want.includes(g));
    ok(bound && want.length > 0 && !missing.length && !extra.length,
      `specs/min height ${d.id}: ${want.length} minimum height(s), each labeled "min height" and its variable${missing.length ? `; missing ${missing.join(', ')}` : ''}${extra.length ? `; not expected ${extra.join(', ')}` : ''}${bound ? '' : '; the plan binds none'}`);
  }
}

section('specs/no wrap — every string a color table writes fits its column, in every set (Q2830.8 A)');
{
  // Every def that builds a set, as the panel plans it: each variable, state, and part and role, against its column.
  const over: string[] = [];
  let n = 0, widest = ['', 0] as [string, number];
  for (const d of componentDefs.filter((x) => x.figmaProperties)) {
    for (const sec of planSpecPanel(d).defs.flatMap((x) => x.sections)) for (const b of sec.blocks) {
      if (b.type !== 'Colors') continue;
      for (const r of b.rows) {
        const state = r.state.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());
        if (runWidth(state) > TABLE_COLUMNS.state) over.push(`state "${state}" ${runWidth(state)} > ${TABLE_COLUMNS.state}`);
        for (const x of r.bindings) {
          n++;
          const w = runWidth(x.variable);
          if (w > widest[1]) widest = [x.variable, w];
          if (w > TABLE_COLUMNS.variable) over.push(`${d.id}: "${x.variable}" ${w} > ${TABLE_COLUMNS.variable}`);
          if (runWidth(`${x.part} ${x.role}`) > TABLE_COLUMNS.part) over.push(`${d.id}: "${x.part} ${x.role}" ${runWidth(`${x.part} ${x.role}`)} > ${TABLE_COLUMNS.part}`);
        }
      }
    }
  }
  ok(n > 1000 && !over.length, `specs/token fits: ${n} bindings across every set, each variable on one line in Inter 14 (widest "${widest[0]}", ${widest[1]} of ${TABLE_COLUMNS.variable}px)${over.length ? `; wraps: ${over.slice(0, 4).join('; ')}` : ''}`);
  ok(JSON.stringify(COLOR_COLUMNS) === JSON.stringify(TABLE_COLUMNS) && COLOR_COLUMNS.state + COLOR_COLUMNS.part + COLOR_COLUMNS.variable + COLOR_COLUMNS.value + 3 * COLOR_GAP === 880 - 2 * 24,
    `specs/columns: the table's columns are the measured ones and fill the panel's 832 of content (${JSON.stringify(COLOR_COLUMNS)}, gap ${COLOR_GAP})`);
  ok(hexFor({ id: 'V', name: 'v', resolveForConsumer: () => ({ value: { r: 1, g: 1, b: 1, a: 0.1 } }) } as never, {} as never) === '#FFFFFF 10%'
    && hexFor({ id: 'V', name: 'v', resolveForConsumer: () => ({ value: { r: 30 / 255, g: 30 / 255, b: 1, a: 1 } }) } as never, {} as never) === '#1E1EFF'
    && hexFor({ id: 'V', name: 'v' } as never, {} as never) === undefined,
    'specs/hex: a resolved color reads #RRGGBB, with its alpha as a percent below 1; nothing when the host cannot resolve it');
}

section('specs/draw — beside the usage panel, redlined, never on anything');
/** Every variable the Button family's color tables name, as the file holds them: each resolves for any node to a fixed
 *  color, the overlays to white at 10%. */
const SPEC_VARS = [...new Set(planSpecPanel(def('button')).defs.flatMap((d) => d.sections).flatMap((x) => x.blocks).flatMap((b) => (b.type === 'Colors' ? b.rows.flatMap((r) => r.bindings.map((y) => y.variable)) : [])))]
  .map((name, i) => ({ id: `SV:${i}`, name: `zz/${name}`, variableCollectionId: 'VC:color', resolveForConsumer: () => ({ value: name.includes('/overlay/') ? { r: 1, g: 1, b: 1, a: 0.1 } : { r: 30 / 255, g: 30 / 255, b: 1, a: 1 } }) }));
const specPage = async (name: string) => {
  const p = page(name);
  const { set } = await buildOn(p, 'button');
  const base = host([p]) as unknown as SpecApi;
  const api = { ...base, variables: { ...base.variables!, getLocalVariablesAsync: async () => [...VARS, ...SPEC_VARS] } } as unknown as SpecApi;
  const r = await drawDocPanel(api, set, def('button'), { names });
  return { p, set, api, usage: panelsOn(p).find((n) => tagOf(n).state === 'live')!, r };
};
{
  const { p, set, api, usage } = await specPage('↳ Specs');
  const r = await drawSpecPanel(api, set, def('button'));
  const sp = specPanelsOn(p)[0];
  ok(r.drawn && !!sp && specTag(sp).state === 'live' && specTag(sp).set === set.id && specTag(sp).def === 'button',
    `specs/draw tagged: a live spec panel for Button's set (${specItems(r).join('; ')})`);
  ok(!!sp && Number(sp.x) === Number(usage.x) + Number(usage.width) + SPEC_COLUMN.x && Number(sp.y) === Number(usage.y) && Number(sp.width) === SPEC_COLUMN.width,
    `specs/draw place: its own 880 column, 40 right of the usage panel and top-aligned with it (${sp?.x},${sp?.y} at ${sp?.width} vs the usage panel's right edge ${Number(usage.x) + Number(usage.width)},${usage.y})`);
  // NO NAME WRAPS, as drawn: every cell of every color table holds its text on one line, measured in the host's font.
  const cells = sp ? walk(sp).filter((c) => ['state', 'part', 'variable', 'hex'].includes(String(c.name)) && c.type === 'INSTANCE') : [];
  const wrapped = cells.flatMap((c) => { const t = walk(c).find((x) => x.type === 'TEXT'); const tx = String(t?.characters ?? ''); return tx && runWidth(tx) > Number(c.width) ? [`"${tx}" ${runWidth(tx)} > ${c.width}`] : []; });
  // The table's header row names its columns; the rows under it hold one binding each.
  const vars = cells.filter((c) => c.name === 'variable' && (c.parent as N | undefined)?.name !== 'header');
  ok(vars.length > 100 && !wrapped.length && !r.misses.some((m) => m.endsWith('so it wraps')) && vars.every((c) => Number(c.width) === TABLE_COLUMNS.variable),
    `specs/draw no wrap: ${vars.length} variable cells at ${TABLE_COLUMNS.variable}px and ${cells.length - vars.length} other cells, each text on one line${wrapped.length ? `; wraps: ${wrapped.slice(0, 3).join('; ')}` : ''}${r.misses.filter((m) => m.endsWith('so it wraps')).slice(0, 2).map((m) => `; ${m}`).join('')}`);
  const hexes = cells.filter((c) => c.name === 'hex').map((c) => String(walk(c).find((x) => x.type === 'TEXT')?.characters ?? ''));
  // A binding a state drops reads "none" and has no swatch, so no hex (Q2994.1 A): every other variable has one.
  const none = vars.filter((c) => String(walk(c).find((x) => x.type === 'TEXT')?.characters ?? '') === 'none');
  const noneSwatched = none.filter((c) => walk(c.parent as N).some((x) => x.name === 'swatch'));
  ok(none.length > 0 && !noneSwatched.length,
    `specs/draw none: a dropped binding's row reads "none", with no swatch (${none.length} rows, ${noneSwatched.length} swatched)`);
  ok(hexes.length === vars.length - none.length && hexes.every((h) => /^#[0-9A-F]{6}( \d+%)?$/.test(h)) && hexes.includes('#FFFFFF 10%') && !r.misses.some((m) => m.startsWith('no value')),
    `specs/draw hex: each variable's value is the hex it resolves to for the panel (${hexes.length} of ${vars.length - none.length}: ${[...new Set(hexes)].join(', ')}; ${r.misses.filter((m) => m.startsWith('no value')).slice(0, 2).join('; ')})`);
  // Each redline's label is its token and the px the specimen holds: read off the drawn specimen by this walk.
  const reds = sp ? sp.children.filter((c) => String(c.name).startsWith('redline ')) : [];
  const specs = sp ? walk(sp).filter((c) => c.name === 'specimen') : [];
  const first = specs[0];
  const lbl = (prop: string) => reds.filter((g) => g.name === `redline ${prop}`).map((g) => texts(g)[0]);
  ok(reds.length > 0 && !!first && lbl('paddingLeft').includes(`space/200 · ${first.paddingLeft}`) && lbl('paddingLeft').includes(`space/150 · ${Number(walk(sp!).filter((c) => c.name === 'specimen')[1]?.paddingLeft)}`),
    `specs/draw labels: variable · px, the px the specimen holds (${lbl('paddingLeft').slice(0, 3).join('; ')})`);
  // The minimum is drawn from the part's top edge at its own length, not the part's: this host's minimums are under the
  // heights its members take, so a line as long as the part fails here. The page holds Button's set alone: three sizes, two slot cases.
  const mins = reds.filter((g) => g.name === 'redline minHeight').map((g) => {
    const line = g.children[0], at = line.absoluteBoundingBox!;
    return { text: texts(g)[0], long: at.height, on: specs.find((s) => Math.abs(s.absoluteBoundingBox!.y - at.y) < 1) };
  });
  const minOff = mins.filter((m) => !m.on || !(Number(m.on.minHeight) > 0) || m.long !== m.on.minHeight || !(m.long < m.on.height!) || !['sm', 'md', 'lg'].some((k) => m.text === `min height size/${k}/height · ${m.on!.minHeight}`));
  ok(mins.length === 6 && !minOff.length,
    `specs/draw min height: 6 specimens carry a minimum height, labeled as one and as long as the minimum (${mins.length} drawn; ${(minOff.length ? minOff : mins).slice(0, 3).map((m) => `"${m.text}", line ${m.long}, minimum ${m.on?.minHeight}, part ${m.on?.height}`).join('; ')})`);
  const magenta = reds.flatMap((g) => g.children).every((c) => JSON.stringify(c.fills).includes('"r":0.847'));
  ok(magenta && reds.every((g) => g.layoutPositioning === 'ABSOLUTE'), 'specs/draw magenta: every redline line and label is the fixed spec magenta, over the panel and outside its layout');
  const swatches = sp ? walk(sp).filter((c) => c.name === 'swatch') : [];
  ok(swatches.length > 0 && swatches.every((w) => Array.isArray(w.fills)), `specs/draw swatches: ${swatches.length} swatches drawn`);
  const clashes = p.children.filter((c) => c !== sp && sp && overlap(sp, c)).map((c) => String(c.name));
  ok(!!sp && !clashes.length, `specs/draw clear: the spec panel lies on nothing (${clashes.join(', ')})`);

  // A second run replaces it; an edited one is kept, below, and named.
  const r2 = await drawSpecPanel(api, set, def('button'));
  ok(r2.drawn && r2.replaced === 1 && specPanelsOn(p).length === 1 && sp?.removed === true, `specs/replace: an unedited panel is replaced (${r2.replaced}, ${specPanelsOn(p).length} on the page)`);
  const live = specPanelsOn(p)[0];
  const line = walk(live).find((c) => c.type === 'TEXT' && String(c.characters).startsWith('Numbers match'))!;
  line.characters = 'Our team reads part 2 as the label.';
  const r3 = await drawSpecPanel(api, set, def('button'));
  const kept = specPanelsOn(p).find((n) => specTag(n).state === 'kept');
  const fresh = specPanelsOn(p).find((n) => specTag(n).state === 'live');
  ok(r3.drawn && !!kept && !!fresh && String(kept.name).endsWith(' (edited)') && texts(kept).includes('Our team reads part 2 as the label.') && !overlap(kept, fresh) && specItems(r3).some((x) => x.includes('edited by hand'))
    && Number(kept.x) === Number(fresh.x) && Number(kept.y) >= Number(fresh.y) + Number(fresh.height) && !panelsOn(p).some((u) => overlap(u, kept)),
    `specs/hand edit: the edited panel is kept as "${kept?.name}", its edit intact, below the fresh one in the spec column (${kept?.x},${kept?.y} vs ${fresh?.x}), and named`);
}
{
  // #6122: a panel reads each variable's name once and loads each font once, and binds what a read from the top would.
  // Mutations, in `host-lookups.ts`: the names not kept → `lookups/spec names`, `lookups/usage names`; the loaded faces not
  // kept → `lookups/spec fonts`, `lookups/usage fonts`; the last match taken → `lookups/spec binds`, `lookups/usage binds`;
  // a refused face kept as loaded → `lookups/refused font`.
  // The file here names each variable twice, under another root after its own, and holds 300 no panel uses.
  const read = new Map<string, number>();
  const file = ['zz', 'late'].flatMap((root) => [...VARS, ...SPEC_VARS].map((v) => ({ id: `${root}:${v.id}`, name: v.name.replace('zz/', `${root}/`), resolve: (v as { resolveForConsumer?: unknown }).resolveForConsumer })));
  const unused = Array.from({ length: 300 }, (_, i) => ({ id: `none:${i}`, name: `zz/none/${i}`, resolve: undefined as unknown }));
  const all = [...unused, ...file];
  const vars = all.map((v) => ({ id: v.id, variableCollectionId: 'VC:color', ...(v.resolve ? { resolveForConsumer: v.resolve } : {}), get name() { read.set(v.id, (read.get(v.id) ?? 0) + 1); return v.name; } }));
  /** The first variable from the top whose name ends in `tail`, by this file's own reading. */
  const first = (tail: string): string | undefined => all.find((v) => v.name.split('/').slice(1).join('/') === tail)?.id;
  const fonts: string[] = [];
  const { p, set, api } = await specPage('↳ Specs lookups');
  const counted = { ...api, loadFontAsync: async (f: { family: string; style: string }) => { fonts.push(`${f.family} ${f.style}`); }, variables: { ...api.variables!, getLocalVariablesAsync: async () => vars } } as unknown as SpecApi;
  const boundTo = (n: N | undefined): string | undefined => ((n?.fills as { boundVariables?: { color?: { id: string } } }[] | undefined) ?? []).map((f) => f.boundVariables?.color?.id).find(Boolean);
  const r = await drawSpecPanel(counted, set, def('button'));
  const sp = specPanelsOn(p)[0];
  const most = Math.max(...read.values()), asked = fonts.length, faces = new Set(fonts).size;
  ok(r.drawn && read.size > 300 && most === 1, `lookups/spec names: each variable's name is read once in a draw (${read.size} variables, ${most} reads at most)`);
  ok(asked > 0 && asked === faces, `lookups/spec fonts: each font is loaded once in a draw (${asked} loads of ${faces})`);
  const rows = walk(sp).filter((c) => c.name === 'swatch').map((w) => {
    const row = w.parent?.parent as N | undefined;
    const tail = String(walk(walk(row ?? w).find((c) => c.name === 'variable') ?? w).find((c) => c.type === 'TEXT')?.characters ?? '');
    return { tail, got: boundTo(w), want: first(tail) };
  });
  const off = rows.filter((x) => !x.want || x.got !== x.want);
  ok(rows.length > 100 && !off.length, `lookups/spec binds: each swatch is bound to the first variable of its name (${rows.length} swatches; ${off.slice(0, 2).map((x) => `${x.tail}: ${x.got}, want ${x.want}`).join('; ')})`);

  read.clear(); fonts.length = 0;
  const u = await drawDocPanel(counted, set, def('button'), { names });
  const panel = panelsOn(p).find((n) => tagOf(n).state === 'live')!;
  ok(u.drawn && fonts.length > 0 && fonts.length === new Set(fonts).size, `lookups/usage fonts: each font is loaded once in a draw (${fonts.length} loads of ${new Set(fonts).size})`);
  // The file's modes are found before the panel is drawn, by a search of their own, and each list leaves out an added brand's
  // hidden colors (#6523), so a name is read five times at most, however many layers there are.
  ok(Math.max(...read.values()) <= 5, `lookups/usage names: no variable's name is read again for each layer painted (${Math.max(...read.values())} reads at most)`);
  ok(boundTo(panel) === first('color/background/primary'), `lookups/usage binds: the panel is bound to the first variable of its name (${boundTo(panel)})`);

  // A font Figma refuses is asked for by each text that needs it, as before, and never taken as loaded.
  let refused = 0;
  const noFace = { ...counted, loadFontAsync: async () => { refused++; throw new Error('font unavailable'); } } as unknown as SpecApi;
  const bad = await drawSpecPanel(noFace, set, def('button'));
  const named = bad.misses.filter((m) => m.endsWith(' unavailable')).length;
  ok(named === 1 && refused > 100, `lookups/refused font: a refused font is asked for by each text and named once (${named} named, ${refused} loads refused)`);

  // The two lookups themselves (the review of #6228): one family's two styles are two fonts, and a name matches only from
  // a slash. Mutations: a font remembered by its family alone → `lookups/two styles`; the slash left out of the match →
  // `lookups/whole step`.
  const wanted: string[] = [];
  const load = fontLoader({ loadFontAsync: async (f) => { wanted.push(`${f.family} ${f.style}`); } });
  for (const style of ['Regular', 'Bold', 'Regular']) await load({ family: 'Inter', style });
  ok(JSON.stringify(wanted) === '["Inter Regular","Inter Bold"]', `lookups/two styles: each style of a family is loaded, once (${wanted.join(', ')})`);
  const at = tailFinder([{ name: 'zz/xcolor/text' }, { name: 'zz/color/text/on' }, { name: 'zz/color/text' }, { name: 'color/text' }]);
  ok(at('color/text')?.name === 'zz/color/text' && at('color/none') === undefined, `lookups/whole step: a name that only ends in the same letters is passed over (${at('color/text')?.name})`);
}
{
  const { p, set, api, usage } = await specPage('↳ Specs blocked');
  p.appendChild!(mk('FRAME', 'Notes', [], { x: Number(usage.x) + Number(usage.width) + 200, y: Number(usage.y) + 60, _w: 200, _h: 80 }));
  const r = await drawSpecPanel(api, set, def('button'));
  ok(!r.drawn && specPanelsOn(p).length === 0 && specItems(r)[0] === 'No specs sheet for button: "Notes" sits where the sheet goes. Move it, then draw specs again',
    `specs/blocked: a layer where the sheet goes keeps it from being drawn ("${specItems(r)[0]}")`);
}
{
  // The usage panel redrawn further right (its set grew wider) pushes the spec panel right, and the spec panel never
  // blocks it.
  const { p, set, api } = await specPage('↳ Specs grow');
  await drawSpecPanel(api, set, def('button'));
  const sp = specPanelsOn(p)[0];
  const y0 = Number(sp.y);
  sp.x = Number(sp.x) - 300;
  const r = await drawDocPanel(api, set, def('button'), { names });
  const u = panelsOn(p).find((n) => tagOf(n).state === 'live')!;
  ok(r.drawn, `specs/usage not blocked: the usage panel draws over its own spec panel's old spot (${panelItems(r).join('; ')})`);
  ok(!!u && Number(sp.x) === Number(u.x) + Number(u.width) + 40 && Number(sp.y) === y0 && !overlap(u, sp), `specs/usage pushes right: the spec panel moves to 40 right of the redrawn usage panel (${sp.x} vs ${Number(u?.x) + Number(u?.width) + 40})`);
}
{
  // A blocked draw leaves the set's earlier panel as it was: it is removed only once the fresh one lands.
  const { p, set, api, usage } = await specPage('↳ Specs blocked again');
  await drawSpecPanel(api, set, def('button'));
  const old = specPanelsOn(p)[0];
  void usage;
  p.appendChild!(mk('FRAME', 'Notes', [], { x: Number(old.x) + 100, y: Number(old.y) + 200, _w: 100, _h: 40 }));
  const r = await drawSpecPanel(api, set, def('button'));
  ok(!r.drawn && r.replaced === 0 && !old.removed && specPanelsOn(p).length === 1, `specs/blocked keeps: a refused redraw keeps the earlier panel (${r.replaced} replaced, ${specPanelsOn(p).length} on the page)`);
}
{
  // #5821: refused at its last redline, with every label already made: each layer the draw made is gone, and the earlier spec
  // stays. (mutations: `drawSpecPanel`'s catch removing nothing, or `createText` not listed → this)
  const { p, set, api } = await specPage('↳ Specs refused');
  await drawSpecPanel(api, set, def('button'));
  const old = specPanelsOn(p)[0], before = p.children.length, made: N[] = [], raw = api as unknown as Record<'createFrame' | 'createText', () => N>;
  let frames = 0;
  const counting = (stop: number): SpecApi => ({ ...api, createFrame: () => { if (++frames === stop) throw new Error('in createFrame: refused'); const n = raw.createFrame(); made.push(n); return n; }, createText: () => { const n = raw.createText(); made.push(n); return n; } }) as unknown as SpecApi;
  await drawSpecPanel(counting(0), set, def('button'));
  const all = frames, now = specPanelsOn(p)[0];
  frames = 0; made.length = 0;
  let said = '';
  try { await drawSpecPanel(counting(all), set, def('button')); } catch (e) { said = (e as Error).message; }
  const texts = made.filter((n) => n.type === 'TEXT').length, left = made.filter((n) => !n.removed && !!n.parent);
  const loose = made.filter((n) => !n.removed && !n.parent);
  ok(old.removed === true && said === 'in createFrame: refused' && texts > 0 && !left.length && !loose.length && specPanelsOn(p).length === 1 && specPanelsOn(p)[0] === now && p.children.length === before,
    `specs/refused: at frame ${all}, its last, none of the ${made.length} layers it made is left, ${texts} of them text, and the earlier spec stays (${left.length} under a layer, ${loose.length} on their own)`);
}
{
  // An edited usage panel set aside by a redraw goes below the fresh one in the usage panel's column, never onto the
  // spec panel beside it.
  const { p, set, api, usage } = await specPage('↳ Specs and an edited usage panel');
  await drawSpecPanel(api, set, def('button'));
  const sp = specPanelsOn(p)[0];
  walk(usage).find((c) => c.type === 'TEXT' && String(c.characters).length > 20)!.characters = 'Our own lede.';
  await drawDocPanel(api, set, def('button'), { names });
  const keptUsage = panelsOn(p).find((n) => tagOf(n).state === 'kept');
  const fresh = panelsOn(p).find((n) => tagOf(n).state === 'live');
  ok(!!keptUsage && !!fresh && !overlap(keptUsage, sp) && Number(keptUsage.x) === Number(fresh.x) && Number(sp.x) === Number(fresh.x) + Number(fresh.width) + 40,
    `specs/edited usage below: the kept usage panel sits below the fresh one in its own column, clear of the spec panel (${keptUsage?.x},${keptUsage?.y}; spec panel at ${sp.x})`);
}
{
  // A deleted set's unedited spec panel comes off before its def is built again; an edited one stays.
  const { p, set, api } = await specPage('↳ Specs orphan');
  await drawSpecPanel(api, set, def('button'));
  const sp = specPanelsOn(p)[0];
  set.remove!();
  const n = await clearOrphanSpecPanels(api, p, 'button');
  ok(n === 1 && sp.removed === true, `specs/orphan: the unedited spec panel of a deleted set is cleared (${n})`);
}
{
  // A brand whose body/sm is wider than the columns were measured for: the draw names each string that now wraps.
  const { p, set, api } = await specPage('↳ Specs wide face');
  const blocks = (api.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as N[]).find((c) => c.name === '_Doc-block')!;
  const para = blocks.children.find((c) => c.name === 'Type=Paragraph, Size=sm')!;
  walk(para).find((c) => c.type === 'TEXT')!.fontSize = 20;
  const r = await drawSpecPanel(api, set, def('button'));
  const wraps = r.misses.filter((m) => m.endsWith('so it wraps'));
  // At 20px the longest Button variable, "color/inverse/interactive/primary/overlay/pressed", runs past 368.
  ok(r.drawn && !!specPanelsOn(p).length && wraps.some((m) => m.startsWith('"color/inverse/interactive/primary/overlay/pressed" is ') && m.includes('368px variable column')),
    `specs/wide face wraps: a wider body/sm is measured as drawn, and each string that wraps is named (${wraps.length}: ${wraps.slice(0, 2).join('; ')})`);
}
{
  // Without the template's face loaded, the panel draws with no redlines and names why; nothing is left half drawn.
  const { p, set, api } = await specPage('↳ Specs no face');
  const noFace = { ...api, loadFontAsync: async () => { throw new Error('font unavailable'); } } as unknown as SpecApi;
  const r = await drawSpecPanel(noFace, set, def('button'));
  const sp = specPanelsOn(p)[0];
  ok(r.drawn && !!sp && r.redlines === 0 && r.misses.some((m) => m.startsWith('redlines:')) && !sp.children.some((c) => String(c.name).startsWith('redline ')),
    `specs/no face: no redlines without a loaded face, and the run says so (${r.misses.filter((m) => m.startsWith('redlines')).join('; ')})`);
}
{
  // Update moves a live spec panel with its set, as it moves the usage panel.
  const { b, uh, targets, livePanel } = await roomPage('↳ Specs follow');
  const rs = await drawSpecPanel(uh as unknown as SpecApi, b, def('divider'));
  const sp = (b.parent as N).children.find((c) => c.getSharedPluginData!('prism3', 'specPanel'))!;
  const before = { dx: Number(sp.x) - Number(b.x), dy: Number(sp.y) - Number(b.y) };
  await applyUpdate(uh as never, uh as never, targets, previewHashOf(await previewUpdate(uh, targets)));
  const pb2 = livePanel(b);
  ok(rs.drawn && !!pb2 && Number(sp.x) - Number(b.x) === before.dx && Number(sp.y) - Number(b.y) === before.dy && Number(sp.x) === Number(pb2.x) + Number(pb2.width) + 40 && Number(sp.y) === Number(pb2.y),
    `specs/follows set: Update moves Divider to ${b.x}, and its spec panel with it, still beside its usage panel (${sp.x} vs ${Number(pb2?.x) + Number(pb2?.width) + 40})`);
}

/* ── census: which present leads have no live panel (#3137) ─────────────────────────────────────────────── */
section('specs/cells — every color table hugs its rows, and every value is readable in its cell (#4883)');
// The owner's draw of Breadcrumbs' specs (2026-12-03): rows far taller than their one line, and the Value cell clipping its
// swatch and hex to dashes. Drawn here under `strictHeight`, where a height only hugs when the drawer says so. The numbers
// are typed by hand from the host's model: a one-line cell is `TEXT_LINE` (16) tall, a swatch 12, the value column 120
// (`COLOR_COLUMNS.value`), so its hex cell 120 - 12 - 6 = 102.
{
  const ROW = 16, VALUE_W = 120, HEX_W = 102, SWATCH_H = 12;
  for (const [id, want] of [['breadcrumbs', { tables: 4, rows: 8, values: 4 }], ['button', undefined]] as const) {
    const p = page(`↳ Specs cells ${id}`);
    const { set } = await buildOn(p, id);
    const named = [...new Set(planSpecPanel(def(id)).defs.flatMap((d) => d.sections).flatMap((x) => x.blocks).flatMap((b) => (b.type === 'Colors' ? b.rows.flatMap((r) => r.bindings.map((y) => y.variable)) : [])))];
    const vars = named.map((name, i) => ({ id: `CV:${id}:${i}`, name: `zz/${name}`, variableCollectionId: 'VC:color', resolveForConsumer: () => ({ value: { r: 30 / 255, g: 30 / 255, b: 1, a: 1 } }) }));
    const base = host([p]) as unknown as SpecApi;
    const api = { ...base, variables: { ...base.variables!, getLocalVariablesAsync: async () => [...vars, ...VARS] } } as unknown as SpecApi;
    strictHeight = true;
    try {
      const r = await drawSpecPanel(api, set, def(id));
      const sp = specPanelsOn(p)[0];
      // A color table: a column whose children include its `header` row of column names.
      const tables = sp ? walk(sp).filter((c) => c.type === 'FRAME' && c.layoutMode === 'VERTICAL' && c.children.some((k) => k.name === 'header' && k.layoutMode === 'HORIZONTAL')) : [];
      const rows = tables.flatMap((t) => t.children.filter((c) => c.type === 'FRAME' && c.layoutMode === 'HORIZONTAL'));
      const tall = rows.filter((c) => c.height !== ROW).map((c) => `"${c.name}" ${c.height}`);
      ok(r.drawn && rows.length > 0 && (want ? tables.length === want.tables && rows.length === want.rows : rows.length > 100) && !tall.length,
        `specs/cells rows hug, ${id}: ${tables.length} tables, ${rows.length} rows, each one line (${ROW}) tall${tall.length ? `; taller: ${tall.slice(0, 3).join('; ')}` : ''}`);
      const values = sp ? walk(sp).filter((c) => c.name === 'value' && c.type === 'FRAME') : [];
      const clipped = values.flatMap((v) => {
        const sw = v.children.find((k) => k.name === 'swatch'), hex = v.children.find((k) => k.name === 'hex');
        const tx = String(hex ? walk(hex).find((x) => x.type === 'TEXT')?.characters ?? '' : '');
        const bad = v.width !== VALUE_W || v.height !== ROW || sw?.height !== SWATCH_H || hex?.width !== HEX_W || hex?.height !== ROW || !/^#[0-9A-F]{6}$/.test(tx) || runWidth(tx) > HEX_W;
        return bad ? [`${v.width}×${v.height}, swatch ${sw?.height}, hex "${tx}" ${hex?.width}×${hex?.height}`] : [];
      });
      ok(values.length > 0 && (want ? values.length === want.values : values.length > 100) && !clipped.length,
        `specs/cells value fits, ${id}: ${values.length} value cells ${VALUE_W}×${ROW}, each swatch and hex whole inside${clipped.length ? `; clipped: ${clipped.slice(0, 3).join('; ')}` : ''}`);
      // Every cell of a row, and every hex, is left hugging (review nit 1 on #4897): a one-line text cell measures 16 either
      // way, so only the sizing it was left with shows a dropped `hugY` before the host's own wrap does.
      const cells = rows.flatMap((row) => row.children).concat(values.flatMap((v) => v.children.filter((k) => k.name === 'hex')));
      const fixed = cells.filter((c) => c.layoutSizingVertical !== 'HUG').map((c) => `"${c.name}" ${String(c.layoutSizingVertical)}`);
      ok(cells.length > 0 && !fixed.length,
        `specs/cells cells hug, ${id}: ${cells.length} cells and hexes left hugging their height${fixed.length ? `; not: ${fixed.slice(0, 3).join('; ')}` : ''}`);
    } finally { strictHeight = false; }
  }
}

section('specs/bare — a member that binds no color of its own gets no table, only its name in one line (Q4883.1 B)');
// The owner's draw of Breadcrumbs (2026-12-03): two of its three color tables, and four of Breadcrumb item's five, were a
// header and one row reading "Same as rest", with no rest to be the same as. Their colors sit on nested instances, which
// have tables of their own. The texts and counts are typed by hand; a genuine "Same as rest" row (Button's focus-visible,
// which binds exactly what rest binds) stays.
{
  const BREADCRUMBS = 'Path full, separator chevron and Path full, separator slash bind no color of their own; their nested parts carry theirs, in their own tables.';
  const ITEM = 'Kind ancestor, separator chevron; Kind ancestor, separator slash; Kind overflow, separator chevron and Kind overflow, separator slash bind no color of their own; their nested parts carry theirs, in their own tables.';
  // Breadcrumb item is not its family's lead, so its Color section is drawn in the Breadcrumbs panel.
  const want: [string, string, number, string | undefined, number][] = [
    // the page drawn, the set whose Color section is read, its tables, its line naming the bare members, its "Same as rest" rows
    ['breadcrumbs', 'breadcrumbs', 1, BREADCRUMBS, 0],
    ['breadcrumbs', 'breadcrumb-item', 1, ITEM, 0],
    ['button', 'button', 8, undefined, 8],
  ];
  const drawn = new Map<string, { r: Awaited<ReturnType<typeof drawSpecPanel>>; sp: N | undefined }>();
  for (const [id, set, nTables, line, nSame] of want) {
    if (!drawn.has(id)) {
      const p = page(`↳ Specs bare ${id}`);
      const { set: node } = await buildOn(p, id);
      const named = [...new Set(planSpecPanel(def(id)).defs.flatMap((d) => d.sections).flatMap((x) => x.blocks).flatMap((b) => (b.type === 'Colors' ? b.rows.flatMap((r) => r.bindings.map((y) => y.variable)) : [])))];
      const vars = named.map((name, i) => ({ id: `BV:${id}:${i}`, name: `zz/${name}`, variableCollectionId: 'VC:color', resolveForConsumer: () => ({ value: { r: 30 / 255, g: 30 / 255, b: 1, a: 1 } }) }));
      const base = host([p]) as unknown as SpecApi;
      const api = { ...base, variables: { ...base.variables!, getLocalVariablesAsync: async () => [...vars, ...VARS] } } as unknown as SpecApi;
      drawn.set(id, { r: await drawSpecPanel(api, node, def(id)), sp: specPanelsOn(p)[0] });
    }
    const { r, sp } = drawn.get(id)!;
    const sec = sp ? walk(sp).find((c) => c.getSharedPluginData?.('prism3', 'specSection') === `${set}:color`) : undefined;
    const tables = sec ? sec.children.filter((c) => c.type === 'FRAME' && c.children.some((k) => k.name === 'header')) : [];
    const text = (c: N) => String(walk(c).find((x) => x.type === 'TEXT')?.characters ?? '');
    // The section's own Paragraphs, in order: [0] the intro, [1] the line naming the bare members, when there are any.
    const paras = sec ? sec.children.filter((c) => c.type === 'INSTANCE').map(text).slice(1) : [];
    const same = tables.flatMap((t) => t.children).filter((row) => row.children.some((c) => c.name === 'part' && text(c) === 'Same as rest'));
    const empty = tables.filter((t) => t.children.filter((c) => c.type === 'FRAME' && c.name !== 'header').every((row) => row.children.some((c) => text(c) === 'Same as rest')));
    ok(r.drawn && !!sec && tables.length === nTables && same.length === nSame && (line ? paras[1] === line : !paras.slice(1).some((x) => x.includes('no color of'))) && (id === 'button' || !empty.length),
      `specs/bare ${set}: ${r.drawn ? "" : `not drawn (${specItems(r).join("; ")}) `}${tables.length} color tables (want ${nTables}), ${same.length} "Same as rest" rows (want ${nSame}), ${empty.length} tables saying only that; ${line ? `the line naming the bare members ${paras[1] === line ? 'present' : `wrong: "${paras[1] ?? ''}"`}` : 'no bare line'}`);
  }
}

{
  // Every member bare: the section says so in one line and holds no table. List's members bind nothing; its items do,
  // so the line says where the colors are (owner, 2026-12-03, on #4897).
  const colorOf = (id: string) => planSpecPanel(def(id)).defs.find((d) => d.def === id)!.sections.find((x) => x.id === 'color')!.blocks;
  const read = (blocks: ReturnType<typeof colorOf>) => blocks.map((b) => (b.type === 'Paragraph' ? `"${b.text}"` : b.type)).join(', ');
  const list = colorOf('list');
  ok(list.length === 1 && list[0].type === 'Paragraph' && list[0].text === 'No member binds a color of its own; their nested parts carry theirs, in their own tables.',
    `specs/bare every member, nests: List's Color section is one line, pointing to its nested parts, and no table (${read(list)})`);
  // Every member bare in a set that nests nothing. No def is that today, so the fixture is Provider logo (which nests no
  // component) with its one paint, the tile edge, taken away: the line keeps to the short form, with no nested parts.
  const logoDef = def('provider-logo');
  const unedged = (o: unknown): unknown => (Array.isArray(o) ? o.map(unedged) : o && typeof o === 'object'
    ? Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'tileEdge').map(([k, v]) => [k, unedged(v)])) : o);
  const plain = planSpecDef({ ...logoDef, anatomy: unedged(logoDef.anatomy), tokens: Object.fromEntries(Object.entries(logoDef.tokens ?? {}).filter(([k]) => k !== 'tile.border')) } as ComponentDef)
    .sections.find((x) => x.id === 'color')!.blocks;
  ok(plain.length === 1 && plain[0].type === 'Paragraph' && plain[0].text === 'No member binds a color of its own.',
    `specs/bare every member, nests nothing: the Color section is the short line alone (${read(plain)})`);
  // More than five bare members are counted, not named (owner, 2026-12-03). Provider logo: 79 of its members bind no color.
  const lineOf = (blocks: ReturnType<typeof colorOf>) => blocks.flatMap((b) => (b.type === 'Paragraph' && b.text.includes('no color of') ? [b.text] : []));
  const logo = lineOf(colorOf('provider-logo'));
  ok(logo.length === 1 && logo[0] === '79 members bind no color of their own.',
    `specs/bare count: Provider logo's line counts its bare members, with no nested parts (${logo.map((x) => `"${x.slice(0, 120)}"`).join('; ')})`);
  // The boundary, on Provider logo cut to one edged tile and five or six marks that bind nothing: five are named, six counted.
  const names = logoDef.variants!.name as string[];
  const cut = (n: number) => lineOf(planSpecDef({ ...logoDef, variants: { ...logoDef.variants, name: [...names.slice(0, n), 'payment/affirm'] } } as ComponentDef).sections.find((x) => x.id === 'color')!.blocks);
  const five = cut(5), six = cut(6);
  ok(five.length === 1 && five[0] === 'Name button/apple pay black, Name button/apple pay white, Name button/apple pay white outline, Name button/google pay black and Name button/google pay white bind no color of their own.',
    `specs/bare five named: five bare members are named (${five.map((x) => `"${x}"`).join('; ')})`);
  ok(six.length === 1 && six[0] === '6 members bind no color of their own.',
    `specs/bare six counted: six bare members are counted (${six.map((x) => `"${x}"`).join('; ')})`);
}

section('census/… — the sets with no usage panel, from one search for panel tags (#3137, Q3137.3 A)');
{
  // Badge and Tag lead their own families; Divider too. Badge's panel is drawn; Tag's set has none; Divider's panel names
  // a set id no longer in the file (its set was deleted and built again), so it counts as missing. The icons draw no panel.
  const p = page('↳ Census');
  const badge = fakeSet(p, 'badge', 0, 0);
  const tagSet = fakeSet(p, 'tag', 0, 8000);
  const divider = fakeSet(p, 'divider', 0, 16000);
  const api = host([p]);
  await drawDocPanel(api, badge, componentDefs.find((d) => d.id === 'badge')!, { names });
  await drawDocPanel(api, divider, componentDefs.find((d) => d.id === 'divider')!, { names });
  const divPanel = panelsOn(p).find((n) => tagOf(n).def === 'divider')!;
  divPanel.setSharedPluginData!('prism3', 'docPanel', JSON.stringify({ ...tagOf(divPanel), set: 'gone:1' }));
  const setIds = new Set((api.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as readonly PNode[]).map((n) => String(n.id)));
  const live = livePanels(api.root);
  const paneled = paneledOf(live.map((x) => x.tag), setIds);
  const missing = unpaneledOf(['badge', 'tag', 'divider', 'icon'], paneled);
  ok(JSON.stringify(missing) === JSON.stringify(['tag', 'divider']) && String(tagSet.id) !== '',
    `census/missing: Tag (no panel) and Divider (its panel names a set no longer in the file) lack a panel; Badge has one; the icons draw none (${JSON.stringify(missing)})`);
  ok(live.length === 2 && paneled.includes('badge') && !paneled.includes('divider'), `census/live: two live panels found by their tag, one still on its set (${live.length}; ${JSON.stringify(paneled)})`);
}
{
  // Q3137.2 A, THE TEMPLATE FILE'S CASE: Badge seated with no room, its panel blocked by Divider. The census lists it; the
  // one in-place update over both sets (Badge's only work is its panel) makes room and draws it; the census then doesn't.
  const { p, a, uh, targets, livePanel } = await roomPage('↳ Census update');
  const setIds = () => new Set((uh.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as readonly PNode[]).map((n) => String(n.id)));
  const missing = () => unpaneledOf(['badge', 'divider'], paneledOf(livePanels(uh.root).map((x) => x.tag), setIds()));
  const before = missing();
  const furnish = async (def: string) => furnishUpdate(uh, { outcomes: [{ def }] }, targets, (set, id) => drawDocPanel(uh, set as unknown as PNode, componentDefs.find((d) => d.id === id)!, { names }));
  await applyUpdate(uh as never, uh as never, targets, previewHashOf(await previewUpdate(uh, targets)), { furnish });
  ok(JSON.stringify(before) === '["badge"]' && JSON.stringify(missing()) === '[]' && !!livePanel(a) && !!p,
    `census/update draws it: Badge, blocked when built, is listed; the in-place update draws its panel, and the census lists nothing (${JSON.stringify(before)} → ${JSON.stringify(missing())})`);
}
/* ── clean: Clean up removes the panels that still hold what was drawn, never an edited one (#3137, Q3137.7 A) ── */
section('clean/… — panels off: Clean up removes unedited panels, and an edited one stays (#3137)');
{
  const p = page('↳ Clean');
  const api = host([p]);
  const sets = ['badge', 'tag', 'divider'].map((id, i) => fakeSet(p, id, 0, i * 8000));
  for (const [i, id] of ['badge', 'tag', 'divider'].entries()) await drawDocPanel(api, sets[i], componentDefs.find((d) => d.id === id)!, { names });
  const tagPanel = panelsOn(p).find((n) => tagOf(n).def === 'tag')!;
  const line = walk(tagPanel).find((c) => c.type === 'TEXT' && String(c.characters).length > 20)!;
  line.characters = 'Our team uses tags for filters only.';
  const count = await panelsCleanCount(api);
  ok(count.drawn === 3 && count.removable === 2, `clean/count: three panels drawn, two still as drawn (${JSON.stringify(count)})`);
  const r = await removeUneditedPanels(api);
  const left = panelsOn(p).filter((n) => !n.removed);
  ok(r.removed === 2 && r.kept === 1 && left.length === 1 && left[0] === tagPanel && String(line.characters) === 'Our team uses tags for filters only.',
    `clean/edited stays: the two unedited panels are removed and the edited one stays, its edit intact (${JSON.stringify(r)}; ${left.map((n) => tagOf(n).def).join(', ')})`);
  ok(sets.every((s) => !s.removed), 'clean/sets: no set is touched');
}

/* ── clean, per set: Clean up's Usage panels rows are one per set, named as the file names the set, and a held set keeps
   its panel (#5198 slice 4). The names are the file's own, renamed here so they can't be read off the def. Mutations:
   the census naming a set by its def (`name: … tag.def`) → `clean/per set names`; `removeUneditedPanels` ignoring
   `hold` → `clean/held set stays`. ── */
section('clean/per set — Clean up names each set\'s panels and keeps a held set\'s (#5198 slice 4)');
{
  const p = page('↳ Clean per set');
  const api = host([p]);
  const ids = ['badge', 'tag', 'divider'];
  const sets = ids.map((id, i) => fakeSet(p, id, 0, i * 8000));
  for (const [i, id] of ids.entries()) await drawDocPanel(api, sets[i], componentDefs.find((d) => d.id === id)!, { names });
  sets[0].name = 'Status badge';
  sets[1].name = 'Filter tag';
  sets[2].name = 'Rule';
  const look = { ...api, getNodeByIdAsync: async (id: string) => sets.find((s) => s.id === id) ?? null };
  const count = await panelsCleanCount(look);
  const named = count.sets.map((s) => [s.name, s.n]);
  ok(JSON.stringify(named) === JSON.stringify([['Status badge', 1], ['Filter tag', 1], ['Rule', 1]]) && count.sets.every((s, i) => s.set === sets[i].id),
    `#5198 clean/per set names: one entry per set, its id and the name the file holds, with its panel count (${JSON.stringify(named)})`);
  const r = await removeUneditedPanels(look, new Set([sets[0].id!]));
  const left = panelsOn(p).filter((n) => !n.removed).map((n) => tagOf(n).def);
  ok(r.removed === 2 && r.held === 1 && JSON.stringify(left) === '["badge"]',
    `#5198 clean/held set stays: the held set's panel stays and the other two are removed (${JSON.stringify(r)}; left ${JSON.stringify(left)})`);
}

// #4882 PR 1: a kept hand edit, said in Docs' words (typed here by hand).
{
  const bare = { def: 'badge', drawn: true, sets: [], replaced: 0, kept: ['badge (edited)'], skipped: [], misses: [] };
  const usage = panelItems(bare as never).join(' '), specs = specItems(bare as never).join(' ');
  ok(usage.startsWith('The usage sheet for badge was edited by hand, so it is kept as "badge (edited)" below the new one.'), `#4882 words: a usage sheet edited by hand is named a usage sheet ("${usage}")`);
  ok(specs.startsWith('The specs sheet for badge was edited by hand, so it is kept as "badge (edited)" below the new one'), `#4882 words: a specs sheet edited by hand is named a specs sheet ("${specs}")`);
}

{
  // #4900 (JOB 133): Figma took the example's new value and kept showing the template's Badge. The run says so.
  const tag = componentDefs.find((d) => d.id === 'tag')!;
  const missesWhen = async (stuck: boolean): Promise<string[]> => {
    stuckExample = stuck;
    try { const p = page('\u21b3 #4900'), set = fakeSet(p, 'tag'); return (await drawDocPanel(host([p]), set, tag, { names })).misses.filter((m) => m.includes('still shows')); } finally { stuckExample = false; }
  };
  const right = await missesWhen(false), stuck = await missesWhen(true);
  ok(!right.length && stuck.length > 0 && stuck.every((m) => m === 'An example for tag still shows another component'), `#4900 example: one that keeps the template's component is named, and one that follows is not (${right.length} and ${JSON.stringify([...new Set(stuck)])})`);
}

if (failed) { console.error(`\n✗ ${failed} doc panel check(s) failed`); process.exit(1); }
console.log(`\n✓ doc panel: every check passed — ${executed} assertions executed`);
