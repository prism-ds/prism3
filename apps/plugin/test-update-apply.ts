/**
 * THE IN-PLACE UPDATE, APPLIED (#2265 PR 2, owner decision Q85 A) — against the in-memory shim.
 *
 * Every set is BUILT by the real executor into the shim with `identities` on, so every node carries an id and
 * every component a key the host assigned and never reassigns. The update then runs exactly as `main.ts` runs it
 * (`previewUpdate`, then `applyUpdate` with the preview's hash), and every identity this suite asserts is read
 * off the SHIM'S OWN NODES, captured by the test before the update, never taken from the update's report
 * (docs/34 shape 1: the executor's own record of what it kept cannot witness what it replaced).
 *
 *   keys/…         a plan change updates every member in place: the set's key, every member's key and id, and
 *                  every child's id are the ones the test captured before. Mutation: a member removed and
 *                  rebuilt instead of configured → `keys/members`.
 *   apply/…        the plan's change reaches the host, and the next dry run reads every member current.
 *   hash/…         a confirm whose hash the file no longer matches writes nothing.
 *   fixed/…        the check and the apply run on a host whose methods are fixed, own data properties neither
 *                  writable nor configurable, as Figma's are (#3209). Mutation: `withRoot` put back as a `Proxy` →
 *                  `fixed/check`.
 *   pages/…        component pages out of alphabetical order are listed by the dry run and put in order by the apply,
 *                  a designer's page never moved (#2568).
 *   hand/…         a hand edit is kept, and still reported by the next dry run. Mutation: the record of an
 *                  updated member taken whole from the host → `hand/still reported`.
 *   drop/…         a member the plan no longer has is kept and marked deprecated, never deleted. Mutation: a
 *                  dropped member removed → `drop/kept`.
 *   retained/…     #4929 — Wallet button as built while Google Pay had a small size: the six google-pay small members, named
 *                  here by hand, are listed by the first dry run (its line and Update file's row) and marked by its apply,
 *                  exactly those. The next dry run lists none of them and its apply marks none and writes nothing, the
 *                  prefix still there once. A member whose prefix a designer took off is listed again and marked again,
 *                  only it. Mutation: the dry run planning a member already kept and marked deprecated as a drop again
 *                  (the `retainedOf` arm in `dryRunSet` dropped) → `retained/again dry run`, `retained/again row`,
 *                  `retained/again apply`, `retained/unmarked dry run`, `retained/unmarked apply`.
 *   add/…          a member the plan gained is built into the set; every existing member keeps its key.
 *   member-order/… a member whose name lists its segments in another order (#2944) is renamed to the plan's order and
 *                  updated in place, no rename listed or counted, and a build skips it as present: the set keeps 45
 *                  members, one per coordinate. Mutations: `withOrderMoves` adding no move → `member-order/renamed in
 *                  place`, `/keys`, `/settled` (the executor's coordinate match still stops the duplicate); that match
 *                  dropped from `have`, or from the layout's `cellOf` → `member-order/build`; `withOrderMoves` not
 *                  reading the plan's skip set → `member-order/skipped keeps its name`. On main every arm fails but
 *                  that last one, `/no duplicate` with the issue's 46 members.
 *   stop/…         a run that stops part-way leaves members that read out of date, and running the update again
 *                  finishes it with every key unchanged. Mutation: the stamp written before the member is
 *                  configured → `stop/out of date`, `stop/finished`.
 *   stop/count     a stopped set's line counts the members the pass finished, read off the host's stamps: 0 when it
 *                  stopped before any stamp, 9 when the 10th stamp write or the 10th marker clear throws (#3449).
 *                  Mutations: the count not read off the host on a stop → `stop/count finished`; the in-progress
 *                  marker ignored → `stop/count marker`; the dry run reading a marked member as current (#3497) →
 *                  `stop/count marker dry run`; the count's rule back to "its stamp changed" (#3559, #3594) →
 *                  `stop/count after marker`, `stop/count damage finished`; the apply's mark of every member before
 *                  the set's first write dropped (#3797) → `stop/count damage only`.
 *   version/…      a named version is saved once, before the first write; refused, nothing is written.
 *                  Mutation: the version not saved → `version/once`, `version/refused`.
 *   fonts/…        a text style whose typeface will not load refuses the set before anything is written.
 *                  Mutation: the font preflight dropped → `fonts/refused`.
 *   replace/…      a child whose type changed is the one node replaced. Mutation: the old child not removed →
 *                  `replace/verdict`.
 *   published/…    on a set in a team library (#2831), what an update breaks for consumer files is listed in its own
 *                  section, in the headline and at the confirm: drops, layer replacements, property removals and
 *                  retypes, and a rename to a `_` or `.` name; on a set not published, nothing changes. Mutations, each
 *                  failing the arm it names: the publish test always true → `published/unpublished no-op`; each
 *                  `breakingOf` arm dropped → `published/drop`, `/replace`, `/property removed`, `/retype`,
 *                  `/private rename`; the status not read → `published/status`; the status out of the hash →
 *                  `published/hash`; the apply's section dropped → `published/confirm`; the blocked-set guard dropped →
 *                  `published/blocked`; the member-itself exclusion dropped → `published/member replaced`;
 *                  `readSingleView` carrying no status → `published/single`; `breakingSection`'s per-set cap dropped →
 *                  `published/cap`; Link's `selection` axis with `selected` first → `published/link current additive`
 *                  (#2872); `update-plan.ts` listing no adds → `published/link x-small additive`, `/link x-small
 *                  in place` (#3179). #2864, a layer the update removes: `removedLayers` returning nothing → `published/layer
 *                  removed`, `/layer line`, `/checklist set`; the same-parent lookup dropped → `/layer removed`,
 *                  `/layer line`; the structural-skip guard dropped → `/layer hand-added`; `breakingSummary`'s layer
 *                  clause dropped → `/checklist line`, `/checklist set`; `checkedSetOf` posting no line →
 *                  `/checklist set`. #3025, the replace arm read from `replacedLayers`: the structural-skip guard
 *                  dropped → `published/replace skipped`; the refused-member filter dropped → `/replace refused
 *                  member`; `breakingOf` reading the capped `replacements` again → `/replace skipped`, `/replace
 *                  refused member`, `/replace uncapped`, `/member replaced`.
 *   property/…     a default the plan changed is edited in place, keeping the property's id.
 *   rename/…       a declared value rename and an added axis rename members in place, keeping keys.
 *   skip/…         an unstamped member, one with no record and one with a layer added by hand are untouched.
 *   swap/…, nest/… an instance the plan points elsewhere is swapped in place, keeping its id, and the swap
 *                  property's default follows. Mutations: no swap → `swap/pointed`, `nest/pointed`; the default
 *                  left → `swap/default`.
 *   child/…        a part the plan dropped is removed. Mutation: extra children kept → `child/removed`.
 *   verify/…       the update's own checks fail when the host changes an id or drops a field under it.
 *                  Mutations: the member identity check dropped → `verify/member`.
 *   edge/…         a file built when the disabled edge bound `color.disabled.icon` (#1349, #1697) is corrected in
 *                  place to `color.disabled.border` (Q346, #2749): Tag, Button and IconButton, every key and id kept,
 *                  current after. Mutation: the def's binding reverted → `edge/<def> rebound`.
 *   <host> leads/… a field host built with its FieldLabel at emphasis=secondary takes primary in place on Update (#3200,
 *                  owner Q-PH1 A), every key and id kept, a hand edit on the label and one on the member root kept.
 *                  Mutations: the in-place swap skipped → `<host> leads/primary` and `<host> leads/verdict` (the
 *                  apply's verify reads each nested instance's member, #3206); the `kept` check dropped from the
 *                  nested path → `<host> leads/hand edit kept`.
 *   transparent edge/…  a file built when the edge that holds a border's width was an unbound black at 0% binds
 *                  `color/border/transparent` in place (#5637): ids, positions and sizes kept, an edge drawn by hand read
 *                  as a hand edit and kept. Mutation: `TRANSPARENT_EDGE` renamed → `transparent edge/<def> bound`.
 *   verb/…         a count's verb and pronoun agree with it in the Update verdict (#3243): "1 field still differs",
 *                  "1 left as it is", and the plural for two. Mutations: each form reverted → the `verb/…` arm it names.
 *   nest dry run/… a member whose stamp and record read current but whose nested FieldLabel is another member than the
 *                  plan's coordinate reads "to update" in the dry run, named by part, and the update then swaps it
 *                  (#3242). Mutation: the dry run's `nestedMemberFaults` call removed → `nest dry run/<host> to update`.
 *   reach/…        a member stamped under a revision that did not redraw its set reads current; below the record's
 *                  floor it is to update (#3101). Mutation: `update-plan.ts` without `reaches` → `reach/dry run 42`.
 *   corpus/…       every def, re-applied in place by an executor revision bump, keeps every key and id, reads
 *                  back as its plan, and reads current after.
 *   choices/…      `overwrite` writes the plan over a hand edit; `accept` keeps it as the new record (§5).
 *                  Mutations: overwrite ignored → `hand/overwrite`; accept ignored → `hand/accept`.
 *   kept report/…  a radio dot whose bound size a designer edited, updated under `keep`: the verdict names it with the
 *                  hand edits kept ("dot size") and lists no part not written; a binding the host drops on a node no one
 *                  edited is still a part not written (#3086). Mutations: the kept-edit split dropped → `kept report/no
 *                  miss`, `kept report/named`; the property left unnamed →
 *                  `kept report/named`; the split taking every bound miss → `kept report/real discard`; the split
 *                  matching any member's kept path → `kept report/two members`. Every field the plans bind is named in a
 *                  plain word, the layer first, the per-side fields merged (Q826 A): a word falling through to the key →
 *                  that family's arm (`kept report/padding`, `/gap`, …) and `kept report/no raw key`.
 *   drop/description  the deprecation prefix leads and the member's own description follows (owner Q104 A).
 *                  Mutation: the description replaced → `drop/description`.
 *   keys/record id an updated member's record names its own node (#2300). Mutation: the id left out of the update's
 *                  record → `keys/record id`.
 *   unrecorded/…   a member with no as-built record is updated by default and NAMED in the verdict as updated
 *                  without a record, never read as having no hand edits; `choices.noBaseline: 'skip'` leaves it.
 *                  Mutations: the default skips → `unrecorded/updated`; not listed → `unrecorded/updated`,
 *                  `unrecorded/words`.
 *   unrecorded/all, unrecorded/levers  a set whose members ALL lack a record (so none reads `update`), its plan moved
 *                  (a gap; Button's two levers), is updated whole and reads current after; no ✓ verdict while a
 *                  previewed difference is left (#2364). Mutation: `noBaseline` out of the apply's nothing-to-do count →
 *                  `unrecorded/all`, `unrecorded/levers`; with the guard gone too → `unrecorded/honest`.
 *   root/…         a member ROOT the plan gives no fill (a text button's hover wash, under a plan that drops it) is left
 *                  with none, and the verdict fails when one is not (#2369). Mutations: the executor's neutral claims
 *                  skipping an in-place root → `root/cleared`; with verify's unpainted check gone too → `root/verified`.
 *   apply/blocked  a set the dry run refuses (two members on one coordinate) is refused by the apply too: the
 *                  dry run's reason returned, every member byte-identical, no version saved (#2328 review). Mutation:
 *                  the apply's own blocker check dropped from `preflight` → `apply/blocked`.
 *   agree/…        every set the apply refuses, the dry run listed as a blocker, in its own words (#2592): a collapse
 *                  (an Accordion built on `position`, no ledger entry) and a rename onto a hand-made member's name. The
 *                  expected side is the apply's own refusal, read off the confirmed run. Mutation: the dry run's call to
 *                  `setRefusal` dropped, the apply's own copy restored → `agree/collapse`, `agree/rename onto a name`.
 *   agree/file …   the same for what the file lacks (#2601): a variable the plan binds, a text style it names, a
 *                  component it swaps to, a font that will not load. Each was the apply's preflight alone. Mutation: the
 *                  dry run's call to `fileBlockers` dropped, the apply's own preflight checks restored → `agree/file
 *                  variable`, `agree/file text style`, `agree/file swap target`, `agree/file font`.
 *   fonts/installed since the check  a check that ran with a font missing, confirmed after the font loads: the set's
 *                  blockers are in the hash, so the confirm is refused with "the file changed since the check" and no stamp
 *                  moves (#2601 review). Mutation: `s.blockers` dropped from `previewHashOf` → `fonts/installed since the check`.
 *   adopt/axis change  an Accordion on `position` (a declared display rename) with one member's stamp and record
 *                  cleared: the dry run blocks the axis change, and Adopt, which exists to clear that blocker, claims the
 *                  member, so the next dry run has none (#2603 review). Mutation: Adopt refused by every blocker again →
 *                  `adopt/axis change`.
 *   list column/…  a List.Item built at the old 24/32/40 marker column updates in place to Q340 A's 20/24/32 for bullet
 *                  and number (#2727): 6 members updated, the 3 icon members current, every key and id kept; the List
 *                  set, whose plan moves only by its nested-list note, updates in place too. Mutation: the def back at the old column → `list column/dry
 *                  run`, `list column/written`.
 *   list spacing/…  a List.Item built before #3155 (the bullet on the radio dot, the icon column at 24/32/40) and a List
 *                  built at the 8/12/16 gap update in place: 6 List.Item members and all 9 List members updated, every key
 *                  and id kept, the bullet at 6/8/8, the icon column at 32/40/48 and the gap at 12/16/20 after. Mutations:
 *                  the medium bullet back on the radio dot → `list spacing/written`; the medium icon column back at 32 →
 *                  `list spacing/written`; the medium gap back at 12 → `list spacing/gap written`.
 *   display rename/…  an Accordion built while its icon axis was `position`, or `iconPosition`, updates in place to the
 *                  def's `icon position`: every member renamed, every key and id the test captured kept (#2592).
 *                  Mutation: the ledger entries dropped → `display rename/position …`, `display rename/iconPosition …`.
 *   accordion pad-x/…  an Accordion built at the old large side padding (space/300, 24px) updates in place to the
 *                  def's 20px (space/250, Q338 A, #2726): the 16 large members updated, the 32 others current, every key
 *                  and id kept. Mutation: the def back at space.300 → `accordion pad-x/dry run`, `accordion pad-x/written`.
 *   toast 14/…     a Toast built with its message at body/md (16px), no floor and the glyph straight under `content`
 *                  updates in place to body/sm (14px), a size/md/height floor and the glyph in its line-box cell (#3165,
 *                  Q3165.1 A, #3153's rule): both members updated, every key and id kept, the glyph moved into the
 *                  inserted cell rather than rebuilt, current after. Mutation: the def's message back at body.md →
 *                  `toast 14/written`.
 *   apply/copy     with the original's coordinate dropped, only the original is marked deprecated; a Figma duplicate
 *                  of it and an unstamped member off the plan keep their description, stamp and record exactly
 *                  (#2328 review). Mutation: the deprecations take the unstamped members too → `apply/copy`.
 *   single/…       the icons, built as single components, updated in place (#2296): every key and id kept, each icon
 *                  finished (record, stamp last, marker off) as a set member is; an added glyph placed in a free
 *                  slot, never over another; the owner's hand-made icon untouched. Mutations: the emit branch's
 *                  finish skipped → `single/finished`; adds laid out from the origin → `single/add`.
 *   relay marks/…  the provider logos laid out at the old fixed 48px pitch (before #3142) and stamped by an earlier
 *                  executor revision: the update re-lays the marks Prism3 placed at the measured pitch, each keeping its
 *                  row and column, so none overlaps; a mark dragged off the grid and a component Prism3 did not build stay
 *                  exactly; a designer's frame where the new spacing reaches stops the re-lay and is named (#3145). The marks are
 *                  stamped at revision 45, so only reach entry 46 makes them due, and the dry run must read every one
 *                  due. An icon block at the old pitch, which a wider hand-made icon measures past 48, stays put.
 *                  Mutations: the re-lay's writes dropped → `relay marks/no overlap`, `relay marks/spacing`; every
 *                  Prism3 mark taken as on the grid → `relay marks/hand moved`; the obstacle check dropped →
 *                  `relay marks/blocked`; the obstacles not widened by the 24px gap → `relay marks/gap`; the ownership filter
 *                  dropped → `relay marks/theirs`; reach entry 46 emptied →
 *                  `relay marks/due`; the overlap guard dropped → `relay marks/icons kept`; the hand-moved marks left
 *                  out of the re-lay's check → `relay marks/hand blocks`.
 *   recordfail/…   a member whose as-built record the host refuses after the update (an icon, and a set member) keeps
 *                  the stamp it had and its marker, reads out of date in the next dry run, and is named among the
 *                  outcome's misses (#2373). Mutation: the stamp written before the record → `recordfail/unstamped`,
 *                  `recordfail/out of date`, `recordfail/set member`. The verdict reading no misses (#2477) →
 *                  `recordfail/verdict`, `recordfail/set verdict`, `misses/other`. A skip on a member whose name is a
 *                  prefix of a refused one's (`name=status-success` / `name=status-success-solid`) hiding that refusal → `recordfail/prefix`.
 *   unrecorded single/…  the icons with no as-built record: updated and named by default, recorded after; under
 *                  `noBaseline: 'skip'`, left exactly and named (#2373). Mutations: the default skipping →
 *                  `unrecorded single/updated`; the choice ignored → `unrecorded single/skip`.
 *   duplicate single/…  the icons and the spinner in a copy of their file (new keys), each given the original's stamp
 *                  and record: all current, or all built by an earlier plugin, none a hand edit (#2436). These defs
 *                  build no instance and no styled text (a premise), so `format/duplicate`'s mutations reach nothing
 *                  here. Mutation: a node's own key hashed → `duplicate single/current`, `duplicate single/earlier`.
 *   grid/…         a set laid out with one axis reversed reads its members as moves on BOTH axes and for every def:
 *                  button and icon-button at another x, select and textarea at another y; the apply converges with
 *                  every id kept; an unrelated update reports its moves; and an update that resizes members counts the
 *                  moves the dry run could not list (#2519). Mutations: rows only → `grid/button moves`,
 *                  `grid/icon-button moves`; pilot defs only → `grid/select moves`, `grid/textarea moves`; the apply
 *                  counting moves only when the dry run listed some → `grid/resized`.
 *   relay/…        an update re-lays the grid, and a member Prism3 didn't build (no stamp) on a planned coordinate stays
 *                  exactly where it is, named as left (#2494), and still sizes its row and column. Mutations: the LAY
 *                  OUT pass's unstamped guard removed → `relay/unbuilt left`; its measuring loop skipping unstamped
 *                  members → `relay/unbuilt size counts`. A member with a malformed stamp, and a Figma copy whose record
 *                  names another member, are neither listed as moves nor moved (#2510): the dry run and the LAY OUT pass
 *                  share `builtByPrism3`. Mutations: `ownedView` reading the stamp alone → `relay/not ours listed`;
 *                  the LAY OUT pass reading the stamp alone → `relay/not ours left`.
 *   nochange/…     a set the dry run reads as "no changes" (every member built by an earlier plugin) takes its stamps and
 *                  nothing else, read by a write log the test installs on the shim's nodes (#2379). Mutation: those
 *                  members sent through the build's pass again → `nochange/writes` (7,575 other writes).
 *   drawn/…        after an update in place, every bound paint stores the color and alpha its variable resolves to, and
 *                  every glyph's vectors fit its frame, read by the test off the shim's nodes (#2379). Mutations: the
 *                  paint base left black, or its alpha dropped → `drawn/paints`; the fresh glyph import not scaled to
 *                  its frame → `drawn/glyphs`.
 *   updates off/… a set whose updates are off (#2956): the mark is in the check's hash (`/hash`), the apply leaves the
 *                  set whole with no version (`/skip`) and says so calmly (`/report`), records no ledger entry
 *                  (`/ledger`), and once cleared the set is re-planned and written (`/back on`); the due read gives `off`
 *                  over current, due and kept edits (`/due`). Mutations: the mark out of the dry run's body and hash →
 *                  `/hash`, `/skip`, `/report`, `/ledger`, `/back on`; `dueOf`'s off loop dropped → `/due`;
 *                  `ledgerAfter`'s filter dropped → `/ledger`.
 *   damage/under a layer …  a member that draws wrong AND has a layer added by hand: the dry run counts it edited by
 *                  hand, never "to update", its paint still listed; the apply skips it under every choice, named with
 *                  the layer and the damage, and leaves it exactly (#2413). Mutations: the dry run's damage read before
 *                  the structural edit → `damage/under a layer dry run`; the skip reason without the damage →
 *                  `damage/under a layer skip (keep|overwrite|accept)`.
 *   veil/…         every directional veil member's gradient stops store the colors and alphas their variables resolve
 *                  to: built fresh; damaged with black stops, read "to update" by the dry run and repaired by the apply,
 *                  verified, then current; and verify names a stop the host leaves black (#2391). Mutations: the stops
 *                  based on the placeholder → `veil/fresh`, `veil/repaired`, `veil/current`, `corpus/in place`; gradient
 *                  stops dropped from the draw check → `veil/dry run`, `veil/repaired`, `veil/verify`; verify's draw check dropped → `veil/verify`.
 *                  Stops at their color but 100% alpha read "to update" and fail verify; the alpha comparison dropped from
 *                  the draw check's gradient branch → `veil/alpha dry run`, `veil/alpha verify`.
 *   status/…       a checkbox or switch control built with an `error` STATE moves onto the `status` axis in place
 *                  (#2751, owner Q354): the error member to `status=error, state=rest`, every other to `status=default`,
 *                  every id and key kept, the node a placed error instance points at still drawing the danger edge.
 *                  Mutation: the two `move` entries dropped from `COMPONENT_RENAMES` → `status/<def> dry run`,
 *                  `status/<def> placed`.
 *   <group>/…      Checkbox group, Radio group and Segmented control, each built with its FieldLabel `nest-fixed` (as
 *                  before #2748), update in place to the `nest-exposed` label (owner Q348 A): every key and id kept,
 *                  each label an exposed instance, still the secondary, bold member at its group's size, then
 *                  current. FieldLabel's real set is in the file, so the coordinate is read off the host. Mutations:
 *                  the in-place branch's expose pass skipped → `<group>/exposed`; a group label's starting weight
 *                  moved to regular → `<group>/bold kept`.
 *   stepdown/…     Segmented control, Tab and Tag, built while their glyph sat on the 1:1 rung (20 / 24 / 32), update in
 *                  place to 16 / 18 / 20 (owner Q337 A, #2725, then #4017): every glyph rebound and resized, every
 *                  key and id kept, current after. The expected names and px are typed here from the decision.
 *                  Mutation: the executor's bind loop skipping width and height on an existing node →
 *                  `stepdown/<id> rebound`, `stepdown/<id> verdict`.
 *   label icons/…  the seven controls with a label and an icon, built at 16 / 20 / 24, take 16 / 18 / 20 in place (#4017,
 *                  owner Q-FG3 A), and the Accordion that nests one of them loses its title's 2px at medium and large. The variants
 *                  that come due are counted, a hand-sized icon and the text on a placed copy are kept. Mutation: a def's
 *                  medium back to `icon.size.sm` → `label icons/<id> written`.
 *   stretch/…      an axis the parent stretches (Accordion's indicator, FIXED on the host at medium and large where the
 *                  plan says AUTO): the verify and the dry run accept it alike, and both name a node nothing stretches
 *                  on that axis, or one whose stretch the host lost (#2696). Mutations in the section's own comment.
 *   overrides/…    a List built before its items carried their numbers (#2645): the dry run lists the override on
 *                  items 2 to 8 as a change and replaces nothing; Update writes each in place, every key and id kept,
 *                  and a number a designer typed is kept as a hand edit. Mutation: the in-place branch skipping the
 *                  override write → `overrides/written in place`.
 *   label/…        a Text field, Password field, Select and Textarea each built while their nested FieldLabel read at rest on
 *                  every member (#2738): the 12 disabled members read update, and Update swaps each one's label to
 *                  FieldLabel's disabled member in place, every key and label id kept. Mutation: the in-place nested
 *                  branch skipping the swap → `label/dimmed`.
 *   <row>/…, textarea/…  Checkbox.Row, Radio.Row, Switch.Row and Textarea built from their defs before #2708 (the state
 *                  props taken back out) read current under today's plans, and the apply writes nothing: the props are
 *                  code API and move no Figma member (owner Q351 A). Mutation: `figmaAnatomySet` projecting a
 *                  `disabled` prop as a Figma boolean on the label → `<row>/dry run`, `<row>/nothing written`.
 *   rows3153/…     Checkbox.Row and Radio.Row built as main built them before #3153 (owner Q852, Q853 A) take one
 *                  Update in place: each gains the text column (the label MOVED into it) and the hidden description
 *                  with its two properties, off by default; every key and id kept; a designer's gap on one member's
 *                  row reported as a hand edit, before and after, and that member skipped whole (#2956 point 2).
 *                  Mutations: the description boolean defaulting on → `rows3153/structure`, `rows3153/description`.
 *   rows3173/…     Checkbox.Row and Radio.Row built before #3173 (owner Q3173 A), the medium control-to-label
 *                  gap on `space/100`, take one Update in place: only the medium members read update, and each one's
 *                  `content` gap rebinds to `space/150` (12px) while small and large keep theirs; every key and id kept,
 *                  the text column still beside the cell. Mutation: the executor skipping an in-place rebind of a node's
 *                  existing `itemSpacing` binding → `rows3173/verdict`, `rows3173/gap`.
 *   sw5564/…       switch-control built before #5564 (a check and an X behind `state icon`) with Switch.Row nesting it,
 *                  updates in place: the property and the 40 glyph nodes go, every other id, the placed instances'
 *                  overrides and the row's nested switches stay. Mutation: the glyphs put back in the def →
 *                  `sw5564/dry run`, `sw5564/glyphs`, `sw5564/property`. An edit left on the removed property is none (#5648).
 *   switch5435/…   Switch.Row built before #5435 (owner decision A), its row centering one `content` box of [label,
 *                  controlCell], takes one Update: the space-between row of [textStack, controlCell], the text column
 *                  with the hidden description and its two properties; every member and every node but the removed
 *                  `content` frame keeps its key and id, the label and the control cell lifted out of it (#5466), and a
 *                  label edited by hand rebuilt instead. Switch.Row left `rows3153` and `rows3173` then. Mutations: the
 *                  row's justify back to start → `switch5435/structure`; `lifts` empty → `switch5435/kept`; its edit
 *                  rule at the new path → `switch5435/edited`. The rebuild warning (#5466, owner decision C) is silent
 *                  while every layer is lifted and names the edited label: `rebuiltIn` reading every layer as
 *                  rebuilt → `switch5435/rebuild silent`; finding nothing → `switch5435/rebuild warned`.
 *   rebuild/…      which layers warn: one replaced; never one only removed, one lifted or removed beside another of its
 *                  name, nor any on a member or set the update refuses.
 *   rebuild write/…  the warning against the write: each layer named before a real update is one whose id the write
 *                  changes, and no other, with the ids read off the shim by the test. A set whose updates are off, a
 *                  part that changes type, layers inside a moved one, an edited variant under each choice, and the cap.
 *   noop/…         a set already current: no version, no write.
 *   order/…        nested sets are updated first.
 *   views/…        the hand-edit pass's reads the Update check reuses (#3313) are all dropped on a style change, and on
 *                  any change to a component or set, since Figma reports neither a re-flow from a style nor an instance
 *                  resized by its main (#3348). Mutations: `STYLE_*` skipped → `views/style`; a component change kept →
 *                  `views/main …`; `keepView` ignoring its epoch → `views/epoch`.
 *   values/…       a variable's value edited in the Variables panel, which Figma reports as no document change, drops every
 *                  kept view at the next check's print of the file's variables (#3364). Mutations: a moved print kept →
 *                  `values/edited`; a refused print kept → `values/unreadable`; `keepView` not asking for a print →
 *                  `values/no print`.
 *
 * And `hash/refused` fails with the hash check dropped, `hand/still reported` with an updated member's record
 * taken whole from the host, `stop/out of date` with the in-progress marker ignored by the dry run.
 *
 * Run: `npx tsx apps/plugin/test-update-apply.ts`
 */
import './fast-yield';
import { applyIconMap, figmaAnatomySet, planBoundVars, planSetProperties, planPaintVars, planTextStyles, planEffectStyles, planComponentName, planStamp, type AnatomyPlan, componentDefs, type ComponentDef } from '@prism3/engine/components';
import { ENGINE_VERSION, coordKey, parseDesignMd, type BrandInput } from '@prism3/engine';
import { createHash } from 'node:crypto';
import { adoptions, applyComponentPlan, lifts, memberStamp, respaceSets, snugSets, STAMP_KEY } from './src/write-components';
import { SWAP_TARGET } from './src/build-deps';
import { NS } from './src/persist-figma';
import { dueOf, entryFor, printOf } from './src/as-built-ledger';
import { EXECUTOR_REACH, reaches } from './src/executor-reach';
import { EXECUTOR_REVISION } from './src/executor-revision';
import { materializeForBrand } from './src/brand-def';
import { BASELINE_KEY, FIELDS_V, UPDATING_KEY } from './src/member-baseline';
import { figmaInstances, fixHostMethods, makeShim, STYLE_FONT, type Node, type Page } from './component-shim';
import { setUpToDate, adoptMembers, causeSink, breakingClause, breakingLine, breakingOf, breaksConsumers, consumerLines, breakingSection, breakingSummary, captureBaselines, checkedSetOf, dryRunSet, hostPorts, previewLine, previewUpdate, previewVerdict, readSetView, readSingleView, type Breaking, type UpdateHost, type UpdateTarget } from './src/update-plan';
import { drawnFaults, faultLine, varsById } from './src/drawn';
import { BASELINE_V, baselineOf, resetStyleNames, snapshotMember, writeBaseline } from './src/member-baseline';
import { READBACK_FIELDS as FIELDS, uncelled } from '@prism3/engine/harness';
import { applyUpdate, applyVerdict as applyVerdictOf, fallbackLine, fontMissHead, heldLine, heldOf, ledgerAfter, otherMisses, unsavedSetsOf, previewHashOf, namesMember, DEPRECATED_MARK, RETAINED_KEY, nestedFirst, changedSets, type ApplyHost } from './src/update-apply';
import { headerFor } from './src/page-header';
import { nestTextLines, type NestTextCapture } from './src/nest-text-carry';
import { recordMade } from './src/made-properties';
import { readFileSync } from 'node:fs';
import { UPDATE_COPY } from '../studio/src/state/update-file';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const section = (s: string) => console.log(`\n${s}`);

const plansOf = (id: string): AnatomyPlan[] => {
  const d = componentDefs.find((x) => x.id === id);
  if (!d) throw new Error(`no def ${id}`);
  return figmaAnatomySet(d, { swapTarget: SWAP_TARGET });
};
// #2666 — and the glyph a nested instance's swap override names (#2645): a real file holds the whole icon set, so the
// component an override swaps to is there, as the nested one is. Breadcrumbs' overflow step is the first such override.
const planComps = (n: { swapTarget?: string; nestTarget?: string; nestOverrides?: readonly { type: string; value: string }[]; children?: unknown[] }): string[] => [
  ...(n.swapTarget ? [n.swapTarget] : []),
  ...(n.nestTarget ? [n.nestTarget] : []),
  ...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => o.value),
  ...((n.children ?? []) as (typeof n)[]).flatMap(planComps),
];
type PlanNode = AnatomyPlan['root'];
const planChild = (n: PlanNode, name: string): PlanNode => n.children!.find((c) => c.name === name)!;

type World = { host: ApplyHost; api: Record<string, any>; page: Page; set: () => Node; plans: AnatomyPlan[] };
/** A fresh file holding one set, built by the executor, with identities on. `extraVars` are variables the file
 *  holds beyond the plans', for a later plan to bind. */
const world = async (id: string, plans = plansOf(id), o: { extraVars?: string[]; extraStyles?: string[]; extraComps?: string[]; varPx?: Record<string, number>; componentProps?: Record<string, Record<string, { type: string; defaultValue: string | boolean }>>; keyPrefix?: string; styleIdPrefix?: string; unavailableFonts?: { family: string; style: string }[]; refuseVersion?: boolean; allowMisses?: string[]; fileSets?: { name: string; variants: string[] }[]; looseHost?: string; mark?: string | string[] } = {}): Promise<World> => {
  const marks = o.mark === undefined ? [] : [o.mark].flat();
  const page: Page = { children: [] };
  const api = makeShim({
    vars: [...new Set([...plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0', ...(o.extraVars ?? [])])],
    styles: [...new Set([...plans.flatMap((p) => planTextStyles(p.root)), ...(o.extraStyles ?? [])])],
    effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))],
    // A name in `fileSets` is in the file as a SET, its members under their own coordinates, so a nested instance
    // resolves by member (#2738); every other component the plans name is a plain one.
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...plans.flatMap((p) => planComps(p.root)), ...(o.extraComps ?? [])])].filter((c) => !marks.includes(c) && !(o.fileSets ?? []).some((x) => x.name === c)),
    fileNodes: (o.fileSets ?? []).map((x) => ({ ...x, type: 'COMPONENT_SET' as const })),
    page,
    liveRoot: true,
    identities: true,
    scaleConstrained: true,
    keyPrefix: o.keyPrefix,
    styleIdPrefix: o.styleIdPrefix,
    refuseVersion: o.refuseVersion,
    varPx: o.varPx,
    componentProps: o.componentProps,
    looseHost: o.looseHost,
    liveComponents: marks.length > 0,
  }) as any;
  // A provider logo the plans nest is a real 32×20 component: its slot locks to that proportion, which a name alone lacks.
  for (const name of marks) {
    const frame = api.createFrame();
    frame.resize(32, 20);
    const mark = api.createComponentFromNode(frame);
    mark.name = name;
    if (!page.children.includes(mark)) page.children.push(mark);
  }
  const built = await applyComponentPlan(plans, api);
  if (o.allowMisses) o.allowMisses.push(...built.misses);
  else if (built.misses.length) throw new Error(`premise: ${id} built with ${built.misses.length} miss(es): ${built.misses[0]}`);
  // As `main.ts` records after a build (#5895): the properties Prism3 made, so an update can remove the ones it drops.
  for (const n of page.children) if (n.type === 'COMPONENT_SET') recordMade(n, plans, []);
  if (o.unavailableFonts) (api as any)._unavailableAfter = o.unavailableFonts;
  // The update reads SETS as the file holds them (live nodes); the executor's own lookups stay the shim's.
  const host = {
    ...api,
    root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) },
  } as unknown as ApplyHost;
  return { host, api, page, set: () => page.children.find((n) => n.type === 'COMPONENT_SET') as Node, plans };
};
const membersOf = (set: Node): Node[] => set.children as Node[];
const childNamed = (n: Node, name: string): Node => (n.children as Node[]).find((c) => c.name === name)!;
/** Every node's id under a member, by path — read off the shim's nodes by the TEST. An instance's contents are
 *  its main's. A glyph's vectors are walked too (they are unnamed, so they read as `<glyph>/`): an update that did
 *  not change the glyph must keep them. */
const idsUnder = (n: Node, path = '.', out = new Map<string, string>()): Map<string, string> => {
  out.set(path, String(n.id));
  if (n.type !== 'INSTANCE') (n.children as Node[] ?? []).forEach((c, i) => idsUnder(c, path === '.' ? `${c.name}#${i}` : `${path}/${c.name}#${i}`, out));
  return out;
};
const identityOf = (set: Node) => ({
  set: [String(set.key), String(set.id)],
  members: new Map(membersOf(set).map((m) => [String(m.name), { key: String(m.key), id: String(m.id), kids: idsUnder(m) }] as const)),
});
/** Each plan with `content`'s gap moved to `space/999`, a name no built plan uses. */
const moveGap = (plans: AnatomyPlan[]): AnatomyPlan[] => plans.map((p) => {
  const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
  (planChild(q.root, 'content').bound as Record<string, string>).itemSpacing = 'space/999';
  return q;
});
const confirm = async (w: World, targets: UpdateTarget[], opts: Parameters<typeof applyUpdate>[4] = {}) => {
  const pre = await previewUpdate(w.host, targets);
  return { pre, res: await applyUpdate(w.host, w.api as any, targets, previewHashOf(pre), opts) };
};
const pdOfMember = (n: Node, k: string): string => (n.getSharedPluginData as (a: string, b: string) => string)(NS, k);
const varIdOf = async (w: World, name: string): Promise<string> =>
  (await w.api.variables.getLocalVariablesAsync()).find((v: { name: string }) => v.name.endsWith(`/${name}`)).id;

/** #3326 PR 1 review S2: every verdict this suite reads, kept for `causes/every verdict` at the end. */
const verdictsSeen: { r: Parameters<typeof applyVerdictOf>[0]; v: ReturnType<typeof applyVerdictOf> }[] = [];
const applyVerdict = (r: Parameters<typeof applyVerdictOf>[0]): ReturnType<typeof applyVerdictOf> => {
  const v = applyVerdictOf(r);
  verdictsSeen.push({ r, v });
  return v;
};

console.log('in-place update, applied (#2265 PR 2) — against the in-memory shim\n');
const TAG = 'tag';

/* ── keys + apply ────────────────────────────────────────────────────────────────────────────────────── */
section('keys — a plan change is written in place: every key and id stays');
{
  const w = await world(TAG, plansOf(TAG), { extraVars: ['space/999'] });
  const before = identityOf(w.set());
  ok(before.members.size === 45 && [...before.members.values()].every((m) => m.key.startsWith('K:') && m.id.startsWith('N:')), `premise: 45 members, each with a host key and id (${before.members.size})`);
  const next = moveGap(w.plans);
  // What the file holds the moment the version is saved: members bound to the new gap. The host's own list is read at
  // the call, so a write before the save would show here, never in the final state.
  const gapNow = await varIdOf(w, 'space/999');
  const boundNow = (): number => membersOf(w.set()).filter((m) => (childNamed(m, 'content').boundVariables as Record<string, { id: string }>).itemSpacing?.id === gapNow).length;
  const atSave: number[] = [];
  (w.host as any).saveVersionHistoryAsync = (t: string, d?: string) => { atSave.push(boundNow()); return w.api.saveVersionHistoryAsync(t, d); };
  const { pre, res } = await confirm(w, [{ def: TAG, plans: next }]);
  ok(JSON.stringify(atSave) === '[0]' && JSON.stringify(w.api._versionNotes) === JSON.stringify([`Engine ${ENGINE_VERSION}.`]),
    `version/before first write: one save, nothing written yet (${JSON.stringify(atSave)}), description ${JSON.stringify(w.api._versionNotes)}`);
  ok(pre.sets[0].counts.update === 45, `premise: the dry run reads all 45 out of date (${pre.sets[0].counts.update})`);
  const v = applyVerdict(res);
  ok(v.ok && v.headline === '✓ updated 45 in place', `apply/verdict: ${v.headline} (${JSON.stringify(v.lines).slice(0, 300)})`);
  const after = identityOf(w.set());
  ok(JSON.stringify(after.set) === JSON.stringify(before.set), `keys/set: the set keeps its key and id (${after.set} vs ${before.set})`);
  const moved = [...before.members].filter(([name, b]) => after.members.get(name)?.key !== b.key || after.members.get(name)?.id !== b.id).map(([n]) => n);
  ok(moved.length === 0 && after.members.size === 45, `keys/members: every member keeps its key and id (${moved.length} changed: ${moved.slice(0, 2).join('; ')})`);
  const kidsMoved = [...before.members].flatMap(([name, b]) => [...b.kids].filter(([path, id]) => after.members.get(name)?.kids.get(path) !== id).map(([path]) => `${name}/${path}`));
  ok(kidsMoved.length === 0, `keys/children: every child keeps its id (${kidsMoved.length} changed: ${kidsMoved.slice(0, 2).join('; ')})`);
  const gap = await varIdOf(w, 'space/999');
  const bound = membersOf(w.set()).filter((m) => (childNamed(m, 'content').boundVariables as Record<string, { id: string }>).itemSpacing?.id === gap).length;
  ok(bound === 45, `apply/written: every member's content gap is bound to space/999 (${bound})`);
  const post = (await previewUpdate(w.host, [{ def: TAG, plans: next }])).sets[0];
  ok(post.counts.current === 45 && post.handEdits.length === 0, `apply/current: the next dry run reads all 45 current, no hand edits (${JSON.stringify(post.counts)})`);
  ok(res.outcomes[0].identity.length === 0 && res.outcomes[0].content.length === 0, `apply/verified: the update's own verify found nothing (${JSON.stringify([res.outcomes[0].identity.slice(0, 2), res.outcomes[0].content.slice(0, 2)])})`);
  ok(JSON.stringify(w.api._versions) === JSON.stringify(['Saved before Prism3 updated tag']), `version/once: one named version saved (${JSON.stringify(w.api._versions)})`);
  ok((w.api._removed as Node[]).every((n) => n.type !== 'COMPONENT'), 'keys/none removed: no member was removed from the file');
  // #2300: an updated member's record names the node it was written on, as a build's does, or the next dry run could
  // not tell it from a copy.
  const ids = membersOf(w.set()).map((m) => [String(m.id), JSON.parse((m.getSharedPluginData as (a: string, b: string) => string)(NS, BASELINE_KEY) || '{}').id] as const);
  ok(ids.every(([id, rec]) => rec === id), `keys/record id: every updated member's record names its own node (${ids.filter(([id, rec]) => rec !== id).length} do not)`);
}

/* ── fixed ─────────────────────────────────────────────────────────────────────────────────────────── */
// #3209: ON FIGMA, THE HOST'S METHODS ARE FIXED, own data properties neither writable nor configurable, so a `Proxy`
// over `figma` whose `get` trap hands back anything but the property's own value throws on the first read. #3177 wrapped
// the host so, and every check and apply on real Figma failed on `getLocalTextStylesAsync` while every shim test passed.
// Here the host and the executor are copies of the world's with every method fixed (`fixHostMethods`), their roots too,
// as strict as the host can be. Mutation: `withRoot` (or `readRun`'s root) put back as a `Proxy` → `fixed/check`.
section("fixed — the check and the apply run on a host whose methods are fixed, as Figma's are (#3209)");
{
  const w = await world(TAG, plansOf(TAG), { extraVars: ['space/999'] });
  const host = fixHostMethods({ ...w.host, root: fixHostMethods({ ...w.host.root }) }) as unknown as ApplyHost;
  const api = fixHostMethods({ ...w.api });
  ok(Object.getOwnPropertyDescriptor(host, 'getLocalTextStylesAsync')?.configurable === false && Object.getOwnPropertyDescriptor(api, 'getLocalTextStylesAsync')?.writable === false,
    'premise: the host and the executor carry getLocalTextStylesAsync fixed, as Figma does');
  const next = moveGap(w.plans);
  const targets = [{ def: TAG, plans: next }];
  const attempt = async <T,>(f: () => Promise<T>): Promise<T | string> => { try { return await f(); } catch (e) { return `THREW: ${(e as Error).message}`; } };
  const pre = await attempt(() => previewUpdate(host, targets));
  ok(typeof pre !== 'string' && pre.sets[0]?.counts.update === 45, `fixed/check: the dry run reads all 45 out of date (${typeof pre === 'string' ? pre.slice(0, 300) : JSON.stringify(pre.sets[0]?.counts)})`);
  const res = typeof pre === 'string' ? pre : await attempt(() => applyUpdate(host, api as any, targets, previewHashOf(pre)));
  const v = typeof res === 'string' ? null : applyVerdict(res);
  ok(!!v && v.ok && v.headline === '✓ updated 45 in place', `fixed/apply: ${v ? v.headline : String(res).slice(0, 300)}`);
  const post = await attempt(() => previewUpdate(host, targets));
  ok(typeof post !== 'string' && post.sets[0]?.counts.current === 45, `fixed/current: the next dry run reads all 45 current (${typeof post === 'string' ? post.slice(0, 300) : JSON.stringify(post.sets[0]?.counts)})`);
}

/* ── hash ────────────────────────────────────────────────────────────────────────────────────────────── */
section('hash — a confirm over a file that moved since the check writes nothing');
{
  const w = await world(TAG, plansOf(TAG), { extraVars: ['space/999'] });
  const next = moveGap(w.plans);
  const pre = await previewUpdate(w.host, [{ def: TAG, plans: next }]);
  childNamed(membersOf(w.set())[2], 'content').opacity = 0.5;
  const stamps = membersOf(w.set()).map((m) => (m.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY)).join();
  const res = await applyUpdate(w.host, w.api as any, [{ def: TAG, plans: next }], previewHashOf(pre));
  ok(!!res.refusedAll && /changed since the check/.test(res.refusedAll), `hash/refused: ${res.refusedAll}`);
  // #3326: a refusal of the whole run is the run's own cause, the refusal its reason.
  ok(JSON.stringify(applyVerdict(res).causes) === JSON.stringify([{ kind: 'bad', subject: null, what: 'update refused', reasons: [res.refusedAll] }]),
    `causes/refused all: the run's cause, with the refusal as its reason (${JSON.stringify(applyVerdict(res).causes)})`);
  ok(membersOf(w.set()).map((m) => (m.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY)).join() === stamps && w.api._versions.length === 0, 'hash/nothing written: no stamp moved, no version saved');
}

/* ── pages ───────────────────────────────────────────────────────────────────────────────────────────── */
// #2568, owner decisions Q260 A and Q265 B: the update lists the component pages out of alphabetical order and the
// apply puts them in place with the usual confirm, moving no designer page. Components and Subcomponents are each
// ordered within themselves. The page list is the host's; the expected orders are literals sorted by hand. Mutations: the dry run's page read dropped → `pages/dry run`; the apply's reorder dropped
// → `pages/apply`, `pages/converges`; a designer page moved → `pages/designer`.
section('pages — component pages out of alphabetical order: listed by the dry run, put in order by the apply');
{
  const w = await world(TAG);
  type P = { name: string; isPageDivider?: boolean; appendChild(): void };
  const pg = (name: string, isPageDivider = false): P => ({ name, isPageDivider, appendChild() {} });
  const pages: P[] = [pg('Cover'), pg('---', true), pg('Components'), pg('↳ Tabs'), pg('↳ Divider'), pg('Notes'), pg('↳ Badge'), pg('↳ Tag'),
    pg('---', true), pg('Subcomponents'), pg('↳ Spinner'), pg('↳ Field Label')];
  const handed: string[] = [];
  const host = { ...w.host, root: { ...w.host.root, get children() { return pages; }, insertChild(i: number, p: P) { handed.push(p.name); pages.splice(pages.indexOf(p), 1); pages.splice(i, 0, p); } } } as unknown as ApplyHost;
  const names = () => pages.map((p) => p.name);
  const targets = [{ def: TAG, plans: w.plans }];
  const pre = await previewUpdate(host, targets);
  const v = previewVerdict(pre);
  // Tabs, Divider, Badge, Tag: the longest run in order is two long (Tabs, Tag, the first found), so two pages move;
  // Spinner, Field Label: Spinner kept (the first found), so Field Label moves.
  ok(JSON.stringify(pre.pages) === JSON.stringify(['↳ Badge', '↳ Divider', '↳ Field Label']) && v.lines.includes('Component pages: 3 to reorder (Badge, Divider, Field Label).') && v.headline === 'Would reorder 3 pages',
    `pages/dry run: Badge, Divider and Field Label listed, the set itself up to date (${JSON.stringify(pre.pages)}; ${v.headline}; ${v.lines.join(' | ')})`);
  const res = await applyUpdate(host, w.api as any, targets, previewHashOf(pre));
  ok(JSON.stringify(names()) === JSON.stringify(['Cover', '---', 'Components', '↳ Badge', '↳ Divider', '↳ Tabs', 'Notes', '↳ Tag', '---', 'Subcomponents', '↳ Field Label', '↳ Spinner'])
    && JSON.stringify(res.reordered) === JSON.stringify(['↳ Badge', '↳ Divider', '↳ Field Label']) && applyVerdict(res).headline === '✓ reordered 3 pages',
    `pages/apply: Badge, Divider, Tabs, Tag in order; Field Label, Spinner in order, each within its own section (${JSON.stringify(names())}; ${applyVerdict(res).headline})`);
  ok(JSON.stringify(handed) === JSON.stringify(['↳ Badge', '↳ Divider', '↳ Field Label']) && names().indexOf('↳ Tag') - names().indexOf('Notes') === 1,
    `pages/designer: only the listed pages moved, Notes never, and it still precedes Tag (moved ${JSON.stringify(handed)})`);
  ok(JSON.stringify(w.api._versions) === JSON.stringify(['Saved before Prism3 updated the page order']), `pages/version: one named version before the move (${JSON.stringify(w.api._versions)})`);
  const again = await previewUpdate(host, targets);
  ok(!again.pages && previewVerdict(again).headline === '✓ All sets up to date', `pages/converges: the next dry run lists no page (${previewVerdict(again).headline})`);
  // A page moved by hand after the check is a different file: the confirm writes nothing.
  pages.splice(pages.indexOf(pages.find((p) => p.name === '↳ Tag')!), 1); pages.splice(3, 0, pg('↳ Tag'));
  const pre2 = await previewUpdate(host, targets);
  const tabs = pages.find((p) => p.name === '↳ Tabs')!; pages.splice(pages.indexOf(tabs), 1); pages.splice(3, 0, tabs);
  const res2 = await applyUpdate(host, w.api as any, targets, previewHashOf(pre2));
  ok(!!res2.refusedAll && !res2.reordered, `pages/hash: a page moved since the check refuses the confirm (${res2.refusedAll})`);
}

/* ── page moves ───────────────────────────────────────────────────────────────────────────────────────── */
// #2989, owner decision Q656 A: a Prism3 set still on the page an earlier taxonomy gave it (Breadcrumb Item) is listed
// by the dry run and moved by the apply onto the page the taxonomy names now, after the named version, and the page it
// leaves is reported, never deleted. Mutations: the dry run's read dropped → `moves/dry run`; the apply's move dropped →
// `moves/apply`; the moves left out of the hash → `moves/hash`.
section('page moves — a set on its former page moves to the page the taxonomy names now; no page is deleted');
{
  const w = await world(TAG);
  type K = { id: string; name: string; type: string; x: number; y: number; width: number; height: number; children?: K[]; getSharedPluginData(ns: string, k: string): string };
  type P = { name: string; isPageDivider?: boolean; children: K[]; appendChild(c: K): void; remove(): void };
  const pages: P[] = [];
  // `remove()` drops the page as Figma's `PageNode.remove` does and records the call, so `moves/apply` can fail on a deletion.
  const removed: string[] = [];
  const pg = (name: string, isPageDivider = false): P => {
    const p: P = { name, isPageDivider, children: [], appendChild(c: K) { for (const q of pages) { const i = q.children.indexOf(c); if (i >= 0) q.children.splice(i, 1); } p.children.push(c); },
      remove() { removed.push(p.name); const i = pages.indexOf(p); if (i >= 0) pages.splice(i, 1); } };
    return p;
  };
  pages.push(pg('Cover'), pg('---', true), pg('Components'), pg('↳ Breadcrumbs'), pg('---', true), pg('Subcomponents'), pg('↳ Breadcrumb Item'));
  const member: K = { id: 'bm', name: 'state=rest', type: 'COMPONENT', x: 0, y: 0, width: 10, height: 10, getSharedPluginData: (ns, k) => (ns === NS && k === STAMP_KEY ? '9.9.9|0123456789abcdef|1' : '') };
  const step: K = { id: 'bs', name: 'breadcrumb-item', type: 'COMPONENT_SET', x: 0, y: 0, width: 100, height: 40, children: [member], getSharedPluginData: () => '' };
  pages[6].children.push(step);
  const host = { ...w.host, createPage() { const p = pg(''); pages.push(p); return p; }, async loadAllPagesAsync() {},
    root: { ...w.host.root, get children() { return pages; }, insertChild(i: number, p: P) { const at = pages.indexOf(p); if (at >= 0) pages.splice(at, 1); pages.splice(i, 0, p); }, appendChild(p: P) { pages.push(p); } } } as unknown as ApplyHost;
  const targets = [{ def: TAG, plans: w.plans }];
  const pre = await previewUpdate(host, targets);
  const v = previewVerdict(pre);
  ok(JSON.stringify(pre.pageMoves) === JSON.stringify([{ set: 'breadcrumb-item', from: '↳ Breadcrumb Item', to: '↳ Breadcrumbs' }])
    && v.lines.includes('To move to its page: breadcrumb-item (Breadcrumb Item to Breadcrumbs).') && v.headline === 'Would move 1 set to its page',
    `moves/dry run: the step listed, the targeted set itself up to date (${JSON.stringify(pre.pageMoves)}; ${v.headline}; ${v.lines.join(' | ')})`);
  // A set moved by hand after the check is a different file: the confirm writes nothing.
  pages[6].children.splice(0, 1); pages[3].children.push(step);
  const refused = await applyUpdate(host, w.api as any, targets, previewHashOf(pre));
  ok(!!refused.refusedAll && !refused.relocated, `moves/hash: a set moved since the check refuses the confirm (${refused.refusedAll})`);
  pages[3].children.splice(0, 1); pages[6].children.push(step);
  const res = await applyUpdate(host, w.api as any, targets, previewHashOf(await previewUpdate(host, targets)));
  const av = applyVerdict(res);
  ok(pages[3].children.includes(step) && step.children![0] === member && removed.length === 0 && pages.length === 7 && pages[6].name === '↳ Breadcrumb Item',
    `moves/apply: the same set node now sits on Breadcrumbs, and every page is still there (${pages.map((p) => `${p.name}:${p.children.length}`).join(', ')})${removed.length ? ` — REMOVED: ${removed.join(', ')}` : ''}`);
  ok(av.headline === '✓ 1 set moved to its page' && av.lines.includes('Moved to its page: breadcrumb-item (Breadcrumb Item to Breadcrumbs).')
    && av.lines.includes('Breadcrumb Item is now empty, safe to delete.'), `moves/verdict: the move and the emptied page named (${av.headline}; ${av.lines.join(' | ')})`);
  ok(w.api._versions.length === 1 && w.api._versions[0] === 'Saved before Prism3 updated breadcrumb-item', `moves/version: one named version before the move (${JSON.stringify(w.api._versions)})`);
  const again = await previewUpdate(host, targets);
  ok(!again.pageMoves && previewVerdict(again).headline === '✓ All sets up to date', `moves/converges: the next dry run lists no move (${previewVerdict(again).headline})`);
}

/* ── table moves ──────────────────────────────────────────────────────────────────────────────────────── */
// #3171, owner decision Q3171.7 A: the Container table an earlier build drew on Primitive tokens is listed by the dry run,
// on the set moves' line, and moved by the apply onto Grids & layouts, once: the same node, every other table where it
// was, no page lost, and a second Update finds nothing to move. Mutations: the dry run's read dropped → `tables/dry run`;
// the apply's move dropped → `tables/apply`.
section('table moves — the Container table on Primitive tokens moves to Grids & layouts, once');
{
  const w = await world(TAG);
  type P = { id: string; name: string; children: F[]; appendChild(c: F): void };
  type F = { id: string; name: string; type: string; x: number; y: number; width: number; height: number; parent: P | null; data: Record<string, string>; getPluginData(k: string): string; setPluginData(k: string, v: string): void };
  const pages: P[] = [];
  const pg = (id: string, name: string): P => {
    const p: P = { id, name, children: [], appendChild(c: F) { for (const q of pages) { const i = q.children.indexOf(c); if (i >= 0) q.children.splice(i, 1); } p.children.push(c); c.parent = p; } };
    return p;
  };
  // A table as the style guide draws one: its key, a mark naming the page it was drawn on and its own id, and the rows it
  // was last written with (each row's variable name, under the group path its key ends in).
  const table = (id: string, name: string, key: string, on: P, rows: string[]): F => {
    const path = key.split('|').slice(2).join('|');
    const snapshot = Object.fromEntries(rows.map((r, i) => [`VariableID:${id}:${i}`, { name: `${path}/${r}`, values: {} }]));
    const f: F = { id, name, type: 'FRAME', x: 0, y: 0, width: 400, height: 200, parent: null,
      data: { 'prism3-style-guide': key, 'prism3-style-guide-mark': `${on.id}|${id}`, 'prism3-style-guide-rows': JSON.stringify(snapshot) },
      getPluginData(k) { return f.data[k] ?? ''; }, setPluginData(k, v) { f.data[k] = v; } };
    on.appendChild(f);
    return f;
  };
  pages.push(pg('0:1', 'Cover'), pg('0:2', '↳ Primitive tokens'), pg('0:3', '↳ Semantic tokens'), pg('0:4', '↳ Grids & layouts'));
  const KEY = 'dimension|VariableCollectionId:layout|brand/container';
  const cont = table('9:1', 'Style guide — Container', KEY, pages[1], ['max', 'narrow', 'min']);
  const dim = table('9:2', 'Style guide — Dimension', 'dimension|VariableCollectionId:core|brand/core/dimension', pages[1], ['4', '8']);
  const space = table('9:3', 'Style guide — Space', 'dimension|VariableCollectionId:space|brand/space', pages[2], ['100', '200']);
  // Each page's style-guide tables, by id: the Update draws the Cover page's own frames, which are no table.
  const census = (): string => pages.map((p) => `${p.name}:${p.children.filter((c) => !!c.data?.['prism3-style-guide']).map((c) => c.id).join('+')}`).join(', ');
  const host = { ...w.host, async loadAllPagesAsync() {}, root: { ...w.host.root, get children() { return pages; } } } as unknown as ApplyHost;
  const targets = [{ def: TAG, plans: w.plans }];
  const pre = await previewUpdate(host, targets);
  const v = previewVerdict(pre);
  ok(JSON.stringify(pre.tableMoves) === JSON.stringify([{ table: 'Style guide — Container', key: KEY, from: '↳ Primitive tokens', to: '↳ Grids & layouts' }])
    && v.lines.includes('To move to its page: Style guide — Container (Primitive tokens to Grids & layouts).') && cont.parent === pages[1],
    `tables/dry run: the Container table listed on the moves' line, nothing moved yet (${JSON.stringify(pre.tableMoves)}; ${v.lines.join(' | ')})`);
  const res = await applyUpdate(host, w.api as any, targets, previewHashOf(pre));
  const av = applyVerdict(res);
  ok(cont.parent === pages[3] && pages[3].children.length === 1 && cont.id === '9:1' && census() === 'Cover:, ↳ Primitive tokens:9:2, ↳ Semantic tokens:9:3, ↳ Grids & layouts:9:1'
    && dim.parent === pages[1] && space.parent === pages[2],
    `tables/apply: the same Container node now sits on Grids & layouts, every other table where it was, every page still there (${census()})`);
  ok(av.headline === '✓ 1 table moved to its page' && av.lines.includes('Moved to its page: Style guide — Container (Primitive tokens to Grids & layouts).') && w.api._versions.length === 1,
    `tables/verdict: the move named, after one named version (${av.headline}; ${av.lines.join(' | ')}; ${JSON.stringify(w.api._versions)})`);
  const again = await previewUpdate(host, targets);
  const res2 = await applyUpdate(host, w.api as any, targets, previewHashOf(again));
  ok(!again.tableMoves && !res2.relocatedTables && pages[3].children.length === 1 && w.api._versions.length === 1 && census() === 'Cover:, ↳ Primitive tokens:9:2, ↳ Semantic tokens:9:3, ↳ Grids & layouts:9:1',
    `tables/once: a second Update lists and moves nothing (${previewVerdict(again).headline}; ${census()})`);
}

/* ── a table that cannot be placed ───────────────────────────────────────────────────────────────────── */
// #5144: `relocateTables` returns the tables `placeAt` (#5136) could not place; Update file named none of them, so the
// run said nothing for a table it left where it was. Here the Grids & layouts page holds a layer whose height reads NaN,
// so the Container table's new position is not finite: the run goes on, the table stays unmoved, and the verdict names it
// in the style-guide run's own words, as a run to check. Mutation, failing the arm it names: the apply's carry of
// `unplaced` dropped (the silent drop restored) → `unplaced/apply` and `unplaced/verdict`.
section('unplaced table — Update file names a table it could not place');
{
  const w = await world(TAG);
  type P = { id: string; name: string; children: F[]; appendChild(c: F): void };
  type F = { id: string; name: string; type: string; x: number; y: number; width: number; height: number; parent: P | null; data: Record<string, string>; getPluginData(k: string): string; setPluginData(k: string, v: string): void };
  const pages: P[] = [];
  const pg = (id: string, name: string): P => {
    const p: P = { id, name, children: [], appendChild(c: F) { for (const q of pages) { const i = q.children.indexOf(c); if (i >= 0) q.children.splice(i, 1); } p.children.push(c); c.parent = p; } };
    return p;
  };
  pages.push(pg('0:1', 'Cover'), pg('0:2', '↳ Primitive tokens'), pg('0:4', '↳ Grids & layouts'));
  const KEY = 'dimension|VariableCollectionId:layout|brand/container';
  const rows = ['max', 'narrow', 'min'];
  const snapshot = Object.fromEntries(rows.map((r, i) => [`VariableID:9:1:${i}`, { name: `brand/container/${r}`, values: {} }]));
  const f: F = { id: '9:1', name: 'Style guide — Container', type: 'FRAME', x: 0, y: 0, width: 400, height: 200, parent: null,
    data: { 'prism3-style-guide': KEY, 'prism3-style-guide-mark': `${pages[1].id}|9:1`, 'prism3-style-guide-rows': JSON.stringify(snapshot) },
    getPluginData(k) { return f.data[k] ?? ''; }, setPluginData(k, v) { f.data[k] = v; } };
  pages[1].appendChild(f);
  const bad: F = { id: '9:9', name: 'Broken layer', type: 'FRAME', x: 0, y: 0, width: 10, height: NaN, parent: null, data: {}, getPluginData: () => '', setPluginData() {} };
  pages[2].appendChild(bad);
  const host = { ...w.host, async loadAllPagesAsync() {}, root: { ...w.host.root, get children() { return pages; } } } as unknown as ApplyHost;
  const targets = [{ def: TAG, plans: w.plans }];
  const pre = await previewUpdate(host, targets);
  const res = await applyUpdate(host, w.api as any, targets, previewHashOf(pre));
  const av = applyVerdict(res);
  ok(JSON.stringify(res.unplacedTables) === JSON.stringify(['Style guide — Container']) && f.x === 0 && f.y === 0,
    `unplaced/apply: the table is named on the result and keeps its place (${JSON.stringify(res.unplacedTables)}; ${f.x},${f.y})`);
  ok(av.lines.includes('Could not place Style guide — Container, so it stays where it was.') && !av.ok && av.headline.startsWith('⚠') && av.headline.includes('1 table not placed')
    && av.causes.some((c) => c.kind === 'warn' && c.reasons.includes('Could not place Style guide — Container, so it stays where it was.')),
    `unplaced/verdict: the miss named in the style-guide run's words, the run not clean (${av.headline}; ${av.lines.join(' | ')})`);
}

/* ── block headers ────────────────────────────────────────────────────────────────────────────────────── */
// #3172, owner decisions Q3172.1–3, all A: the provider logos get a Size=Medium header of their own on Icons & assets,
// 80px over their block. On a file built when they had their own page, Update moves that page's header with them (the
// same node), titles it "Provider logos" while it still reads the old name or the placeholder, keeps any other text a
// designer typed, and reports the page it leaves as safe to delete, never deleting it. A second Update does nothing, and
// the header is the one a fresh build draws. Every expected value is a literal here: "Provider logos", the 80px gap, the
// shim's 120px header height and 1000px variant width, the summary copied from `provider-logo.ts`.
// Mutations, each failing the arm it names: the apply's `placeBlockHeaders` call dropped → `blocks/apply`; the dry run's
// read dropped → `blocks/dry run`, `blocks/apply`; the earlier-name rewrite (`also`) dropped → `blocks/title`; every
// Title rewritten → `blocks/designer`; the tag check in `blockHeadersDue` dropped → `blocks/idempotent`; the block's own
// header untagged → `blocks/idempotent`, `blocks/fresh lead`; `headerFor`'s block arm dropped → `blocks/fresh`; the
// blocks left in the lead header's measure → `blocks/fresh lead`; the lead's present-check counting a tagged header →
// `blocks/fresh`, `blocks/fresh lead`; the emptied former page not reported → `blocks/page kept`, `/verdict`, `/rerun`.
// The moved header left untagged → `blocks/apply`, `/idempotent`, `/rerun`, `/designer`.
section('block headers — the provider logos\' own header, moved with them from their old page, or drawn');
{
  const SUMMARY = 'A provider\'s own mark, in its own colors: sign-in, payment and social. Never retinted.';
  type K = { id: string; name: string; type: string; x: number; y: number; width: number; height: number; visible?: boolean; children?: K[]; characters?: string; fontName?: unknown;
    data?: Record<string, string>; getSharedPluginData(ns: string, k: string): string; setSharedPluginData?(ns: string, k: string, v: string): void; [k: string]: unknown };
  type P = { name: string; isPageDivider?: boolean; children: K[]; appendChild(c: K): void; remove(): void };
  const findIn = (n: K, f: (x: K) => boolean): K | null => { for (const c of n.children ?? []) { if (f(c)) return c; const d = findIn(c, f); if (d) return d; } return null; };
  const text = (name: string, characters: string): K => ({ id: `t:${name}`, type: 'TEXT', name, characters, fontName: { family: 'Inter', style: 'Regular' }, x: 0, y: 0, width: 0, height: 0, getSharedPluginData: () => '' });
  // The `_Section-header` set, one Size=Medium variant authored 1000 wide, its text the placeholder.
  const hset: K = { id: 'hset', type: 'COMPONENT_SET', name: '_Section-header', x: 0, y: 0, width: 1000, height: 120, children: [], getSharedPluginData: () => '' };
  const variant: K = { id: 'hv', type: 'COMPONENT', name: 'Size=Medium', x: 0, y: 0, width: 1000, height: 120, parent: hset,
    children: [{ ...text('Text', ''), type: 'FRAME', children: [text('Title', 'Section header'), text('Description', 'Descriptive Text')] }], getSharedPluginData: () => '' };
  variant.findOne = (f: (x: K) => boolean) => findIn(variant, f);
  hset.children!.push(variant);
  let made = 0;
  // An instance of it: 120 tall, its text and plugin data its own.
  const header = (id: string, title: string, description: string, x: number, y: number, width = 1000): K => {
    const h: K = { id, type: 'INSTANCE', name: '_Section-header', x, y, width, height: 120, data: {},
      children: [{ ...text('Text', ''), type: 'FRAME', children: [text('Title', title), text('Description', description)] }],
      componentProperties: {}, getSharedPluginData(ns, k) { return ns === NS ? h.data![k] ?? '' : ''; }, setSharedPluginData(ns, k, v) { if (ns === NS) h.data![k] = v; } };
    h.findOne = (f: (x: K) => boolean) => findIn(h, f);
    h.getMainComponentAsync = async () => variant;
    h.resize = (w: number) => { h.width = w; };
    h.setProperties = () => {};
    return h;
  };
  variant.createInstance = () => header(`new${++made}`, 'Section header', 'Descriptive Text', 0, 0);
  const comp = (id: string, name: string, x: number, y: number, width: number): K =>
    ({ id, name, type: 'COMPONENT', x, y, width, height: 24, getSharedPluginData: (ns, k) => (ns === NS && k === STAMP_KEY ? '9.9.9|0123456789abcdef|1' : '') });
  const titleOf = (h: K) => findIn(h, (n) => n.name === 'Title')!.characters;
  const descOf = (h: K) => findIn(h, (n) => n.name === 'Description')!.characters;
  const headersOn = (p: P) => p.children.filter((n) => n.type === 'INSTANCE' && n.name === '_Section-header');
  const tagged = (p: P) => headersOn(p).filter((h) => h.data?.headerFor === 'provider-logo');
  // A file of Icons & assets (the icons and their header) and, before #3148, Brand marks: the marks and their header.
  const file = async (o: { moved?: boolean; title?: string; description?: string } = {}) => {
    const w = await world(TAG);
    const pages: P[] = [];
    const removed: string[] = [];
    const pg = (name: string, isPageDivider = false): P => {
      const p: P = { name, isPageDivider, children: [], appendChild(c: K) { for (const q of pages) { const i = q.children.indexOf(c); if (i >= 0) q.children.splice(i, 1); } p.children.push(c); },
        remove() { removed.push(p.name); const i = pages.indexOf(p); if (i >= 0) pages.splice(i, 1); } };
      return p;
    };
    pages.push(pg('Cover'), pg('---', true), pg('Foundations'), pg('↳ Icons & assets'), pg('↳ Brand marks'));
    const [icons, marks] = [pages[3], pages[4]];
    icons.children.push(header('h-icon', 'Icon', 'An icon.', 0, 0), comp('i1', 'icon/check', 0, 200, 24), comp('i2', 'icon/close', 48, 200, 24));
    // Pre-#3172 Update had moved the marks, left the header (the owner's file), or nothing had moved yet.
    const logos = o.moved
      ? [comp('b1', 'provider-logo/payment/visa', 1160, 200, 54), comp('b2', 'provider-logo/logo/apple-pay', 1238, 200, 54)]
      : [comp('b1', 'brand-mark/payment/visa', 0, 200, 54), comp('b2', 'brand-mark/logo/apple-pay', 78, 200, 54)];
    (o.moved ? icons : marks).children.push(...logos);
    const old = header('h-bm', o.title ?? 'Brand marks', o.description ?? 'Descriptive Text', 0, 0);
    marks.children.push(old);
    const host = { ...w.host, createPage() { const p = pg(''); pages.push(p); return p; }, async loadAllPagesAsync() {},
      root: { ...w.host.root, get children() { return pages; }, insertChild(i: number, p: P) { const at = pages.indexOf(p); if (at >= 0) pages.splice(at, 1); pages.splice(i, 0, p); }, appendChild(p: P) { pages.push(p); },
        findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? [...w.host.root.findAllWithCriteria(c), hset] : w.host.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
    return { w, host, pages, removed, icons, marks, logos, old };
  };
  const targets = (w: Awaited<ReturnType<typeof world>>) => [{ def: TAG, plans: w.plans }];
  const update = async (f: Awaited<ReturnType<typeof file>>) => {
    const pre = await previewUpdate(f.host, targets(f.w));
    return { pre, res: await applyUpdate(f.host, f.w.api as any, targets(f.w), previewHashOf(pre)) };
  };

  // The update-in-place arm the issue asks for: the old layout with its header, then Update.
  const f = await file();
  const { pre, res } = await update(f);
  const v = previewVerdict(pre);
  ok(JSON.stringify(pre.blockHeaders) === JSON.stringify([{ def: 'provider-logo', title: 'Provider logos', page: '↳ Icons & assets', from: '↳ Brand marks' }])
    && v.lines.includes('Provider logos header: to move from Brand marks to Icons & assets.'),
    `blocks/dry run: the header on Brand marks is listed to move with the marks (${JSON.stringify(pre.blockHeaders)}; ${v.lines.join(' | ')})`);
  const av = applyVerdict(res);
  const box = { left: Math.min(...f.logos.map((m) => m.x)), top: Math.min(...f.logos.map((m) => m.y)) };
  ok(tagged(f.icons).length === 1 && tagged(f.icons)[0] === f.old && f.old.id === 'h-bm' && headersOn(f.icons).length === 2 && headersOn(f.marks).length === 0,
    `blocks/apply: exactly one provider-logos header on Icons & assets, the same node as Brand marks' (id kept), beside the icons' own, and none left on Brand marks (${f.icons.children.map((n) => n.id).join(', ')} | ${f.marks.children.map((n) => n.id).join(', ')})`);
  ok(f.old.x === box.left && f.old.y === box.top - 80 - 120 && f.old.y === 0,
    `blocks/apply place: on the block's left edge, its bottom 80px above the block, level with the icons' header (${f.old.x},${f.old.y} over ${box.left},${box.top})`);
  ok(titleOf(f.old) === 'Provider logos' && descOf(f.old) === SUMMARY, `blocks/title: "Brand marks" and the placeholder rewritten (${titleOf(f.old)} / ${descOf(f.old)})`);
  ok(f.pages.includes(f.marks) && f.removed.length === 0 && f.marks.children.length === 0 && JSON.stringify(res.emptied) === JSON.stringify(['↳ Brand marks']),
    `blocks/page kept: Brand marks is empty, still there, and reported (${JSON.stringify(res.emptied)})${f.removed.length ? ` — REMOVED: ${f.removed.join(', ')}` : ''}`);
  ok(av.lines.includes('Provider logos header: moved from Brand marks to Icons & assets.') && av.lines.includes('Brand marks is now empty, safe to delete.'),
    `blocks/verdict: the move and the emptied page named (${av.lines.join(' | ')})`);
  // The idempotence arm: a second Update finds nothing to do, and writes nothing.
  const versions = f.w.api._versions.length;
  const at = f.icons.children.map((n) => `${n.id}@${n.x},${n.y}`).join();
  const again = await update(f);
  ok(!again.pre.blockHeaders && !again.pre.pageMoves && previewVerdict(again.pre).headline === '✓ All sets up to date' && f.w.api._versions.length === versions
    && f.icons.children.map((n) => `${n.id}@${n.x},${n.y}`).join() === at && headersOn(f.icons).length === 2,
    `blocks/idempotent: a second Update lists nothing, saves no version and moves nothing (${previewVerdict(again.pre).headline}; ${JSON.stringify(again.pre.blockHeaders)})`);

  // The owner's file: an Update before #3172 had moved the marks and left the header. Running Update again fixes it.
  const g = await file({ moved: true });
  const gr = await update(g);
  ok(tagged(g.icons).length === 1 && tagged(g.icons)[0] === g.old && g.marks.children.length === 0 && JSON.stringify(gr.res.emptied) === JSON.stringify(['↳ Brand marks'])
    && applyVerdict(gr.res).headline === '✓ 1 section header placed',
    `blocks/rerun: on a file whose marks moved without their header, Update moves it now (${applyVerdict(gr.res).headline}; ${JSON.stringify(gr.res.emptied)})`);

  // The designer-edited arm: a Title and Description they typed are kept; the header still moves.
  const d = await file({ title: 'Our partners', description: 'Wallets and sign-in, as each provider draws them.' });
  await update(d);
  ok(tagged(d.icons)[0] === d.old && titleOf(d.old) === 'Our partners' && descOf(d.old) === 'Wallets and sign-in, as each provider draws them.',
    `blocks/designer: a Title and Description a designer typed are kept (${titleOf(d.old)} / ${descOf(d.old)})`);
  const s = await file({ title: 'Brand mark' });
  await update(s);
  ok(titleOf(s.old) === 'Provider logos', `blocks/title singular: "Brand mark" is the old name too, rewritten (${titleOf(s.old)})`);

  {
    const e = await file();
    e.marks.children.push({ ...comp('dz', 'Designer note', 0, 600, 100), type: 'FRAME' } as K);
    const er = await update(e);
    const nh = tagged(e.icons)[0];
    ok(e.marks.children.includes(e.old) && headersOn(e.marks).length === 1 && !e.old.data?.headerFor && !!nh && nh !== e.old
      && titleOf(nh) === 'Provider logos' && descOf(nh) === SUMMARY && !(er.res.emptied ?? []).includes('↳ Brand marks'),
      `blocks/designer page: a Brand marks page with designer content keeps its header; the logos get a new one (${e.marks.children.map((c) => c.id).join(', ')} | ${JSON.stringify(er.res.emptied)})`);
    const yy = await file(); yy.old.y = 500; yy.old.x = 333; await update(yy);
    ok(yy.old.y === 0 && yy.old.x === Math.min(...yy.logos.map((m) => m.x)), `blocks/apply place moved: the header moves from 333,500 to over the block (${yy.old.x},${yy.old.y})`);
  }

  // The fresh-build arm: the build labels Icons & assets with each def's header, logos built first. The page gets the
  // icons' header and the logos' own, and the logos' matches the one Update moved, relative to the block.
  const n = await file({ moved: true });
  n.icons.children.splice(n.icons.children.findIndex((c) => c.id === 'h-icon'), 1);
  for (const def of ['provider-logo', 'icon']) await headerFor(def, n.icons.name, componentDefs)!.label(n.host as never, n.icons as never);
  const lead = headersOn(n.icons).find((h) => !h.data?.headerFor);
  const mine = tagged(n.icons)[0];
  ok(headersOn(n.icons).length === 2 && !!mine && titleOf(mine) === 'Provider logos' && descOf(mine) === SUMMARY
    && mine.x - 1160 === f.old.x - box.left && mine.y - 200 === f.old.y - box.top && mine.width === f.old.width,
    `blocks/fresh: a fresh build draws the same header Update leaves, the same text, gap, edge and width (${mine ? `${titleOf(mine)} ${mine.x},${mine.y} ${mine.width}` : 'none'})`);
  ok(!!lead && titleOf(lead) === 'Icon' && lead.x === 0 && lead.width === 1000 && lead.y === 0,
    `blocks/fresh lead: the page's own header is placed beside it, over the icons alone (${lead ? `${titleOf(lead)} ${lead.x},${lead.y} ${lead.width}` : 'none'})`);
}

/* ── hand ────────────────────────────────────────────────────────────────────────────────────────────── */
section('hand — a hand edit is kept, and still reported after the update');
{
  const w = await world(TAG, plansOf(TAG), { extraVars: ['space/999'] });
  const m = membersOf(w.set())[3];
  const zero = await varIdOf(w, 'space/0');
  (childNamed(m, 'content').setBoundVariable as (f: string, v: { id: string }) => void)('itemSpacing', { id: zero });
  const next = moveGap(w.plans);
  const { res } = await confirm(w, [{ def: TAG, plans: next }]);
  const o = res.outcomes[0];
  ok(o.kept.length === 1 && o.kept[0].path === 'content', `hand/listed: the edit is kept and listed (${JSON.stringify(o.kept)})`);
  ok((childNamed(m, 'content').boundVariables as Record<string, { id: string }>).itemSpacing?.id === zero, 'hand/kept: the edited node still holds the designer\'s binding');
  const post = (await previewUpdate(w.host, [{ def: TAG, plans: next }])).sets[0];
  ok(post.handEdits.length === 1 && post.handEdits[0].member === m.name && post.handEdits[0].path === 'content',
    `hand/still reported: the next dry run still reports the edit (${JSON.stringify(post.handEdits)})`);
  ok(post.counts.current === 44, `hand/rest current: the other 44 read current (${post.counts.current})`);
}

/* ── #3474: a kept edit on a nested instance stays reported ─────────────────────────────────────────────── */
// The record keeps, per nested instance, the part of it the host set (`Baseline.own`, #3474), and the dry run compares
// that in place of the node's hash. So an update that keeps a hand edit on a nested instance must keep that part as
// recorded too, or it records the edit as built and the next dry run stops reporting it. Mutation: `finishUpdated`'s
// own-part keep dropped → `#3474 kept/still reported`.
section('#3474 kept — a hand edit kept on a nested instance is still reported after the update');
// Twice: on a record this PR writes, and on one from before it (no `own` part, so the ring is compared whole). The
// second is the path the first real update takes on a file whose records predate #3474: `finishUpdated` must not record
// the edited ring's own part as built, or the next dry run compares own with own and the edit goes quiet. Mutation:
// `finishUpdated`'s branch for a prior record with no own part removed → `#3474 kept/earlier record`.
for (const earlier of [false, true]) {
  const tag = earlier ? 'earlier record' : 'still reported';
  const ring = plansOf('focus-ring'), host = plansOf('icon-button');
  const page: Page = { children: [] };
  const comps = [...new Set([SWAP_TARGET, ...host.flatMap((p) => planComps(p.root))])].filter((c) => c !== 'focus-ring');
  const api = makeShim({
    vars: [...new Set([...ring, ...host].flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]).concat('space/999'))],
    styles: [...new Set(host.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(host.flatMap((p) => planEffectStyles(p.root)))],
    comps, page, liveRoot: true, identities: true, scaleConstrained: true, wrapNode: figmaInstances(page),
  }) as any;
  const built = [...(await applyComponentPlan(ring, api)).misses, ...(await applyComponentPlan(host, api)).misses];
  ok(built.length === 0, `#3474 kept premise (${tag}): Focus Ring and Icon button build clean (${built[0] ?? ''})`);
  const file = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const set = page.children.find((n) => n.type === 'COMPONENT_SET' && n.name === 'icon-button') as Node;
  const m = membersOf(set).find((x) => /state=focus-visible/.test(String(x.name)))!;
  if (earlier) {
    // A RECORD FROM BEFORE #3474: the same record with its own part dropped.
    const rec = JSON.parse((m.getSharedPluginData as (a: string, b: string) => string)(NS, BASELINE_KEY)) as Record<string, unknown>;
    ok(!!(rec.own as Record<string, string> | undefined)?.focusRing, `#3474 kept premise (${tag}): the record as built holds the ring's own part`);
    delete rec.own;
    (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, BASELINE_KEY, JSON.stringify(rec));
  }
  childNamed(m, 'focusRing').topLeftRadius = 1;
  // A plan change on every member, so the update rewrites this one around its kept edit: the root's gap moved.
  const next = host.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; (q.root.bound as Record<string, string>).itemSpacing = 'space/999'; return q; });
  const targets = [{ def: 'icon-button', plans: next }];
  const pre = await previewUpdate(file, targets);
  ok(pre.sets[0].handEdits.some((h) => h.member === m.name && h.path === 'focusRing') && pre.sets[0].counts.update > 0,
    `#3474 kept premise (${tag}): the ring edit is reported, and the plan change updates members (${JSON.stringify(pre.sets[0].counts)})`);
  const res = await applyUpdate(file, api, targets, previewHashOf(pre));
  ok(res.outcomes[0]?.kept.some((k) => k.member === m.name && k.path === 'focusRing'), `#3474 kept/listed (${tag}): the ring edit is kept (${JSON.stringify(res.outcomes[0]?.kept)})`);
  const post = (await previewUpdate(file, targets)).sets[0];
  ok(post.handEdits.length === 1 && post.handEdits[0].member === m.name && post.handEdits[0].path === 'focusRing',
    `#3474 kept/${tag}: the next dry run still reports the ring edit (${JSON.stringify(post.handEdits)})`);
}

/* ── #4070: a change to a nested set's properties is not a hand edit on the members that nest it ─────────────────── */
// The owner's Update file run on the template file (2026-11-18) reported 36 hand edits on List, which nobody had edited:
// List.Item's text property had been renamed in place (#3623), and the `own` part of every List member's record (#3474)
// held List.Item's whole property list, by full name. List.Item and List are built here with the host's instance model
// (`figmaInstances`, the main's definitions read live), then the NESTED set alone changes: a property added, one
// renamed, one given a new default. Nobody touches List, so its check must list no hand edit and read every member
// current. The paths and counts expected are typed here. Mutations: `instSignature` returning `own` unchanged (props
// by full name, defaults and all) → `#4070 nested/added`, `/renamed`, `/default`; the `inst` branch of `baselineDiff`
// dropped → the same three; `finishUpdated`'s `inst` keep dropped → `#4070 nested/kept still reported`.
section('#4070 nested — a nested set\'s property added, renamed or re-defaulted is not a hand edit on the members that nest it');
const nestedWorld = async () => {
  const item = plansOf('list-item'), list = plansOf('list');
  const page: Page = { children: [] };
  const api = makeShim({
    vars: [...new Set([...item, ...list].flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]).concat('space/999'))],
    styles: [...new Set([...item, ...list].flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set([...item, ...list].flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...[...item, ...list].flatMap((p) => planComps(p.root))])].filter((c) => c !== 'list-item'),
    page, liveRoot: true, identities: true, scaleConstrained: true, wrapNode: figmaInstances(page),
  }) as any;
  const misses = [...(await applyComponentPlan(item, api)).misses, ...(await applyComponentPlan(list, api)).misses];
  const file = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const setOf = (name: string) => page.children.find((n) => n.type === 'COMPONENT_SET' && n.name === name) as Node;
  return { api, file, list, misses, items: setOf('list-item'), lists: setOf('list') };
};
const textProp = (set: Node): string => Object.entries(set.componentPropertyDefinitions as Record<string, { type: string }>).find(([, d]) => d.type === 'TEXT')![0];
for (const [tag, change] of [
  ['added', (s: Node) => { (s.addComponentProperty as (n: string, t: string, d: string) => string)('note', 'TEXT', 'A note'); }],
  ['renamed', (s: Node) => { (s.editComponentProperty as (k: string, v: { name: string }) => string)(textProp(s), { name: 'caption' }); }],
  ['default', (s: Node) => { (s.editComponentProperty as (k: string, v: { defaultValue: string }) => string)(textProp(s), { defaultValue: 'A new default' }); }],
] as const) {
  const w = await nestedWorld();
  const before = (await previewUpdate(w.file, [{ def: 'list', plans: w.list }])).sets[0];
  ok(w.misses.length === 0 && before.counts.current === 12 && before.handEdits.length === 0,
    `#4070 nested premise (${tag}): List.Item and List build clean, and List reads 12 current with no hand edit (${w.misses[0] ?? ''}; ${JSON.stringify(before.counts)})`);
  change(w.items);
  const after = (await previewUpdate(w.file, [{ def: 'list', plans: w.list }])).sets[0];
  ok(after.handEdits.length === 0 && after.counts.handEdited === 0 && after.counts.current === 12,
    `#4070 nested/${tag}: a property ${tag} on List.Item alone leaves every List member current, with no hand edit (${JSON.stringify(after.counts)}; ${JSON.stringify([...new Set(after.handEdits.map((h) => h.path))])})`);
}
{
  // THE STATED LIMIT (#4088 review): `inst` is read only where BOTH records hold it, so every record written before this
  // build (an `own` part, no `inst`: what main wrote until now) is still compared through `own`, and a nested rename still
  // reads as a hand edit on every member. The progress entry's "What this cannot fix" rests on this; if a change ever
  // reads such a record another way, this arm fails and that statement must move with it. Mutation: `baselineDiff` reads
  // `inst` where only the live side holds it → `#4070 nested/written before`.
  const w = await nestedWorld();
  for (const m of membersOf(w.lists)) {
    const { inst: _inst, ...earlier } = JSON.parse(pdOfMember(m, BASELINE_KEY)) as Record<string, unknown>;
    (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, BASELINE_KEY, JSON.stringify(earlier));
  }
  (w.items.editComponentProperty as (k: string, v: { name: string }) => string)(textProp(w.items), { name: 'caption' });
  const after = (await previewUpdate(w.file, [{ def: 'list', plans: w.list }])).sets[0];
  ok(after.counts.handEdited === 12 && after.counts.current === 0,
    `#4070 nested/written before: a record with \`own\` and no \`inst\` is still compared through \`own\`, so a rename on List.Item reads on all 12 List members (${JSON.stringify(after.counts)})`);
}
{
  // A REAL EDIT IS STILL ONE: a value set by hand on one nested item reads as a hand edit there, and only there; kept by
  // an update, it is still reported on the next check.
  const w = await nestedWorld();
  const m = membersOf(w.lists)[0];
  const item2 = childNamed(childNamed(m, 'items'), 'item2');
  const numberKey = Object.keys(item2.componentProperties as Record<string, unknown>).find((k) => k.startsWith('number#'))!;
  (item2.setProperties as (p: Record<string, string>) => void)({ [numberKey]: '9.' });
  const pre = await previewUpdate(w.file, [{ def: 'list', plans: w.list }]);
  const edits = pre.sets[0].handEdits.map((h) => `${h.member}:${h.path}`);
  ok(edits.length === 1 && edits[0] === `${m.name}:items/item2`, `#4070 nested/real edit: a value set by hand on one nested item is a hand edit there, and only there (${JSON.stringify(edits)})`);
  // A plan change on every member, so the update rewrites this one around its kept edit: the root's gap moved.
  const next = w.list.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; (q.root.bound as Record<string, string>).itemSpacing = 'space/999'; return q; });
  const targets = [{ def: 'list', plans: next }];
  const pre2 = await previewUpdate(w.file, targets);
  const res = await applyUpdate(w.file, w.api, targets, previewHashOf(pre2));
  const post = (await previewUpdate(w.file, targets)).sets[0];
  ok(res.outcomes[0]?.updated.includes(String(m.name)) && post.handEdits.length === 1 && post.handEdits[0].member === m.name && post.handEdits[0].path === 'items/item2',
    `#4070 nested/kept still reported: kept by an update that rewrote the member, the edit is still reported (${JSON.stringify(post.handEdits)})`);
}

/* ── #5389: an earlier record, upgraded and rewritten by Update ─────────────────────────────────────────────── */
// A record from before #3474 holds whole hashes only. Update stores such a record upgraded on every path proven as
// recorded, BEFORE its first set is written, so a nested set it writes later in the run is no hand edit on the members
// that nest it; and every member it writes gets its record rewritten off the host, in the current format, so the
// next check is clean. Mutations: the pre-pass before the first write dropped (`update-apply.ts`) → `#5389/nested`;
// `finishUpdated`'s record write dropped → `#5389/update wrote it`, `#5389/overwritten`; its field-digest keep dropped
// → `#5389/kept names its field`.
section('#5389 earlier record — Update upgrades it before its first write, and rewrites it on every member it writes');
const earlierRecord = (m: Node): void => {
  const { own: _o, tint: _t, inst: _i, fields: _f, fv: _v, ...earlier } = JSON.parse(pdOfMember(m, BASELINE_KEY)) as Record<string, unknown>;
  (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, BASELINE_KEY, JSON.stringify(earlier));
};
const recordOf = (m: Node) => JSON.parse(pdOfMember(m, BASELINE_KEY)) as { nodes: Record<string, string>; fields?: Record<string, string>; fv?: number; inst?: Record<string, string> };
{
  // THE NESTED SET, WRITTEN IN THE SAME RUN: List.Item's gap moves, so Update rewrites it, and every List member's
  // instances read the new gap through. List itself has nothing to do.
  const w = await nestedWorld();
  for (const m of membersOf(w.lists)) earlierRecord(m);
  const was = new Map(membersOf(w.lists).map((m) => [String(m.name), recordOf(m)] as const));
  const before = (await previewUpdate(w.file, [{ def: 'list', plans: w.list }])).sets[0];
  ok(w.misses.length === 0 && before.counts.current === 12 && before.handEdits.length === 0, `#5389 nested premise: 12 earlier List records read current (${JSON.stringify(before.counts)})`);
  const items = plansOf('list-item').map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; (q.root.bound as Record<string, string>).itemSpacing = 'space/999'; return q; });
  const targets = [{ def: 'list-item', plans: items }, { def: 'list', plans: w.list }];
  const pre = await previewUpdate(w.file, targets);
  const res = await applyUpdate(w.file, w.api as any, targets, previewHashOf(pre));
  const moved = await Promise.all(membersOf(w.lists).map(async (m) => baselineOf(await snapshotMember(m)).nodes['items/item1'] !== was.get(String(m.name))!.nodes['items/item1']));
  ok((res.outcomes.find((o) => o.def === 'list-item')?.updated.length ?? 0) > 0 && moved.every(Boolean),
    `#5389 nested premise: Update rewrote List.Item, and the change reaches every List member's whole hash (${moved.filter(Boolean).length} of 12)`);
  const after = (await previewUpdate(w.file, [{ def: 'list', plans: w.list }])).sets[0];
  ok(after.counts.current === 12 && after.handEdits.length === 0 && res.upgraded === 12 && membersOf(w.lists).every((m) => recordOf(m).fv === FIELDS_V && !!recordOf(m).inst?.['items/item1']),
    `#5389/nested: upgraded before List.Item was written, every List member reads current after it (${JSON.stringify(after.counts)}, ${res.upgraded} upgraded; ${JSON.stringify([...new Set(after.handEdits.map((h) => h.path))])})`);
}
{
  // THE UPDATE WRITES THE VALUE: the plan moves the root's counter alignment, on members with earlier records. Each is
  // written, and its record rewritten off the host, so nothing it wrote reads as a hand edit after.
  const w = await world(TAG);
  for (const m of membersOf(w.set())) earlierRecord(m);
  const next = w.plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; (q.root as { counterAxisAlignItems?: string }).counterAxisAlignItems = 'MAX'; return q; });
  const targets = [{ def: TAG, plans: next }];
  const { pre, res } = await confirm(w, targets);
  ok(pre.sets[0].counts.update === 45 && res.outcomes[0]?.updated.length === 45 && membersOf(w.set()).every((m) => m.counterAxisAlignItems === 'MAX'),
    `#5389 premise: the plan's alignment is written on all 45 members (${JSON.stringify(pre.sets[0].counts)})`);
  const post = (await previewUpdate(w.host, targets)).sets[0];
  ok(post.counts.current === 45 && post.handEdits.length === 0 && membersOf(w.set()).every((m) => recordOf(m).fv === FIELDS_V && !!recordOf(m).fields?.['.']),
    `#5389/update wrote it: every member Update wrote has its record rewritten in the current format, and the next check is clean (${JSON.stringify(post.counts)}, ${post.handEdits.length} edits)`);
}
{
  // OVERWRITTEN: a real edit under an earlier record, overwritten by an update. Its record is rewritten off the host.
  const w = await world(TAG, plansOf(TAG), { extraVars: ['space/999'] });
  for (const m of membersOf(w.set())) earlierRecord(m);
  const m = membersOf(w.set())[2];
  const row = childNamed(m, 'content');
  row.counterAxisAlignItems = row.counterAxisAlignItems === 'MAX' ? 'MIN' : 'MAX';
  const targets = [{ def: TAG, plans: moveGap(w.plans) }];
  const pre = await previewUpdate(w.host, targets);
  ok(pre.sets[0].handEdits.length === 1 && pre.sets[0].handEdits[0].member === m.name, `#5389 premise: the edit reads, on its member (${JSON.stringify(pre.sets[0].handEdits)})`);
  const res = await applyUpdate(w.host, w.api as any, targets, previewHashOf(pre), { choices: { handEdits: 'overwrite' } });
  const post = (await previewUpdate(w.host, targets)).sets[0];
  ok(applyVerdict(res).ok && res.outcomes[0]?.updated.includes(String(m.name)) && post.counts.current === 45 && post.handEdits.length === 0 && recordOf(m).fields?.content !== undefined,
    `#5389/overwritten: the overwritten member's record is rewritten, and the next check is clean (${JSON.stringify(post.counts)}, ${JSON.stringify(post.handEdits)})`);
}
{
  // #4097 (Q4097 A): MEMBERS WRITTEN BEFORE #4070'S FIX CONVERGE ON AN UPDATE. Records from before `inst` (and the field
  // digest) read a nested set's property change as a hand edit on every member (`#4070 nested/written before`). An Update
  // that reads the members current stores their records in the new form, so the NEXT change to the nested set's
  // properties reads clean, with no Overwrite. Mutation: the pre-pass's `writeUpgrade` dropped (`update-apply.ts`) →
  // `#4097/members converge`.
  const stale = await nestedWorld();
  for (const m of membersOf(stale.lists)) earlierRecord(m);
  (stale.items.editComponentProperty as (k: string, v: { name: string }) => string)(textProp(stale.items), { name: 'caption' });
  const read = (await previewUpdate(stale.file, [{ def: 'list', plans: stale.list }])).sets[0];
  ok(read.counts.handEdited === 12, `#4097 premise: with no Update between, a rename on List.Item reads as a hand edit on all 12 List members of an earlier record (${JSON.stringify(read.counts)})`);
  const w = await nestedWorld();
  for (const m of membersOf(w.lists)) earlierRecord(m);
  const items = plansOf('list-item').map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; (q.root.bound as Record<string, string>).itemSpacing = 'space/999'; return q; });
  const targets = [{ def: 'list-item', plans: items }, { def: 'list', plans: w.list }];
  const pre = await previewUpdate(w.file, targets);
  await applyUpdate(w.file, w.api as any, targets, previewHashOf(pre));
  (w.items.editComponentProperty as (k: string, v: { name: string }) => string)(textProp(w.items), { name: 'caption' });
  const after = (await previewUpdate(w.file, [{ def: 'list', plans: w.list }])).sets[0];
  ok(after.counts.handEdited === 0 && after.counts.current === 12 && membersOf(w.lists).every((m) => !!recordOf(m).inst?.['items/item1']),
    `#4097/members converge: after an Update, the next rename on List.Item leaves all 12 List members current, their records holding \`inst\` (${JSON.stringify(after.counts)})`);
}
{
  // KEPT, ON A CURRENT RECORD: the edit kept by an update that rewrote its member keeps its field digest, so the next
  // check still names the field (#5266), never "no recorded field differs".
  const w = await world(TAG);
  const m = membersOf(w.set())[2];
  const row = childNamed(m, 'content');
  row.counterAxisAlignItems = row.counterAxisAlignItems === 'MAX' ? 'MIN' : 'MAX';
  const next = w.plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; (q.root as { counterAxisAlignItems?: string }).counterAxisAlignItems = 'MAX'; return q; });
  const targets = [{ def: TAG, plans: next }];
  const { res } = await confirm(w, targets);
  causeSink.seen.clear();
  const lines: string[] = [];
  const was = causeSink.log;
  causeSink.log = (l) => lines.push(l);
  const post = (await previewUpdate(w.host, targets)).sets[0];
  causeSink.log = was;
  const line = lines.find((l) => l.includes(`› ${m.name} › content:`)) ?? '';
  ok(res.outcomes[0]?.kept.some((k) => k.member === m.name && k.path === 'content') && post.handEdits.length === 1 && /› content: counterAxisAlignItems — compared by nodes$/.test(line),
    `#5389/kept names its field: a kept edit's next check names the field it moved (${line})`);
}

/* ── #4470: a theme's type family is not a hand edit on the members ─────────────────────────────────────────────── */
// The owner's Update file run (2026-11-22) followed a theme change to the title and display family, and flagged
// CardNumberField (control/cardMark, 84 members) and List (items/item1-3, 12 members) beside about 35 usage panels. Each
// set is built here with the sets it nests, on the host's instance model (`figmaInstances`); then THE THEME: every text
// style's family moves, and every text in a style, nested ones included, re-resolves to it, as the host re-resolves a
// style whose family variable changed. Nobody touches a member, so each set must read every member current with no
// hand edit. The counts are typed here. Mutation: `signatureOf` reads a styled text's resolved font beside its style
// (`member-baseline.ts`) → `#4470 members/card-number-field`. The List arm is a pin that mutation cannot reach, and that
// is the finding: a List member holds no text of its own (each is inside a List.Item instance, whose layers the record
// does not walk), so no type family reaches List's record. Its 12 flags fit `#4070 nested/written before` instead.
section('#4470 members — a theme that changes the type families is not a hand edit on CardNumberField or List');
for (const [subject, nested, count] of [['list', ['list-item'], 12], ['card-number-field', ['field-label', 'field-message'], 84]] as const) {
  const all = [...nested, subject].map(plansOf), flat = all.flat();
  const page: Page = { children: [] };
  const api = makeShim({
    vars: [...new Set(flat.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))],
    styles: [...new Set(flat.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(flat.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...flat.flatMap((p) => planComps(p.root))])].filter((c) => !(nested as readonly string[]).includes(c)),
    page, liveRoot: true, identities: true, scaleConstrained: true, wrapNode: figmaInstances(page),
  }) as any;
  const misses: string[] = [];
  for (const pl of all) misses.push(...(await applyComponentPlan(pl, api)).misses);
  // CardNumberField's card mark is a swap to a provider logo, a catalog name here with no main to read a proportion off.
  const real = misses.filter((m) => !/^cardMark\.aspectLock -> no main component/.test(m));
  const file = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const targets = [{ def: subject, plans: all[all.length - 1] }];
  const before = (await previewUpdate(file, targets)).sets[0];
  // THE THEME: each style's family moves, and every text in a style follows it.
  const styles = (await api.getLocalTextStylesAsync()) as { id: string; fontName: { family: string; style: string } }[];
  for (const s of styles) s.fontName = { ...s.fontName, family: 'Display Serif' };
  let moved = 0;
  const walkAll = (n: Node): void => {
    const style = styles.find((s) => s.id === n.textStyleId);
    if (n.type === 'TEXT' && style) { n.fontName = { ...style.fontName }; moved++; }
    for (const c of (n.children as Node[] | undefined) ?? []) walkAll(c);
  };
  for (const n of page.children) walkAll(n as Node);
  ok(real.length === 0 && before.counts.current === count && before.handEdits.length === 0 && moved > count,
    `#4470 members premise (${subject}): built clean with ${nested.join(', ')}, ${count} current before the theme, and the theme moved ${moved} styled texts (${real[0] ?? ''})`);
  const after = (await previewUpdate(file, targets)).sets[0];
  ok(after.handEdits.length === 0 && after.counts.handEdited === 0 && after.counts.current === count,
    `#4470 members/${subject}: after the theme moved every type family, all ${count} members read current, no hand edit (${JSON.stringify(after.counts)}; ${JSON.stringify([...new Set(after.handEdits.map((h) => h.path))])})`);
}

/* ── choices ─────────────────────────────────────────────────────────────────────────────────────────── */
section('choices — a hand edit overwritten, or accepted as baseline, when the confirm says so (design note §5)');
for (const choice of ['overwrite', 'accept'] as const) {
  const w = await world(TAG, plansOf(TAG), { extraVars: ['space/999'] });
  const m = membersOf(w.set())[3];
  const zero = await varIdOf(w, 'space/0');
  (childNamed(m, 'content').setBoundVariable as (f: string, v: { id: string }) => void)('itemSpacing', { id: zero });
  const next = moveGap(w.plans);
  const pre = await previewUpdate(w.host, [{ def: TAG, plans: next }]);
  const res = await applyUpdate(w.host, w.api as any, [{ def: TAG, plans: next }], previewHashOf(pre), { choices: { handEdits: choice } });
  const held = (childNamed(m, 'content').boundVariables as Record<string, { id: string }>).itemSpacing?.id;
  const post = (await previewUpdate(w.host, [{ def: TAG, plans: next }])).sets[0];
  if (choice === 'overwrite')
    ok(held === await varIdOf(w, 'space/999') && post.handEdits.length === 0 && post.counts.current === 45 && applyVerdict(res).ok,
      `hand/overwrite: the plan's value is written over the edit, and the next dry run reads all 45 current (${held}; ${JSON.stringify(post.counts)})`);
  else
    ok(held === zero && post.handEdits.length === 0 && post.counts.current === 45 && applyVerdict(res).lines[0].includes('1 hand edit accepted as baseline'),
      `hand/accept: the edit stays and is no longer listed (${held}; ${post.handEdits.length} listed; ${applyVerdict(res).lines[0]})`);
}

/* ── keep, every path (#2943) ───────────────────────────────────────────────────────────────────────── */
section('keep — every hand-edited path survives an update that rewrites its member\'s root (#2943, #2956)');
{
  // A checked, focus-visible checkbox: its root takes a new fill in the plan, so the member is written in place, and a
  // designer has edited three of its nodes. The ring's corners (unbound, then 0 — the reported loss) are the parent's
  // derived write: the ring pass sized, placed and re-cornered it from the host whether or not it was kept. Every
  // expected value below is typed here, never read from the plan.
  const plans = plansOf('checkbox-control');
  const w = await world('checkbox-control', plans, { extraVars: ['color/keep/changed', 'space/0', 'size/keep/glyph'] });
  const EDITED = 'selection=checked, status=default, size=medium, state=focus-visible';
  const PLAIN = 'selection=checked, status=default, size=large, state=focus-visible';
  const member = (name: string): Node => membersOf(w.set()).find((m) => m.name === name)!;
  const m = member(EDITED);
  const ring = childNamed(m, 'focusRing');
  const mark = childNamed(m, 'checkGlyph');
  const glyph = childNamed(mark, 'glyph');
  const CORNERS = ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius'] as const;
  const RED = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 1, g: 0, b: 0 } }];
  const zero = await varIdOf(w, 'space/0');
  for (const c of CORNERS) { (ring.setBoundVariable as (f: string, v: null) => void)(c, null); (ring as Record<string, unknown>)[c] = 0; }
  mark.fills = JSON.parse(JSON.stringify(RED));
  (mark.setBoundVariable as (f: string, v: { id: string }) => void)('itemSpacing', { id: zero });
  // The size as a BINDING: an unbound width or height is outside the as-built record (`member-baseline.ts`), so a
  // resize by hand alone is never seen as an edit, kept or not.
  const seven = await varIdOf(w, 'size/keep/glyph');
  for (const f of ['width', 'height']) (glyph.setBoundVariable as (f: string, v: { id: string }) => void)(f, { id: seven });
  const edits = (): string => JSON.stringify({
    ring: CORNERS.map((c) => [ring[c], (ring.boundVariables as Record<string, unknown> | undefined)?.[c] ?? null]),
    fills: mark.fills,
    gap: (mark.boundVariables as Record<string, { id: string }>).itemSpacing?.id,
    size: [(glyph.boundVariables as Record<string, { id: string }>).width?.id, (glyph.boundVariables as Record<string, { id: string }>).height?.id],
  });
  const was = edits();
  ok(was === JSON.stringify({ ring: [[0, null], [0, null], [0, null], [0, null]], fills: RED, gap: zero, size: [seven, seven] }), `premise: the four hand edits are in place (${was})`);
  const plainRing = (): number[] => CORNERS.map((c) => childNamed(member(PLAIN), 'focusRing')[c] as number);
  const plainCorners = plainRing();
  ok(plainCorners.every((r) => r > 0), `premise: an unedited member's ring has round corners (${JSON.stringify(plainCorners)})`);
  const next = plans.map((p) => {
    const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
    q.root.paints = { ...(q.root.paints ?? {}), fills: 'color/keep/changed' };
    return q;
  });
  const { pre, res } = await confirm(w, [{ def: 'checkbox-control', plans: next }]);
  const listed = pre.sets[0].handEdits.filter((h) => h.member === EDITED).map((h) => h.path).sort();
  ok(JSON.stringify(listed) === JSON.stringify(['checkGlyph', 'checkGlyph/glyph', 'focusRing']), `keep/listed: the dry run lists the three edited paths (${JSON.stringify(pre.sets[0].handEdits.filter((h) => h.member === EDITED))})`);
  const o = res.outcomes[0];
  ok(o.updated.includes(EDITED), `keep/rewritten: the edited member is updated in place (${o.updated.length} updated)`);
  ok(edits() === was, `keep/byte-identical: the ring's corners, the mark's paint and binding, and the glyph's bound size are as the designer left them (${edits()})`);
  const fillVar = async (n: Node): Promise<string | undefined> => ((n.fills as { boundVariables?: { color?: { id: string } } }[])?.[0]?.boundVariables?.color?.id);
  const changed = await varIdOf(w, 'color/keep/changed');
  ok(await fillVar(m) === changed, `keep/root written: the edited member's root still takes the plan's new fill (${await fillVar(m)})`);
  ok(await fillVar(member(PLAIN)) === changed && JSON.stringify(plainRing()) === JSON.stringify(plainCorners),
    `keep/plain updated: a member with no hand edits takes the new fill, and its ring is re-cornered from its host as before (${await fillVar(member(PLAIN))}; ${JSON.stringify(plainRing())})`);
}

/* ── keep, order and links (#2956 point 1) ──────────────────────────────────────────────────────────── */
section('keep — a kept node keeps its children\'s order and its property links (#2956 point 1)');
{
  // Two writers #2943 did not reach. A designer reordered a Tag's content (the label before the leading icon) and
  // unlinked the label from its text property. Both are in the as-built record (the children's names in order; the
  // component-property references), so both read as hand edits and the verdict says "kept". The parent's child loop
  // put the plan's order back, and the set's property wiring linked the label again. Every expected value is typed
  // here, never read from the plan.
  for (const choice of ['keep', 'overwrite'] as const) {
    const plans = plansOf(TAG);
    const w = await world(TAG, plans, { extraVars: ['color/keep/changed'] });
    const NAME = 'type=select, selection=unselected, size=medium, state=rest';
    const member = (): Node => membersOf(w.set()).find((m) => m.name === NAME)!;
    const content = childNamed(member(), 'content');
    const label = childNamed(childNamed(content, 'labelCheck'), 'label');
    (content.insertChild as (i: number, c: Node) => void)(0, childNamed(content, 'labelCheck'));
    label.componentPropertyReferences = {};
    const order = (): string => JSON.stringify((childNamed(member(), 'content').children as Node[]).map((c) => c.name));
    const links = (): string => JSON.stringify(childNamed(childNamed(childNamed(member(), 'content'), 'labelCheck'), 'label').componentPropertyReferences ?? {});
    ok(order() === '["labelCheck","leadingVisual"]' && links() === '{}', `keep ${choice}/premise: the reorder and the unlink are in place (${order()}; ${links()})`);
    const next = plans.map((p) => {
      const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
      q.root.paints = { ...(q.root.paints ?? {}), fills: 'color/keep/changed' };
      return q;
    });
    const targets = [{ def: TAG, plans: next }];
    const pre = await previewUpdate(w.host, targets);
    const listed = pre.sets[0].handEdits.filter((h) => h.member === NAME).map((h) => h.path).sort();
    ok(JSON.stringify(listed) === '["content","content/labelCheck/label"]', `keep ${choice}/listed: the dry run lists both edits (${JSON.stringify(listed)})`);
    const res = await applyUpdate(w.host, w.api as any, targets, previewHashOf(pre), { choices: { handEdits: choice } });
    ok(res.outcomes[0].updated.includes(NAME), `keep ${choice}/rewritten: the member is updated in place (${res.outcomes[0].updated.length} updated)`);
    if (choice === 'keep') {
      ok(order() === '["labelCheck","leadingVisual"]', `keep order/byte-identical: the content's children stay in the designer's order (${order()})`);
      ok(links() === '{}', `keep links/byte-identical: the label stays unlinked from its text property (${links()})`);
      ok(applyVerdict(res).headline.startsWith('✓'), `keep order/verdict: the run reads ✓ (${applyVerdict(res).headline})`);
    } else {
      ok(order() === '["leadingVisual","labelCheck"]', `keep order/overwrite restores: Overwrite puts the plan's order back (${order()})`);
      ok(/^\{"characters":"label#/.test(links()), `keep links/overwrite restores: Overwrite links the label to its text property again (${links()})`);
    }
  }
}

/* ── structural update on a hand-edited member (#2956 point 2) ─────────────────────────────────────────── */
section('structure — an update that changes a hand-edited member\'s structure skips the member whole (#2956 point 2)');
{
  // Owner decision (2026-10-23): a structural update on a hand-edited member skips the member and reports it. The edit
  // here is on the member root's fill, away from every layer the plans touch, so only the structure rule can skip it.
  // Each plan below changes one kind of structure on every member of a Tag; the control changes only a fill. Expected
  // values are typed here. Mutations: each arm of the dry run's structural test dropped → the arm it names
  // (`structure/added`, `/removed`, `/retyped`); the apply's skip dropped → every `structure/<kind> skipped`.
  const NAME = 'type=select, selection=unselected, size=medium, state=rest';
  const RED = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 1, g: 0, b: 0 } }];
  const lv = (q: AnatomyPlan): Record<string, unknown> => planChild(planChild(q.root, 'content'), 'leadingVisual') as unknown as Record<string, unknown>;
  const kinds: { kind: string; choice: 'keep' | 'accept' | 'overwrite'; change: (q: AnatomyPlan) => void; skips: boolean; content: string }[] = [
    { kind: 'added', choice: 'keep', change: (q) => { planChild(q.root, 'content').children!.push({ name: 'extra', type: 'FRAME', bound: {}, children: [] } as unknown as PlanNode); }, skips: true, content: '["leadingVisual","labelCheck"]' },
    { kind: 'removed', choice: 'keep', change: (q) => { const c = planChild(q.root, 'content'); c.children = c.children!.filter((x) => x.name !== 'leadingVisual'); }, skips: true, content: '["leadingVisual","labelCheck"]' },
    { kind: 'retyped', choice: 'keep', change: (q) => { const x = lv(q); x.type = 'FRAME'; for (const k of ['swapTarget', 'propertyRef', 'descendantFills']) delete x[k]; }, skips: true, content: '["leadingVisual","labelCheck"]' },
    { kind: 'added accept', choice: 'accept', change: (q) => { planChild(q.root, 'content').children!.push({ name: 'extra', type: 'FRAME', bound: {}, children: [] } as unknown as PlanNode); }, skips: true, content: '["leadingVisual","labelCheck"]' },
    { kind: 'added overwrite', choice: 'overwrite', change: (q) => { planChild(q.root, 'content').children!.push({ name: 'extra', type: 'FRAME', bound: {}, children: [] } as unknown as PlanNode); }, skips: false, content: '["leadingVisual","labelCheck","extra"]' },
    { kind: 'none', choice: 'keep', change: (q) => { planChild(q.root, 'content').paints = { ...(planChild(q.root, 'content').paints ?? {}), fills: 'color/keep/changed' }; }, skips: false, content: '["leadingVisual","labelCheck"]' },
  ];
  for (const k of kinds) {
    const w = await world(TAG, plansOf(TAG), { extraVars: ['color/keep/changed'] });
    const member = (): Node => membersOf(w.set()).find((m) => m.name === NAME)!;
    member().fills = JSON.parse(JSON.stringify(RED));
    const next = w.plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; k.change(q); return q; });
    const targets = [{ def: TAG, plans: next }];
    const pre = await previewUpdate(w.host, targets);
    const st = pre.sets[0].states.find((x) => x.member === NAME);
    ok(st?.state === 'handEdited' && (st.restructured === true) === (k.kind !== 'none'), `structure/${k.kind}: the dry run reads the edited member as ${k.kind === 'none' ? 'not ' : ''}restructured (${JSON.stringify(st)})`);
    const res = await applyUpdate(w.host, w.api as any, targets, previewHashOf(pre), { choices: { handEdits: k.choice } });
    const o = res.outcomes[0];
    const content = JSON.stringify((childNamed(member(), 'content').children as Node[]).map((c) => c.name));
    if (k.skips) {
      ok(JSON.stringify(o.skipped) === JSON.stringify([{ member: NAME, reason: 'hand-edited, and the update changes its structure' }]) && !o.updated.includes(NAME) && o.updated.length === 44
        && JSON.stringify(member().fills) === JSON.stringify(RED) && content === k.content && String(childNamed(childNamed(member(), 'content'), 'leadingVisual').type) === 'INSTANCE',
        `structure/${k.kind} skipped: under ${k.choice} the member is skipped whole and named, its fill and layers as they were, the other 44 updated (${JSON.stringify(o.skipped)}; ${content}; ${o.updated.length} updated)`);
    } else {
      // Overwrite writes the plan's fill over the edit; Keep with no structural change keeps it.
      ok(o.updated.includes(NAME) && !o.skipped.length && content === k.content && (JSON.stringify(member().fills) === JSON.stringify(RED)) === (k.choice === 'keep'),
        `structure/${k.kind} written: under ${k.choice} the member is updated, its layers ${k.content}, its edited fill ${k.choice === 'keep' ? 'kept' : 'overwritten'} (${o.updated.length} updated; ${content}; ${JSON.stringify(o.skipped)})`);
    }
    // #4116 (owner A): the guide says a recolor keeps the set updating unless an update changes that variant's layers. A
    // structural skip around the recolor turns the WHOLE set's updates off (#3948); a written member leaves them on.
    // Mutation: `restructured` skips left out of `around` in `plan()` → `#4116 structure/<kind>: … updates off`.
    ok((o.turnedOff === true) === k.skips, `#4116 structure/${k.kind}: under ${k.choice} the set's updates are ${k.skips ? '' : 'not '}turned off (turnedOff ${String(o.turnedOff)})`);
  }
}

/* ── calm reporting (#2956 point 4) ─────────────────────────────────────────────────────────────────────── */
section('calm — a miss on a member with kept hand edits is its own line, never a part to check (#2956 point 4, Q1 A)');
{
  // A designer set one Tag member's content padding by hand (unbound, 3). Under Keep the update leaves it, and the build's
  // footprint check then reads that member as measuring differently from its state siblings: a miss caused by the kept
  // edit, which read "⚠ … to check". Q1 A (held for the owner): such a miss moves to "not written because the member is
  // hand-edited", and the run reads ✓. Expected values typed here. Mutations: the split dropped → `calm/verdict`,
  // `calm/line`; the split taking a member's not-recorded miss → `calm/not recorded`. A miss on a node no one edited
  // stays one (`kept report/real discard`).
  const NAME = 'type=select, selection=unselected, size=medium, state=rest';
  const w = await world(TAG, plansOf(TAG), { extraVars: ['color/keep/changed'] });
  const content = childNamed(membersOf(w.set()).find((m) => m.name === NAME)!, 'content');
  (content.setBoundVariable as (f: string, v: null) => void)('paddingLeft', null);
  content.paddingLeft = 3;
  const next = w.plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; q.root.paints = { ...(q.root.paints ?? {}), fills: 'color/keep/changed' }; return q; });
  const { res } = await confirm(w, [{ def: TAG, plans: next }]);
  const o = res.outcomes[0];
  const v = applyVerdict(res);
  ok(o.misses.length === 0 && (o.editedMisses ?? []).length > 0 && (o.editedMisses ?? []).every((x) => x.startsWith('footprint -> ') && x.includes(NAME)),
    `calm/split: the footprint misses the kept padding causes are listed apart, none left a miss (${JSON.stringify(o.misses).slice(0, 160)}; ${(o.editedMisses ?? []).length} apart)`);
  ok(v.ok && v.headline.startsWith('✓ updated 45 in place'), `calm/verdict: the run reads ✓ (${v.headline})`);
  const line = v.lines.find((l) => l.startsWith('tag: not written because the variant is hand-edited — footprint -> '));
  ok(!!line && !v.lines.some((l) => /not written as planned/.test(l)), `calm/line: the line names what was not written, and no part reads "not written as planned" (${(line ?? v.lines.join(' | ')).slice(0, 200)})`);
  ok(String(content.paddingLeft) === '3' && !((content.boundVariables as Record<string, unknown> | undefined)?.paddingLeft), `calm/kept: the padding is as the designer left it (${String(content.paddingLeft)})`);
}
{
  // A MEMBER NOT FINISHED STAYS A MISS, kept edits or not (#2477): the same hand-edited member, its as-built record
  // refused by the host. That is a write the update could not finish, never "not written because the member is
  // hand-edited", so the run is not a ✓. Typed here, as `recordfail/set member` types it.
  const NAME = 'type=select, selection=unselected, size=medium, state=rest';
  const w = await world(TAG, plansOf(TAG), { extraVars: ['color/keep/changed'] });
  const hit = membersOf(w.set()).find((m) => m.name === NAME)!;
  const content = childNamed(hit, 'content');
  (content.setBoundVariable as (f: string, v: null) => void)('paddingLeft', null);
  content.paddingLeft = 3;
  const next = w.plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; q.root.paints = { ...(q.root.paints ?? {}), fills: 'color/keep/changed' }; return q; });
  const pre = await previewUpdate(w.host, [{ def: TAG, plans: next }]);
  const real = hit.setSharedPluginData as (a: string, b: string, c: string) => void;
  hit.setSharedPluginData = (ns: string, k: string, v: string): void => {
    if (ns === NS && k === BASELINE_KEY) throw new Error('the host refused the write');
    real.call(hit, ns, k, v);
  };
  const res = await applyUpdate(w.host, w.api as any, [{ def: TAG, plans: next }], previewHashOf(pre));
  hit.setSharedPluginData = real;
  const o = res.outcomes[0];
  ok(o.misses.some((x) => x.startsWith(`${NAME}.asBuilt -> NOT RECORDED`)) && !(o.editedMisses ?? []).some((x) => x.includes('NOT RECORDED')) && !applyVerdict(res).ok,
    `calm/not recorded: a hand-edited member whose record could not be written stays a miss, and the run is not a ✓ (${JSON.stringify(o.misses.filter((x) => x.includes('NOT RECORDED')))}; ${applyVerdict(res).headline})`);
}
{
  // ACCEPT TAKES THE SAME PATH (#2956 Q1 A; review of #3915): the owner's rule "Accept skips too" makes Accept a
  // first-class choice, so the split is pinned under it as well, not only under Keep. Same world as `calm/split`, the
  // update confirmed with Accept. Expected values typed here. Mutation: the split limited to Keep (`handEdits === 'keep'`)
  // → `calm/accept`.
  const NAME = 'type=select, selection=unselected, size=medium, state=rest';
  const w = await world(TAG, plansOf(TAG), { extraVars: ['color/keep/changed'] });
  const content = childNamed(membersOf(w.set()).find((m) => m.name === NAME)!, 'content');
  (content.setBoundVariable as (f: string, v: null) => void)('paddingLeft', null);
  content.paddingLeft = 3;
  const next = w.plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; q.root.paints = { ...(q.root.paints ?? {}), fills: 'color/keep/changed' }; return q; });
  const pre = await previewUpdate(w.host, [{ def: TAG, plans: next }]);
  const res = await applyUpdate(w.host, w.api as any, [{ def: TAG, plans: next }], previewHashOf(pre), { choices: { handEdits: 'accept' } });
  const o = res.outcomes[0];
  const v = applyVerdict(res);
  const line = v.lines.find((l) => l.startsWith('tag: not written because the variant is hand-edited — footprint -> '));
  ok(o.misses.length === 0 && (o.editedMisses ?? []).length > 0 && (o.editedMisses ?? []).every((x) => x.startsWith('footprint -> ') && x.includes(NAME))
    && v.ok && v.headline.startsWith('✓ ') && !!line && !v.lines.some((l) => /not written as planned/.test(l)),
    `calm/accept: under Accept the kept padding's misses are listed apart too, and the run reads ✓ (${v.headline}; ${JSON.stringify(o.misses).slice(0, 120)}; ${(o.editedMisses ?? []).length} apart)`);
}

/* ── keep, reported (#3086) ──────────────────────────────────────────────────────────────────────────── */
section('keep, reported — a kept hand edit on a bound size is a hand edit kept, never a part not written (#3086)');
{
  // A radio whose dot a designer resized by hand: the dot's bound width and height unbound and set to 14. The run is told
  // to keep hand edits, so the dot keeps the designer's size, and the build's bound read-back finds the plan's binding
  // absent there. That is the edit kept, as asked, not a binding the host dropped. The plan gives the root a new fill so
  // the member is written in place. Every expected line below is typed here, never read from the verdict code.
  // Mutation: the kept-edit split dropped from `applySet` → `kept report/no miss`, `kept report/named`.
  const plans = plansOf('radio-control');
  const w = await world('radio-control', plans, { extraVars: ['color/keep/changed'] });
  const EDITED = 'selection=checked, status=default, size=medium, state=rest';
  const m = membersOf(w.set()).find((x) => x.name === EDITED)!;
  ok(!!m && !!childNamed(m, 'dot'), `premise: the set holds ${EDITED} with a dot`);
  const dot = childNamed(m, 'dot');
  for (const f of ['width', 'height']) (dot.setBoundVariable as (f: string, v: null) => void)(f, null);
  (dot.resize as (w: number, h: number) => void)(14, 14);
  const next = plans.map((p) => {
    const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
    q.root.paints = { ...(q.root.paints ?? {}), fills: 'color/keep/changed' };
    return q;
  });
  const { pre, res } = await confirm(w, [{ def: 'radio-control', plans: next }]);
  ok(JSON.stringify(pre.sets[0].handEdits.filter((h) => h.member === EDITED).map((h) => h.path)) === JSON.stringify(['dot']),
    `premise: the dry run lists the dot as the one hand edit (${JSON.stringify(pre.sets[0].handEdits)})`);
  const o = res.outcomes[0];
  const bv = dot.boundVariables as Record<string, unknown>;
  ok(o.updated.includes(EDITED) && !bv.width && !bv.height && dot.width === 14 && dot.height === 14,
    `premise: the member is updated in place and its dot keeps the designer's 14, unbound (${o.updated.length} updated; ${JSON.stringify([bv.width ?? null, bv.height ?? null, dot.width, dot.height])})`);
  const v = applyVerdict(res);
  ok(!v.lines.some((l) => l.includes('not written as planned')) && !o.misses.some((x) => x.includes(`${EDITED}/dot`)),
    `kept report/no miss: the kept dot is no part not written as planned (${JSON.stringify(o.misses.slice(0, 3))}; ${JSON.stringify(v.lines)})`);
  // #3421 (Q39 A): the kept dot holds back the plan's size and corner bindings on it, so the verdict names them and the
  // headline says a set kept edits over changes. Typed here.
  ok(v.lines[0] === 'radio-control: 60 updated in place, 1 hand edit kept (dot size).' && v.ok && v.headline === '✓ updated 60 in place · 1 set kept edits over changes'
    && v.lines[1] === 'radio-control: hand edits kept on 1 variant keep out 2 of Prism3\'s values (dot: size → control/size/md/dot and dot: corner radius → radius/round). Listed under Kept edits until Overwrite or Accept as baseline is chosen for it.',
    `kept report/named: the hand edit kept names the property it kept (${JSON.stringify(v)})`);
  // #4437 (the owner, 2026-12-17; DRAFT): past three, the held changes are capped as Update file caps a list, "A, B and N
  // more", and the count before them still says every one. Typed here. Mutation: `heldLine` back to every change
  // joined → `kept report/capped`.
  {
    const many = ['dot: size → a', 'dot: corner radius → b', 'label: font size → c', 'label: line height → d', 'track: fill → e'];
    ok(heldLine('radio-control', { members: 2, changes: many }) === "radio-control: hand edits kept on 2 variants keep out 5 of Prism3's values (dot: size → a, dot: corner radius → b and 3 more). Listed under Kept edits until Overwrite or Accept as baseline is chosen for it.",
      `kept report/capped: five held changes name two and say 3 more, after the count of 5 (${heldLine('radio-control', { members: 2, changes: many })})`);
  }

  // #3326 PR 1 (Q3326.1 A): CAUSES, from the facts `ok` reads, never from the lines' words. A clean run has none; a set
  // not verified, or not updated, is one cause whose reasons are the clauses its lines print after its name. The same
  // outcome, its facts replaced. Mutations: the not-verified cause dropped → `causes/not verified`; its reasons taken
  // from the wrong lines → the same; the refused cause dropped → `causes/refused set`; causes on a clean run → `causes/clean`.
  ok(Array.isArray(v.causes) && v.causes.length === 0, `causes/clean: an ok run names no cause (${JSON.stringify(v.causes)})`);
  const unverified = applyVerdict({ ...res, outcomes: [{ ...o, content: ['dot.width 14 → 16'] }] });
  ok(!unverified.ok && JSON.stringify(unverified.causes) === JSON.stringify([{ kind: 'warn', subject: 'radio-control', what: 'not verified',
    reasons: ['1 field still differs from what Prism3 expects — dot.width 14 → 16.'] }]),
    `causes/not verified: one cause for the set, its line's clause as the reason (${JSON.stringify(unverified.causes)})`);
  const refusedSet = applyVerdict({ ...res, outcomes: [{ ...o, refused: 'the set moved since the check' }] });
  ok(JSON.stringify(refusedSet.causes) === JSON.stringify([{ kind: 'bad', subject: 'radio-control', what: 'not updated', reasons: ['the set moved since the check.'] }]),
    `causes/refused set: a set not updated is a cause with its reason (${JSON.stringify(refusedSet.causes)})`);

  // EVERY BOUND FIELD IN PLAIN WORDS (owner Q826 A): the layer name first, then the property as a designer says it, the
  // per-side fields merged into one word. The same outcome, its kept bindings replaced, read through the verdict. Each
  // family's word is typed here. Mutation: a family's word falling through to the field's key → that family's arm and
  // `kept report/no raw key`.
  const clause = (fields: string[]): string => applyVerdict({ ...res, outcomes: [{ ...o, keptBound: fields.map((field) => ({ member: EDITED, part: 'container', field })) }] }).lines[0];
  const line = (said: string): string => `radio-control: 60 updated in place, 1 hand edit kept (${said}).`;
  const families: [string, string[], string][] = [
    ['size', ['width', 'height'], 'container size'],
    ['min width', ['minWidth'], 'container min width'],
    ['min height', ['minHeight'], 'container min height'],
    ['gap', ['itemSpacing'], 'container gap'],
    ['padding', ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'], 'container padding'],
    ['border width', ['strokeWeight', 'strokeTopWeight', 'strokeRightWeight', 'strokeBottomWeight', 'strokeLeftWeight'], 'container border width'],
    ['corner radius', ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius'], 'container corner radius'],
  ];
  for (const [family, fields, said] of families) {
    ok(clause(fields) === line(said) && fields.every((f) => clause([f]) === line(said)),
      `kept report/${family}: ${fields.join(', ')} read "${said}", once (${clause(fields)}; ${fields.map((f) => clause([f])).join(' | ')})`);
  }
  // THE FIELD LIST READ FROM THE PLANS, never typed: every field any def's plan binds (`bound`), so a field a def starts
  // binding is checked here before anyone writes its word. For each, the clause names the layer and a word, and holds no
  // key: not the field's own, and nothing camelCase.
  const planFields = new Set<string>();
  type Bn = { bound?: Record<string, string>; children?: Bn[] };
  const walk = (n: Bn): void => { for (const k of Object.keys(n.bound ?? {})) planFields.add(k); for (const c of n.children ?? []) walk(c); };
  for (const d of componentDefs) for (const p of figmaAnatomySet(d, { swapTarget: SWAP_TARGET })) walk(p.root as Bn);
  const leaked = [...planFields].map((f) => [f, clause([f])] as const)
    .filter(([f, c]) => !c.startsWith(line('container ').slice(0, -2)) || c === line('container') || c.includes(f) || /[a-z][A-Z]/.test(c));
  ok(planFields.size >= 18 && planFields.has('paddingLeft') && !leaked.length,
    `kept report/no raw key: every field the plans bind (${planFields.size}) is named in a word, no key in the clause (${JSON.stringify(leaked)})`);
}
{
  // #5685: THE PLAIN FIELDS, the other changes a kept edit can hold back. `heldOf` is given one change on a node a hand
  // edit conflicts with, its value as the dry run writes it (the readback's own `show`), and the words are read back.
  // Mutations: `changeWords`' last line back to the field's key → `kept report/plain words`, `/plain fields`, `/sizing kept`;
  // one field's word dropped → `kept report/plain fields`, naming it.
  const heldWords = (part: string, field: string, to: string, plan?: AnatomyPlan): string => (heldOf(
    { moves: [], handEdits: [{ member: 'm', path: part, conflict: true }], changes: [{ part, field, from: '', to, members: 1, sample: ['m'] }] } as unknown as Parameters<typeof heldOf>[0],
    new Map([['m', {}]]), 'keep', new Map(plan ? [['m', plan]] : []))?.changes ?? []).join(' | ');
  const planOf = (dir: string): AnatomyPlan => ({ root: { name: 'root', type: 'FRAME', layoutMode: dir, bound: {}, children: [{ name: 'row', type: 'FRAME', layoutMode: 'HORIZONTAL', bound: {}, children: [] }] } } as unknown as AnatomyPlan);
  // Typed by hand: the part, the field, the dry run's value, the direction of the member, and the words.
  const TYPED: [string, string, string, string, string][] = [
    ['.', 'counterAxisSizingMode', 'AUTO', 'HORIZONTAL', 'height → hug contents'],
    ['.', 'counterAxisSizingMode', 'AUTO', 'VERTICAL', 'width → hug contents'],
    ['.', 'primaryAxisSizingMode', 'FIXED', 'HORIZONTAL', 'width → fixed'],
    ['row', 'primaryAxisSizingMode', 'AUTO', 'VERTICAL', 'row: width → hug contents'],
    ['row', 'layoutGrow', 'layoutGrow 1', 'VERTICAL', 'row: height → fill container'],
    ['row', 'layoutAlign', 'layoutAlign STRETCH', 'VERTICAL', 'row: width → fill container'],
    ['row', 'counterAxisAlignItems', 'CENTER', 'VERTICAL', 'row: vertical alignment → center'],
    ['.', 'minWidth', 'minWidth 120', 'HORIZONTAL', 'min width → 120'],
    ['row', 'textStyle', 'label/md/emphasis', 'VERTICAL', 'row: text style → label/md/emphasis'],
    ['.', 'paddingPx', '{"paddingTop":9,"paddingRight":17,"paddingBottom":9,"paddingLeft":13}', 'HORIZONTAL', 'padding → 9, 17, 9, 13'],
    ['.', 'literalPaints', '{"fills":["#ffffff"],"strokes":"#000000"}', 'HORIZONTAL', 'fill → #ffffff | border → #000000'],
    ['.', 'aspectRatio', 'targetAspectRatio ≈ 0.6666666666666666', 'HORIZONTAL', 'aspect ratio → 0.67'],
    ['.', 'aspectRatio', 'targetAspectRatio ≈ 1.7777777777777777', 'HORIZONTAL', 'aspect ratio → 1.78'],
    ['.', 'aspectRatio', 'targetAspectRatio ≈ 1', 'HORIZONTAL', 'aspect ratio → 1'],
    ['.', 'stamp', 're-applied — no field-level difference visible', 'HORIZONTAL', 'Prism3 version → current'],
    ['row', 'pin', 'ABSOLUTE, constraints MAX, 8px from that edge', 'VERTICAL', 'row: position → absolute, 8px from the end'],
    ['row', 'aFieldWithNoWord', 'X', 'VERTICAL', 'row'],
  ];
  const off = TYPED.map(([part, field, to, dir, want]) => [want, heldWords(part, field, to, planOf(dir))]).filter(([want, got]) => want !== got);
  ok(!off.length, `kept report/plain words: ${TYPED.length} changes read as typed here, a side named by its layer's own direction, a field with no word by its layer (${JSON.stringify(off)})`);
  // EVERY FIELD THE PLANS CARRY that the readback compares, read from the plans, with every value they give it, and the
  // dry run's own fields. The names of layers, properties and components a value holds are a designer's; a host key or a
  // host constant is not.
  const seen = new Map<string, Set<string>>();
  const visit = (n: Record<string, unknown>): void => {
    for (const [k, v] of Object.entries(n)) {
      const f = FIELDS[k];
      if (v === undefined || !f?.check) continue;
      seen.set(k, (seen.get(k) ?? new Set()).add(f.show ? f.show(v) : typeof v === 'string' ? v : JSON.stringify(v)));
    }
    for (const c of (n.children ?? []) as Record<string, unknown>[]) visit(c);
  };
  for (const d of componentDefs) for (const p of figmaAnatomySet(d, { swapTarget: SWAP_TARGET })) visit(p.root as unknown as Record<string, unknown>);
  const own: [string, string][] = [['children', 'present'], ['layoutPositioning', 'AUTO'], ['layoutWrap', 'NO_WRAP'],   // no plan carries these three values
    ['textAutoResize', 'NONE'], ['textAutoResize', 'WIDTH_AND_HEIGHT'], ['nestVariant', 'link/size=medium'], ['fill', 'none'], ['fills', 'color/a, which resolves to #fff at 100%'], ['strokes', 'color/a'],
    ['glyph', 'inside its 20×20 frame'], ['stamp', 're-applied'], ['moves into', '.'], ['prototype reactions', 'While hovering → state=hover'], ['pin', 'ABSOLUTE, constraints MAX, 8px from that edge']];
  const all = [...own, ...[...seen].flatMap(([k, vs]) => [...vs].filter(Boolean).map((v) => [k, v] as [string, string]))];   // an empty binding list differs from nothing
  const HOST = /\b(layoutMode|\w+Axis\w*|layoutGrow|layoutAlign|minWidth|maxWidth|minHeight|clipsContent|targetAspectRatio|instanceSizing|glyphPx|padding[A-Z]\w*|[a-z]+Children|AUTO|FIXED|MIN|MAX|CENTER|BASELINE|WRAP|NO_WRAP|HEIGHT|WIDTH_AND_HEIGHT|NONE|STRETCH|ABSOLUTE|SPACE_BETWEEN|HORIZONTAL|VERTICAL|SCALE|undefined)\b|object Object|[{}[\]"]/;
  const bad = all.map(([field, to]) => [field, heldWords('.', field, to, planOf('HORIZONTAL'))] as const)
    .filter(([field, w]) => !w || w === 'the member' || !w.includes(' → ') || / → $/.test(w) || (/[A-Z]/.test(field) && w.includes(field)) || (field !== 'characters' && HOST.test(w)));
  ok(seen.size >= 50 && seen.has('counterAxisSizingMode') && !bad.length,
    `kept report/plain fields: every field the plans carry and the dry run names (${seen.size} and ${own.length}, ${all.length} values) reads in words, no host key or constant (${JSON.stringify([...new Map(bad)].slice(0, 6))})`);
}
{
  // #5685, THROUGH THE UPDATE: a member edited by hand on its own frame, and a plan that moves that frame from a fixed to
  // a hugging height. The verdict's kept-edits line says so in words. The old plan is today's with that one mode fixed.
  const EDITED = 'status=default';
  const next = plansOf('field-message');
  const old = next.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; q.root.counterAxisSizingMode = 'FIXED'; return q; });
  const w = await world('field-message', old);
  ok(next.every((p) => p.root.layoutMode === 'HORIZONTAL' && p.root.counterAxisSizingMode === 'AUTO'), 'premise: every field-message member is a row that hugs its height today');
  const m = membersOf(w.set()).find((x) => x.name === EDITED)!;
  (m as Record<string, unknown>).opacity = 0.5;
  const { pre, res } = await confirm(w, [{ def: 'field-message', plans: next }]);
  const line = applyVerdict(res).lines.find((l) => l.startsWith('field-message: hand edits kept on')) ?? '';
  ok(pre.sets[0].handEdits.some((h) => h.member === EDITED && h.conflict) && line === "field-message: hand edits kept on 1 variant keep out 1 of Prism3's values (height → hug contents). Listed under Kept edits until Overwrite or Accept as baseline is chosen for it.",
    `kept report/sizing kept: the line says "height → hug contents", never the host's key (${line || JSON.stringify(pre.sets[0].handEdits)})`);
}
{
  // #5685 review: ONE SETTING PER SIDE, as Figma's panel shows it. Text field's control is set by hand to hug its width
  // (the stretch removed, the width hugging), then the plan moves that layer's alignment. Figma stores the side in two
  // fields; the line says it fills, once, and never also "fixed". The old plan is today's with that one alignment at start.
  // Mutation: the sizing change said as itself (`shown` returning `c`) → `kept report/one word a side` and `/fill sampled apart`.
  const next = plansOf('text-field');
  const old = next.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; planChild(q.root, 'control').counterAxisAlignItems = 'MIN'; return q; });
  const w = await world('text-field', old);
  const c0 = planChild(next[0].root, 'control');
  ok(next[0].root.layoutMode === 'VERTICAL' && c0.layoutMode === 'HORIZONTAL' && c0.layoutAlign === 'STRETCH' && c0.primaryAxisSizingMode === 'FIXED' && c0.counterAxisAlignItems === 'CENTER',
    'premise: text field\'s control is a row that fills the width of its column, its width stored as fixed too');
  const control = childNamed(membersOf(w.set())[0], 'control') as Record<string, unknown>;
  control.layoutAlign = 'INHERIT';
  control.primaryAxisSizingMode = 'AUTO';
  const { pre, res } = await confirm(w, [{ def: 'text-field', plans: next }]);
  const line = applyVerdict(res).lines.find((l) => l.startsWith('text-field: hand edits kept on')) ?? '';
  ok(line === "text-field: hand edits kept on 1 variant keep out 2 of Prism3's values (control: width → fill container and control: vertical alignment → center). Listed under Kept edits until Overwrite or Accept as baseline is chosen for it.",
    `kept report/one word a side: a side that fills its container is said once, and the count is 2 (${line || JSON.stringify(pre.sets[0].handEdits)})`);
  ok(control.layoutAlign === 'INHERIT' && control.primaryAxisSizingMode === 'AUTO', `kept report/one word a side kept: the hand edit is still in the file (${String(control.layoutAlign)}, ${String(control.primaryAxisSizingMode)})`);

  // The dry run samples three members a change, so a held member can be sampled for the sizing mode and not for the fill.
  // It is still reported, as the fill. The other side's sizing mode, and a sizing mode with no fill held, read as they are.
  type Ch = [field: string, to: string, sample: string];
  const said = (...cs: Ch[]): string => (heldOf(
    { moves: [], handEdits: [{ member: 'm', path: 'control', conflict: true }], changes: cs.map(([field, to, s]) => ({ part: 'control', field, from: '', to, members: 1, sample: [s] })) } as unknown as Parameters<typeof heldOf>[0],
    new Map([['m', {}]]), 'keep', new Map([['m', next[0]]]))?.changes ?? []).join(' | ');
  const stretch = (s: string): Ch => ['layoutAlign', 'layoutAlign STRETCH', s];
  const apart = said(['primaryAxisSizingMode', 'FIXED', 'm'], stretch('other'));
  ok(apart === 'control: width → fill container', `kept report/fill sampled apart: a held change is never dropped, only said as the fill (${apart})`);
  const cross = said(['counterAxisSizingMode', 'FIXED', 'm'], stretch('m'));
  const alone = said(['primaryAxisSizingMode', 'FIXED', 'm']);
  ok(cross === 'control: height → fixed | control: width → fill container' && alone === 'control: width → fixed',
    `kept report/other side stays: the height beside a filled width, and a width no fill is held for, keep their sizing words (${cross}; ${alone})`);
}
{
  // A BINDING THE HOST DROPPED, NO HAND EDIT. Every member as built, so nothing is kept; the host accepts the dot's
  // width binding on one member and does not keep it. That is a genuine miss, and it is still reported, with its own
  // reason, the set not verified. Mutation: the kept-edit split taking every bound miss → `kept report/real discard`.
  const plans = plansOf('radio-control');
  const w = await world('radio-control', plans, { extraVars: ['color/keep/changed'] });
  const PLAIN = 'selection=checked, status=default, size=medium, state=rest';
  const dot = childNamed(membersOf(w.set()).find((x) => x.name === PLAIN)!, 'dot');
  const set = dot.setBoundVariable as (f: string, v: unknown) => void;
  (dot as Record<string, unknown>).setBoundVariable = (f: string, v: unknown): void => { set(f, f === 'width' ? null : v); };
  const next = plans.map((p) => {
    const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
    q.root.paints = { ...(q.root.paints ?? {}), fills: 'color/keep/changed' };
    return q;
  });
  const { pre, res } = await confirm(w, [{ def: 'radio-control', plans: next }]);
  ok(pre.sets[0].handEdits.length === 0, `premise: the dry run lists no hand edit (${JSON.stringify(pre.sets[0].handEdits)})`);
  const v = applyVerdict(res);
  const want = `bound ${PLAIN}/dot.width -> DISCARDED (set control/size/md/dot, not retained on the live node)`;
  ok(!v.ok && v.headline === '⚠ Updated 1 set · 1 to check' && v.lines.some((l) => /^radio-control: ⚠ \d+ bindings? Prism3 couldn't make\.$/.test(l)) && !JSON.stringify(v).includes('DISCARDED')
    && otherMisses(res).some((x) => x.lines.includes(want)) && res.outcomes[0].misses.includes(want) && !res.outcomes[0].keptBound && !v.lines[0].includes('hand edit'),
    `kept report/real discard: a binding the host dropped on a node no one edited is still a part not written (${JSON.stringify(v)})`);
}
{
  // A KEPT EDIT AND A DROPPED BINDING IN ONE RUN, ON TWO MEMBERS (#3086 review). One member's dot is resized by hand and
  // kept; the host drops the dot's width binding on another member no one edited. The kept edit is the first member's
  // only: the other member's dropped binding stays a part not written, the set not verified. Mutation: the split
  // matching a kept path against every member's misses, not only its own → `kept report/two members`.
  const plans = plansOf('radio-control');
  const w = await world('radio-control', plans, { extraVars: ['color/keep/changed'] });
  const EDITED = 'selection=checked, status=default, size=medium, state=rest';
  const OTHER = 'selection=checked, status=default, size=medium, state=hover';
  const members = membersOf(w.set());
  const em = members.find((x) => x.name === EDITED);
  const om = members.find((x) => x.name === OTHER);
  ok(!!em && !!childNamed(em, 'dot') && !!om && !!childNamed(om, 'dot'), `premise: the set holds ${EDITED} and ${OTHER}, each with a dot`);
  const dot = childNamed(em!, 'dot');
  for (const f of ['width', 'height']) (dot.setBoundVariable as (f: string, v: null) => void)(f, null);
  (dot.resize as (w: number, h: number) => void)(14, 14);
  const other = childNamed(om!, 'dot');
  const set = other.setBoundVariable as (f: string, v: unknown) => void;
  (other as Record<string, unknown>).setBoundVariable = (f: string, v: unknown): void => { set(f, f === 'width' ? null : v); };
  const next = plans.map((p) => {
    const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
    q.root.paints = { ...(q.root.paints ?? {}), fills: 'color/keep/changed' };
    return q;
  });
  const { pre, res } = await confirm(w, [{ def: 'radio-control', plans: next }]);
  ok(JSON.stringify(pre.sets[0].handEdits.map((h) => [h.member, h.path])) === JSON.stringify([[EDITED, 'dot']]),
    `premise: the dry run lists ${EDITED}'s dot as the one hand edit (${JSON.stringify(pre.sets[0].handEdits)})`);
  const o = res.outcomes[0];
  const v = applyVerdict(res);
  const want = `bound ${OTHER}/dot.width -> DISCARDED (set control/size/md/dot, not retained on the live node)`;
  const kept = JSON.stringify((o.keptBound ?? []).map((b) => [b.member, b.part, b.field]).sort());
  ok(o.misses.includes(want) && !o.misses.some((x) => x.includes(`${EDITED}/dot`))
    && kept === JSON.stringify([[EDITED, 'dot', 'height'], [EDITED, 'dot', 'width']])
    && !v.ok && v.headline === '⚠ Updated 1 set · 1 to check · 1 set kept edits over changes' && v.lines.some((l) => /^radio-control: ⚠ \d+ bindings? Prism3 couldn't make\.$/.test(l)) && otherMisses(res).some((x) => x.lines.includes(want)),
    `kept report/two members: ${EDITED}'s kept dot does not hide the binding the host dropped on ${OTHER}'s dot (${JSON.stringify({ misses: o.misses, keptBound: o.keptBound, v })})`);
}

/* ── drop ────────────────────────────────────────────────────────────────────────────────────────────── */
section('drop — a member the plan no longer has is kept and marked deprecated, never deleted');
{
  const w = await world(TAG);
  const before = identityOf(w.set());
  const fewer = w.plans.filter((p) => !planComponentName(p).includes('state=rest'));
  const dropped = w.plans.length - fewer.length;
  // One of them carries a description of its own (Q104 A: it stays, after the prefix).
  const noted = membersOf(w.set()).find((m) => String(m.name).includes('state=rest'))!;
  noted.description = 'Use for status chips.';
  const { res } = await confirm(w, [{ def: TAG, plans: fewer }]);
  const o = res.outcomes[0];
  const set = w.set();
  ok(membersOf(set).length === 45 && (w.api._removed as Node[]).filter((n) => n.type === 'COMPONENT').length === 0, `drop/kept: all 45 members are still in the set; none was removed (${membersOf(set).length})`);
  const marked = membersOf(set).filter((m) => String(m.name).includes('state=rest'));
  ok(marked.length === dropped && marked.every((m) => String(m.description ?? '').startsWith(DEPRECATED_MARK)),
    `drop/marked: each of the ${dropped} is marked deprecated in its description (${marked.filter((m) => String(m.description ?? '').startsWith(DEPRECATED_MARK)).length})`);
  ok(noted.description === 'Deprecated — no longer generated by Prism3. Use for status chips.', `drop/description: the prefix leads, and the member's own description follows it (owner Q104 A) (${String(noted.description)})`);
  const retained = JSON.parse((set.getSharedPluginData as (a: string, b: string) => string)(NS, RETAINED_KEY) || '[]') as string[];
  ok(retained.length === dropped && o.deprecated.length === dropped, `drop/recorded: the set records them as kept (${retained.length})`);
  const after = identityOf(set);
  ok([...before.members].every(([name, b]) => after.members.get(name)?.key === b.key), 'drop/keys: every member keeps its key');
  ok(applyVerdict(res).ok && !o.misses.some((x) => /NOT A GENERATED VARIANT/.test(x)), `drop/no strays: the kept members are not reported as strays (${o.misses.slice(0, 2).join(' | ')})`);
}

section('retained — a member an earlier update already kept and marked deprecated is not listed or marked again (#4929)');
{
  // Wallet button as a file built before Google Pay lost its small size (Q-W2 A, Q3174.4 A) holds it: today's plans with
  // that one exclusion lifted. The six members it adds are typed here, not read off either plan.
  const WB = 'wallet-button';
  const def = componentDefs.find((d) => d.id === WB)!;
  const fp = def.figmaProperties!;
  const before = { ...def, figmaProperties: { ...fp, excludeCoordinates: (fp.excludeCoordinates ?? []).filter((e) => !(JSON.stringify(e) === JSON.stringify({ provider: ['google-pay'], size: ['small'] }))) } } as ComponentDef;
  const GONE = ['any', 'black', 'white'].flatMap((style) => ['rest', 'focus-visible'].map((state) => `provider=google-pay, style=${style}, size=small, state=${state}`));
  const now = plansOf(WB);
  const w = await world(WB, figmaAnatomySet(before, { swapTarget: SWAP_TARGET }), { allowMisses: [] });
  const same = (a: readonly string[], b: readonly string[]): boolean => a.length === b.length && [...a].sort().join('|') === [...b].sort().join('|');
  const prefixed = (name: string): number => { const d = String(membersOf(w.set()).find((m) => m.name === name)?.description ?? ''); return d.split(DEPRECATED_MARK).length - 1; };
  ok(membersOf(w.set()).length === 74 && GONE.every((g) => membersOf(w.set()).some((m) => m.name === g)), `premise: the set holds 74 members, the six google-pay small ones among them (${membersOf(w.set()).length})`);
  const t = [{ def: WB, plans: now }];
  {
    const { pre, res } = await confirm(w, t);
    const p = pre.sets[0];
    ok(same(p.drops, GONE) && previewLine(p) === 'wallet-button: 74 variants. 6 to mark deprecated, 42 to move.', `retained/first dry run: the six are listed (${previewLine(p)}; ${JSON.stringify(p.drops)})`);
    ok(UPDATE_COPY.checked(checkedSetOf(p, WB)) === '0 of 74 members change · 6 kept and marked deprecated', `retained/first row: Update file's row lists them (${UPDATE_COPY.checked(checkedSetOf(p, WB))})`);
    ok(same(res.outcomes[0]?.deprecated ?? [], GONE) && GONE.every((g) => prefixed(g) === 1), `retained/first apply: exactly the six listed are marked (${JSON.stringify(res.outcomes[0]?.deprecated)})`);
  }
  const record = (): string => (w.set().getSharedPluginData as (a: string, b: string) => string)(NS, RETAINED_KEY);
  const recorded = record();
  {
    const descs = (): string => JSON.stringify(membersOf(w.set()).map((m) => String(m.description ?? '')));
    const was = descs();
    const { pre, res } = await confirm(w, t);
    const p = pre.sets[0];
    ok(p.drops.length === 0 && previewLine(p) === 'wallet-button: up to date (74 variants).', `retained/again dry run: none of the six is listed again (${previewLine(p)}; ${JSON.stringify(p.drops)})`);
    ok(UPDATE_COPY.checked(checkedSetOf(p, WB)) === 'No member changes', `retained/again row: Update file's row lists none (${UPDATE_COPY.checked(checkedSetOf(p, WB))})`);
    ok((res.outcomes[0]?.deprecated.length ?? 0) === 0 && applyVerdict(res).headline === '✓ already up to date' && !res.version,
      `retained/again apply: nothing is marked, no version saved (${applyVerdict(res).headline}; ${JSON.stringify(res.outcomes[0]?.deprecated)})`);
    ok(descs() === was && record() === recorded && GONE.every((g) => prefixed(g) === 1), 'retained/kept: each of the six still carries the prefix once, and the set\'s record is unchanged');
  }
  {
    // A designer takes the prefix off one: the apply puts it back, so the dry run lists that one, and only it.
    const one = GONE[3];
    const node = membersOf(w.set()).find((m) => m.name === one)!;
    node.description = String(node.description ?? '').replace(DEPRECATED_MARK, '');
    const { pre, res } = await confirm(w, t);
    ok(JSON.stringify(pre.sets[0].drops) === JSON.stringify([one]) && previewLine(pre.sets[0]) === 'wallet-button: 74 variants. 1 to mark deprecated.', `retained/unmarked dry run: only the one without the prefix is listed (${previewLine(pre.sets[0])})`);
    ok(JSON.stringify(res.outcomes[0]?.deprecated) === JSON.stringify([one]) && prefixed(one) === 1, `retained/unmarked apply: only it is marked again (${JSON.stringify(res.outcomes[0]?.deprecated)})`);
  }
}

section('trimmed — a host that trims a description\'s trailing whitespace keeps one deprecation prefix across runs (#5010)');
{
  // Figma trims a description's trailing space (JOB 133), the shim stores it verbatim, so this arm makes each member's
  // description trim on write, the way the host does. The member set is #4929's: Wallet button built before Google Pay
  // lost its small size, so six members are off the plan. Every expected description is typed here.
  const WB = 'wallet-button';
  const def = componentDefs.find((d) => d.id === WB)!;
  const fp = def.figmaProperties!;
  const before = { ...def, figmaProperties: { ...fp, excludeCoordinates: (fp.excludeCoordinates ?? []).filter((e) => !(JSON.stringify(e) === JSON.stringify({ provider: ['google-pay'], size: ['small'] }))) } } as ComponentDef;
  const GONE = ['any', 'black', 'white'].flatMap((style) => ['rest', 'focus-visible'].map((state) => `provider=google-pay, style=${style}, size=small, state=${state}`));
  const w = await world(WB, figmaAnatomySet(before, { swapTarget: SWAP_TARGET }), { allowMisses: [] });
  const t = [{ def: WB, plans: plansOf(WB) }];
  // Each raw value handed to a member's description, before the stand-in host trims it: the apply's own write is read here.
  const writes: { name: string; raw: string }[] = [];
  const trims = (node: Node): void => {
    let held = String((node as { description?: unknown }).description ?? '').trimEnd();
    Object.defineProperty(node, 'description', { configurable: true, enumerable: true, get: () => held, set: (v: unknown) => { writes.push({ name: String(node.name ?? ''), raw: String(v ?? '') }); held = String(v ?? '').trimEnd(); } });
  };
  membersOf(w.set()).forEach(trims);
  const node = (name: string): Node & { description?: string } => membersOf(w.set()).find((m) => m.name === name)! as Node & { description?: string };
  const descOf = (name: string): string => String(node(name).description ?? '');
  // GONE[0..3] have no description of their own; GONE[4] has its own text; GONE[5] carries JOB 133's doubled prefix.
  for (const g of GONE.slice(0, 4)) node(g).description = '';
  node(GONE[4]).description = 'Google Pay at the small size.';
  node(GONE[5]).description = 'Deprecated — no longer generated by Prism3. Deprecated — no longer generated by Prism3.';
  ok(descOf(GONE[0]) === '' && descOf(GONE[4]) === 'Google Pay at the small size.', `premise: the shim arm stores what it is given, trimmed (${JSON.stringify(descOf(GONE[0]))})`);
  node(GONE[1]).description = 'kept ';
  ok(descOf(GONE[1]) === 'kept', `premise: a trailing space is trimmed on write, as the host does (${JSON.stringify(descOf(GONE[1]))})`);
  node(GONE[1]).description = '';
  const SINGLE = 'Deprecated — no longer generated by Prism3.';
  const OWN = 'Deprecated — no longer generated by Prism3. Google Pay at the small size.';
  const runs: { drops: string[]; marked: string[] }[] = [];
  writes.length = 0;
  for (let i = 0; i < 3; i++) {
    const { pre, res } = await confirm(w, t);
    runs.push({ drops: [...pre.sets[0].drops].sort(), marked: [...(res.outcomes[0]?.deprecated ?? [])].sort() });
  }
  ok(JSON.stringify(runs[0].drops) === JSON.stringify([...GONE].sort()) && JSON.stringify(runs[0].marked) === JSON.stringify([...GONE].sort()),
    `trimmed/first run: all six are listed and marked, the doubled one among them (${JSON.stringify(runs[0])})`);
  ok(GONE.slice(0, 4).every((g) => descOf(g) === SINGLE),
    `trimmed/empty description: after three runs each reads the prefix once, with no trailing space (${JSON.stringify(GONE.slice(0, 4).map(descOf))})`);
  {
    const raw = GONE.slice(0, 4).map((g) => writes.filter((x) => x.name === g && x.raw.includes('Deprecated')).map((x) => x.raw));
    ok(raw.every((r) => r.length === 1 && r[0] === 'Deprecated — no longer generated by Prism3.'),
      `trimmed/raw write: the apply hands the host the prefix with no trailing space for an empty description, once (${JSON.stringify(raw)})`);
  }
  ok(descOf(GONE[4]) === OWN, `trimmed/own text: the prefix leads and the member's own description follows (${JSON.stringify(descOf(GONE[4]))})`);
  ok(descOf(GONE[5]) === SINGLE, `trimmed/repaired: JOB 133's doubled prefix reads once (${JSON.stringify(descOf(GONE[5]))})`);
  ok(runs[1].drops.length === 0 && runs[1].marked.length === 0 && runs[2].drops.length === 0 && runs[2].marked.length === 0,
    `trimmed/again: the second and third runs list and mark nothing (${JSON.stringify(runs.slice(1))})`);
  {
    // A doubled prefix found on a member the set's record already names, with its own text after it: listed once, and
    // the apply leaves one prefix and the member's own text.
    node(GONE[4]).description = 'Deprecated — no longer generated by Prism3. Deprecated — no longer generated by Prism3. Google Pay at the small size.';
    const { pre, res } = await confirm(w, t);
    ok(JSON.stringify(pre.sets[0].drops) === JSON.stringify([GONE[4]]) && JSON.stringify(res.outcomes[0]?.deprecated) === JSON.stringify([GONE[4]]),
      `trimmed/doubled listed: only the doubled member is listed and rewritten (${JSON.stringify(pre.sets[0].drops)})`);
    ok(descOf(GONE[4]) === OWN, `trimmed/doubled repaired: one prefix, then its own text (${JSON.stringify(descOf(GONE[4]))})`);
  }
  {
    // A prefix three times over settles to one in a single run. A description that holds the mark only mid-text is not
    // marked: it is listed, and the apply puts the prefix in front and keeps the rest as it was.
    node(GONE[0]).description = 'Deprecated — no longer generated by Prism3. Deprecated — no longer generated by Prism3. Deprecated — no longer generated by Prism3.';
    node(GONE[1]).description = 'Google Pay. Deprecated — no longer generated by Prism3.';
    const { pre, res } = await confirm(w, t);
    ok(JSON.stringify([...pre.sets[0].drops].sort()) === JSON.stringify([GONE[0], GONE[1]].sort()) && JSON.stringify([...(res.outcomes[0]?.deprecated ?? [])].sort()) === JSON.stringify([GONE[0], GONE[1]].sort()),
      `trimmed/tripled and mid-text listed: both are listed and rewritten (${JSON.stringify(pre.sets[0].drops)})`);
    ok(descOf(GONE[0]) === 'Deprecated — no longer generated by Prism3.', `trimmed/tripled repaired: three prefixes settle to one in one run (${JSON.stringify(descOf(GONE[0]))})`);
    ok(descOf(GONE[1]) === 'Deprecated — no longer generated by Prism3. Google Pay. Deprecated — no longer generated by Prism3.',
      `trimmed/mid-text: a mark only mid-text is not read as marked, and its text is kept after the prefix (${JSON.stringify(descOf(GONE[1]))})`);
    const again = await confirm(w, t);
    ok(again.pre.sets[0].drops.length === 0 && (again.res.outcomes[0]?.deprecated.length ?? 0) === 0,
      `trimmed/settled: the next run lists and marks nothing (${JSON.stringify(again.pre.sets[0].drops)})`);
  }
}

/* ── add ─────────────────────────────────────────────────────────────────────────────────────────────── */
section('add — a member the plan gained is built; the others keep their keys');
{
  const full = plansOf(TAG);
  const w = await world(TAG, full.filter((_, i) => i !== 7));
  const before = identityOf(w.set());
  const { res } = await confirm(w, [{ def: TAG, plans: full }]);
  const o = res.outcomes[0];
  ok(o.added === 1 && membersOf(w.set()).length === 45 && !!membersOf(w.set()).find((m) => m.name === planComponentName(full[7])), `add/built: the missing member is added (${o.added}, ${membersOf(w.set()).length})`);
  const after = identityOf(w.set());
  ok([...before.members].every(([name, b]) => after.members.get(name)?.key === b.key && after.members.get(name)?.id === b.id), 'add/keys: every existing member keeps its key and id');
  ok(applyVerdict(res).ok, `add/verdict: ${applyVerdict(res).headline}`);
}

section('add, order — members an update adds take their plan place, so the set lists its values as a fresh build does (#2386)');
{
  // #2386's own case: the image placeholder as built before #2345 (three ratios), updated to today's seven. The oracle is
  // a fresh build of the same plan, read off the shim's set (`variantOptions` follows member order, as #2386 measured).
  // #4113: Image carries a status axis now; the scenario reads its empty members, the old placeholder's.
  const IP = 'image';
  const full = plansOf(IP).filter((p) => p.coord.status === 'empty');
  const ratios = (set: Node): string => JSON.stringify((set.componentPropertyDefinitions as Record<string, { variantOptions?: string[] }>).ratio?.variantOptions);
  const fresh = ratios((await world(IP, full)).set());
  const three = new Set(['ratio=1:1, status=empty', 'ratio=4:3, status=empty', 'ratio=16:9, status=empty']);
  {
    const w = await world(IP, full.filter((p) => three.has(planComponentName(p))));
    const before = identityOf(w.set());
    const { res } = await confirm(w, [{ def: IP, plans: full }]);
    const after = identityOf(w.set());
    const kept = [...before.members].every(([name, b]) => after.members.get(name)?.id === b.id && after.members.get(name)?.key === b.key);
    ok(res.outcomes[0]?.added === 4 && applyVerdict(res).ok && ratios(w.set()) === fresh && kept,
      `add, order/values: after adding 4 ratios the set lists them as a fresh build does, every existing member's id and key kept (${ratios(w.set())} vs ${fresh}; ${applyVerdict(res).headline})`);
    ok(JSON.stringify(membersOf(w.set()).map((m) => String(m.name))) === JSON.stringify(full.map(planComponentName)),
      `add, order/members: the set's members are in plan order (${membersOf(w.set()).map((m) => String(m.name)).join(', ')})`);
  }
  {
    // 1:1 leaves the plan as the others join: kept and marked deprecated (Q2), it holds the slot it had, and the planned
    // members fill the rest in plan order.
    const w = await world(IP, full.filter((p) => three.has(planComponentName(p))));
    const next = full.filter((p) => planComponentName(p) !== 'ratio=1:1, status=empty');
    const { res } = await confirm(w, [{ def: IP, plans: next }]);
    const names = membersOf(w.set()).map((m) => String(m.name));
    const want = ['ratio=4:3, status=empty', 'ratio=1:1, status=empty', ...next.map(planComponentName).filter((n) => n !== 'ratio=4:3, status=empty')];
    ok(res.outcomes[0]?.deprecated.includes('ratio=1:1, status=empty') && JSON.stringify(names) === JSON.stringify(want),
      `add, order/kept member: the deprecated 1:1 keeps its slot and the planned members fill the rest in plan order (${names.join(', ')})`);
  }
}

section('add, wash — a member an update adds is verified against its plan, its translucent wash too (#2563)');
{
  // The member #2563 names: a Tag hover whose fill binds the 10% overlay wash. Built without it, so the update adds it.
  // It joins a set that is never combined again, so nothing re-resolves its paints as a fresh build's combine does.
  const full = plansOf(TAG);
  const name = 'type=select, selection=unselected, size=medium, state=hover';
  const wash = (n: Node): { opacity?: number }[] => ((n.fills as { opacity?: number; boundVariables?: { color?: unknown } }[] | undefined) ?? []).filter((p) => p?.boundVariables?.color);
  {
    // As the host draws it today (#2774's second assignment): the wash lands at 10%, and the apply reads it so.
    const w = await world(TAG, full.filter((p) => planComponentName(p) !== name));
    const { res } = await confirm(w, [{ def: TAG, plans: full }]);
    const m = membersOf(w.set()).find((x) => String(x.name) === name);
    ok(res.outcomes[0]?.added === 1 && !!m && wash(m).length > 0 && wash(m).every((p) => (p.opacity ?? 1) < 1) && applyVerdict(res).ok,
      `add, wash/drawn: the added hover member stores its wash translucent, and the apply succeeds (${m ? JSON.stringify(wash(m).map((p) => p.opacity)) : 'not added'}; ${applyVerdict(res).headline})`);
  }
  {
    // A host that leaves the wash at 100% once the member is in the set, the failure #2563 measured: the apply must say so.
    const w = await world(TAG, full.filter((p) => planComponentName(p) !== name));
    const set = w.set();
    const append = set.appendChild as (c: Node) => void;
    set.appendChild = (c: Node) => {
      append.call(set, c);
      const ps = c.fills as { opacity?: number; boundVariables?: { color?: unknown } }[] | undefined;
      if (Array.isArray(ps) && ps.some((p) => p?.boundVariables?.color && (p.opacity ?? 1) < 1)) c.fills = ps.map((p) => (p?.boundVariables?.color ? { ...p, opacity: 1 } : p));
    };
    const { res } = await confirm(w, [{ def: TAG, plans: full }]);
    const m = membersOf(w.set()).find((x) => String(x.name) === name);
    ok(!!m && wash(m).some((p) => (p.opacity ?? 1) === 1), `add, wash premise: the added member's wash is stored at 100% (${m ? JSON.stringify(wash(m).map((p) => p.opacity)) : 'not added'})`);
    const line = res.outcomes[0]?.content.find((x) => x.startsWith(name) && /fills/.test(x));
    ok(!applyVerdict(res).ok && !!line, `add, wash/verified: the apply fails and names the added member's fill (${applyVerdict(res).headline}; ${line ?? JSON.stringify(res.outcomes[0]?.content.slice(0, 2))})`);
  }
}

/* ── order (#2944) ───────────────────────────────────────────────────────────────────────────────────── */
section('order — a member whose name lists its segments in another order is updated in place, never added again (#2944)');
{
  // Figma rewrites a member's segment order when an axis is renamed in its UI. One member on its planned coordinate,
  // under the reversed order: the update renames it to the plan's order and configures it in place; the set keeps 45
  // members, one per coordinate, every key and id. Before #2944 the build's pass missed it by name and added a second.
  // The dry run still lists no rename for it (#2265, `order/permuted` in test-update-components.ts).
  const w = await world(TAG, plansOf(TAG), { extraVars: ['space/999'] });
  const odd = membersOf(w.set())[5];
  const planName = String(odd.name);
  odd.name = planName.split(', ').reverse().join(', ');
  const before = identityOf(w.set());
  const { pre, res } = await confirm(w, [{ def: TAG, plans: moveGap(w.plans) }]);
  const o = res.outcomes[0];
  const coords = membersOf(w.set()).map((m) => String(m.name).split(', ').sort().join(', '));
  ok(pre.sets[0].counts.add === 0 && membersOf(w.set()).length === 45 && o.added === 0 && new Set(coords).size === 45,
    `member-order/no duplicate: 45 members before and after, none added, one per coordinate (${membersOf(w.set()).length} members, ${o.added} added, ${coords.length - new Set(coords).size} doubled)`);
  ok(pre.sets[0].counts.rename === 0 && o.renamed === 0 && String(odd.name) === planName && o.updated.includes(planName) && o.updated.length === 45,
    `member-order/renamed in place: no rename is listed or counted, and the member takes the plan's order and is updated with the rest (${pre.sets[0].counts.rename} listed, ${o.renamed} counted; ${String(odd.name)}; ${o.updated.length} updated)`);
  const after = identityOf(w.set());
  ok(after.members.get(planName)?.id === before.members.get(planName.split(', ').reverse().join(', '))?.id && [...before.members.values()].every((b) => [...after.members.values()].some((a) => a.key === b.key && a.id === b.id)),
    'member-order/keys: every member keeps its key and id, the renamed one included');
  const again = await previewUpdate(w.host, [{ def: TAG, plans: moveGap(w.plans) }]);
  ok(again.sets[0].counts.current === 45 && again.sets[0].counts.rename === 0, `member-order/settled: the next dry run reads all 45 current (${JSON.stringify(again.sets[0].counts).slice(0, 120)})`);
}
{
  // A build over the same set (Build on a set already there, add-only) skips the member as present and adds nothing.
  const w = await world(TAG);
  const odd = membersOf(w.set())[5];
  odd.name = String(odd.name).split(', ').reverse().join(', ');
  const r = await applyComponentPlan(w.plans, w.api);
  const coords = membersOf(w.set()).map((m) => String(m.name).split(', ').sort().join(', '));
  ok(r.added === 0 && membersOf(w.set()).length === 45 && new Set(coords).size === 45 && !r.misses.some((x) => /NOT A GENERATED VARIANT/.test(x)),
    `member-order/build: a build adds no member on a coordinate the set holds, and lays the reordered one out as its own (${membersOf(w.set()).length} members, ${r.added} added)`);
}

{
  // A member the update skips keeps its name (#3816 review). The `unrecorded/skip` world, every record cleared, with one
  // member under the reversed order: under `noBaseline: 'skip'` the plan leaves every member, so the order move must
  // leave it too. Renamed, it was written to by a run that reports it left, under a name no longer in the file.
  // Mutation: `withOrderMoves` not reading the plan's skip set → `member-order/skipped keeps its name`.
  const w = await world(TAG, plansOf(TAG), { extraVars: ['space/999'] });
  for (const m of membersOf(w.set())) (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, BASELINE_KEY, '');
  const odd = membersOf(w.set())[5];
  const oddName = String(odd.name).split(', ').reverse().join(', ');
  odd.name = oddName;
  const next = moveGap(w.plans);
  const pre = await previewUpdate(w.host, [{ def: TAG, plans: next }]);
  const res = await applyUpdate(w.host, w.api as any, [{ def: TAG, plans: next }], previewHashOf(pre), { choices: { noBaseline: 'skip' } });
  const o = res.outcomes[0];
  const names = new Set(membersOf(w.set()).map((m) => String(m.name)));
  ok(o?.skipped.length === 45 && String(odd.name) === oddName && o.skipped.every((x) => names.has(x.member)) && o.renamed === 0,
    `member-order/skipped keeps its name: under noBaseline: 'skip' the reordered member is left under its own name, and every member left is named as the file names it (${o?.skipped.length} left; ${String(odd.name)}; ${o?.skipped.filter((x) => !names.has(x.member)).length} named off the file)`);
}

/* ── stop ────────────────────────────────────────────────────────────────────────────────────────────── */
section('stop — a run that stops part-way finishes when the update runs again');
{
  const w = await world(TAG, plansOf(TAG), { extraVars: ['space/999'] });
  const before = identityOf(w.set());
  const next = moveGap(w.plans);
  // The host throws once on the 20th member's content: the run stops there. `unlockAspectRatio` stands for the class
  // of stop (a host throw, a closed plugin window) because the executor calls it on every node and no rule catches
  // it. It was a refused `setBoundVariable` until #982 made a refused property a MISS, which no longer stops a run.
  const victim = childNamed(membersOf(w.set())[20], 'content');
  const real = victim.unlockAspectRatio as () => void;
  let armed = true;
  victim.unlockAspectRatio = () => { if (armed) { armed = false; throw new Error('in unlockAspectRatio: the host stopped'); } real.call(victim); };
  const { res } = await confirm(w, [{ def: TAG, plans: next }]);
  ok(!!res.outcomes[0]?.stopped && /the host stopped/.test(res.outcomes[0].stopped!), `premise: the run stopped (${res.outcomes[0]?.stopped})`);
  ok(/^✗ update stopped at /.test(applyVerdict(res).headline), `stop/verdict: ${applyVerdict(res).headline}`);
  ok(JSON.stringify(applyVerdict(res).causes) === JSON.stringify([{ kind: 'bad', subject: TAG, what: 'stopped', reasons: [res.outcomes[0].stopped] }]),
    `causes/stopped: the set the run stopped at is its cause, the host's words its reason (${JSON.stringify(applyVerdict(res).causes)})`);
  // #3449: stopped inside the members' writes, before any stamp, the pass finished none, and the line says 0.
  const zeroLine = applyVerdict(res).lines.find((l) => l.startsWith(`${TAG}: stopped (`)) ?? '';
  ok(zeroLine.includes('). 0 variants updated; '), `stop/count none: stopped before any member's stamp, the line counts 0 finished (${zeroLine.slice(0, 160)})`);
  const mid = (await previewUpdate(w.host, [{ def: TAG, plans: next }])).sets[0];
  ok(mid.counts.current === 0 && mid.counts.update === 45 && mid.handEdits.length === 0,
    `stop/out of date: every member still reads out of date, and none as a hand edit (${JSON.stringify(mid.counts)}, ${mid.handEdits.length} edits)`);
  const { res: again } = await confirm(w, [{ def: TAG, plans: next }]);
  ok(applyVerdict(again).ok, `stop/finished: running the update again finishes it (${applyVerdict(again).headline}; ${JSON.stringify(applyVerdict(again).lines).slice(0, 200)})`);
  const post = (await previewUpdate(w.host, [{ def: TAG, plans: next }])).sets[0];
  ok(post.counts.current === 45, `stop/current: and every member reads current (${JSON.stringify(post.counts)})`);
  const after = identityOf(w.set());
  ok([...before.members].every(([name, b]) => after.members.get(name)?.key === b.key && after.members.get(name)?.id === b.id), 'stop/keys: every member keeps its key and id across both runs');
}

/* ── stop/count (#3449) ──────────────────────────────────────────────────────────────────────────────── */
section('stop/count — a set stopped after some members finished counts them');
{
  // The host throws on the 10th member's STAMP write. The stamp is written last for each member, outside the record's
  // catch (`finishUpdated`), so the pass stops there with 9 members finished and 36 not. The count expected is literal,
  // and the dry run, read off the host's stamps by its own path, is the second witness. Mutation: the stopped set's
  // count not read off the host (`out.updated` left empty on a stop) → `stop/count finished`.
  const w = await world(TAG, plansOf(TAG), { extraVars: ['space/999'] });
  const next = moveGap(w.plans);
  let writes = 0;
  for (const m of membersOf(w.set())) {
    const real = m.setSharedPluginData as (ns: string, k: string, v: string) => void;
    m.setSharedPluginData = (ns: string, k: string, v: string) => {
      if (k === STAMP_KEY && v && ++writes === 10) throw new Error('in setSharedPluginData: the host stopped');
      real.call(m, ns, k, v);
    };
  }
  const { res } = await confirm(w, [{ def: TAG, plans: next }]);
  ok(!!res.outcomes[0]?.stopped && /the host stopped/.test(res.outcomes[0].stopped!) && writes === 10, `premise: the run stopped at the 10th stamp write (${res.outcomes[0]?.stopped}; ${writes} writes)`);
  const mid = (await previewUpdate(w.host, [{ def: TAG, plans: next }])).sets[0];
  ok(mid.counts.current === 9 && mid.counts.update === 36, `stop/count premise: the dry run reads 9 members current and 36 out of date (${JSON.stringify(mid.counts)})`);
  const line = applyVerdict(res).lines.find((l) => l.startsWith(`${TAG}: stopped (`)) ?? '';
  ok(line.includes('). 9 variants updated; '), `stop/count finished: the stopped set's line counts the 9 members it finished (${line.slice(0, 160)})`);
}
{
  // The host throws on the 10th member's MARKER clear, the write after its stamp (`finishUpdated`): that member carries
  // its new stamp and still its in-progress marker, so it is not finished, and 9 are. The premise is read off the host:
  // 10 members stamped and exactly one still marked. The dry run is the second witness (#3497): it holds the marker
  // against the stamp, so it reads 9 current and the marked member to update, and the next run finishes it.
  // Mutations: the in-progress marker left out of the stopped set's count (`!dataOf(m, UPDATING_KEY)` dropped) →
  // `stop/count marker`; the dry run reading a marked member by its stamp alone (`unfinished` dropped from the member's
  // state in `update-plan.ts`) → `stop/count marker dry run`.
  const w = await world(TAG, plansOf(TAG), { extraVars: ['space/999'] });
  const next = moveGap(w.plans);
  let clears = 0;
  const pd = (m: any, k: string): string => (m.getSharedPluginData as (a: string, b: string) => string)(NS, k);
  const stampBefore = new Map(membersOf(w.set()).map((m: any) => [m.id, pd(m, STAMP_KEY)] as const));
  for (const m of membersOf(w.set())) {
    const real = m.setSharedPluginData as (ns: string, k: string, v: string) => void;
    m.setSharedPluginData = (ns: string, k: string, v: string) => {
      if (k === UPDATING_KEY && !v && ++clears === 10) throw new Error('in setSharedPluginData: the host stopped');
      real.call(m, ns, k, v);
    };
  }
  const { res } = await confirm(w, [{ def: TAG, plans: next }]);
  ok(!!res.outcomes[0]?.stopped && /the host stopped/.test(res.outcomes[0].stopped!) && clears === 10, `premise: the run stopped at the 10th marker clear (${res.outcomes[0]?.stopped}; ${clears} clears)`);
  const mid = (await previewUpdate(w.host, [{ def: TAG, plans: next }])).sets[0];
  const restamped = membersOf(w.set()).filter((m: any) => pd(m, STAMP_KEY) !== stampBefore.get(m.id));
  const marked = restamped.filter((m: any) => pd(m, UPDATING_KEY)).length;
  ok(restamped.length === 10 && marked === 1,
    `stop/count marker premise: 10 members carry the new stamp and ${marked} of them is still marked in progress (${restamped.length} restamped)`);
  const line = applyVerdict(res).lines.find((l) => l.startsWith(`${TAG}: stopped (`)) ?? '';
  ok(line.includes('). 9 variants updated; '), `stop/count marker: a member stamped but still marked in progress is not counted finished (${line.slice(0, 160)})`);
  const markedName = String(restamped.find((m: any) => pd(m, UPDATING_KEY))?.name ?? '');
  ok(mid.counts.current === 9 && mid.counts.update === 36 && mid.states.some((s) => s.member === markedName && s.state === 'update'),
    `stop/count marker dry run: the dry run reads the member still marked in progress as to update, not current, and agrees with the line's 9 (${JSON.stringify(mid.counts)}; ${markedName})`);
  const { res: again } = await confirm(w, [{ def: TAG, plans: next }]);
  const post = (await previewUpdate(w.host, [{ def: TAG, plans: next }])).sets[0];
  ok(applyVerdict(again).ok && post.counts.current === 45 && membersOf(w.set()).every((m: any) => !pd(m, UPDATING_KEY)),
    `stop/count marker finished: the next run finishes the marked member and clears its marker (${applyVerdict(again).headline}; ${JSON.stringify(post.counts)})`);
}
{
  // #3559: a stop in the run AFTER a marker stop. Run 1 stops on the 10th marker clear, as above, so one member carries
  // its new stamp and still its marker, and the dry run reads 36 to update. Run 2 stops on the 36th stamp write: 35
  // members finished, the marked one among them (its marker came off). Expected, literal: 35, and the dry run after run
  // 2 reads 44 current and 1 to update, the second witness. Mutation: the marker read before the pass left out of the
  // count (the count's rule back to "its stamp changed") → `stop/count after marker` (34).
  const w = await world(TAG, plansOf(TAG), { extraVars: ['space/999'] });
  const next = moveGap(w.plans);
  const pd = (m: any, k: string): string => (m.getSharedPluginData as (a: string, b: string) => string)(NS, k);
  let clears = 0, stamps = 0, phase = 1;
  for (const m of membersOf(w.set())) {
    const real = m.setSharedPluginData as (ns: string, k: string, v: string) => void;
    m.setSharedPluginData = (ns: string, k: string, v: string) => {
      if (phase === 1 && k === UPDATING_KEY && !v && ++clears === 10) throw new Error('in setSharedPluginData: the host stopped');
      if (phase === 2 && k === STAMP_KEY && v && ++stamps === 36) throw new Error('in setSharedPluginData: the host stopped');
      real.call(m, ns, k, v);
    };
  }
  await confirm(w, [{ def: TAG, plans: next }]);
  const marked = membersOf(w.set()).find((m: any) => pd(m, UPDATING_KEY));
  const mid = (await previewUpdate(w.host, [{ def: TAG, plans: next }])).sets[0];
  ok(!!marked && mid.counts.current === 9 && mid.counts.update === 36, `stop/count after marker premise: run 1 leaves one member marked and 36 to update (${JSON.stringify(mid.counts)}; ${String(marked?.name ?? 'none')})`);
  phase = 2;
  const { res } = await confirm(w, [{ def: TAG, plans: next }]);
  const post = (await previewUpdate(w.host, [{ def: TAG, plans: next }])).sets[0];
  ok(!!res.outcomes[0]?.stopped && stamps === 36 && !pd(marked, UPDATING_KEY) && post.counts.current === 44 && post.counts.update === 1,
    `stop/count after marker premise: run 2 stops at the 36th stamp write, the marked member is finished, and the dry run reads 44 current and 1 to update (${stamps} stamps; ${JSON.stringify(post.counts)})`);
  const line = applyVerdict(res).lines.find((l) => l.startsWith(`${TAG}: stopped (`)) ?? '';
  ok(line.includes('). 35 variants updated; ') && (res.outcomes[0]?.updated ?? []).includes(String(marked?.name)),
    `stop/count after marker: run 2's line counts the 35 members it finished, the one a marker stop left among them (${line.slice(0, 160)})`);
}
{
  // #3594, the member never reached: a member to update for drawn damage alone, its stamp already the planned one
  // and no marker. The host throws when the pass marks it in progress, the first write of its update, so the pass never
  // reached it, and the host after the stop looks exactly as it did before. It must not be counted. Expected, literal:
  // 0. Since #3797 the apply marks every member before the set's first write, and that mark is the first write here, so
  // the set stops before anything else. Mutation: that mark dropped → `stop/count damage only` (1).
  const w = await world(TAG);
  const hit = membersOf(w.set())[2]; // a member whose root binds its fill
  const pd = (m: any, k: string): string => (m.getSharedPluginData as (a: string, b: string) => string)(NS, k);
  const blacken = (n: Node): boolean => {
    for (const f of ['fills', 'strokes'] as const) {
      const ps = n[f] as { boundVariables?: { color?: unknown } }[] | undefined;
      if (Array.isArray(ps) && ps.some((p) => p?.boundVariables?.color)) { n[f] = ps.map((p) => (p?.boundVariables?.color ? { ...p, color: { r: 0, g: 0, b: 0 }, opacity: 1 } : p)); return true; }
    }
    return ((n.children as Node[] | undefined) ?? []).some(blacken);
  };
  const blackened = blacken(hit);
  (hit.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, BASELINE_KEY, JSON.stringify({ ...baselineOf(await snapshotMember(hit)), id: String(hit.id) }));
  const stampBefore = pd(hit, STAMP_KEY);
  const pre = await previewUpdate(w.host, [{ def: TAG, plans: w.plans }]);
  const st = pre.sets[0];
  ok(blackened && !!stampBefore && !pd(hit, UPDATING_KEY) && st.counts.update === 1 && st.states.some((s) => s.member === String(hit.name) && s.state === 'update'),
    `stop/count damage only premise: one member reads to update for its drawn damage alone, its stamp current and no marker (${JSON.stringify(st.counts)}; ${String(hit.name)})`);
  const real = hit.setSharedPluginData as (ns: string, k: string, v: string) => void;
  let throws = 0;
  hit.setSharedPluginData = (ns: string, k: string, v: string) => {
    if (k === UPDATING_KEY && v && ++throws === 1) throw new Error('in setSharedPluginData: the host stopped');
    real.call(hit, ns, k, v);
  };
  const res = await applyUpdate(w.host, w.api as any, [{ def: TAG, plans: w.plans }], previewHashOf(pre));
  ok(!!res.outcomes[0]?.stopped && /the host stopped/.test(res.outcomes[0].stopped!) && throws === 1 && pd(hit, STAMP_KEY) === stampBefore && !pd(hit, UPDATING_KEY),
    `stop/count damage only premise: the run stopped as it marked the member, which keeps its stamp and carries no marker (${res.outcomes[0]?.stopped}; ${throws} throws)`);
  const line = applyVerdict(res).lines.find((l) => l.startsWith(`${TAG}: stopped (`)) ?? '';
  ok(line.includes('). 0 variants updated; ') && (res.outcomes[0]?.updated ?? []).length === 0,
    `stop/count damage only: a member to update for damage alone, which the stopped pass never reached, is not counted (${line.slice(0, 160)}; updated ${JSON.stringify(res.outcomes[0]?.updated ?? [])})`);
}

{
  // #3594: the same damage-only shape, but the pass FINISHES one such member before it stops. Two members draw wrong
  // (stamps current, no marker); the host throws on the second marker clear, the last write of the second member's
  // finish, so the first is finished and the second is not. Its stamp did not change and it was not marked before the
  // run, so only the run's own mark coming off says the pass finished it: every member the update configures is marked
  // in progress before the set's first write (`applySet`). Expected, literal: 1, the member whose marker is off.
  // Mutation: the stopped count's rule back to "its stamp changed" → `stop/count damage finished`.
  const w = await world(TAG);
  const pd = (m: any, k: string): string => (m.getSharedPluginData as (a: string, b: string) => string)(NS, k);
  const blacken = (n: Node): boolean => {
    for (const f of ['fills', 'strokes'] as const) {
      const ps = n[f] as { boundVariables?: { color?: unknown } }[] | undefined;
      if (Array.isArray(ps) && ps.some((p) => p?.boundVariables?.color)) { n[f] = ps.map((p) => (p?.boundVariables?.color ? { ...p, color: { r: 0, g: 0, b: 0 }, opacity: 1 } : p)); return true; }
    }
    return ((n.children as Node[] | undefined) ?? []).some(blacken);
  };
  const hits: Node[] = [];
  for (const m of membersOf(w.set())) {
    if (hits.length === 2) break;
    if (!blacken(m)) continue;
    (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, BASELINE_KEY, JSON.stringify({ ...baselineOf(await snapshotMember(m)), id: String(m.id) }));
    hits.push(m);
  }
  const pre = await previewUpdate(w.host, [{ def: TAG, plans: w.plans }]);
  const st = pre.sets[0];
  ok(hits.length === 2 && st.counts.update === 2 && hits.every((h) => !pd(h, UPDATING_KEY) && st.states.some((s) => s.member === String(h.name) && s.state === 'update')),
    `stop/count damage finished premise: two members read to update for their drawn damage alone, stamps current and no marker (${JSON.stringify(st.counts)})`);
  const stampBefore = new Map(hits.map((h) => [h, pd(h, STAMP_KEY)] as const));
  let clears = 0;
  for (const h of hits) {
    const real = h.setSharedPluginData as (ns: string, k: string, v: string) => void;
    h.setSharedPluginData = (ns: string, k: string, v: string) => {
      if (k === UPDATING_KEY && !v && ++clears === 2) throw new Error('in setSharedPluginData: the host stopped');
      real.call(h, ns, k, v);
    };
  }
  const res = await applyUpdate(w.host, w.api as any, [{ def: TAG, plans: w.plans }], previewHashOf(pre));
  const done = hits.filter((h) => !pd(h, UPDATING_KEY));
  ok(!!res.outcomes[0]?.stopped && clears === 2 && done.length === 1 && hits.every((h) => pd(h, STAMP_KEY) === stampBefore.get(h)),
    `stop/count damage finished premise: the run stopped on the second member's marker clear, one member finished, both stamps unchanged (${res.outcomes[0]?.stopped}; ${done.length} finished)`);
  const line = applyVerdict(res).lines.find((l) => l.startsWith(`${TAG}: stopped (`)) ?? '';
  ok(line.includes('). 1 variant updated; ') && JSON.stringify(res.outcomes[0]?.updated ?? []) === JSON.stringify(done.map((h) => String(h.name))),
    `stop/count damage finished: a member updated for damage alone, which the stopped pass finished, is counted (${line.slice(0, 160)}; updated ${JSON.stringify(res.outcomes[0]?.updated ?? [])})`);
}

/* ── version ─────────────────────────────────────────────────────────────────────────────────────────── */
section('version — refused, nothing is written');
{
  const w = await world(TAG, plansOf(TAG), { extraVars: ['space/999'], refuseVersion: true });
  const stamps = membersOf(w.set()).map((m) => (m.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY)).join();
  const { res } = await confirm(w, [{ def: TAG, plans: moveGap(w.plans) }]);
  ok(!!res.refusedAll && /named version could not be saved/.test(res.refusedAll), `version/refused: ${res.refusedAll}`);
  ok(membersOf(w.set()).map((m) => (m.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY)).join() === stamps, 'version/nothing written: no member was touched');
}

/* ── apply, guarded ──────────────────────────────────────────────────────────────────────────────────── */
section('apply, guarded — a set the dry run refuses is not written, and only Prism3\'s own members are deprecated (#2328 review)');
/** Every member as the file holds it: its name, description, plugin data, and each child's id and bindings. */
const dumpSet = (set: Node): string => JSON.stringify(membersOf(set).map((m) => [m.name, m.description ?? '', [...((m._pluginData as Map<string, string>) ?? new Map())],
  (m.findAll as () => Node[])().map((k) => [k.name, k.id, k.boundVariables, k.fills])]));
{
  const w = await world(TAG, plansOf(TAG), { extraVars: ['space/999'] });
  // Two members on one planned coordinate, both Prism3's: the dry run refuses the set rather than pick one.
  const [a, b] = [membersOf(w.set())[5], membersOf(w.set())[6]];
  b.name = a.name;
  const next = moveGap(w.plans);
  const pre = await previewUpdate(w.host, [{ def: TAG, plans: next }]);
  ok(pre.sets[0]?.blockers.some((x) => /share the coordinate/.test(x)), `premise: the dry run refuses the set (${pre.sets[0]?.blockers[0]?.slice(0, 60)})`);
  const before = dumpSet(w.set());
  // A throw is a failure of this arm too, by name: an apply that goes ahead on a blocked set can die mid-write on it.
  let res: Awaited<ReturnType<typeof applyUpdate>>;
  try { res = await applyUpdate(w.host, w.api as any, [{ def: TAG, plans: next }], previewHashOf(pre)); }
  catch (err) { res = { outcomes: [{ def: TAG, set: TAG, refused: undefined, updated: ['(threw)'], added: 0, renamed: 0, deprecated: [], skipped: [], kept: [], unrecorded: [], handEdits: 'keep', identity: [], content: [], misses: [], stopped: String((err as Error).message) }], missing: [], refused: [] }; }
  const o = res.outcomes[0];
  ok(!!o?.refused && /share the coordinate/.test(o.refused) && o.updated.length === 0 && dumpSet(w.set()) === before && w.api._versions.length === 0 && !applyVerdict(res).ok,
    `apply/blocked: the set is refused with the dry run's reason, every member byte-identical, no version saved (${o?.refused?.slice(0, 70) ?? `not refused${o?.stopped ? `: the apply threw (${o.stopped.slice(0, 80)})` : ''}`}; ${w.api._versions.length} versions; ${applyVerdict(res).headline})`);
}
{
  const w = await world(TAG);
  const pd = (n: Node, k: string): string => (n.getSharedPluginData as (a: string, b: string) => string)(NS, k);
  const put = (n: Node, k: string, v: string): void => (n.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, k, v);
  const [orig, dup, own] = [membersOf(w.set())[3], membersOf(w.set())[4], membersOf(w.set())[5]];
  // A Figma Duplicate of the original (its stamp and record copied, its own id), renamed off the plan; and a
  // member a designer made, unstamped, off the plan too.
  for (const k of [STAMP_KEY, BASELINE_KEY]) put(dup, k, pd(orig, k));
  dup.name = String(dup.name).replace(/size=\w+/, 'size=huge');
  for (const k of [STAMP_KEY, BASELINE_KEY]) put(own, k, '');
  own.name = String(own.name).replace(/size=\w+/, 'size=giant');
  dup.description = 'Designer copy.';
  own.description = 'Hand-made.';
  const keep = (n: Node): string => JSON.stringify([n.description, pd(n, STAMP_KEY), pd(n, BASELINE_KEY)]);
  const [dupBefore, ownBefore] = [keep(dup), keep(own)];
  // The plan drops the original's coordinate.
  const fewer = w.plans.filter((p) => planComponentName(p) !== String(orig.name));
  ok(fewer.length === w.plans.length - 1, 'premise: the plan drops exactly the original\'s coordinate');
  const { res } = await confirm(w, [{ def: TAG, plans: fewer }]);
  const o = res.outcomes[0];
  const retained = JSON.parse(pd(w.set(), RETAINED_KEY) || '[]') as string[];
  ok(JSON.stringify(o?.deprecated) === JSON.stringify([String(orig.name)]) && String(orig.description ?? '').startsWith(DEPRECATED_MARK)
    && JSON.stringify(retained) === JSON.stringify([String(orig.name)]) && keep(dup) === dupBefore && keep(own) === ownBefore,
    `apply/copy: only the original is marked deprecated; the duplicate and the hand-made member keep their description, stamp and record (${JSON.stringify(o?.deprecated)}; ${JSON.stringify(retained)}; dup ${keep(dup) === dupBefore ? 'kept' : 'changed'}, own ${keep(own) === ownBefore ? 'kept' : 'changed'})`);
}

/* ── agree ───────────────────────────────────────────────────────────────────────────────────────────── */
section('agree — every set the apply refuses, the dry run listed as a blocker (#2592)');
/** The arm's ground truth is the apply's own outcome, read off the confirmed run, and the file read off the shim: a
 *  set it refused must carry that reason among the dry run's blockers, and say so in the dry run's own words. */
const agrees = async (w: World, targets: UpdateTarget[], ledger?: Parameters<typeof previewUpdate>[3]) => {
  const pre = await previewUpdate(w.host, targets, undefined, ledger);
  const before = dumpSet(w.set());
  let res: Awaited<ReturnType<typeof applyUpdate>>;
  try { res = await applyUpdate(w.host, w.api as any, targets, previewHashOf(pre), ledger ? { ledger } : {}); }
  catch (err) { return { pre, refused: [] as string[], unlisted: [`the apply threw: ${String((err as Error).message).slice(0, 80)}`], untouched: false }; }
  const refused = res.outcomes.filter((o) => o.refused).map((o) => o.set);
  const unlisted = res.outcomes.filter((o) => o.refused).filter((o) => {
    const p = pre.sets.find((x) => x.set === o.set);
    return !p || p.blockers.join('; ') !== o.refused || !previewVerdict(pre).lines.some((l) => l.startsWith(`${o.set}: can't be checked.`) && l.includes(o.refused!));
  }).map((o) => `${o.set}: ${o.refused}`);
  return { pre, refused, unlisted, untouched: dumpSet(w.set()) === before && w.api._versions.length === 0 };
};
{
  // The live case: an Accordion built while its icon axis was `position`, against a ledger with no entry for it. The
  // axis reads as removed and `icon position` as added, so half the members collapse.
  const w = await world('accordion');
  for (const m of membersOf(w.set())) m.name = String(m.name).replace('icon position=', 'position=');
  const r = await agrees(w, [{ def: 'accordion', plans: w.plans }], []);
  ok(r.refused.length === 1 && r.unlisted.length === 0 && r.untouched && /collapse/.test(r.pre.sets[0]?.blockers.join() ?? ''),
    `agree/collapse: the apply refuses the set, and the dry run listed that reason as its blocker (${r.refused.length} refused; unlisted ${JSON.stringify(r.unlisted).slice(0, 160)}; ${r.pre.sets[0] ? previewLine(r.pre.sets[0]).slice(0, 120) : 'no set'})`);
}
{
  // A declared rename that would give Prism3's member the name a hand-made member holds.
  const w = await world(TAG);
  const ours = membersOf(w.set()).find((m) => String(m.name).includes('size=small') && String(m.name).includes('state=rest'))!;
  const at = String(ours.name);
  const theirs = membersOf(w.set()).find((m) => String(m.name) === at.replace('size=small', 'size=medium'))!;
  ours.name = at.replace('size=small', 'size=sm');
  theirs.name = at;
  for (const k of [STAMP_KEY, BASELINE_KEY]) (theirs.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, k, '');
  const r = await agrees(w, [{ def: TAG, plans: w.plans }], [{ def: TAG, kind: 'value', axis: 'size', from: 'sm', to: 'small', issue: 2265 }]);
  ok(r.refused.length === 1 && r.unlisted.length === 0 && r.untouched,
    `agree/rename onto a name: the apply refuses the set, and the dry run listed that reason as its blocker (${r.refused.length} refused; unlisted ${JSON.stringify(r.unlisted).slice(0, 160)})`);
}

{
  // WHAT THE FILE LACKS (#2601): a variable the plan binds, a text style it names, a component it swaps to, and a font
  // that will not load. Each was the apply's preflight alone, so a confirmed apply refused a set the dry run had listed
  // with no blocker. Each world is built whole, then the plan (or the host) asks for something the file does not have.
  const swapTo = (plans: AnatomyPlan[], to: string): AnatomyPlan[] => plans.map((p) => {
    const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
    const walk = (n: { swapTarget?: string; children?: unknown[] }): void => { if (n.swapTarget === SWAP_TARGET) n.swapTarget = to; for (const c of (n.children ?? []) as (typeof n)[]) walk(c); };
    walk(q.root as never);
    return q;
  });
  const restyle = (plans: AnatomyPlan[], to: string): AnatomyPlan[] => plans.map((p) => JSON.parse(JSON.stringify(p).replaceAll(`"${planTextStyles(p.root)[0]}"`, `"${to}"`)) as AnatomyPlan);
  const cases: { name: string; def: string; mk: (w: World) => AnatomyPlan[]; says: RegExp }[] = [
    { name: 'variable', def: TAG, mk: (w) => moveGap(w.plans), says: /variable Prism3 binds is not in this file \(space\/999\)/ },
    { name: 'text style', def: TAG, mk: (w) => restyle(w.plans, 'label/absent'), says: /text style not in this file: label\/absent/ },
    { name: 'swap target', def: 'button', mk: (w) => swapTo(w.plans, 'icon/absent'), says: /component Prism3 swaps to is not in this file: icon\/absent/ },
    { name: 'font', def: TAG, mk: (w) => {
      const real = w.api.loadFontAsync as (f: { family: string; style: string }) => Promise<void>;
      w.api.loadFontAsync = (w.host as { loadFontAsync?: unknown }).loadFontAsync = async (f: { family: string; style: string }) => { if (f.family === STYLE_FONT.family && f.style === STYLE_FONT.style) throw new Error('not installed'); return real(f); };
      return w.plans;
    }, says: /fonts: Inter Semi Bold will not load/ },
  ];
  // #3713 (D3721.6 b): a swap-target list is cut by SET. Five targets over four sets the file lacks (two in zz-a): the line
  // keeps every target of the first three sets, grouped by set in the order the plans first name them, and counts the
  // fourth set, so Studio's "…, and 1 more" names one more set. Cut by target, it read "…, and 2 more".
  {
    const five = ['zz-a/1', 'zz-a/2', 'zz-b/1', 'zz-c/1', 'zz-d/1'];
    const w = await world('button', plansOf('button'));
    const plans = w.plans.map((p, i) => swapTo([p], five[i % five.length]!)[0]!);
    const r = await agrees(w, [{ def: 'button', plans }]);
    const line = r.pre.sets[0]?.blockers.find((b) => b.startsWith('component')) ?? '';
    ok(plans.length >= five.length && line === 'components Prism3 swaps to are not in this file: zz-a/2, zz-a/1, zz-b/1, zz-c/1, and 1 more',
      `agree/file swap targets over four sets: the list keeps the first three sets' targets and counts one more set (${plans.length} plans; ${line || r.pre.sets[0]?.blockers.join('; ') || 'none'})`);
  }
  for (const c of cases) {
    const w = await world(c.def, plansOf(c.def), c.name === 'font' ? { looseHost: 'patches loadFontAsync so one font will not load' } : {});
    const r = await agrees(w, [{ def: c.def, plans: c.mk(w) }]);
    ok(r.refused.length === 1 && r.unlisted.length === 0 && r.untouched && c.says.test(r.pre.sets[0]?.blockers.join('; ') ?? ''),
      `agree/file ${c.name}: the apply refuses the set, and the dry run listed that reason as its blocker (${r.refused.length} refused; unlisted ${JSON.stringify(r.unlisted).slice(0, 160)}; blockers: ${r.pre.sets[0]?.blockers.join('; ').slice(0, 120) || 'none'})`);
  }
}

{
  // The refusal Adopt exists to clear (#2603 review): the axes change over a member Prism3 did not build. The dry run
  // blocks the update on it; Adopt must not be blocked by it, or the set is stuck.
  const w = await world('accordion');
  for (const m of membersOf(w.set())) m.name = String(m.name).replace('icon position=', 'position=');
  const theirs = membersOf(w.set())[1]!;
  for (const k of [STAMP_KEY, BASELINE_KEY]) (theirs.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, k, '');
  const targets = [{ def: 'accordion', plans: w.plans }];
  const pre = (await previewUpdate(w.host, targets)).sets[0];
  ok(!!pre && pre.blockers.length === 1 && /axes change/.test(pre.blockers[0]!), `premise: the dry run blocks the axis change over one unstamped member (${pre?.blockers.join('; ')})`);
  const a = await adoptMembers(w.host, targets);
  const post = (await previewUpdate(w.host, targets)).sets[0];
  ok(a.refused.length === 0 && a.sets[0]?.adopted === 1 && !!post && post.blockers.length === 0 && post.unstamped.length === 0,
    `adopt/axis change: Adopt claims the one member the axis change blocked on, and the next dry run has no blocker (${a.sets[0]?.adopted ?? 0} adopted; refused ${JSON.stringify(a.refused).slice(0, 160)}; after: ${post?.blockers.join('; ') || 'none'})`);
}

section('display rename — a set built while an axis had another Figma name updates in place, every id kept (#2592)');
for (const old of ['position', 'iconPosition']) {
  // Built from #2534 before it merged: the axis the def now shows as `icon position` was `position`, then `iconPosition`.
  // The engine's own ledger (`COMPONENT_RENAMES`) is what the update reads; the names expected are the test's own.
  const w = await world('accordion');
  for (const m of membersOf(w.set())) m.name = String(m.name).replace('icon position=', `${old}=`);
  const before = identityOf(w.set());
  const n = before.members.size;
  ok(n === 48 && [...before.members.keys()].every((k) => k.includes(`${old}=`)), `premise: the set holds ${n} members on ${old}`);
  const { pre, res } = await confirm(w, [{ def: 'accordion', plans: w.plans }]);
  const p = pre.sets[0];
  ok(!!p && !p.blockers.length && p.counts.rename === n && p.counts.add === 0 && p.counts.drop === 0 && previewLine(p).includes(`${n} to rename`),
    `display rename/${old} dry run: ${n} to rename, nothing to add or mark deprecated, no blocker (${p ? previewLine(p).slice(0, 160) : 'no set'})`);
  const after = identityOf(w.set());
  const kept = [...before.members].every(([name, b]) => {
    const a = after.members.get(name.replace(`${old}=`, 'icon position='));
    return !!a && a.key === b.key && a.id === b.id;
  });
  ok(applyVerdict(res).ok && res.outcomes[0]?.renamed === n && after.members.size === n && kept,
    `display rename/${old} in place: every member renamed onto icon position, its key and id kept (${res.outcomes[0]?.renamed}; ${after.members.size}; ${applyVerdict(res).headline}; ${res.outcomes[0]?.refused ?? ''})`);
  const post = (await previewUpdate(w.host, [{ def: 'accordion', plans: w.plans }])).sets[0];
  ok(post?.counts.current === n, `display rename/${old} current: every member reads current after (${JSON.stringify(post?.counts)})`);
}

/* ── status ──────────────────────────────────────────────────────────────────────────────────────────── */
// #2751 (owner Q354): error left the checkbox and switch controls' STATE axis for the fields' `status` axis. A file
// built before holds `state=error` members and no `status` axis; the update must move each error member onto
// `status=error, state=rest` IN PLACE, so an instance a designer placed at error keeps pointing at the same node and
// still shows error, and give every other member `status=default`. The ledger the update reads is the engine's own
// (`COMPONENT_RENAMES`, the default); the old names, the new names and the counts are the test's own literals.
//
// WHAT "A PLACED INSTANCE KEEPS SHOWING IT" IS HERE. A Figma instance tracks its main component by id, and reads its
// variant properties off that main's name. The shim's `createInstance` copies a name descriptor rather than linking
// the node, so the instance is modelled as Figma holds it: the main's NODE, captured before the update. The proof is
// that node: still in the set, same id and key, now named at `status=error`, and still drawing the danger edge. What
// the shim cannot show is Figma's own override layer on a placed Row whose nested control was switched to error by
// hand; that instance points at the same member node, so it rides the same rename, and is named as unverified.
//
// Mutation: the two `move` entries dropped from `COMPONENT_RENAMES` → `status/<def> dry run`, `status/<def> placed`.
section('status — a control built with an error STATE moves onto the status axis in place, every placed error instance kept (#2751)');
for (const [def, errOld, errNew, n, add] of [
  ['checkbox-control', 'selection=checked, size=medium, state=error', 'selection=checked, status=error, size=medium, state=rest', 54, 36],
  ['switch-control', 'selection=on, size=medium, state=error', 'selection=on, status=error, size=medium, state=rest', 24, 16],
] as const) {
  const w = await world(def);
  const set = w.set();
  // The file as an earlier build left it: five states plus `error`, no `status` segment. Members at status=error and a
  // state other than rest did not exist; the rest-state one WAS the error member.
  (set as { children: Node[] }).children = membersOf(set).filter((m) => !/status=error/.test(String(m.name)) || /state=rest$/.test(String(m.name)));
  for (const m of membersOf(set)) {
    const nm = String(m.name);
    m.name = /status=error/.test(nm) ? nm.replace(', status=error', '').replace('state=rest', 'state=error') : nm.replace(', status=default', '');
  }
  const names = membersOf(set).map((m) => String(m.name));
  ok(names.length === n && names.includes(errOld) && !names.some((x) => x.includes('status=')),
    `premise: ${def} holds the ${n} members of the old set, ${errOld} among them, none with a status (${names.length})`);
  // THE PLACED INSTANCE: the main it points at, captured before the update. And its edge, read off the node.
  const placed = membersOf(set).find((m) => m.name === errOld)!;
  const placedId = String(placed.id), placedKey = String(placed.key);
  const vars = await w.api.variables.getLocalVariablesAsync() as { id: string; name: string }[];
  const strokeOf = (m: Node): string | undefined => {
    const box = def === 'switch-control' ? childNamed(m, 'track') ?? m : m;
    const id = ((box.strokes as { boundVariables?: { color?: { id?: string } } }[] | undefined) ?? [])[0]?.boundVariables?.color?.id;
    // The variable's path below its collection (the shim names it `<collection>/color/…`, as the host shows it).
    return vars.find((v) => v.id === id)?.name.replace(/^.*?(?=color\/)/, '');
  };
  ok(strokeOf(placed) === 'color/border/danger', `premise: the ${def} member at ${errOld} draws the danger edge (${strokeOf(placed)})`);
  const before = identityOf(set);
  const { pre, res } = await confirm(w, [{ def, plans: w.plans }]);
  const p = pre.sets[0];
  const moved = p?.renames.find((r) => r.from === errOld);
  ok(!!p && !p.blockers.length && p.counts.rename === n && p.counts.add === add && p.counts.drop === 0 && moved?.to === errNew,
    `status/${def} dry run: all ${n} renamed in place (${errOld} → ${errNew}), ${add} added, none dropped or blocked (${p ? `${p.counts.rename} renamed, ${p.counts.add} added, ${p.counts.drop} dropped; ${moved ? `${moved.from} → ${moved.to}` : 'the error member not renamed'}; ${p.blockers.join('; ') || 'no blockers'}` : 'no set'})`);
  ok(applyVerdict(res).ok && res.outcomes[0]?.renamed === n && res.outcomes[0]?.added === add,
    `status/${def} apply: ${applyVerdict(res).headline} (${res.outcomes[0]?.renamed} renamed, ${res.outcomes[0]?.added} added${res.outcomes[0]?.refused ? `; ${res.outcomes[0].refused}` : ''})`);
  const now = membersOf(w.set()).find((m) => String(m.id) === placedId);
  ok(!!now && now === placed && String(now.name) === errNew && String(now.key) === placedKey && strokeOf(now) === 'color/border/danger' && !String(now.description ?? '').startsWith(DEPRECATED_MARK),
    `status/${def} placed: the node a placed error instance points at is still in the set, its id and key kept, now ${errNew}, still drawing the danger edge (${now ? `${String(now.name)}, ${strokeOf(now)}` : 'gone'})`);
  const after = identityOf(w.set());
  const lost = [...before.members].filter(([, b]) => ![...after.members.values()].some((a) => a.key === b.key && a.id === b.id)).map(([nm]) => nm);
  ok(lost.length === 0 && after.members.size === n + add, `status/${def} keys: every member the file held keeps its key and id, and the set holds ${n + add} (${after.members.size}; lost ${lost.join(', ') || 'none'})`);
  const defs = w.set().componentPropertyDefinitions as Record<string, { type: string; variantOptions?: string[] }>;
  ok(JSON.stringify(defs.status?.variantOptions) === JSON.stringify(['default', 'error']) && !(defs.state?.variantOptions ?? []).includes('error'),
    `status/${def} properties: the set offers status [default, error] and no state=error (status ${JSON.stringify(defs.status?.variantOptions)}, state ${JSON.stringify(defs.state?.variantOptions)})`);
  const post = (await previewUpdate(w.host, [{ def, plans: w.plans }])).sets[0];
  ok(post?.counts.current === n + add, `status/${def} current: every member reads current after (${JSON.stringify(post?.counts)})`);
}

/* ── badge style ─────────────────────────────────────────────────────────────────────────────────────── */
// #3199 (owner decisions Q2 A): Badge gained an authoring `style` axis, `contained | inline`, contained first. A file
// built before holds the 40 members with no `style` segment. The update must give every one of them `style=contained`
// IN PLACE, each keeping its id and key, so every instance placed in another file keeps pointing at it, and keep a
// designer's hand edit on a member it renames; then it builds the 10 inline members beside them. Nothing left the
// projection, so no ledger entry is involved: an added axis lands at the plan's first value (`update-plan.ts`). The
// counts, the names and the edited text are the test's own literals.
//
// Mutation: `inline` led the axis (`style: ['inline', 'contained']`) → `badge style/dry run` (the 40 land on
// style=inline, where only 10 members exist, so they are not all renamed and some are dropped).
section('badge style — the 40 contained members gain style=contained in place, ids and a hand edit kept, and the 10 inline members are built (#3199)');
{
  const w = await world('badge');
  const set = w.set();
  const OLD = 'type=status, emphasis=subtle, tone=success, size=medium';
  const NEW = 'type=status, style=contained, emphasis=subtle, tone=success, size=medium';
  // The file as main built it before #3199: the contained members only, and no `style` segment in any name.
  (set as { children: Node[] }).children = membersOf(set).filter((m) => !/style=inline/.test(String(m.name)));
  for (const m of membersOf(set)) m.name = String(m.name).split(', ').filter((x) => !x.startsWith('style=')).join(', ');
  const names = membersOf(set).map((m) => String(m.name));
  ok(names.length === 40 && names.includes(OLD) && !names.some((x) => x.includes('style=')),
    `premise: badge holds the 40 members of the old set, ${OLD} among them, none with a style (${names.length})`);
  // A designer's hand edit on a member the update renames: the label's bound ink replaced by a red typed by hand. (Not the
  // text itself: the label's characters are bound to the set's `label` property, which every member shares.)
  const edited = membersOf(set).find((m) => String(m.name) === OLD)!;
  const editedId = String(edited.id), editedKey = String(edited.key);
  const RED = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 1, g: 0, b: 0 } }];
  childNamed(edited, 'label').fills = JSON.parse(JSON.stringify(RED));
  const before = identityOf(set);
  const { pre, res } = await confirm(w, [{ def: 'badge', plans: w.plans }]);
  const p = pre.sets[0];
  const moved = p?.renames.find((r) => r.from === OLD);
  ok(!!p && !p.blockers.length && p.counts.rename === 40 && p.counts.add === 10 && p.counts.drop === 0 && moved?.to === NEW,
    `badge style/dry run: all 40 renamed in place (${OLD} → ${NEW}), 10 added, none dropped or blocked (${p ? `${p.counts.rename} renamed, ${p.counts.add} added, ${p.counts.drop} dropped; ${moved ? `${moved.from} → ${moved.to}` : 'the edited member not renamed'}; ${p.blockers.join('; ') || 'no blockers'}` : 'no set'})`);
  ok(applyVerdict(res).ok && res.outcomes[0]?.renamed === 40 && res.outcomes[0]?.added === 10,
    `badge style/apply: ${applyVerdict(res).headline} (${res.outcomes[0]?.renamed} renamed, ${res.outcomes[0]?.added} added${res.outcomes[0]?.refused ? `; ${res.outcomes[0].refused}` : ''})`);
  const now = membersOf(w.set()).find((m) => String(m.id) === editedId);
  const nowInk = now ? JSON.stringify(childNamed(now, 'label').fills) : 'gone';
  ok(!!now && now === edited && String(now.name) === NEW && String(now.key) === editedKey && nowInk === JSON.stringify(RED),
    `badge style/hand edit: the edited member is still in the set, its id and key kept, now ${NEW}, and its label keeps the red typed by hand (${now ? `${String(now.name)}, ${nowInk}` : 'gone'})`);
  const after = identityOf(w.set());
  const lost = [...before.members].filter(([, b]) => ![...after.members.values()].some((a) => a.key === b.key && a.id === b.id)).map(([nm]) => nm);
  const allNames = membersOf(w.set()).map((m) => String(m.name));
  ok(lost.length === 0 && after.members.size === 50 && allNames.filter((x) => x.includes('style=contained')).length === 40 && allNames.filter((x) => x.includes('style=inline')).length === 10,
    `badge style/keys: every member the file held keeps its key and id, and the set holds 40 contained and 10 inline (${after.members.size}; lost ${lost.join(', ') || 'none'})`);
  const defs = w.set().componentPropertyDefinitions as Record<string, { type: string; variantOptions?: string[] }>;
  ok(JSON.stringify(defs.style?.variantOptions) === JSON.stringify(['contained', 'inline']),
    `badge style/properties: the set offers style [contained, inline] (${JSON.stringify(defs.style?.variantOptions)})`);
}

// The List and List.Item plans without the `x-small` members (#3330): the shape every file built before #3330 holds, and
// the shape the earlier list migrations below update between. The x-small step has its own arm (`published/list x-small`).
const pre3330 = (id: string): AnatomyPlan[] => plansOf(id).filter((p) => String(p.size) !== 'x-small');

section('list marker column — a file built at the old 24/32/40 column updates in place to 20/24/32 for bullet and number (#2727, Q340 A)');
{
  // The file as main built it before Q340: every type's marker column at space/300, 400, 500 (24/32/40px). The
  // literals are the test's own; the plan it updates to is the engine's current one.
  const OLD: Record<string, string> = { small: 'space/300', medium: 'space/400', large: 'space/500' };
  const NEXT: Record<string, Record<string, string>> = {
    unordered: { small: 'space/250', medium: 'space/300', large: 'space/400' },
    ordered: { small: 'space/250', medium: 'space/300', large: 'space/400' },
    // #3155 (Q3155.2 A) moved the icon column to 32/40/48, so every type now updates from the pre-Q340 file.
    icon: { small: 'space/400', medium: 'space/500', large: 'space/600' },
  };
  const atOld = pre3330('list-item').map((p) => {
    const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
    (planChild(q.root, 'markerBox').bound as Record<string, string>).width = OLD[q.size!];
    return q;
  });
  const w = await world('list-item', atOld, { extraVars: ['space/250', 'space/075', 'space/100', 'space/600'] });
  const typeOf = (m: Node) => /(?:^|, )type=(\w+)/.exec(String(m.name))?.[1] ?? '';
  const sizeOf = (m: Node) => /(?:^|, )size=(\w+)/.exec(String(m.name))?.[1] ?? '';
  const ids = new Map<string, string>();
  for (const v of ['space/250', 'space/300', 'space/400', 'space/500', 'space/600']) ids.set(await varIdOf(w, v), v);
  const columnOf = (m: Node) => ids.get((childNamed(m, 'markerBox').boundVariables as Record<string, { id: string }>).width?.id) ?? 'none';
  ok(membersOf(w.set()).length === 9 && membersOf(w.set()).every((m) => columnOf(m) === OLD[sizeOf(m)]),
    `premise: the 9 members carry the old column, space/300, 400, 500 by size in every type (${membersOf(w.set()).map(columnOf).join(', ')})`);
  const before = identityOf(w.set());
  const plans = pre3330('list-item');
  const { pre, res } = await confirm(w, [{ def: 'list-item', plans }]);
  const p = pre.sets[0];
  ok(!!p && !p.blockers.length && p.counts.update === 9 && p.counts.current === 0 && p.counts.add === 0 && p.counts.drop === 0,
    `list column/dry run: all 9 members to update (bullet and number to Q340 A's column, icon to #3155's), nothing added or dropped (${JSON.stringify(p?.counts)})`);
  const after = identityOf(w.set());
  const moved = [...before.members].filter(([name, b]) => after.members.get(name)?.key !== b.key || after.members.get(name)?.id !== b.id).map(([n]) => n);
  const kidsMoved = [...before.members].flatMap(([name, b]) => [...b.kids].filter(([path, id]) => after.members.get(name)?.kids.get(path) !== id).map(([path]) => `${name}/${path}`));
  ok(applyVerdict(res).ok && moved.length === 0 && kidsMoved.length === 0 && after.members.size === 9,
    `list column/in place: every member and child keeps its key and id (${applyVerdict(res).headline}; ${moved.length} members, ${kidsMoved.length} children moved)`);
  const wrong = membersOf(w.set()).filter((m) => columnOf(m) !== NEXT[typeOf(m)]?.[sizeOf(m)]).map((m) => `${m.name}: ${columnOf(m)}`);
  ok(wrong.length === 0, `list column/written: bullet and number bind space/250, 300, 400 (20/24/32px), icon space/400, 500, 600 (32/40/48px) (${wrong.slice(0, 3).join('; ')})`);
  const post = (await previewUpdate(w.host, [{ def: 'list-item', plans }])).sets[0];
  ok(post?.counts.current === 9, `list column/current: every member reads current after (${JSON.stringify(post?.counts)})`);
  // THE LIST holds nested List.Item instances and binds no column of its own, so its items show the new column from
  // their main once List.Item is updated (above); the shim's instances are stubs, so that part is Figma's and not
  // measured here. What this PR moves in the List's own plan is the nested-list code note, which the plan carries:
  // a List built with main's note updates in place to the new one, every key and id kept.
  const OLD_NOTE = 'Nested lists — a <ul> or <ol> inside an <li> indents by one marker column and uses the same size. Not drawn in Figma.';
  const listOld = pre3330('list').map((q) => JSON.parse(JSON.stringify(q).replace(/Nested lists — [^"]*?Not drawn in Figma\./g, OLD_NOTE)) as AnatomyPlan);
  ok(JSON.stringify(listOld) !== JSON.stringify(pre3330('list')), 'premise: the List built with the old nested-list note differs from the current plan');
  // Since #2683 every List plan carries per-item `nestOverrides` (each item's number), so List.Item's TEXT properties are
  // declared on the host, as in `overrides/…` below; without them the build misses every override and `world()` throws.
  const lw = await world('list', listOld, { componentProps: { 'list-item': { 'label#7:1': { type: 'TEXT', defaultValue: 'List item' }, 'number#7:2': { type: 'TEXT', defaultValue: '1.' } } } });
  const lbefore = identityOf(lw.set());
  const lplans = pre3330('list');
  const l = await confirm(lw, [{ def: 'list', plans: lplans }]);
  const lafter = identityOf(lw.set());
  const lmoved = [...lbefore.members].filter(([name, b]) => lafter.members.get(name)?.key !== b.key || lafter.members.get(name)?.id !== b.id).length;
  const lpost = (await previewUpdate(lw.host, [{ def: 'list', plans: lplans }])).sets[0];
  ok(!l.pre.sets[0].blockers.length && l.pre.sets[0].counts.add === 0 && l.pre.sets[0].counts.drop === 0 && applyVerdict(l.res).ok && lmoved === 0 && lafter.members.size === 9 && lpost?.counts.current === 9,
    `list column/List: the List set updates in place to the new note, nothing added or dropped, every member's key and id kept, all 9 current after (${JSON.stringify(l.pre.sets[0].counts)}; ${applyVerdict(l.res).headline}; ${lmoved} moved)`);
}

section('list spacing — a file built before #3155 updates in place: the wider gap, the smaller bullet, the wider icon column');
{
  // The file as main built it before #3155: List.Item's bullet bound to the radio dot (control/size/*/dot) and its icon
  // column at space/300, 400, 500 (24/32/40px); the List's item gap at space/100, 150, 200 (8/12/16px). The literals are
  // the test's own; the plans it updates to are the engine's current ones.
  const RUNG: Record<string, string> = { small: 'sm', medium: 'md', large: 'lg' };
  const OLD_ICON: Record<string, string> = { small: 'space/300', medium: 'space/400', large: 'space/500' };
  const NEW_ICON: Record<string, string> = { small: 'space/400', medium: 'space/500', large: 'space/600' };
  const NEW_BULLET: Record<string, string> = { small: 'space/075', medium: 'space/100', large: 'space/100' };
  const atMain = pre3330('list-item').map((p) => {
    const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
    const type = (q.coord as Record<string, string>).type, box = planChild(q.root, 'markerBox');
    if (type === 'icon') (box.bound as Record<string, string>).width = OLD_ICON[q.size!];
    if (type === 'unordered') { const b = planChild(box, 'bullet').bound as Record<string, string>; b.width = b.height = `control/size/${RUNG[q.size!]}/dot`; }
    return q;
  });
  ok(JSON.stringify(atMain) !== JSON.stringify(pre3330('list-item')), 'premise: the List.Item built as main had it differs from the current plan');
  const w = await world('list-item', atMain, { extraVars: ['space/075', 'space/100', 'space/600'] });
  const typeOf = (m: Node) => /(?:^|, )type=(\w+)/.exec(String(m.name))?.[1] ?? '';
  const sizeOf = (m: Node) => /(?:^|, )size=(\w+)/.exec(String(m.name))?.[1] ?? '';
  const ids = new Map<string, string>();
  for (const v of ['space/075', 'space/100', 'space/250', 'space/300', 'space/400', 'space/500', 'space/600', 'control/size/sm/dot', 'control/size/md/dot', 'control/size/lg/dot']) ids.set(await varIdOf(w, v), v);
  const boundOf = (n: Node | undefined, f: string) => ids.get(((n?.boundVariables ?? {}) as Record<string, { id: string }>)[f]?.id) ?? 'none';
  const before = identityOf(w.set());
  const plans = pre3330('list-item');
  const { pre, res } = await confirm(w, [{ def: 'list-item', plans }]);
  const p = pre.sets[0];
  ok(!!p && !p.blockers.length && p.counts.update === 6 && p.counts.current === 3 && p.counts.add === 0 && p.counts.drop === 0,
    `list spacing/dry run: the 3 bullet and 3 icon members to update, the 3 number members current, nothing added or dropped (${JSON.stringify(p?.counts)})`);
  const after = identityOf(w.set());
  const moved = [...before.members].filter(([name, b]) => after.members.get(name)?.key !== b.key || after.members.get(name)?.id !== b.id).map(([n]) => n);
  const kidsMoved = [...before.members].flatMap(([name, b]) => [...b.kids].filter(([path, id]) => after.members.get(name)?.kids.get(path) !== id).map(([path]) => `${name}/${path}`));
  ok(applyVerdict(res).ok && moved.length === 0 && kidsMoved.length === 0 && after.members.size === 9,
    `list spacing/in place: every List.Item member and child keeps its key and id (${applyVerdict(res).headline}; ${moved.length} members, ${kidsMoved.length} children moved)`);
  const wrong = membersOf(w.set()).flatMap((m) => {
    const box = childNamed(m, 'markerBox'), t = typeOf(m), z = sizeOf(m);
    if (t === 'icon' && boundOf(box, 'width') !== NEW_ICON[z]) return [`${m.name}: column ${boundOf(box, 'width')}`];
    if (t === 'unordered') { const b = childNamed(box, 'bullet'); if (boundOf(b, 'width') !== NEW_BULLET[z] || boundOf(b, 'height') !== NEW_BULLET[z]) return [`${m.name}: bullet ${boundOf(b, 'width')}`]; }
    return [];
  });
  ok(wrong.length === 0, `list spacing/written: the bullet binds space/075, 100, 100 (6/8/8px) and the icon column space/400, 500, 600 (32/40/48px) (${wrong.slice(0, 3).join('; ') || 'all 9'})`);
  const post = (await previewUpdate(w.host, [{ def: 'list-item', plans }])).sets[0];
  ok(post?.counts.current === 9, `list spacing/current: every List.Item member reads current after (${JSON.stringify(post?.counts)})`);

  // THE LIST: built at main's 8/12/16 gap, on the slot and the container, it updates in place to 12/16/20.
  const OLD_GAP: Record<string, string> = { small: 'space/100', medium: 'space/150', large: 'space/200' };
  const NEW_GAP: Record<string, string> = { small: 'space/150', medium: 'space/200', large: 'space/250' };
  const listMain = pre3330('list').map((p) => {
    const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
    (q.root.bound as Record<string, string>).itemSpacing = OLD_GAP[q.size!];
    (planChild(q.root, 'items').bound as Record<string, string>).itemSpacing = OLD_GAP[q.size!];
    return q;
  });
  ok(JSON.stringify(listMain) !== JSON.stringify(pre3330('list')), 'premise: the List built at the old gap differs from the current plan');
  const lw = await world('list', listMain, { extraVars: ['space/250'], componentProps: { 'list-item': { 'label#7:1': { type: 'TEXT', defaultValue: 'List item' }, 'number#7:2': { type: 'TEXT', defaultValue: '1.' } } } });
  const gids = new Map<string, string>();
  for (const v of ['space/100', 'space/150', 'space/200', 'space/250']) gids.set(await varIdOf(lw, v), v);
  const gapOf = (n: Node) => gids.get(((n.boundVariables ?? {}) as Record<string, { id: string }>).itemSpacing?.id) ?? 'none';
  ok(membersOf(lw.set()).every((m) => gapOf(childNamed(m, 'items')) === OLD_GAP[sizeOf(m)]),
    `premise: the 9 List members carry the old gap, space/100, 150, 200 by size (${membersOf(lw.set()).map((m) => gapOf(childNamed(m, 'items'))).join(', ')})`);
  const lbefore = identityOf(lw.set());
  const lplans = pre3330('list');
  const l = await confirm(lw, [{ def: 'list', plans: lplans }]);
  const lafter = identityOf(lw.set());
  const lmoved = [...lbefore.members].filter(([name, b]) => lafter.members.get(name)?.key !== b.key || lafter.members.get(name)?.id !== b.id).length;
  const lkids = [...lbefore.members].flatMap(([name, b]) => [...b.kids].filter(([path, id]) => lafter.members.get(name)?.kids.get(path) !== id)).length;
  ok(!l.pre.sets[0].blockers.length && l.pre.sets[0].counts.update === 9 && l.pre.sets[0].counts.add === 0 && l.pre.sets[0].counts.drop === 0 && applyVerdict(l.res).ok && lmoved === 0 && lkids === 0 && lafter.members.size === 9,
    `list spacing/List in place: all 9 List members updated, nothing added or dropped, every member's and child's key and id kept (${JSON.stringify(l.pre.sets[0].counts)}; ${applyVerdict(l.res).headline}; ${lmoved} members, ${lkids} children moved)`);
  const gwrong = membersOf(lw.set()).filter((m) => gapOf(m) !== NEW_GAP[sizeOf(m)] || gapOf(childNamed(m, 'items')) !== NEW_GAP[sizeOf(m)]).map((m) => `${m.name}: ${gapOf(m)}/${gapOf(childNamed(m, 'items'))}`);
  ok(gwrong.length === 0, `list spacing/gap written: the List and its items slot bind space/150, 200, 250 (12/16/20px) (${gwrong.slice(0, 3).join('; ') || 'all 9'})`);
  const lpost = (await previewUpdate(lw.host, [{ def: 'list', plans: lplans }])).sets[0];
  ok(lpost?.counts.current === 9, `list spacing/List current: every List member reads current after (${JSON.stringify(lpost?.counts)})`);
}

section('accordion side padding — a file built at the old large 24px updates in place to 20px (#2726, Q338 A)');
{
  // The file as main built it before Q338: the large header and the open panel padded at the sides by space/300 (24px).
  // The literal is the test's own; the plan it updates to is the engine's current one.
  const SIDES = ['paddingLeft', 'paddingRight'] as const;
  const atOld = plansOf('accordion').map((p) => {
    const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
    if (q.size === 'large') for (const part of ['header', 'content']) {
      const n = planChild(q.root, part);
      if (n) for (const k of SIDES) (n.bound as Record<string, string>)[k] = 'space/300';
    }
    return q;
  });
  const w = await world('accordion', atOld, { extraVars: ['space/250'] });
  const sidesOf = (m: Node) => ['header', 'content'].flatMap((part) => {
    const n = (m.children as Node[]).find((c) => c.name === part);
    return n ? SIDES.map((k) => (n.boundVariables as Record<string, { id: string }>)[k]?.id) : [];
  });
  const old = await varIdOf(w, 'space/300'), next = await varIdOf(w, 'space/250');
  const large = (m: Node) => /(^|, )size=large(,|$)/.test(String(m.name));
  ok(membersOf(w.set()).filter(large).length === 16 && membersOf(w.set()).filter(large).every((m) => sidesOf(m).every((id) => id === old)),
    'premise: the 16 large members are padded at the sides by space/300, the old 24px');
  const before = identityOf(w.set());
  const plans = plansOf('accordion');
  const { pre, res } = await confirm(w, [{ def: 'accordion', plans }]);
  const p = pre.sets[0];
  ok(!!p && !p.blockers.length && p.counts.update === 16 && p.counts.current === 32 && p.counts.add === 0 && p.counts.drop === 0,
    `accordion pad-x/dry run: the 16 large members to update, the 32 small and medium current, nothing added or dropped (${JSON.stringify(p?.counts)})`);
  const after = identityOf(w.set());
  const moved = [...before.members].filter(([name, b]) => after.members.get(name)?.key !== b.key || after.members.get(name)?.id !== b.id).map(([n]) => n);
  const kidsMoved = [...before.members].flatMap(([name, b]) => [...b.kids].filter(([path, id]) => after.members.get(name)?.kids.get(path) !== id).map(([path]) => `${name}/${path}`));
  ok(applyVerdict(res).ok && moved.length === 0 && kidsMoved.length === 0 && after.members.size === 48,
    `accordion pad-x/in place: every member and child keeps its key and id (${applyVerdict(res).headline}; ${moved.length} members, ${kidsMoved.length} children moved)`);
  const wrong = membersOf(w.set()).filter((m) => !sidesOf(m).every((id) => (large(m) ? id === next : id !== old && !!id))).map((m) => String(m.name));
  ok(wrong.length === 0, `accordion pad-x/written: the large header and open panel now bind space/250 (20px) at both sides, and no member still binds space/300 there (${wrong.slice(0, 2).join('; ')})`);
  const post = (await previewUpdate(w.host, [{ def: 'accordion', plans }])).sets[0];
  ok(post?.counts.current === 48, `accordion pad-x/current: every member reads current after (${JSON.stringify(post?.counts)})`);
}

// #3165 (owner request, Q3165.1 A): the Toast's message moved from body/md (16px) to body/sm (14px), the card took a
// floor at size/md/height, and the success glyph moved into #3153's line-box cell (the #3169 review, option a). A file
// built before holds both members with the 16px style, no floor and the glyph straight under `content`; the Update
// rewrites both in place and inserts the cell. THE FILE is reconstructed from today's def by putting those facts back
// (as `before3153` does), so the subject is the real def's projection on both sides. EXPECTED, typed here: the success
// member's `content` holding [glyphCell, message] and the cell [successGlyph], the neutral member's [message].
// Mutation: the def's message back at `type.body.md.default` → `toast 14/written`.
section('toast 14 — a Toast built with the 16px message, no floor and no glyph cell updates in place to 14px on the ladder, the glyph moved into its cell (#3165)');
{
  const now = componentDefs.find((x) => x.id === 'toast')!;
  const { 'min-height': _mh, 'glyph-cell': _gc, ...oldTokens } = now.tokens;
  const { glyphCell: _cell, ...oldParts } = now.anatomy!.parts;
  const { minHeight: _m, ...oldContainer } = oldParts.container;
  const before3165 = {
    ...now,
    tokens: { ...oldTokens, type: 'type.body.md.default' },
    anatomy: { ...now.anatomy!, parts: { ...oldParts, container: oldContainer, content: { ...oldParts.content, children: oldParts.content.children!.map((c) => (c === 'glyphCell' ? 'successGlyph' : c)) } } },
  } as ComponentDef;
  const plans = plansOf('toast');
  // The shim holds the nested Button and FlushIconButton as plain components with no `label` or `swap icon` property,
  // so the two nest overrides are misses on the build, as on the corpus arm's; the update must add none.
  const builtMisses: string[] = [];
  const w = await world('toast', figmaAnatomySet(before3165, { swapTarget: SWAP_TARGET }), {
    allowMisses: builtMisses,
    extraVars: plans.flatMap((q) => [...planBoundVars(q.root), ...planPaintVars(q.root)]),
    extraStyles: plans.flatMap((q) => planTextStyles(q.root)),
    extraComps: [...new Set(plans.flatMap((p) => planComps(p.root)))],
  });
  const kids = (n: Node | undefined): string[] => ((n?.children as Node[] | undefined) ?? []).map((c) => String(c.name));
  const messageOf = (m: Node) => childNamed(childNamed(m, 'content'), 'message');
  const floorOf = (m: Node) => (m.boundVariables as Record<string, { id: string } | undefined>)?.minHeight?.id;
  const floor = await varIdOf(w, 'size/md/height');
  const lineBox = await varIdOf(w, 'type/body/sm/line-box');
  const isSuccess = (m: Node) => /intent=success/.test(String(m.name));
  ok(membersOf(w.set()).length === 2 && membersOf(w.set()).every((m) => /body\/md\/default/.test(String(messageOf(m).textStyleId)) && !floorOf(m) && !kids(childNamed(m, 'content')).includes('glyphCell'))
    && membersOf(w.set()).filter(isSuccess).length === 1 && membersOf(w.set()).filter(isSuccess).every((m) => JSON.stringify(kids(childNamed(m, 'content'))) === '["successGlyph","message"]'),
    `premise: both Toast members hold the message at body/md/default, no floor and no glyph cell; the success glyph sits straight under content (${membersOf(w.set()).map((m) => `${String(m.name)}: [${kids(childNamed(m, 'content')).join(', ')}]`).join('; ')})`);
  const before = identityOf(w.set());
  const { pre, res } = await confirm(w, [{ def: 'toast', plans }]);
  const p = pre.sets[0];
  ok(!!p && !p.blockers.length && p.counts.update === 2 && p.counts.add === 0 && p.counts.drop === 0 && !p.replacements.length,
    `toast 14/dry run: both members to update, nothing added, dropped or replaced (${JSON.stringify(p?.counts)})`);
  const after = identityOf(w.set());
  const moved = [...before.members].filter(([name, b]) => after.members.get(name)?.key !== b.key || after.members.get(name)?.id !== b.id).map(([n]) => n);
  // KEPT, BY ID: every node a member held before is still in it, wherever it now sits; the glyph MOVED into the cell.
  const kidsLost = [...before.members].flatMap(([name, b]) => { const ids = new Set(after.members.get(name)?.kids.values() ?? []); return [...b.kids].filter(([, id]) => !ids.has(id)).map(([path]) => `${name}/${path}`); });
  const extra = res.outcomes[0].misses.filter((x) => !builtMisses.includes(x));
  ok(builtMisses.every((x) => /^(action\.nestOverrides -> label|close\.nestOverrides -> swap icon) /.test(x)) && extra.length === 0 && moved.length === 0 && kidsLost.length === 0 && after.members.size === 2,
    `toast 14/in place: every member and child keeps its key and id, adding no miss to the build's (${applyVerdict(res).headline}; ${moved.length} members moved, ${kidsLost.slice(0, 2).join(', ') || 'no child lost'}; ${extra.slice(0, 1).join('')})`);
  const glyphId = (m: Node | undefined) => m && [...(before.members.get(String(m.name))?.kids ?? [])].find(([path]) => /successGlyph/.test(path))?.[1];
  const success = membersOf(w.set()).find(isSuccess)!;
  const cell = childNamed(childNamed(success, 'content'), 'glyphCell');
  ok(JSON.stringify(kids(childNamed(success, 'content'))) === '["glyphCell","message"]' && JSON.stringify(kids(cell)) === '["successGlyph"]'
    && String(childNamed(cell, 'successGlyph').id) === glyphId(success)
    && (cell.boundVariables as Record<string, { id: string } | undefined>)?.minHeight?.id === lineBox && cell.counterAxisAlignItems === 'CENTER' && childNamed(success, 'content').counterAxisAlignItems === 'MIN'
    && membersOf(w.set()).filter((m) => !isSuccess(m)).every((m) => JSON.stringify(kids(childNamed(m, 'content'))) === '["message"]'),
    `toast 14/cell: the success member's content holds [glyphCell, message], the inserted cell centers the glyph it kept (same id) on a type/body/sm/line-box floor, content top-aligned; neutral holds [message] (${membersOf(w.set()).map((m) => `${String(m.name)}: [${kids(childNamed(m, 'content')).join(', ')}]`).join('; ')}; cell [${kids(cell).join(', ')}] ${String(cell?.counterAxisAlignItems)})`);
  const wrong = membersOf(w.set()).filter((m) => !(/body\/sm\/default/.test(String(messageOf(m).textStyleId)) && floorOf(m) === floor)).map((m) => `${String(m.name)}: ${String(messageOf(m).textStyleId)}, floor ${floorOf(m)}`);
  ok(wrong.length === 0, `toast 14/written: both members' message is body/sm/default and the card's minHeight binds size/md/height (${wrong.slice(0, 2).join('; ')})`);
  const post = (await previewUpdate(w.host, [{ def: 'toast', plans }])).sets[0];
  ok(post?.counts.current === 2, `toast 14/current: both members read current after (${JSON.stringify(post?.counts)})`);
}

section('accordion title weight — a file built with the emphasis title takes the regular one in place, and 30 members hand-edited on the header\'s padding keep it (#3180, Q-ACC1 A)');
// THE FILE: the set as main built it before #3180, its title on `label/{rung}/emphasis` (the literal is the test's own),
// and 30 of the 48 members hand-edited on the header's block padding, as the reference brand's master is. THE UPDATE:
// today's plans. EXPECTED, typed here: every member's title on `label/{rung}/default`, the 30 edited headers still holding
// the designer's padding and reported as hand edits, every member and node keeping its key and id.
// HOW A PARTLY HAND-EDITED SET UPDATES: the as-built record is per NODE, so an edit on `header` holds that node only; the
// title is its own node, untouched by the designer, so it takes the new text style on the edited members too.
// Mutation: the def's title back on `type.label.{rung}.emphasis` → `accordion weight/premise` (nothing to update).
{
  const RUNG: Record<string, string> = { small: 'sm', medium: 'md', large: 'lg' };
  const atOld = plansOf('accordion').map((p) => {
    const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
    const label = planChild(planChild(planChild(planChild(q.root, 'header'), 'titleRow'), 'titleBox'), 'label') as PlanNode & { textStyle?: string };
    label.textStyle = `label/${RUNG[q.size!]}/emphasis`;
    return q;
  });
  const plans = plansOf('accordion');
  const w = await world('accordion', atOld, { extraStyles: plans.flatMap((q) => planTextStyles(q.root)), extraVars: ['space/0'] });
  const styles = new Map(((await w.api.getLocalTextStylesAsync()) as { id: string; name: string }[]).map((s) => [s.id, s.name]));
  const labelOf = (m: Node): Node => childNamed(childNamed(childNamed(childNamed(m, 'header'), 'titleRow'), 'titleBox'), 'label');
  const styleOf = (m: Node): string => String(styles.get(String(labelOf(m).textStyleId)) ?? labelOf(m).textStyleId);
  const sizeOf = (m: Node): string => /(?:^|, )size=(\w+)/.exec(String(m.name))![1];
  const members = membersOf(w.set());
  // The STYLE path only (#3382): the nested divider's variant now names an `emphasis` axis, which is not a text style.
  ok(members.length === 48 && members.every((m) => styleOf(m) === `label/${RUNG[sizeOf(m)]}/emphasis`) && plans.every((p) => !/label\/\w+\/emphasis/.test(JSON.stringify(p.root))),
    `accordion weight/premise: the file's 48 titles are on label/{rung}/emphasis, and today's plans name no emphasis style (${[...new Set(members.map(styleOf))].join(', ')})`);
  // The designer's edit, on 30 members: the header's block padding bound to `space/0`, a step the plan does not name there.
  const zero = await varIdOf(w, 'space/0');
  const edited = members.slice(0, 30);
  for (const m of edited) for (const f of ['paddingTop', 'paddingBottom']) (childNamed(m, 'header').setBoundVariable as (f: string, v: { id: string }) => void)(f, { id: zero });
  const before = identityOf(w.set());
  const { pre, res } = await confirm(w, [{ def: 'accordion', plans }]);
  const p = pre.sets[0];
  ok(!!p && !p.blockers.length && p.counts.update === 18 && p.counts.handEdited === 30 && p.counts.add === 0 && p.counts.drop === 0 && !p.replacements.length,
    `accordion weight/dry run: 18 members to update, 30 with a hand edit, nothing added, dropped or replaced (${JSON.stringify(p?.counts)}, ${p?.blockers.join('; ') || 'no blockers'})`);
  ok(p.handEdits.length === 30 && p.handEdits.every((h) => h.path === 'header'),
    `accordion weight/reported: the dry run reports exactly the 30 headers as hand edits (${[...new Set(p.handEdits.map((h) => h.path))].join(', ')}, ${p.handEdits.length})`);
  const after = identityOf(w.set());
  const moved = [...before.members].filter(([name, b]) => after.members.get(name)?.key !== b.key || after.members.get(name)?.id !== b.id).map(([n]) => n);
  const kidsMoved = [...before.members].flatMap(([name, b]) => [...b.kids].filter(([path, id]) => after.members.get(name)?.kids.get(path) !== id).map(([path]) => `${name}/${path}`));
  ok(applyVerdict(res).ok && moved.length === 0 && kidsMoved.length === 0 && after.members.size === 48,
    `accordion weight/in place: every member and node keeps its key and id (${applyVerdict(res).headline}; ${moved.length} members, ${kidsMoved.length} nodes moved)`);
  const offStyle = membersOf(w.set()).filter((m) => styleOf(m) !== `label/${RUNG[sizeOf(m)]}/default`).map((m) => `${String(m.name)}: ${styleOf(m)}`);
  ok(offStyle.length === 0,
    `accordion weight/written: all 48 titles now on label/{sm,md,lg}/default, the 30 hand-edited members included (${offStyle.slice(0, 2).join('; ')})`);
  const padOf = (m: Node) => ['paddingTop', 'paddingBottom'].map((f) => (childNamed(m, 'header').boundVariables as Record<string, { id: string }>)[f]?.id);
  const lostPad = edited.filter((m) => !padOf(m).every((id) => id === zero)).map((m) => String(m.name));
  const strayPad = membersOf(w.set()).slice(30).filter((m) => padOf(m).some((id) => id === zero)).map((m) => String(m.name));
  ok(lostPad.length === 0 && strayPad.length === 0 && res.outcomes[0].kept.length === 30 && res.outcomes[0].kept.every((k) => k.path === 'header'),
    `accordion weight/padding kept: the 30 edited headers keep the designer's padding and are listed as kept, and no other header took it (${lostPad.length} lost, ${strayPad.length} stray, ${res.outcomes[0].kept.length} kept)`);
  const post = (await previewUpdate(w.host, [{ def: 'accordion', plans }])).sets[0];
  ok(post.counts.current === 18 && post.handEdits.length === 30,
    `accordion weight/current: the next dry run reads the other 18 current and still reports the 30 hand edits (${JSON.stringify(post.counts)})`);
}

section('accordion divider — a file built before the `divider` boolean takes it in place, member ids kept, and 30 members hand-edited on the header\'s padding keep it (#3198, Q-ACC2 A)');
// THE FILE: the set as main built it before #3198 — the nested Divider in every member, no property on it — rebuilt from
// today's def by taking the boolean back out, so both sides are the real def's projection. 30 of the 48 members carry a
// hand edit on the header's block padding. THE UPDATE: today's plans. EXPECTED, typed here: the set declares one BOOLEAN
// `divider`, default on; every member's Divider is visible and wired to it; every member and node keeps its key and id;
// the 30 edited headers keep the designer's padding.
// Mutation: the def's `divider` boolean removed → `accordion divider/dry run` (nothing to update), `accordion divider/property`.
{
  const ACC = 'accordion';
  const now = componentDefs.find((x) => x.id === ACC)!;
  const { optional: _opt, ...oldDivider } = now.anatomy.parts.divider;
  void _opt;
  const { divider: _b, ...oldBooleans } = now.figmaProperties!.booleans ?? {};
  void _b;
  const before3198 = {
    ...now,
    props: now.props.filter((q) => q.name !== 'divider'),
    anatomy: { ...now.anatomy, parts: { ...now.anatomy.parts, divider: oldDivider } },
    figmaProperties: { ...now.figmaProperties, booleans: oldBooleans },
  } as typeof now;
  const oldPlans = figmaAnatomySet(before3198, { swapTarget: SWAP_TARGET });
  const plans = plansOf(ACC);
  const w = await world(ACC, oldPlans, { extraVars: ['space/0'] });
  const propsOf = () => Object.entries((w.set().componentPropertyDefinitions ?? {}) as Record<string, { type: string; defaultValue: unknown }>).filter(([k]) => k.split('#')[0] === 'divider');
  const wiredTo = (m: Node): string => String(((childNamed(m, 'divider')?.componentPropertyReferences ?? {}) as Record<string, string>).visible ?? '').split('#')[0];
  const members = membersOf(w.set());
  ok(members.length === 48 && propsOf().length === 0 && members.every((m) => !!childNamed(m, 'divider') && wiredTo(m) === ''),
    `accordion divider/premise: the file's 48 members each nest a Divider, and the set has no 'divider' property (${propsOf().length} properties, ${members.filter((m) => wiredTo(m) !== '').length} wired)`);
  const zero = await varIdOf(w, 'space/0');
  const edited = members.slice(0, 30);
  for (const m of edited) for (const f of ['paddingTop', 'paddingBottom']) (childNamed(m, 'header').setBoundVariable as (f: string, v: { id: string }) => void)(f, { id: zero });
  const before = identityOf(w.set());
  const { pre, res } = await confirm(w, [{ def: ACC, plans }]);
  const p = pre.sets[0];
  ok(!!p && !p.blockers.length && p.counts.update + p.counts.handEdited === 48 && p.counts.handEdited === 30 && p.counts.add === 0 && p.counts.drop === 0 && !p.replacements.length && !p.renames.length,
    `accordion divider/dry run: all 48 members to update, 30 of them with a hand edit, nothing added, dropped, renamed or replaced (${JSON.stringify(p?.counts)}, ${p?.blockers.join('; ') || 'no blockers'})`);
  const v = applyVerdict(res);
  const after = identityOf(w.set());
  const moved = [...before.members].filter(([name, b]) => after.members.get(name)?.key !== b.key || after.members.get(name)?.id !== b.id).map(([n]) => n);
  const kidsMoved = [...before.members].flatMap(([name, b]) => [...b.kids].filter(([path, id]) => after.members.get(name)?.kids.get(path) !== id).map(([path]) => `${name}/${path}`));
  ok(v.ok && JSON.stringify(after.set) === JSON.stringify(before.set) && moved.length === 0 && kidsMoved.length === 0 && after.members.size === 48,
    `accordion divider/in place: the set, every member and every node keep their keys and ids (${v.headline}; ${moved.length} members, ${kidsMoved.length} nodes moved)`);
  const props = propsOf();
  ok(props.length === 1 && props[0][1].type === 'BOOLEAN' && props[0][1].defaultValue === true,
    `accordion divider/property: the set declares one BOOLEAN 'divider', default on (${JSON.stringify(props)})`);
  const unwired = membersOf(w.set()).filter((m) => wiredTo(m) !== 'divider' || childNamed(m, 'divider')?.visible === false).map((m) => String(m.name));
  ok(unwired.length === 0, `accordion divider/wired: all 48 members' Divider is visible and its visibility follows 'divider' (${unwired.slice(0, 3).join('; ') || 'all 48'})`);
  const padOf = (m: Node) => ['paddingTop', 'paddingBottom'].map((f) => (childNamed(m, 'header').boundVariables as Record<string, { id: string }>)[f]?.id);
  const lostPad = edited.filter((m) => !padOf(m).every((id) => id === zero)).map((m) => String(m.name));
  ok(lostPad.length === 0 && res.outcomes[0].kept.length === 30 && res.outcomes[0].kept.every((k) => k.path === 'header'),
    `accordion divider/hand edits kept: the 30 edited headers keep the designer's padding and are listed as kept (${lostPad.length} lost, ${res.outcomes[0].kept.length} kept)`);
  const post = (await previewUpdate(w.host, [{ def: ACC, plans }])).sets[0];
  ok(post.counts.current === 18 && post.handEdits.length === 30,
    `accordion divider/current: the next dry run reads the other 18 current and still reports the 30 hand edits (${JSON.stringify(post.counts)})`);
}

section('min/max — a member built under one Tag style and updated under the other has a fresh build\'s min and max sizes (#2976)');
{
  // Owner QA 2026-10-23: a file built as Pill and updated to Underline kept the pill's height and 1.5x width as plain
  // floors, so the underline tag did not hug. Both directions: Pill writes a literal `minWidth` on the container,
  // Underline binds the label row's `minHeight`, and the host leaves either behind when the plan stops setting it.
  const tagPlans = (tagStyle: string) => figmaAnatomySet(materializeForBrand(componentDefs.find((x) => x.id === TAG)!, { tagStyle } as Parameters<typeof materializeForBrand>[1]), { swapTarget: SWAP_TARGET });
  const varsOf = (plans: AnatomyPlan[]) => [...new Set(plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))];
  const SIZES = ['minWidth', 'maxWidth', 'minHeight', 'maxHeight'] as const;
  const sizesUnder = (n: Node, path = '.', out = new Map<string, string>()): Map<string, string> => {
    out.set(path, SIZES.map((k) => { const v = (n as Record<string, unknown>)[k]; const bound = (n.boundVariables as Record<string, unknown> | undefined)?.[k] ? ' bound' : ''; return `${k}=${typeof v === 'number' ? Math.round(v * 100) / 100 : 'none'}${bound}`; }).join(' '));
    if (n.type !== 'INSTANCE') ((n.children ?? []) as Node[]).forEach((c) => sizesUnder(c, `${path}/${c.name}`, out));
    return out;
  };
  const differs = (a: Node, b: Node) => {
    const x = sizesUnder(a), y = sizesUnder(b);
    return [...new Set([...x.keys(), ...y.keys()])].filter((k) => x.get(k) !== y.get(k)).map((k) => `${a.name} ${k}: ${x.get(k)}, fresh ${y.get(k)}`);
  };
  for (const [from, to] of [['pill', 'underline'], ['underline', 'pill']] as const) {
    const fromPlans = tagPlans(from), toPlans = tagPlans(to);
    const w = await world(TAG, fromPlans, { extraVars: varsOf(toPlans), extraStyles: [...new Set(toPlans.flatMap((p) => planTextStyles(p.root)))] });
    const fresh = await world(TAG, toPlans, { extraVars: varsOf(fromPlans) });
    const freshOf = (m: Node) => membersOf(fresh.set()).find((f) => f.name === m.name);
    const premise = membersOf(w.set()).flatMap((m) => { const f = freshOf(m); return f ? differs(m, f) : []; });
    ok(premise.length > 0, `premise: built as ${from}, the tag's min and max sizes differ from a fresh ${to} build (${premise.length} nodes, e.g. ${premise[0]})`);
    const { res } = await confirm(w, [{ def: TAG, plans: toPlans }]);
    const off = membersOf(w.set()).flatMap((m) => { const f = freshOf(m); return f ? differs(m, f) : [`${m.name}: not in a fresh build`]; });
    ok(applyVerdict(res).ok && membersOf(w.set()).length === membersOf(fresh.set()).length && off.length === 0,
      `#2976 min/max ${from} → ${to}: every node of every member updated in place has a fresh ${to} build's minWidth, maxWidth, minHeight and maxHeight (${applyVerdict(res).headline}; ${off.length} off — ${off.slice(0, 3).join('; ') || 'none'})`);
    const post = (await previewUpdate(w.host, [{ def: TAG, plans: toPlans }])).sets[0];
    ok(post?.counts.current === membersOf(w.set()).length, `#2976 min/max ${from} → ${to}/current: a second dry run reads every member current (${JSON.stringify(post?.counts)})`);
  }
}

/* ── single ──────────────────────────────────────────────────────────────────────────────────────────── */
section('aspect lock, in place — a square slot rebuilt under aspectLock keeps only its height bound (#2343 PR 2)');
{
  // A Button clone whose leading slot was BUILT square (`size`: width and height both bound) and is then UPDATED in
  // place to the mark slot (`height` alone, `aspectLock`, `fixedPaint`). The slot's main is a live 32×20 component, so
  // the lock reads 8:5. In place, a bound width wins over the resize, so the executor unbinds both dimensions before it
  // locks; left bound, the old width would stretch the mark back to square. Expected numbers are literals (docs/34).
  // Mutation: the in-place unbind in the executor's aspectLock branch dropped → `aspect lock/in place`.
  const button = componentDefs.find((d) => d.id === 'button')!;
  const MARK = 'provider-logo/payment/visa';
  const locked = JSON.parse(JSON.stringify(button)) as ComponentDef;
  const lv = (locked.anatomy as unknown as { parts: Record<string, Record<string, unknown>> }).parts.leadingVisual;
  delete lv.size;
  Object.assign(lv, { height: 'size.{size}.icon', aspectLock: true, fixedPaint: true });
  const pick = (d: ComponentDef): AnatomyPlan[] => figmaAnatomySet(d, { swapTarget: MARK }).filter((p) => p.slots?.leading).slice(0, 4);
  const square = pick(button);
  const next = pick(locked);
  const page: Page = { children: [] };
  const all = [...square, ...next];
  const api = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])],
    styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => planComps(p.root))])].filter((c) => c !== MARK),
    page, liveRoot: true, liveComponents: true, identities: true, scaleConstrained: true,
  }) as any;
  const frame = api.createFrame();
  frame.resize(32, 20);
  const mark = api.createComponentFromNode(frame);
  mark.name = MARK;
  if (!page.children.includes(mark)) page.children.push(mark);
  const built = await applyComponentPlan(square, api);
  const set = (): Node => page.children.find((n) => n.type === 'COMPONENT_SET') as Node;
  const slots = (): Node[] => {
    const out: Node[] = [];
    const walk = (n: Node): void => { if (n.name === 'leadingVisual') out.push(n); for (const c of (n.children as Node[] | undefined) ?? []) walk(c); };
    walk(set());
    return out;
  };
  const bound = (n: Node): string[] => Object.keys((n.boundVariables ?? {}) as object).filter((k) => k === 'width' || k === 'height').sort();
  ok(built.misses.length === 0 && slots().length === 4 && slots().every((n) => bound(n).join() === 'height,width'),
    `premise: 4 square slots built, width and height both bound (${slots().map((n) => bound(n).join('+')).join(' ')}; ${built.misses[0] ?? 'no miss'})`);
  const host = {
    ...api,
    root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) },
  } as unknown as ApplyHost;
  const ids = slots().map((n) => String(n.id));
  const t = { def: 'button', plans: next };
  const pre = await previewUpdate(host, [t]);
  const res = await applyUpdate(host, api, [t], previewHashOf(pre));
  const off = slots().filter((n) => {
    const r = n.targetAspectRatio as { x: number; y: number } | undefined;
    return bound(n).join() !== 'height' || !r || Math.abs(r.x / r.y - 1.6) > 1e-6;
  });
  ok(applyVerdict(res).ok && slots().length === 4 && off.length === 0,
    `aspect lock/in place: every slot updated in place is locked to its main's 8:5 with only its height bound (${applyVerdict(res).headline}; ${off.length} off${off[0] ? ` — bound ${bound(off[0]).join('+')}, ratio ${JSON.stringify(off[0].targetAspectRatio)}` : ''})`);
  ok(slots().map((n) => String(n.id)).join() === ids.join(), 'aspect lock/kept: each slot is the node it was, written in place');
}

section('single — the icons, updated in place as single components (#2296)');
const singleWorld = async (plans: AnatomyPlan[], extraVars: string[] = [], o: { keyPrefix?: string; styleIdPrefix?: string; looseHost?: string; varPx?: Record<string, number> } = {}) => {
  const page: Page = { children: [] };
  const api = makeShim({
    vars: [...new Set([...plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), ...extraVars])],
    // #2379: SCALE children follow their frame, as on the host, so a built glyph fits its frame.
    comps: [], page, liveRoot: true, identities: true, liveComponents: true, scaleConstrained: true,
    keyPrefix: o.keyPrefix, styleIdPrefix: o.styleIdPrefix, looseHost: o.looseHost, varPx: o.varPx,
  }) as any;
  const built = await applyComponentPlan(plans, api, { emitAsComponents: true });
  if (built.misses.length) throw new Error(`premise: icons built with ${built.misses.length} miss(es): ${built.misses[0]}`);
  const all = (types: string[]): Node[] => {
    const out: Node[] = [];
    const walk = (n: Node): void => { if (types.includes(String(n.type))) out.push(n); if (n.type !== 'INSTANCE') for (const c of (n.children as Node[] | undefined) ?? []) walk(c); };
    for (const n of page.children) walk(n);
    return out;
  };
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => all(c.types) } } as unknown as ApplyHost;
  const comps = (): Node[] => page.children.filter((n) => n.type === 'COMPONENT');
  return { page, api, host, comps };
};
{
  const plans = plansOf('icon');
  const w = await singleWorld(plans, ['color/icon/secondary']);
  const before = new Map(w.comps().map((c) => [String(c.name), { key: String(c.key), id: String(c.id) }] as const));
  const next = plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; (q.root as unknown as Record<string, unknown>).descendantFills = 'color/icon/secondary'; return q; });
  const t = { def: 'icon', plans: next, single: true };
  const pre = await previewUpdate(w.host, [t]);
  ok(pre.sets[0]?.counts.update === 63, `premise: the dry run reads all 63 icons out of date (${JSON.stringify(pre.sets[0]?.counts)})`);
  const res = await applyUpdate(w.host, w.api as any, [t], previewHashOf(pre));
  const v = applyVerdict(res);
  ok(v.ok && v.headline === '✓ updated 63 in place', `single/update: ${v.headline} (${v.lines.slice(0, 2).join(' | ').slice(0, 220)})`);
  const after = new Map(w.comps().map((c) => [String(c.name), { key: String(c.key), id: String(c.id) }] as const));
  ok(after.size === 63 && [...before].every(([n, b]) => after.get(n)?.key === b.key && after.get(n)?.id === b.id), 'single/keys: every icon keeps its key and id');
  const sec = (await w.api.variables.getLocalVariablesAsync()).find((x: { name: string }) => x.name.endsWith('/color/icon/secondary')).id;
  const inked = w.comps().filter((c) => ((c.children as Node[]) ?? []).filter((k) => k.type === 'VECTOR').every((k) => (k.fills as { boundVariables?: { color?: { id: string } } }[])[0]?.boundVariables?.color?.id === sec)).length;
  ok(inked === 63, `single/written: every icon's ink is the plan's new color (${inked})`);
  const post = (await previewUpdate(w.host, [t])).sets[0];
  const markers = w.comps().filter((c) => (c.getSharedPluginData as (a: string, b: string) => string)(NS, 'memberUpdating') !== '').length;
  ok(post.counts.current === 63 && markers === 0, `single/finished: each icon is finished as a set member is, current with its marker off (${JSON.stringify(post.counts)}, ${markers} markers left)`);
}
{
  const plans = plansOf('icon');
  const w = await singleWorld(plans.filter((_, i) => i !== 5));
  const res = await applyUpdate(w.host, w.api as any, [{ def: 'icon', plans, single: true }], previewHashOf(await previewUpdate(w.host, [{ def: 'icon', plans, single: true }])));
  const at = w.comps().map((c) => `${c.x},${c.y}`);
  ok(res.outcomes[0]?.added === 1 && w.comps().length === 63 && new Set(at).size === at.length,
    `single/add: the glyph the plan gained is built, in a slot no other icon holds (${res.outcomes[0]?.added}, ${w.comps().length} icons, ${new Set(at).size} distinct places)`);
}
{
  const plans = plansOf('icon');
  const w = await singleWorld(plans, ['color/icon/secondary']);
  const f = (w.api.createFrame as () => Node)();
  const own = (w.api.createComponentFromNode as (n: Node) => Node)(f);
  own.name = 'icon/my-logo';
  if (!w.page.children.includes(own)) w.page.children.push(own);
  const dump = (): string => JSON.stringify([own.name, own.fills, [...(own._pluginData as Map<string, string>)]]);
  const before = dump();
  const next = plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; (q.root as unknown as Record<string, unknown>).descendantFills = 'color/icon/secondary'; return q; });
  const t = { def: 'icon', plans: next, single: true };
  const res = await applyUpdate(w.host, w.api as any, [t], previewHashOf(await previewUpdate(w.host, [t])));
  ok(applyVerdict(res).ok && dump() === before && res.outcomes[0]?.skipped.some((x) => x.member === 'name=my-logo' && x.reason === 'not built by Prism3'),
    `single/owner: the owner's hand-made icon is left exactly as it is, and named (${JSON.stringify(res.outcomes[0]?.skipped)})`);
}
// #3076, owner decision 2026-11-20 A: BRAND ART THAT DUPLICATES AN ICON IS REPORTED, NEVER BLOCKED. The brand's set is
// built, then updated to a new ink. Its `dash` is core `minus` drawn the other way round, its
// `oblique` is core `slash` from another start vertex; its `checkmark` is core `check`'s art, and `check` is mapped away,
// so no duplicate. Absolute `L` only: the shim reads a path's numbers as x,y pairs (see the provider logos below), and
// `test.ts` holds the relative spellings.
// EXPECTED is typed here, never read from `icon-map.ts`. The dry run names the two groups, refuses nothing, and the apply
// it hashes goes through.
{
  const DUP = { map: { plus: 'add', check: 'checkmark' }, glyphs: { add: { path: 'M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z' }, checkmark: { path: 'M10.0007 15.1709L19.1931 5.97852L20.6073 7.39273L10.0007 17.9993L3.63672 11.6354L5.05093 10.2212L10.0007 15.1709Z' }, dash: { path: 'M19 13L5 13L5 11L19 11Z' }, oblique: { path: 'M16.17 4L9.97 20L7.83 20L14.03 4Z' } } };
  const plans = figmaAnatomySet(applyIconMap(componentDefs.find((d) => d.id === 'icon')!, DUP), { swapTarget: SWAP_TARGET });
  const w = await singleWorld(plans, ['color/icon/secondary']);
  const next = plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; (q.root as unknown as Record<string, unknown>).descendantFills = 'color/icon/secondary'; return q; });
  const t = { def: 'icon', plans: next, single: true };
  const pre = await previewUpdate(w.host, [t]);
  ok(JSON.stringify(pre.iconDuplicates) === JSON.stringify([['dash', 'minus'], ['oblique', 'slash']]),
    `#3076 duplicate art/reported: the dry run names each brand glyph that draws an icon's shape, with it (got ${JSON.stringify(pre.iconDuplicates)})`);
  const v = previewVerdict(pre);
  ok(v.lines.includes('Icons: 2 groups draw the same shape (dash and minus; oblique and slash). Each is built as its own icon.'),
    `#3076 duplicate art/summary: the dry run summary carries the line (${JSON.stringify(v.lines.filter((l) => l.startsWith('Icons')))})`);
  ok(v.ok && !pre.refused.length && !pre.missing.length && pre.sets.length === 1 && !pre.sets[0].blockers.length && pre.sets[0].counts.update === 65,
    `#3076 duplicate art/not blocked: the set is checked with no blocker and all 65 icons to update (${v.headline}; ${JSON.stringify(pre.sets[0]?.blockers)}; ${JSON.stringify(pre.sets[0]?.counts)})`);
  const res = await applyUpdate(w.host, w.api as any, [t], previewHashOf(pre));
  const av = applyVerdictOf(res);
  ok(av.ok && av.headline === '✓ updated 65 in place', `#3076 duplicate art/applied: the apply the dry run hashed goes through (${av.headline}; ${av.lines.slice(0, 2).join(" | ")})`);
  const plain = await previewUpdate((await singleWorld(plansOf('icon'))).host, [{ def: 'icon', plans: plansOf('icon'), single: true }]);
  ok(plain.iconDuplicates === undefined && !previewVerdict(plain).lines.some((l) => l.startsWith('Icons:')),
    `#3076 duplicate art/none: Prism3's own set reports no duplicate art (got ${JSON.stringify(plain.iconDuplicates)})`);
}
// THE PROVIDER LOGOS (#2343): single components too, and each value carries its kind, `provider-logo/payment/visa`, so a
// value with a `/` is still a member when it is one of the def's own coordinates. The icon set cannot catch a reader
// that drops one: an icon's name has no second slash. The read is asserted on every mark; the update on the square
// ones, because the shim sizes a vector from the path's numbers read as alternating x and y and misreads `H`/`V`, so
// a non-square placeholder reads back here as content drift that Figma's importer does not have.
section('single, marks — the provider logos, read and updated in place as single components (#2343)');
{
  const plans = plansOf('provider-logo');
  const w = await singleWorld(plans);
  const pre = (await previewUpdate(w.host, [{ def: 'provider-logo', plans, single: true }])).sets[0];
  ok(plans.length > 0 && pre?.counts.members === plans.length && pre.counts.add === 0 && w.comps().length === plans.length,
    `marks/read: the dry run reads every provider logo as a member, and adds none (${plans.length} planned; ${JSON.stringify(pre?.counts)})`);
}
{
  const glyphOf = (n: PlanNode): PlanNode | undefined => n.glyphSvg ? n : (n.children ?? []).map(glyphOf).find(Boolean);
  const squareAll = plansOf('provider-logo').filter((p) => { const g = glyphOf(p.root)!; return g.glyphViewBox![0] === g.glyphViewBox![1]; });
  // The shim's span sizing misreads some real outlines too (relative commands, exponents), as content drift Figma's
  // importer does not have: a first build names them, and the update runs on the rest.
  const misread = new Set((await previewUpdate((await singleWorld(squareAll)).host, [{ def: 'provider-logo', plans: squareAll, single: true }])).sets[0]?.states.map((x) => x.member) ?? []);
  const square = squareAll.filter((p) => !misread.has(`name=${p.coord.name}`));
  const MARK = 'provider/google';
  const w = await singleWorld(square);
  const t0 = { def: 'provider-logo', plans: square, single: true };
  const pre0 = (await previewUpdate(w.host, [t0])).sets[0];
  ok(square.length >= 2 && square.some((p) => p.coord.name === MARK) && pre0?.counts.current === square.length,
    `premise: every square mark reads current as built (${square.length}; ${JSON.stringify(pre0?.counts)})`);
  const before = new Map(w.comps().map((c) => [String(c.name), { key: String(c.key), id: String(c.id) }] as const));
  const next = square.map((p) => {
    if (p.coord.name !== MARK) return p;
    const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
    const g = glyphOf(q.root)!;
    g.glyphSvg = g.glyphSvg!.replace('#4285F4', '#1A73E8');
    return q;
  });
  ok(JSON.stringify(next) !== JSON.stringify(square), 'premise: the recolor changes the plan');
  const t = { def: 'provider-logo', plans: next, single: true };
  const pre = await previewUpdate(w.host, [t]);
  ok(pre.sets[0]?.counts.update === 1 && pre.sets[0].counts.add === 0, `marks/dry run: the recolored mark is the one read out of date (${JSON.stringify(pre.sets[0]?.counts)})`);
  const res = await applyUpdate(w.host, w.api as any, [t], previewHashOf(pre));
  const v = applyVerdict(res);
  ok(v.ok && res.outcomes[0]?.updated.length === 1 && res.outcomes[0].added === 0, `marks/apply: the recolor is taken in place (${v.headline}; ${JSON.stringify(res.outcomes[0]?.updated)})`);
  // The stamp alone passes with the old colors kept, so the mark's vector must carry the new fill. Mutation: the
  // fills dropped from the in-place glyph signature (`ownPaint` false) → `marks/apply: … carries the new fill`.
  const vectorsOf = (n: Node): Node[] => [...(n.type === 'VECTOR' ? [n] : []), ...((n.children as Node[]) ?? []).flatMap(vectorsOf)];
  const hexes = (n: Node): string[] => ((n.fills as { color?: { r: number; g: number; b: number } }[]) ?? [])
    .flatMap((f) => (f.color ? [[f.color.r, f.color.g, f.color.b].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('').toUpperCase()] : []));
  const marked = w.comps().find((c) => String(c.name) === `provider-logo/${MARK}`);
  const fills = marked ? vectorsOf(marked).flatMap(hexes) : [];
  ok(fills.includes('1A73E8') && !fills.includes('4285F4'),
    `marks/apply: the recolored mark's vector carries the new fill, #1A73E8, and not the old #4285F4 (${JSON.stringify(fills)})`);
  const after = new Map(w.comps().map((c) => [String(c.name), { key: String(c.key), id: String(c.id) }] as const));
  ok(after.size === square.length && [...before].every(([n, b]) => after.get(n)?.key === b.key && after.get(n)?.id === b.id), 'marks/keys: every mark keeps its key and id');
  const post = (await previewUpdate(w.host, [t])).sets[0];
  ok(post.counts.current === square.length, `marks/settled: a second dry run reads every mark current (${JSON.stringify(post.counts)})`);
}
// A DEF WITH NO AXES (#5436, Q5436.6 A): Scrim builds one standalone component named for the def, `scrim`, with no
// `/<value>` and no set. Update file must read that one component as the def's only member (coordinate ''), and take a
// plan change in place. Mutation: the lone case dropped from `readSingleView` (`under` matching only `scrim/`) →
// `lone/read`, by name.
section('single, lone — Scrim, one component with no axes, read and updated in place (#5436)');
{
  const plans = plansOf('scrim');
  const w = await singleWorld(plans, ['color/background/primary']);
  ok(plans.length === 1 && w.comps().length === 1 && String(w.comps()[0]!.name) === 'scrim' && !w.page.children.some((n) => n.type === 'COMPONENT_SET'),
    `lone/built: one component named scrim, and no set (${w.page.children.map((n) => `${n.type}:${n.name}`).join(', ')})`);
  const t0 = { def: 'scrim', plans, single: true };
  const pre0 = (await previewUpdate(w.host, [t0])).sets[0];
  ok(pre0?.counts.members === 1 && pre0.counts.current === 1 && pre0.counts.add === 0,
    `lone/read: the dry run reads the one scrim as the def's member, current, and adds none (${JSON.stringify(pre0?.counts)})`);
  const before = { key: String(w.comps()[0]!.key), id: String(w.comps()[0]!.id) };
  const next = plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; (q.root as unknown as { paints: Record<string, string> }).paints.fills = 'color/background/primary'; return q; });
  const t = { def: 'scrim', plans: next, single: true };
  const pre = await previewUpdate(w.host, [t]);
  ok(pre.sets[0]?.counts.update === 1 && pre.sets[0].counts.add === 0, `lone/dry run: the repainted scrim is read out of date, not added (${JSON.stringify(pre.sets[0]?.counts)})`);
  const res = await applyUpdate(w.host, w.api as any, [t], previewHashOf(pre));
  const v = applyVerdict(res);
  const after = w.comps();
  ok(v.ok && res.outcomes[0]?.updated.length === 1 && res.outcomes[0].added === 0 && after.length === 1 && String(after[0]!.key) === before.key && String(after[0]!.id) === before.id,
    `lone/apply: the change is taken in place, keeping the component's key and id (${v.headline}; ${after.map((c) => `${c.name}:${c.id}`).join(', ')})`);
  const bg = (await w.api.variables.getLocalVariablesAsync()).find((x: { name: string }) => x.name.endsWith('/color/background/primary')).id;
  ok((after[0]!.fills as { boundVariables?: { color?: { id: string } } }[])[0]?.boundVariables?.color?.id === bg, 'lone/written: the scrim\'s fill is bound to the plan\'s new color');
  const post = (await previewUpdate(w.host, [t])).sets[0];
  ok(post?.counts.current === 1, `lone/settled: a second dry run reads the scrim current (${JSON.stringify(post?.counts)})`);
  ok(res.outcomes[0]?.content.length === 0, `#5498 lone/verified: a write that landed leaves no difference (${res.outcomes[0]?.content.join('; ') || 'none'})`);
}
{
  // THE CHECK AFTER THE WRITE READS A STANDALONE COMPONENT (#5498). A host that drops the fill write: the scrim, and one
  // icon of the icons, keep their old color, and the run must name each, never report a plain ✓. The components are
  // matched by their own names (`scrim`, `icon/check`), typed here. Mutation: `diffAnatomy` handed the coordinate again
  // → `#5498 lone/dropped` and `#5498 icon/dropped`.
  const drop = (n: Node): void => { const was = n.fills; Object.defineProperty(n, 'fills', { get: () => was, set: () => {}, configurable: true, enumerable: true }); };
  const scrim = plansOf('scrim');
  const w = await singleWorld(scrim, ['color/background/primary']);
  drop(w.comps()[0]!);
  const next = scrim.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; (q.root as unknown as { paints: Record<string, string> }).paints.fills = 'color/background/primary'; return q; });
  const t = { def: 'scrim', plans: next, single: true };
  const res = await applyUpdate(w.host, w.api as any, [t], previewHashOf(await previewUpdate(w.host, [t])));
  ok(res.outcomes[0]!.content.length === 1 && res.outcomes[0]!.content[0]!.includes('color/background/primary') && !applyVerdict(res).headline.startsWith('✓'),
    `#5498 lone/dropped: a scrim whose fill write was dropped is a named difference, never a ✓ (${applyVerdict(res).headline}; ${res.outcomes[0]!.content.join('; ') || 'no difference named'})`);
  const icons = plansOf('icon');
  const wi = await singleWorld(icons, ['color/icon/secondary']);
  const check = wi.comps().find((c) => c.name === 'icon/check')!;
  (check.children as Node[]).filter((k) => k.type === 'VECTOR').forEach(drop);
  const inext = icons.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; (q.root as unknown as Record<string, unknown>).descendantFills = 'color/icon/secondary'; return q; });
  const ti = { def: 'icon', plans: inext, single: true };
  const ri = await applyUpdate(wi.host, wi.api as any, [ti], previewHashOf(await previewUpdate(wi.host, [ti])));
  const named = ri.outcomes[0]!.content;
  ok(named.length > 0 && named.every((c) => c.startsWith('name=check')) && !applyVerdict(ri).headline.startsWith('✓'),
    `#5498 icon/dropped: of 63 icons, only icon/check, whose ink write was dropped, is named (${applyVerdict(ri).headline}; ${named.slice(0, 2).join('; ') || 'no difference named'})`);
}
{
  // A GLYPH THAT KEEPS ITS OWN PAINT, RECOLORED BY THE PLAN (#2343 PR 2): a provider logo whose provider changed a color
  // and not a path. Its vectors take no host ink, so the in-place glyph must compare their fills too, or the update
  // keeps the old colors under a current stamp. Built on the icon set with the ink stripped and literal fills written,
  // the shape a mark's plan has. Mutation: the fills dropped from the in-place signature → `recolor/taken`.
  const own = (plans: AnatomyPlan[], hex: string, only?: number): AnatomyPlan[] => plans.map((p, i) => {
    const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
    const r = q.root as unknown as Record<string, unknown>;
    delete r.descendantFills;
    if (only === undefined || only === i) r.glyphSvg = String(r.glyphSvg).replace('fill="currentColor"', `fill="#${hex}"`);
    return q;
  });
  const base = own(plansOf('icon'), '111111');
  const w = await singleWorld(base);
  const t = { def: 'icon', plans: own(plansOf('icon'), 'aa0000', 9).map((p, i) => (i === 9 ? p : base[i])), single: true };
  const pre = await previewUpdate(w.host, [t]);
  const res = await applyUpdate(w.host, w.api as any, [t], previewHashOf(pre));
  const red = w.comps().filter((c) => ((c.children as Node[]) ?? []).some((k) => k.type === 'VECTOR' && Math.abs(((k.fills as { color?: { r: number } }[])?.[0]?.color?.r ?? 0) - 0xaa / 255) < 1e-6));
  ok(applyVerdict(res).ok && red.length === 1, `recolor/taken: the recolored glyph takes the new import's color, and no other changes (${red.length} red; ${applyVerdict(res).headline})`);
}
const pdOf = (n: Node, k: string): string => (n.getSharedPluginData as (a: string, b: string) => string)(NS, k);
const putPd = (n: Node, k: string, v: string): void => (n.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, k, v);
/** Each icon plan with its ink moved to `color/icon/secondary`, as `single/update` moves it. */
const reinked = (plans: AnatomyPlan[]): AnatomyPlan[] => plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; (q.root as unknown as Record<string, unknown>).descendantFills = 'color/icon/secondary'; return q; });
{
  // A MARK OR GLYPH REDRAWN IN ITS MAIN COMPONENT (#2343 PR 2, owner decision Q-B3 A): a brand swaps a mark by editing
  // the drawing inside `provider-logo/*` in Figma, and a rebuild must keep it. The drawing is the vectors' GEOMETRY, which
  // no node hash reads; `Baseline.art` does. Built here on the icon set, the same standalone-component path the marks
  // take. Mutations: the artwork arm of `baselineDiff` dropped → `redraw/listed`, `redraw/kept`; the kept artwork
  // laundered in `finishUpdated` → `redraw/still listed`.
  const plans = plansOf('icon');
  const w = await singleWorld(plans, ['color/icon/secondary']);
  const hit = w.comps()[7];
  const vec = ((hit.children as Node[]) ?? []).find((k) => k.type === 'VECTOR')!;
  const REDRAWN = [{ windingRule: 'NONZERO', data: 'M 2 2 L 22 2 L 22 22 L 2 22 Z' }];
  vec.vectorPaths = REDRAWN;
  const t = { def: 'icon', plans: reinked(plans), single: true };
  const pre = await previewUpdate(w.host, [t]);
  const member = `name=${String(hit.name).split('/').pop()}`;
  const listed = pre.sets[0].handEdits.filter((h) => h.member === member).map((h) => h.path);
  ok(JSON.stringify(listed) === JSON.stringify(['.']), `redraw/listed: the dry run reads the redrawn glyph as a hand edit at its frame (${JSON.stringify(listed)}; ${JSON.stringify(pre.sets[0].counts)})`);
  const res = await applyUpdate(w.host, w.api as any, [t], previewHashOf(pre));
  const nowVec = ((hit.children as Node[]) ?? []).find((k) => k.type === 'VECTOR');
  ok(JSON.stringify(nowVec?.vectorPaths) === JSON.stringify(REDRAWN) && applyVerdict(res).ok,
    `redraw/kept: the update keeps the designer's drawing rather than laying a fresh import over it (${JSON.stringify(nowVec?.vectorPaths)?.slice(0, 80)}; ${applyVerdict(res).headline})`);
  const post = (await previewUpdate(w.host, [t])).sets[0];
  ok(post.handEdits.some((h) => h.member === member && h.path === '.') && post.counts.current === 62,
    `redraw/still listed: the next dry run still reports the redraw, and the other 62 read current (${JSON.stringify(post.handEdits.filter((h) => h.member === member))}; ${JSON.stringify(post.counts)})`);
  // CONTROL: an untouched glyph's artwork reads the same across a rebuild, so the arm cannot fire on every glyph.
  ok(!pre.sets[0].handEdits.some((h) => h.member !== member), `redraw/control: no other glyph reads as redrawn (${pre.sets[0].handEdits.filter((h) => h.member !== member).length})`);
}
{
  // THE RECORD WRITE FAILS AFTER THE UPDATE (#2373): one icon's host refuses its as-built record. The stamp comes last
  // (§7), so the icon keeps the stamp it had and its in-progress marker, reads out of date in the next dry run, and the
  // outcome names it among the build's misses. The refusal is the TEST's, installed on the shim's node. Mutation:
  // `finishUpdated` writing the stamp before the record → `recordfail/unstamped`, `recordfail/out of date`.
  // The verdict reads the miss (#2477): no ✓, the set not verified, the icon out of the updated count and named.
  // Mutation: `applyVerdict` reading no misses again → `recordfail/verdict`.
  const plans = plansOf('icon');
  const w = await singleWorld(plans, ['color/icon/secondary']);
  const t = { def: 'icon', plans: reinked(plans), single: true };
  const pre = await previewUpdate(w.host, [t]);
  const hit = w.comps()[3];
  const [stampWas, recordWas] = [pdOf(hit, STAMP_KEY), pdOf(hit, BASELINE_KEY)];
  const real = hit.setSharedPluginData as (a: string, b: string, c: string) => void;
  hit.setSharedPluginData = (ns: string, k: string, v: string): void => {
    if (ns === NS && k === BASELINE_KEY) throw new Error('the host refused the write');
    real.call(hit, ns, k, v);
  };
  const res = await applyUpdate(w.host, w.api as any, [t], previewHashOf(pre));
  hit.setSharedPluginData = real;
  const v = applyVerdict(res);
  ok(!!stampWas && pdOf(hit, STAMP_KEY) === stampWas && pdOf(hit, BASELINE_KEY) === recordWas,
    `recordfail/unstamped: an icon whose record could not be written keeps the stamp it had, and its record (stamp ${pdOf(hit, STAMP_KEY) === stampWas ? 'kept' : `now ${pdOf(hit, STAMP_KEY)}`}, record ${pdOf(hit, BASELINE_KEY) === recordWas ? 'kept' : 'changed'})`);
  ok(pdOf(hit, 'memberUpdating') !== '', `recordfail/marker: it keeps its in-progress marker (${JSON.stringify(pdOf(hit, 'memberUpdating'))})`);
  // The build names a single component by its coordinate, `name=<glyph>` (#2296).
  const named = res.outcomes[0]?.misses.filter((x) => x.startsWith(`name=${String(hit.name).split('/').pop()}.asBuilt -> NOT RECORDED`)) ?? [];
  ok(named.length === 1, `recordfail/named: the outcome names the icon as not recorded (${JSON.stringify(named)}; ${v.headline})`);
  const post = (await previewUpdate(w.host, [t])).sets[0];
  ok(post.counts.current === 62 && post.counts.current + (post.counts.update ?? 0) + (post.counts.noBaseline ?? 0) === 63 && !post.handEdits.some((h) => h.member.endsWith(String(hit.name).split('/').pop()!)),
    `recordfail/out of date: the next dry run reads it out of date, never current, the other 62 current (${JSON.stringify(post.counts)})`);
  const glyph = String(hit.name).split('/').pop();
  ok(!v.ok && v.headline === '⚠ Updated 1 set · 1 to check' && v.lines[0] === 'icon: 62 updated in place.'
    && v.lines.includes(`icon: 1 variant not finished — name=${glyph} (its as-built record could not be written). It still reads as out of date; run Update file again to finish it.`),
    `recordfail/verdict: the verdict is not a ✓, counts 62 updated and names the icon not finished (${JSON.stringify(v)})`);
}
{
  // THE SAME FAILURE ON A SET MEMBER: `finishUpdated` is the set path's finish too, called from its own loop.
  const w = await world(TAG, plansOf(TAG), { extraVars: ['space/999'] });
  const next = moveGap(w.plans);
  const pre = await previewUpdate(w.host, [{ def: TAG, plans: next }]);
  const hit = membersOf(w.set())[9];
  const stampWas = pdOf(hit, STAMP_KEY);
  const real = hit.setSharedPluginData as (a: string, b: string, c: string) => void;
  hit.setSharedPluginData = (ns: string, k: string, v: string): void => {
    if (ns === NS && k === BASELINE_KEY) throw new Error('the host refused the write');
    real.call(hit, ns, k, v);
  };
  const res = await applyUpdate(w.host, w.api as any, [{ def: TAG, plans: next }], previewHashOf(pre));
  hit.setSharedPluginData = real;
  const post = (await previewUpdate(w.host, [{ def: TAG, plans: next }])).sets[0];
  const named = res.outcomes[0]?.misses.filter((x) => x.startsWith(`${String(hit.name)}.asBuilt -> NOT RECORDED`)) ?? [];
  ok(pdOf(hit, STAMP_KEY) === stampWas && post.counts.current === 44 && post.counts.update === 1 && named.length === 1,
    `recordfail/set member: a set member whose record could not be written keeps its stamp, reads out of date and is named (stamp ${pdOf(hit, STAMP_KEY) === stampWas ? 'kept' : 'moved'}; ${JSON.stringify(post.counts)}; ${JSON.stringify(named)})`);
  const v = applyVerdict(res);
  ok(!v.ok && v.headline === '⚠ Updated 1 set · 1 to check' && v.lines[0] === `${TAG}: 44 updated in place.`
    && v.lines.includes(`${TAG}: 1 variant not finished — ${String(hit.name)} (its as-built record could not be written). It still reads as out of date; run Update file again to finish it.`),
    `recordfail/set verdict: the set member's verdict is not a ✓, counts 44 updated and names it not finished (${JSON.stringify(v)})`);
}
{
  // A SKIPPED MEMBER WHOSE NAME IS A PREFIX OF AN UPDATED ONE'S (#2477 review). The shipped icons hold such pairs
  // (`name=status-success` / `name=status-success-solid` since #5123, which made `check` / `check-circle` no pair), and a
  // miss names a member by its whole name, so the skip on `name=status-success` (a layer added by hand) must not swallow
  // the record refused on `name=status-success-solid`. Mutation: the skipped-member
  // filter matching by substring again → `recordfail/prefix`.
  const plans = plansOf('icon');
  const w = await singleWorld(plans, ['color/icon/secondary']);
  const t = { def: 'icon', plans: reinked(plans), single: true };
  const glyphOf = (c: Node): string => String(c.name).split('/').pop()!;
  const skip = w.comps().find((c) => glyphOf(c) === 'status-success')!;
  const hit = w.comps().find((c) => glyphOf(c) === 'status-success-solid')!;
  const extra = (w.api.createFrame as () => Node)();
  extra.name = 'designer note';
  (skip.appendChild as (c: Node) => void)(extra);
  const pre = await previewUpdate(w.host, [t]);
  const real = hit.setSharedPluginData as (a: string, b: string, c: string) => void;
  hit.setSharedPluginData = (ns: string, k: string, v: string): void => {
    if (ns === NS && k === BASELINE_KEY) throw new Error('the host refused the write');
    real.call(hit, ns, k, v);
  };
  const res = await applyUpdate(w.host, w.api as any, [t], previewHashOf(pre));
  hit.setSharedPluginData = real;
  const o = res.outcomes[0];
  const v = applyVerdict(res);
  ok(o?.skipped.some((x) => x.member === 'name=status-success') && o.misses.some((x) => x.startsWith('name=status-success-solid.asBuilt -> NOT RECORDED'))
    && !v.ok && v.headline === '⚠ Updated 1 set · 1 to check' && v.lines[0] === 'icon: 61 updated in place, 1 left as it is.'
    && v.lines.includes('icon: 1 variant not finished — name=status-success-solid (its as-built record could not be written). It still reads as out of date; run Update file again to finish it.'),
    `recordfail/prefix: a skip on name=status-success leaves the refused record on name=status-success-solid in the misses and the verdict (skipped ${JSON.stringify(o?.skipped)}; misses ${JSON.stringify(o?.misses)}; ${JSON.stringify(v)})`);
}
{
  // WHICH MEMBER A MISS NAMES, as whole names (#2477 review), on misses written out by hand in the build's own forms.
  // `known` leaves `name=status-success` out, as a member this run adds is left out of it, so the prefix rows rest on the
  // boundary alone. Mutations: no boundary after the name → `misses/whole name` (the prefix rows); the longer-name rule
  // dropped → the dotted row.
  const known = ['name=check', 'size=1', 'size=1.5'];
  const rows: [string, string, boolean][] = [
    ['name=check.asBuilt -> NOT RECORDED (x)', 'name=check', true],
    ['name=status-success.asBuilt -> NOT RECORDED (x)', 'name=check', false],
    ['name=check/label.slot -> NOT MADE (x)', 'name=check', true],
    ['footprint -> name=status-success measures 24x24 but name=check measures 20x20 (same g)', 'name=check', true],
    ['footprint -> name=status-success measures 24x24 but name=plus measures 20x20 (same g)', 'name=check', false],
    ['size=1.5.asBuilt -> NOT RECORDED (x)', 'size=1', false],
    ['size=1.5.asBuilt -> NOT RECORDED (x)', 'size=1.5', true],
  ];
  const wrong = rows.filter(([miss, m, want]) => namesMember(miss, m, known) !== want);
  ok(!wrong.length, `misses/whole name: a miss names a member by its whole name, never a prefix of a longer one (wrong: ${JSON.stringify(wrong)})`);
}
{
  // ANY OTHER MISS FROM THE BUILD'S PASS (#2477): the set is not verified, the miss is quoted with its own reason, and
  // the updated count stands (the miss names a part, not a member). An outcome written out by hand, so the expected
  // lines are the test's, not the build's.
  const o = { def: 'x', set: 'x', updated: ['a=1', 'a=2'], added: 0, renamed: 0, deprecated: [], skipped: [], kept: [], unrecorded: [], handEdits: 'keep' as const, identity: [], content: [],
    misses: ['label.characters -> DISCARDED (set "Go", reads "")', 'a=3.asBuilt -> NOT RECORDED (the component is not in the file to read)'] };
  const v = applyVerdict({ outcomes: [o], refused: [], missing: [] } as any);
  ok(!v.ok && v.headline === '⚠ Updated 1 set · 1 to check' && v.lines[0] === 'x: 2 updated in place.'
    && v.lines[1] === "x: ⚠ 2 bindings Prism3 couldn't make."
    && !JSON.stringify(v).includes('DISCARDED') && !JSON.stringify(v).includes('NOT RECORDED')
    && JSON.stringify(otherMisses({ outcomes: [o] } as any)) === JSON.stringify([{ set: 'x', lines: o.misses }]),
    `misses/other: any other miss leaves the set not verified, one line counting bindings and no engine line on screen (#4370), the updated count as it was; the raw lines are the log's (${JSON.stringify(v)})`);
}
{
  // #3711 (Q-UF3 A): UNVERIFIED SETS WARN, THEY DON'T STOP. A run that wrote every set and left some to check is
  // `completed` and not `ok`, its headline the sets written and how many to check (DRAFT wording). A set that stopped or
  // was refused, or a stop the person asked for, is not `completed`, so Update file's run still ends there. Outcomes
  // written out by hand; the expected headlines are typed here. Mutations: `completed` read as `!stopped` alone →
  // `uf3/refused stops`; the warn headline counting only the sets to check → `uf3/warn`; the warn headline taking
  // precedence over a refused set → `uf3/refused stops`.
  const base = { updated: ['a=1'], added: 0, renamed: 0, deprecated: [], skipped: [], kept: [], unrecorded: [], handEdits: 'keep' as const, identity: [], content: [], misses: [] };
  const clean = (k: number) => Array.from({ length: k }, (_, i) => ({ ...base, def: `s${i}`, set: `s${i}` }));
  const toCheck = [{ ...base, def: 'p', set: 'p', content: ['a=1.fills: 2 paint(s) (Prism3 expects none)'] }, { ...base, def: 'q', set: 'q', misses: ['label.characters -> DISCARDED (set "Go", reads "")'] }];
  const warn = applyVerdict({ outcomes: [...clean(45), ...toCheck], refused: [], missing: [] } as any);
  ok(!warn.ok && warn.completed === true && warn.headline === '⚠ Updated 47 sets · 2 to check'
    && warn.lines.includes('p: 1 field still differs from what Prism3 expects — a=1.fills: 2 paint(s) (Prism3 expects none).')
    && warn.lines.includes("q: ⚠ 1 binding Prism3 couldn't make."),
    `uf3/warn: every set written, 2 to check, is completed, not ok, and says so (${warn.headline}; completed ${warn.completed})`);
  const one = applyVerdict({ outcomes: [toCheck[0]], refused: [], missing: [] } as any);
  ok(one.completed === true && one.headline === '⚠ Updated 1 set · 1 to check', `uf3/one: the count agrees with 1 (${one.headline})`);
  const refusedToo = applyVerdict({ outcomes: [...clean(2), toCheck[0], { ...base, def: 'r', set: 'r', updated: [], refused: 'the set moved since the check' }], refused: [], missing: [] } as any);
  ok(!refusedToo.ok && refusedToo.completed === false && refusedToo.headline === '✗ 1 set not updated',
    `uf3/refused stops: a refused set beside one to check is not completed, and the headline names the set not updated (${refusedToo.headline}; completed ${refusedToo.completed})`);
  const stopped = applyVerdict({ outcomes: [...clean(1), { ...base, def: 't', set: 't', stopped: 'the host threw' }], refused: [], missing: [] } as any);
  ok(!stopped.ok && stopped.completed === false && stopped.headline === '✗ update stopped at t', `uf3/stopped stops: a set that stopped is not completed (${stopped.headline})`);
  const halted = applyVerdict({ outcomes: [toCheck[0]], refused: [], missing: [], halted: { after: 'p', done: 1, total: 2, left: ['tag'], leftDefs: ['tag'] } } as any);
  ok(!halted.ok && halted.completed === false, `uf3/halted stops: a stop the person asked for is not completed (${halted.headline})`);
  const fine = applyVerdict({ outcomes: clean(3), refused: [], missing: [] } as any);
  ok(fine.ok && fine.completed === true && fine.headline === '✓ updated 3 in place', `uf3/clean: a clean run is ok and completed (${fine.headline})`);
}
{
  // A COUNT'S VERB AGREES WITH IT (#3243): "1 field still differs", "2 fields still differ"; "1 left as it is", "2 left
  // as they are". Outcomes written out by hand, so the expected lines are typed here, not built. Mutations: the verb
  // left plural → `verb/differs 1`; left singular → `verb/differ 2`; the pronoun left plural → `verb/left 1`.
  const base = { def: 'x', set: 'x', updated: ['a=1', 'a=2'], added: 0, renamed: 0, deprecated: [], skipped: [] as { member: string; reason: string }[], kept: [], unrecorded: [], handEdits: 'keep' as const, identity: [], content: [] as string[], misses: [] };
  const lineOf = (o: typeof base, re: RegExp): string => applyVerdict({ outcomes: [o], refused: [], missing: [] } as any).lines.find((l) => re.test(l)) ?? '(none)';
  const one = lineOf({ ...base, content: ['a=1/label.nestVariant: f/emphasis=secondary (Prism3 expects f/emphasis=primary)'] }, /from what Prism3 expects/);
  ok(one === 'x: 1 field still differs from what Prism3 expects — a=1/label.nestVariant: f/emphasis=secondary (Prism3 expects f/emphasis=primary).', `verb/differs 1: one field reads "still differs" (${one})`);
  const two = lineOf({ ...base, content: ['a=1/.opacity: 0.5 (Prism3 expects 1)', 'a=2/.opacity: 0.5 (Prism3 expects 1)'] }, /from what Prism3 expects/);
  ok(two === 'x: 2 fields still differ from what Prism3 expects — a=1/.opacity: 0.5 (Prism3 expects 1); a=2/.opacity: 0.5 (Prism3 expects 1).', `verb/differ 2: two fields read "still differ" (${two})`);
  const left1 = lineOf({ ...base, skipped: [{ member: 'a=3', reason: 'not built by Prism3' }] }, /left as/);
  ok(left1 === 'x: 2 updated in place, 1 left as it is.', `verb/left 1: one member left reads "left as it is" (${left1})`);
  const left2 = lineOf({ ...base, skipped: [{ member: 'a=3', reason: 'not built by Prism3' }, { member: 'a=4', reason: 'not built by Prism3' }] }, /left as/);
  ok(left2 === 'x: 2 updated in place, 2 left as they are.', `verb/left 2: two members left read "left as they are" (${left2})`);
}
{
  // FURNITURE DRAWN FOR A SET WHOSE MEMBERS WERE ALL LEFT (#2803 review): every member skipped (`noBaseline: 'skip'`
  // here) while the dry run also listed furniture. The furniture is drawn and named, but the members still hold what
  // the dry run listed, so the set is NOT UPDATED (#2364's rule), never a ✓. An outcome written out by hand, so the
  // expected lines are the test's. Mutation: the idle count skipping a set with furniture due → `idle/furniture`.
  const o = { def: 'button', set: 'button', updated: [], added: 0, renamed: 0, deprecated: [], skipped: [{ member: 'size=md', reason: 'no as-built record' }], kept: [], unrecorded: [], handEdits: 'keep' as const,
    identity: [], content: [], misses: [], furniture: { labels: 3, backdrops: 0, clear: 0 } };
  const v = applyVerdict({ outcomes: [o], refused: [], missing: [] } as any);
  ok(!v.ok && v.headline === '✗ 1 set not updated' && v.lines[0] === 'button: 3 canvas labels drawn, 1 left as it is.',
    `idle/furniture: a set whose members were all left is not updated, though its furniture was drawn (${JSON.stringify(v)})`);
  // #3326 PR 1 review S2. Mutation: the idle set's cause dropped (`applyVerdict`'s `isIdle` push) → `causes/idle`.
  ok(JSON.stringify(v.causes) === JSON.stringify([{ kind: 'bad', subject: 'button', what: 'not updated', reasons: ['size=md: no as-built record'] }]),
    `causes/idle: a set entered and left as it was is a cause, each member left with its reason (${JSON.stringify(v.causes)})`);
}
{
  // A RECORD-LESS SINGLE COMPONENT (#2373): the icons with no as-built record, as the Ref Legacy master's unrecorded sets were.
  // By default each is updated and named as updated without one, and is recorded after; under `noBaseline: 'skip'` it
  // is left exactly as it is, and named. Mutations: the default skipping → `unrecorded single/updated`; the skip
  // choice ignored → `unrecorded single/skip`.
  const plans = plansOf('icon');
  const w = await singleWorld(plans, ['color/icon/secondary']);
  for (const c of w.comps()) putPd(c, BASELINE_KEY, '');
  const t = { def: 'icon', plans: reinked(plans), single: true };
  const pre = await previewUpdate(w.host, [t]);
  ok(pre.sets[0]?.counts.noBaseline === 63, `premise: the dry run reads all 63 icons with no record (${JSON.stringify(pre.sets[0]?.counts)})`);
  const res = await applyUpdate(w.host, w.api as any, [t], previewHashOf(pre));
  const o = res.outcomes[0];
  const v = applyVerdict(res);
  ok(v.ok && o?.updated.length === 63 && o.unrecorded.length === 63,
    `unrecorded single/updated: by default every record-less icon is updated and named as updated without a record (${v.headline}; ${o?.updated.length} updated, ${o?.unrecorded.length} unrecorded)`);
  const sec = await varIdOf(w as unknown as World, 'color/icon/secondary');
  const inked = w.comps().filter((c) => ((c.children as Node[]) ?? []).filter((k) => k.type === 'VECTOR').every((k) => (k.fills as { boundVariables?: { color?: { id: string } } }[])[0]?.boundVariables?.color?.id === sec)).length;
  const post = (await previewUpdate(w.host, [t])).sets[0];
  ok(inked === 63 && post.counts.current === 63 && w.comps().every((c) => !!pdOf(c, BASELINE_KEY)),
    `unrecorded single/recorded: each takes the plan's ink and a record, and reads current after (${inked} inked; ${JSON.stringify(post.counts)})`);
}
{
  const plans = plansOf('icon');
  const w = await singleWorld(plans, ['color/icon/secondary']);
  const hit = w.comps()[7];
  putPd(hit, BASELINE_KEY, '');
  const dump = (): string => JSON.stringify([hit.name, [...(hit._pluginData as Map<string, string>)], ...(hit.findAll as () => Node[])().map((k) => [k.name, k.id, k.fills])]);
  const before = dump();
  const t = { def: 'icon', plans: reinked(plans), single: true };
  const pre = await previewUpdate(w.host, [t]);
  const res = await applyUpdate(w.host, w.api as any, [t], previewHashOf(pre), { choices: { noBaseline: 'skip' } });
  const o = res.outcomes[0];
  const post = (await previewUpdate(w.host, [t])).sets[0];
  ok(o?.updated.length === 62 && dump() === before && JSON.stringify(o.skipped.map((x) => x.reason)) === JSON.stringify(['no as-built record']) && post.counts.noBaseline === 1,
    `unrecorded single/skip: under noBaseline 'skip' the record-less icon is left exactly as it is and named, the other 62 updated (${o?.updated.length}, ${JSON.stringify(o?.skipped)}, ${dump() === before ? 'untouched' : 'written'}; ${JSON.stringify(post.counts)})`);
}
{
  // A DUPLICATE OF THE FILE, FOR THE SINGLE COMPONENTS (#2436): `format/duplicate` for the icons and the spinner. The
  // copy gives every component a new key; each copied component takes the original's stamp and record (its own id in
  // it). Every one reads current, or, under a stamp from an earlier plugin, built by one; never edited by hand.
  // Why `format/duplicate`'s mutations can't fail here: v3 hashes an instance's main and a style by name, and these defs
  // build neither (`premise: nothing keyed`). A def that gains a nested instance or a styled label fails that premise,
  // and is then guarded by the arm below as `format/duplicate` guards `tag`. Mutation: a component's bound paint hashed
  // with its file's key → `duplicate single/current`.
  const g = globalThis as { figma?: unknown };
  const had = g.figma;
  g.figma = { getStyleByIdAsync: async (id: string) => ({ name: id.replace(/^S:(B:)?/, '') }) };
  resetStyleNames();
  try {
    for (const id of ['icon', 'spinner']) {
      const plans = plansOf(id);
      const a = await singleWorld(plans);
      const b = await singleWorld(plans, [], { keyPrefix: 'KB', styleIdPrefix: 'B:' });
      const keyed = b.comps().flatMap((c) => (c.findAll as (f: (n: Node) => boolean) => Node[])((n) => n.type === 'INSTANCE' || (n.type === 'TEXT' && !!n.textStyleId))).length;
      const [ka, kb] = [String(a.comps()[0]?.key ?? ''), String(b.comps()[0]?.key ?? '')];
      ok(b.comps().length === plans.length && !!ka && !!kb && ka !== kb && keyed === 0,
        `premise: ${id}: the copy's ${b.comps().length} components carry other keys (${ka} / ${kb}), and nothing keyed: no instance, no styled text (${keyed})`);
      const byName = new Map(a.comps().map((c) => [String(c.name), c] as const));
      const copy = (stamp: (s: string) => string): void => {
        for (const c of b.comps()) {
          const src = byName.get(String(c.name))!;
          putPd(c, STAMP_KEY, stamp(pdOf(src, STAMP_KEY)));
          putPd(c, BASELINE_KEY, JSON.stringify({ ...JSON.parse(pdOf(src, BASELINE_KEY)), id: String(c.id) }));
        }
      };
      const t = { def: id, plans, single: true };
      copy((s) => s);
      const p = (await previewUpdate(b.host, [t])).sets[0];
      ok(p?.counts.current === plans.length && p.counts.handEdited === 0,
        `duplicate single/current: ${id}: in a copy of the file, every component reads current and none as edited by hand (${JSON.stringify(p?.counts)}; ${p?.handEdits.slice(0, 2).map((h) => `${h.member} ${h.path}`).join(' | ')})`);
      copy((s) => s.split('|').slice(0, 2).join('|'));
      const q = (await previewUpdate(b.host, [t])).sets[0];
      ok(q?.counts.revisionUnknown === plans.length && q.counts.handEdited === 0,
        `duplicate single/earlier: ${id}: under a stamp from an earlier plugin, every component reads built by one and none as edited by hand (${JSON.stringify(q?.counts)})`);
    }
  } finally { g.figma = had; resetStyleNames(); }
}

/* ── noop ────────────────────────────────────────────────────────────────────────────────────────────── */

// THE KIND RENAMES (#2343 PR 3, Q780 A, Q783 A): `card/` became `payment/` and `wallet/` became `logo/`, declared in
// COMPONENT_RENAMES. A file built before the rename holds `provider-logo/card/visa`; the reader must admit that former
// value (it has a second slash and is not a plan coordinate), so the dry run renames it in place rather than building
// a second component beside it. The old names are typed here from the ledger's decision, not read from it.
// Mutation: the ledger values dropped from `readSingleView`'s `known` → `marks/rename: dry run`.
section('single, place — a mark Update adds lands in its block, clear of the page (#3192)');
{
  // THE REFERENCE BRAND'S FAULT, REBUILT (#3192): the icon block at the page origin, the provider-logo block right of it
  // at y=144, and an Update that adds `provider/facebook-blue`. It landed at (0,0) on `icon/arrow-down`. Now it goes one
  // pitch (the widest mark plus 24, #3134) right of the end of the row that holds its kind, or into a free slot of the
  // block's own grid, overlapping no node on the page; every other component keeps its place and its id. Square marks,
  // as above, so the shim's span sizing reads no drift. Mutations: the executor as it stood before #3192 → `#3192 update
  // add` (at 0,0, over icon/arrow-down); the kind step off and the block's grid read from the page origin → `#3192 update
  // add` (outside its block).
  const glyphOf = (n: PlanNode): PlanNode | undefined => n.glyphSvg ? n : (n.children ?? []).map(glyphOf).find(Boolean);
  const MARK = 'provider/facebook-blue';
  const squareAll = plansOf('provider-logo').filter((p) => { const g = glyphOf(p.root)!; return g.glyphViewBox![0] === g.glyphViewBox![1]; });
  const misread = new Set((await previewUpdate((await singleWorld(squareAll)).host, [{ def: 'provider-logo', plans: squareAll, single: true }])).sets[0]?.states.map((x) => x.member) ?? []);
  const square = squareAll.filter((p) => !misread.has(`name=${p.coord.name}`));
  const icons = plansOf('icon');
  const w = await singleWorld(square.filter((p) => p.coord.name !== MARK), [...new Set(icons.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))]);
  const iconRun = await applyComponentPlan(icons, w.api, { emitAsComponents: true });
  const named = (pre: string): Node[] => w.comps().filter((c) => String(c.name).startsWith(pre));
  const shift = (ns: Node[], x: number, y: number): void => {
    const mx = Math.min(...ns.map((n) => Number(n.x))), my = Math.min(...ns.map((n) => Number(n.y)));
    for (const n of ns) { n.x = Number(n.x) - mx + x; n.y = Number(n.y) - my + y; }
  };
  shift(named('icon/'), 0, 0);
  shift(named('provider-logo/'), Math.max(...named('icon/').map((n) => Number(n.x) + Number(n.width))) + 2000, 144);
  const place = (): Map<string, string> => new Map(w.comps().map((c) => [String(c.name), `${c.id}@${c.x},${c.y}`] as const));
  const before = place();
  const t = { def: 'provider-logo', plans: square, single: true };
  const res = await applyUpdate(w.host, w.api as any, [t], previewHashOf(await previewUpdate(w.host, [t])));
  const after = place();
  const added = w.comps().find((c) => String(c.name) === `provider-logo/${MARK}`);
  const box = (n: Node) => ({ name: String(n.name), x: Number(n.x), y: Number(n.y), w: Number(n.width), h: Number(n.height) });
  const a = added ? box(added) : undefined;
  const hits = a ? w.page.children.filter((n) => n !== added).map(box).filter((o) => a.x < o.x + o.w && o.x < a.x + a.w && a.y < o.y + o.h && o.y < a.y + a.h).map((o) => o.name) : [];
  const marks = named('provider-logo/').filter((n) => n !== added).map(box);
  const pitch = Math.max(...marks.map((m) => m.w)) + 24;
  const ox = Math.min(...marks.map((m) => m.x)), oy = Math.min(...marks.map((m) => m.y));
  const kin = marks.filter((m) => m.name.startsWith('provider-logo/provider/'));
  const rowEnd = (y: number) => Math.max(...marks.filter((m) => m.y === y).map((m) => m.x));
  const besideKind = !!a && kin.some((k) => k.y === a.y) && a.x === rowEnd(a.y) + pitch;
  const inSlot = !!a && (a.x - ox) % pitch === 0 && (a.y - oy) % pitch === 0 && a.x >= ox && a.y >= oy;
  const moved = [...before].filter(([n, v]) => after.get(n) !== v).map(([n]) => n);
  ok(iconRun.misses.length === 0 && kin.length >= 2 && res.outcomes[0]?.added === 1 && !!a && (besideKind || inSlot) && hits.length === 0 && moved.length === 0,
    `#3192 update add: the mark Update adds lands ${besideKind ? 'beside its kind\'s row' : inSlot ? 'in a free slot of its block' : 'outside its block'} at ${a ? `${a.x},${a.y}` : 'nowhere'}, overlapping ${hits.length ? hits.slice(0, 3).join(', ') : 'nothing'}; ${moved.length} existing component(s) moved or re-keyed${moved.length ? ` (${moved.slice(0, 3).join(', ')})` : ''}`);
}
section('single, marks — an update re-lays a block still on the old 48px grid (#3145)');
{
  // THE TEMPLATE FILE'S CASE: the provider logos laid out at the fixed 48px pitch the executor used before #3142, so
  // the wide marks sit over their neighbors, and stamped by an earlier executor revision, so Update takes them. One
  // mark a designer dragged off the grid, and a designer's own component under the def's prefix, must stay exactly.
  // Stamped at revision 45, the last before the re-lay, so only reach entry 46 (`executor-reach.json`) makes them due.
  // Mutation: the re-lay call dropped from the emit branch → `relay marks/no overlap`, `relay marks/spacing`.
  const plans = plansOf('provider-logo');
  const w = await singleWorld(plans);
  const marks = w.comps();
  const cols = Math.max(1, Math.ceil(Math.sqrt(marks.length)));
  marks.forEach((c, i) => {
    c.x = 400 + (i % cols) * 48;
    c.y = 96 + Math.floor(i / cols) * 48;
    putPd(c, STAMP_KEY, pdOf(c, STAMP_KEY).replace(/\|\d+$/, '|45'));
  });
  const moved = marks[1];
  moved.x = 5003; moved.y = 3001;
  const f = (w.api.createFrame as () => Node)();
  const theirs = (w.api.createComponentFromNode as (n: Node) => Node)(f);
  theirs.name = 'provider-logo/payment/zz-own';
  if (!w.page.children.includes(theirs)) w.page.children.push(theirs);
  // On the grid's own offset (400 and 96 modulo 48), clear of the block at either pitch: only ownership keeps it in
  // place, not the offset. Mutation: the ownership filter dropped → `relay marks/theirs`.
  theirs.x = 400 + 48 * 60; theirs.y = 96;
  const where = (n: Node): string => `${n.x},${n.y}`;
  const keep = { moved: where(moved), theirs: where(theirs), ids: marks.map((c) => String(c.id)).join() };
  const grid = marks.filter((c) => c !== moved);
  const box = (n: Node) => ({ x: Number(n.x), y: Number(n.y), w: Number(n.width), h: Number(n.height) });
  const overlaps = (ns: Node[]): string[] => ns.flatMap((a, i) => ns.slice(i + 1).filter((b) => {
    const p = box(a), q = box(b);
    return p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h;
  }).map((b) => `${a.name} over ${b.name}`));
  ok(overlaps(grid).length > 0, `premise: at the old 48px pitch the wide marks overlap (${overlaps(grid).slice(0, 2).join('; ')})`);
  const t = { def: 'provider-logo', plans, single: true };
  const pre = await previewUpdate(w.host, [t]);
  ok((pre.sets[0]?.counts.update ?? 0) > 0, `premise: under an earlier executor revision the marks are due (${JSON.stringify(pre.sets[0]?.counts)})`);
  // Every mark due, not just the ones the shim reads as drifted: a block Updated under 44 or 45 that kept its overlaps
  // reads current unless entry 46 reaches provider-logo. Mutation: `"46": ["provider-logo"]` → `"46": []` → this.
  ok(pre.sets[0]?.counts.current === 0, `relay marks/due: stamped at revision 45, every mark reads due, none current (${JSON.stringify(pre.sets[0]?.counts)})`);
  const cell = (n: Node, ox: number, oy: number): string => `${Math.round((Number(n.x) - ox) / 48)},${Math.round((Number(n.y) - oy) / 48)}`;
  const cellsBefore = grid.map((c) => cell(c, 400, 96));
  const res = await applyUpdate(w.host, w.api as any, [t], previewHashOf(pre));
  const left = overlaps(grid);
  ok(left.length === 0, `relay marks/no overlap: after the update no mark Prism3 laid out sits over another (${left.length}: ${left.slice(0, 3).join('; ') || 'none'})`);
  const pitchX = Math.max(...marks.concat(theirs).map((c) => Number(c.width))) + 24;
  const pitchY = Math.max(...marks.concat(theirs).map((c) => Number(c.height))) + 24;
  const off = grid.filter((c, i) => {
    const [col, row] = cellsBefore[i].split(',').map(Number);
    return Number(c.x) !== 400 + col * pitchX || Number(c.y) !== 96 + row * pitchY;
  });
  ok(off.length === 0, `relay marks/spacing: each mark keeps its row and column, at the measured pitch ${pitchX}×${pitchY} from the block's corner (${off.length} off: ${off.slice(0, 2).map((c) => `${c.name}@${where(c)}`).join(', ') || 'none'})`);
  ok(where(moved) === keep.moved, `relay marks/hand moved: the mark a designer dragged off the grid stays where they put it (${where(moved)}, was ${keep.moved})`);
  ok(where(theirs) === keep.theirs && theirs.name === 'provider-logo/payment/zz-own', `relay marks/theirs: the component Prism3 did not build is not moved (${where(theirs)})`);
  ok(w.comps().filter((c) => c !== theirs).map((c) => String(c.id)).join() === keep.ids, 'relay marks/kept: every mark is the node it was, moved in place');
  const blockedMiss = (res.outcomes[0]?.misses ?? []).filter((m) => m.includes('NOT RE-LAID'));
  ok(blockedMiss.length === 0, `relay marks/clear: nothing blocks the new spacing, so nothing is reported kept (${blockedMiss[0] ?? 'none'})`);
  // Once re-laid, a second update moves nothing: the block no longer overlaps.
  const at = w.comps().map(where).join();
  const pre2 = await previewUpdate(w.host, [t]);
  await applyUpdate(w.host, w.api as any, [t], previewHashOf(pre2));
  ok(w.comps().map(where).join() === at, 'relay marks/settled: a second update leaves every mark where the first put it');
}
{
  // A NOTE IN THE WAY: a designer's frame sits where the re-laid block would reach, so nothing moves and the outcome
  // names the mark whose place is taken. Mutation: the obstacle check dropped → `relay marks/blocked`.
  const plans = plansOf('provider-logo');
  const w = await singleWorld(plans);
  const marks = w.comps();
  const cols = Math.max(1, Math.ceil(Math.sqrt(marks.length)));
  marks.forEach((c, i) => {
    c.x = (i % cols) * 48;
    c.y = Math.floor(i / cols) * 48;
    putPd(c, STAMP_KEY, pdOf(c, STAMP_KEY).replace(/\|\d+$/, '|41'));
  });
  const note = (w.api.createFrame as () => Node)();
  if (!w.page.children.includes(note)) w.page.children.push(note);
  note.x = cols * 48 + 8; note.y = 0;
  (note.resize as (a: number, b: number) => void)?.(40, 2000);
  if (Number(note.width) !== 40) { note.width = 40; note.height = 2000; }
  const before = w.comps().map((c) => `${c.x},${c.y}`).join();
  const t = { def: 'provider-logo', plans, single: true };
  const res = await applyUpdate(w.host, w.api as any, [t], previewHashOf(await previewUpdate(w.host, [t])));
  const miss = (res.outcomes[0]?.misses ?? []).find((m) => m.includes('NOT RE-LAID'));
  ok(w.comps().map((c) => `${c.x},${c.y}`).join() === before && !!miss,
    `relay marks/blocked: with a designer's frame where the new spacing reaches, no mark moves and the outcome says so (${miss ?? 'no line'})`);
}
{
  // A NOTE JUST BELOW WHERE THE RE-LAID BLOCK WOULD END, clear of it but nearer than the 24px gap new components keep
  // from every node: the re-lay keeps the same clearance, so it stops and names the mark. Mutation: the obstacles not
  // widened by `GAP` → `relay marks/gap`.
  const plans = plansOf('provider-logo');
  const w = await singleWorld(plans);
  const marks = w.comps();
  const cols = Math.max(1, Math.ceil(Math.sqrt(marks.length)));
  marks.forEach((c, i) => {
    c.x = (i % cols) * 48;
    c.y = Math.floor(i / cols) * 48;
    putPd(c, STAMP_KEY, pdOf(c, STAMP_KEY).replace(/\|\d+$/, '|45'));
  });
  const pitchY = Math.max(...marks.map((c) => Number(c.height))) + 24;
  const bottom = Math.max(...marks.map((c, i) => Math.floor(i / cols) * pitchY + Number(c.height)));
  const note = (w.api.createFrame as () => Node)();
  if (!w.page.children.includes(note)) w.page.children.push(note);
  note.x = 0; note.y = bottom + 10;
  (note.resize as (a: number, b: number) => void)?.(4000, 40);
  if (Number(note.width) !== 4000) { note.width = 4000; note.height = 40; }
  const before = w.comps().map((c) => `${c.x},${c.y}`).join();
  const t = { def: 'provider-logo', plans, single: true };
  const res = await applyUpdate(w.host, w.api as any, [t], previewHashOf(await previewUpdate(w.host, [t])));
  const miss = (res.outcomes[0]?.misses ?? []).find((m) => m.includes('NOT RE-LAID'));
  ok(w.comps().map((c) => `${c.x},${c.y}`).join() === before && !!miss,
    `relay marks/gap: a frame 10px below where the re-laid block would end, nearer than the 24px gap, stops the re-lay too (${miss ?? 'no line'})`);
}
{
  // A HAND-MOVED MARK IN THE WAY: a designer already pulled one of Prism3's marks apart from the overlap and dropped it
  // off the grid, right where a neighbor would land at the new spacing. It is Prism3's, so it is not an obstacle at
  // the call site; only the hand-moved list inside the re-lay protects it. Nothing moves and the outcome names the
  // mark whose place is taken. Mutation: the hand-moved marks left out of the re-lay's check → `relay marks/hand blocks`.
  const plans = plansOf('provider-logo');
  const w = await singleWorld(plans);
  const marks = w.comps();
  const cols = Math.max(1, Math.ceil(Math.sqrt(marks.length)));
  marks.forEach((c, i) => {
    c.x = (i % cols) * 48;
    c.y = Math.floor(i / cols) * 48;
    putPd(c, STAMP_KEY, pdOf(c, STAMP_KEY).replace(/\|\d+$/, '|45'));
  });
  const pitchX = Math.max(...marks.map((c) => Number(c.width))) + 24;
  const oldRight = Math.max(...marks.map((c) => Number(c.x) + Number(c.width)));
  const oldBottom = Math.max(...marks.map((c) => Number(c.y) + Number(c.height)));
  // The first row-0 slot whose new place starts clear of the old block; the hand-moved mark goes 3px into it, at
  // y 5, so it is off the grid's offset on both axes and clear of the block as it stands.
  const col = marks.findIndex((_, i) => i > 1 && i < cols && i * pitchX > oldRight);
  const hand = marks[1];
  hand.x = col * pitchX + 3; hand.y = 5;
  const clearOfOld = hand.x >= oldRight || hand.y >= oldBottom;
  const before = w.comps().map((c) => `${c.x},${c.y}`).join();
  const t = { def: 'provider-logo', plans, single: true };
  const res = await applyUpdate(w.host, w.api as any, [t], previewHashOf(await previewUpdate(w.host, [t])));
  const miss = (res.outcomes[0]?.misses ?? []).find((m) => m.includes('NOT RE-LAID'));
  ok(col > 1 && clearOfOld && w.comps().map((c) => `${c.x},${c.y}`).join() === before && !!miss && miss.startsWith(String(marks[col].name)),
    `relay marks/hand blocks: a mark a designer moved off the grid, where a neighbor would land at the new spacing, stops the re-lay and the outcome names that neighbor (slot ${col}, ${miss ?? 'no line'})`);
}
{
  // THE ICONS NEVER MOVE: an icon block at the old 48px pitch, stamped by an earlier revision so Update takes it, and a
  // designer's own icon wider than 24px under the def's prefix. The measured pitch counts it, so it reads above 48;
  // the icons do not overlap at 48, so none of them moves. The designer's icon sits up and left, clear of anywhere a
  // re-laid block would reach, so nothing else could stop a re-lay. Mutation: the overlap guard dropped →
  // `relay marks/icons kept`.
  const plans = plansOf('icon');
  const w = await singleWorld(plans);
  const icons = w.comps();
  const cols = Math.max(1, Math.ceil(Math.sqrt(icons.length)));
  icons.forEach((c, i) => {
    c.x = 400 + (i % cols) * 48;
    c.y = 96 + Math.floor(i / cols) * 48;
    putPd(c, STAMP_KEY, pdOf(c, STAMP_KEY).replace(/\|\d+$/, '|41'));
  });
  const f = (w.api.createFrame as () => Node)();
  const wide = (w.api.createComponentFromNode as (n: Node) => Node)(f);
  wide.name = 'icon/zz-wide';
  if (!w.page.children.includes(wide)) w.page.children.push(wide);
  (wide.resize as (a: number, b: number) => void)?.(80, 24);
  if (Number(wide.width) !== 80) { wide.width = 80; wide.height = 24; }
  wide.x = -2000; wide.y = -2000;
  const before = icons.map((c) => `${c.name}@${c.x},${c.y}`);
  const t = { def: 'icon', plans, single: true };
  const pre = await previewUpdate(w.host, [t]);
  ok((pre.sets[0]?.counts.update ?? 0) > 0, `premise: the icons stamped at revision 41 are due (${JSON.stringify(pre.sets[0]?.counts)})`);
  const res = await applyUpdate(w.host, w.api as any, [t], previewHashOf(pre));
  const after = icons.map((c) => `${c.name}@${c.x},${c.y}`);
  const movedIcons = after.filter((a, i) => a !== before[i]);
  ok(applyVerdict(res).ok && movedIcons.length === 0 && wide.x === -2000 && wide.y === -2000,
    `relay marks/icons kept: an icon block the old pitch fits stays exactly, though a wider hand-made icon measures the pitch past 48 (${movedIcons.length} moved${movedIcons.length ? `: ${movedIcons.slice(0, 2).join(', ')}` : ''}; ${applyVerdict(res).headline})`);
}

section('single, marks — a mark built under its former kind is renamed in place (#2343 PR 3)');
{
  // Typed from the decision: each new name and the name it had. One of each kind is renamed, picked among those the
  // shim reads clean as built (its span sizing misreads some real outlines as drift Figma's importer does not have).
  const TYPED: Record<string, string> = {
    'payment/amex': 'card/amex', 'payment/generic': 'card/generic', 'payment/mastercard': 'card/mastercard', 'payment/visa': 'card/visa',
    'logo/apple-pay': 'wallet/apple-pay-black', 'logo/google-pay': 'wallet/google-pay-black', 'logo/paypal-wordmark': 'wallet/paypal', 'logo/shop-pay': 'wallet/shop-pay',
  };
  const all = plansOf('provider-logo').filter((p) => String(p.coord.name) in TYPED);
  const misread = new Set((await previewUpdate((await singleWorld(all)).host, [{ def: 'provider-logo', plans: all, single: true }])).sets[0]?.states.map((x) => x.member) ?? []);
  const clean = all.filter((p) => !misread.has(`name=${p.coord.name}`)).map((p) => String(p.coord.name));
  const pick = ['payment/', 'logo/'].map((k) => clean.find((n) => n.startsWith(k))).filter((n): n is string => !!n);
  const plans = plansOf('provider-logo').filter((p) => [...pick, 'provider/google'].includes(String(p.coord.name)));
  const w = await singleWorld(plans);
  const FORMER: Record<string, string> = Object.fromEntries(pick.map((n) => [`provider-logo/${n}`, `provider-logo/${TYPED[n]}`]));
  for (const c of w.comps()) if (FORMER[String(c.name)]) c.name = FORMER[String(c.name)];
  const before = new Map(w.comps().map((c) => [String(c.name), { key: String(c.key), id: String(c.id) }] as const));
  ok(pick.length === 2 && plans.length === 3 && Object.values(FORMER).every((n) => before.has(n)), `premise: a payment tile and a logo sit under their former names (${[...before.keys()].join(', ')})`);
  const t = { def: 'provider-logo', plans, single: true };
  const pre = await previewUpdate(w.host, [t]);
  const c = pre.sets[0]?.counts;
  ok(c?.rename === 2 && c.add === 0 && c.members === 3, `marks/rename: dry run — the two former names read as members to rename, none to add (${JSON.stringify(c)})`);
  const res = await applyUpdate(w.host, w.api as any, [t], previewHashOf(pre));
  const after = new Map(w.comps().map((x) => [String(x.name), { key: String(x.key), id: String(x.id) }] as const));
  const kept = Object.entries(FORMER).every(([now, was]) => after.get(now)?.key === before.get(was)?.key && after.get(now)?.id === before.get(was)?.id);
  ok(applyVerdict(res).ok && after.size === 3 && Object.values(FORMER).every((n) => !after.has(n)) && kept,
    `marks/rename: apply — each renamed in place to its new kind, keeping its key and id (${applyVerdict(res).headline}; ${[...after.keys()].join(', ')})`);

  // TWO HOPS (#3156 review N2): a file built before #2343 PR 3 AND #3148 holds `brand-mark/card/<x>`, which takes the
  // def rename and then the value rename, in one update. Every mark sits under the old id, so the reader finds them there.
  const w2 = await singleWorld(plans);
  const OLD2: Record<string, string> = Object.fromEntries(plans.map((p) => {
    const now = `provider-logo/${p.coord.name}`;
    return [now, `brand-mark/${TYPED[String(p.coord.name)] ?? p.coord.name}`];
  }));
  for (const x of w2.comps()) if (OLD2[String(x.name)]) x.name = OLD2[String(x.name)];
  const before2 = new Map(w2.comps().map((x) => [String(x.name), { key: String(x.key), id: String(x.id) }] as const));
  ok(Object.values(OLD2).every((n) => before2.has(n)) && [...before2.keys()].every((n) => n.startsWith('brand-mark/')),
    `premise: every mark sits under the old id, the payment tile and logo under their former kinds too (${[...before2.keys()].join(', ')})`);
  const pre2 = await previewUpdate(w2.host, [t]);
  const c2 = pre2.sets[0]?.counts;
  ok(pre2.sets[0]?.setRename?.from === 'brand-mark' && c2?.rename === 2 && c2.add === 0 && c2.members === 3,
    `marks/two hops: dry run — read under brand-mark, the two former kinds to rename, none to add (${JSON.stringify({ setRename: pre2.sets[0]?.setRename, counts: c2 })})`);
  const res2 = await applyUpdate(w2.host, w2.api as any, [t], previewHashOf(pre2));
  const after2 = new Map(w2.comps().map((x) => [String(x.name), { key: String(x.key), id: String(x.id) }] as const));
  ok(applyVerdict(res2).ok && after2.size === 3 && Object.entries(OLD2).every(([now, was]) => after2.get(now)?.key === before2.get(was)?.key && after2.get(now)?.id === before2.get(was)?.id),
    `marks/two hops: apply — \`brand-mark/card/<x>\` is \`provider-logo/payment/<x>\`, each in place, keeping its key and id (${applyVerdict(res2).headline}; ${[...after2.keys()].join(', ')})`);
}

section('single, icons — a file built before the role rename has each icon renamed in place (#5123)');
{
  // Typed from the owner's decision (the research comment's table), never read from COMPONENT_RENAMES: each current name
  // and the name a file built before #5123 holds it under. All 17 renamed, by drawing (the triangle was
  // `warning-triangle`), and all 6 retired, each built as its twin's drawing under its own name. #5131 removed these names
  // from the brand input and the defs; a file still holds them, so this path must outlive that removal. Mutation: a
  // `value` or `drop` entry of #5123 deleted from `component-renames.ts` → `icons/rename: dry run` fails.
  const TYPED: Record<string, string> = {
    clear: 'close-filled', 'status-info': 'info-circle', 'status-info-solid': 'info-circle-filled', 'status-success': 'check-circle',
    'status-success-solid': 'check-circle-filled', 'status-warning': 'warning-triangle', 'status-warning-solid': 'warning-triangle-filled',
    'status-danger': 'error-circle', 'status-danger-solid': 'error-circle-filled', show: 'eye', hide: 'eye-off',
    'more-horizontal': 'more-horizontal-filled', 'more-vertical': 'more-vertical-filled', 'external-link': 'external-link-filled',
    play: 'play-circle', pause: 'pause-circle', placeholder: 'FPO-default-icon',
  };
  const RETIRED: Record<string, string> = { 'minus-filled': 'minus', 'plus-filled': 'plus', 'plus-circle': 'plus', 'plus-circle-filled': 'plus', 'eye-filled': 'show', 'eye-off-filled': 'hide' };
  const base = plansOf('icon').filter((p) => [...Object.keys(TYPED), 'plus', 'minus', 'check'].includes(String(p.coord.name)));
  const retired = Object.entries(RETIRED).map(([was, twin]) => {
    const t = base.find((p) => p.coord.name === twin)!;
    return { ...JSON.parse(JSON.stringify(t)), coord: { ...t.coord, name: was } } as AnatomyPlan;
  });
  const w = await singleWorld([...base, ...retired]);
  const FORMER: Record<string, string> = Object.fromEntries(Object.entries(TYPED).map(([now, was]) => [`icon/${now}`, `icon/${was}`]));
  for (const c of w.comps()) if (FORMER[String(c.name)]) c.name = FORMER[String(c.name)];
  const before = new Map(w.comps().map((c) => [String(c.name), { key: String(c.key), id: String(c.id) }] as const));
  ok(Object.values(FORMER).every((n) => before.has(n)) && Object.keys(RETIRED).every((n) => before.has(`icon/${n}`)) && before.size === 26,
    `premise: 17 icons sit under their former names, 6 retired ones under their own, and 3 current ones (${[...before.keys()].join(', ')})`);
  const t = { def: 'icon', plans: base, single: true };
  const pre = await previewUpdate(w.host, [t]);
  const c = pre.sets[0]?.counts;
  ok(c?.rename === 17 && c.add === 0 && (c.drop ?? 0) === 6,
    `icons/rename: dry run — the 17 former names read as icons to rename, the 6 retired ones as kept and marked deprecated, none to add (${JSON.stringify(c)})`);
  const res = await applyUpdate(w.host, w.api as any, [t], previewHashOf(pre));
  const after = new Map(w.comps().map((x) => [String(x.name), { key: String(x.key), id: String(x.id) }] as const));
  const kept = Object.entries(FORMER).every(([now, was]) => after.get(now)?.key === before.get(was)?.key && after.get(now)?.id === before.get(was)?.id);
  ok(applyVerdict(res).ok && Object.values(FORMER).every((n) => !after.has(n)) && kept,
    `icons/rename: apply — each icon renamed in place to its role name, keeping its key and id, so every placed instance stays linked (${applyVerdict(res).headline}; ${[...after.keys()].join(', ')})`);
  const unkept = Object.keys(RETIRED).filter((n) => {
    const gone = w.comps().find((x) => String(x.name) === `icon/${n}`);
    return !gone || String(gone.id) !== before.get(`icon/${n}`)?.id || !String(gone.description ?? '').startsWith(DEPRECATED_MARK);
  });
  ok(unkept.length === 0, `icons/retired: each of the 6 retired icons is kept, same id, and marked deprecated, never deleted (not so: ${unkept.join(', ') || 'none'})`);

  // #5131: A FILE'S STORED BRAND THAT STILL USES AN OLD NAME IS REFUSED, NOT HALF-READ. `materializerFor` falls back to
  // default levers when `brandTheme` fails, so a refusal swallowed there would update the file as if it had no brand.
  // Mutation: the `removedIconNameErrors` throw dropped from `applyIconMap` → `icons/old brand` fails.
  const oldBrand = { ...parseDesignMd(readFileSync(new URL('../../packages/engine/examples/prism3.design.md', import.meta.url), 'utf8')).input, icons: { map: { eye: 'plus' } } } as BrandInput;
  let why = '';
  try { materializeForBrand(componentDefs.find((d) => d.id === 'button')!, oldBrand); } catch (e) { why = (e as Error).message; }
  ok(why.includes('icons.map.eye') && why.includes("use 'show'"), `icons/old brand: a stored brand that maps eye is refused before any set is planned, naming show (${JSON.stringify(why)})`);
}

section('noop — a set already current is not written');
{
  const w = await world(TAG);
  const dump = (): string => JSON.stringify(membersOf(w.set()).map((m) => [m.name, [...(m._pluginData as Map<string, string>)]]));
  const before = dump();
  const { res } = await confirm(w, [{ def: TAG, plans: w.plans }]);
  ok(applyVerdict(res).headline === '✓ already up to date' && w.api._versions.length === 0 && dump() === before, `noop/nothing: no version, no write (${applyVerdict(res).headline})`);
}

/* ── order ───────────────────────────────────────────────────────────────────────────────────────────── */
section('order — nested sets first (Q8)');
{
  const ring = { def: 'focus-ring', plans: plansOf('focus-ring') };
  const button = { def: 'button', plans: plansOf('button') };
  const o = nestedFirst([button, ring]).map((t) => t.def);
  ok(JSON.stringify(o) === JSON.stringify(['focus-ring', 'button']), `order/nested first: the set button nests is updated before it (${JSON.stringify(o)})`);
}

section('order — a component this run adds counts as present for the set that nests it (#3343)');
{
  // THE TEMPLATE FILE'S CASE: Wallet button is due, and the plan's styled marks nest `provider-logo/button/*`, the
  // provider-logo members this same run adds. The check read them as absent and blocked Wallet button, so the owner had
  // to run Update twice. Now the run is read nested first and counts what an unblocked target adds. Built on the strict
  // host (the shim default). Mutations: the "added this run" credit removed (`addedThisRun` never filled) →
  // `run adds/check`, `run adds/one run` and `run adds/settled` fail; `nestedFirst`'s `<id>/` match for a single-component
  // def removed → `run adds/order` fails too.
  const isButton = (p: AnatomyPlan): boolean => String(p.coord.name).startsWith('button/');
  const providerAll = plansOf('provider-logo');
  const walletNow = plansOf('wallet-button');
  // The wallet button as an earlier plan drew it: every styled mark nested the provider's logo, which the file has.
  const LOGO = 'provider-logo/logo/apple-pay';
  const unstyled = (n: PlanNode): PlanNode => ({ ...n, ...(n.nestTarget?.startsWith('provider-logo/button/') ? { nestTarget: LOGO } : {}), children: n.children?.map(unstyled) } as PlanNode);
  const walletOld = walletNow.map((p) => ({ ...p, root: unstyled(p.root) }));
  const runAdds = async () => {
    const plans = [...providerAll, ...walletNow];
    const page: Page = { children: [] };
    const api = makeShim({
      vars: [...new Set(plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))],
      styles: [...new Set(plans.flatMap((p) => planTextStyles(p.root)))],
      effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))],
      comps: [SWAP_TARGET, 'focus-ring'], page, liveRoot: true, identities: true, liveComponents: true, scaleConstrained: true,
    }) as any;
    const marks = await applyComponentPlan(providerAll.filter((p) => !isButton(p)), api, { emitAsComponents: true });
    const wallet = await applyComponentPlan(walletOld, api);
    if (marks.misses.length || wallet.misses.length) throw new Error(`premise: built with misses: ${[...marks.misses, ...wallet.misses][0]}`);
    // The update reads the SET as the file holds it (live nodes), as `world` does. Copied, so fixed again: strict.
    const root = fixHostMethods({ ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) });
    const host = fixHostMethods({ ...api, root }) as unknown as ApplyHost;
    return { api, host, page };
  };
  const buttons = providerAll.filter(isButton).map((p) => `provider-logo/${String(p.coord.name)}`);
  const w = await runAdds();
  const names = (): string[] => w.page.children.filter((n) => n.type === 'COMPONENT').map((n) => String(n.name));
  ok(buttons.length === 11 && buttons.every((b) => !names().includes(b)) && JSON.stringify(walletOld) !== JSON.stringify(walletNow),
    `premise: the file lacks all 11 provider-logo button marks, and the wallet button's plan now nests them (${buttons.length})`);
  // Wallet button first, as the panel may list it: the run's order is its own.
  const targets: UpdateTarget[] = [{ def: 'wallet-button', plans: walletNow }, { def: 'provider-logo', plans: providerAll, single: true }];
  ok(JSON.stringify(nestedFirst(targets).map((t) => t.def)) === '["provider-logo","wallet-button"]',
    `run adds/order: provider-logo, a single-component def, is applied before the set nesting its components (${JSON.stringify(nestedFirst(targets).map((t) => t.def))})`);
  const pre = await previewUpdate(w.host, targets);
  const wb = pre.sets.find((p) => p.set === 'wallet-button');
  const pl = pre.sets.find((p) => p.set === 'provider-logo');
  ok(JSON.stringify(pre.sets.map((p) => p.set)) === '["wallet-button","provider-logo"]' && JSON.stringify(wb?.blockers) === '[]' && wb?.counts.update === 50
    && JSON.stringify(pl?.blockers) === '[]' && pl?.counts.add === 11,
    `run adds/check: wallet-button reads updatable, not blocked, and provider-logo adds its 11 marks (${JSON.stringify({ wallet: [wb?.blockers, wb?.counts.update], provider: [pl?.blockers, pl?.counts.add] })})`);
  const res = await applyUpdate(w.host, w.api, targets, previewHashOf(pre));
  const v = applyVerdict(res);
  const o = (def: string) => res.outcomes.find((x) => x.def === def);
  // Provider-logo's own verdict is not asserted whole: the shim misreads 21 non-square outlines as content drift Figma's
  // importer does not have (see the #2343 arms above), the same before and after this run.
  ok(!res.refusedAll && JSON.stringify(res.outcomes.map((x) => x.def)) === '["provider-logo","wallet-button"]' && !o('provider-logo')?.refused && o('provider-logo')?.added === 11
    && !o('wallet-button')?.refused && o('wallet-button')?.updated.length === 50 && JSON.stringify(o('wallet-button')?.misses) === '[]' && JSON.stringify(o('wallet-button')?.content) === '[]',
    `run adds/one run: provider-logo adds its 11 marks, then wallet-button updates its 50 due members, no miss (${v.headline}; ${JSON.stringify(res.outcomes.map((x) => [x.def, x.refused ?? '', x.added, x.updated.length, x.misses.slice(0, 1), x.content.slice(0, 1)]))})`);
  const post = await previewUpdate(w.host, targets);
  const wb2 = post.sets.find((p) => p.set === 'wallet-button');
  ok(buttons.every((b) => names().includes(b)) && JSON.stringify(wb2?.blockers) === '[]' && wb2?.counts.current === 68 && post.sets.find((p) => p.set === 'provider-logo')?.counts.add === 0,
    `run adds/settled: every mark is in the file, wallet-button reads all 68 current, and provider-logo has none left to add (${JSON.stringify(post.sets.map((p) => [p.set, p.blockers, p.counts.current, p.counts.add]))})`);
  // A BLOCKER THE RUN DOES NOT SUPPLY STILL BLOCKS: this run's provider-logo plans leave out one button mark, so nothing
  // adds it, and wallet-button is refused for that one mark and no other.
  const w2 = await runAdds();
  const short: UpdateTarget[] = [{ def: 'wallet-button', plans: walletNow }, { def: 'provider-logo', plans: providerAll.filter((p) => p.coord.name !== 'button/paypal-gold'), single: true }];
  const pre2 = await previewUpdate(w2.host, short);
  ok(JSON.stringify(pre2.sets.find((p) => p.set === 'wallet-button')?.blockers) === '["Not in this file: provider-logo/button/paypal-gold. Build provider-logo first, then run Update file again"]',
    `run adds/unsupplied: a mark the run does not add still blocks wallet-button, named alone (${JSON.stringify(pre2.sets.find((p) => p.set === 'wallet-button')?.blockers)})`);
  // A BLOCKED PROVIDER CREDITS NOTHING (review should-fix 1): this run's provider-logo is itself blocked — one of its
  // marks nests a component the file does not have — so the apply refuses it and adds none of its 11 marks. Its marks
  // must not count as present for wallet-button either, or wallet-button would read unblocked, pass `preflight`, and be
  // written nesting marks the file lacks. Mutation: the `!preview.blockers.length` guard on the credit removed →
  // `run adds/blocked provider` fails.
  const w3 = await runAdds();
  const LACKED = 'provider-logo-test/not-in-file';
  const blockedProvider = providerAll.map((p) => (p.coord.name === 'button/paypal-gold' ? { ...p, root: { ...p.root, nestTarget: LACKED } as PlanNode } : p));
  const blocked: UpdateTarget[] = [{ def: 'wallet-button', plans: walletNow }, { def: 'provider-logo', plans: blockedProvider, single: true }];
  const pre3 = await previewUpdate(w3.host, blocked);
  const pl3 = pre3.sets.find((p) => p.set === 'provider-logo');
  const wb3 = pre3.sets.find((p) => p.set === 'wallet-button');
  ok(!!pl3 && pl3.blockers.some((b) => b.includes(LACKED)),
    `premise: provider-logo is blocked by the nest the file lacks (${JSON.stringify(pl3?.blockers)})`);
  // #3772 review should-fix: a HARD-blocked provider must not credit `addedAfterTheme` either, or wallet-button reads
  // "updates after Theme" and is ticked while its provider adds nothing. Mutation: `else if (preview.themeBlocked)` → `else`
  // in update-plan.ts → this arm fails on `themeBlocked`.
  ok(wb3?.blockers.length === 1 && wb3.blockers[0].startsWith('Not in this file: ') && buttons.every((b) => wb3.blockers[0].includes(b)) && wb3.themeBlocked === undefined,
    `run adds/blocked provider: a blocked provider-logo credits none of its 11 marks, now or after Theme, so wallet-button is still blocked, naming each, and not theme-blocked (${JSON.stringify([wb3?.blockers, wb3?.themeBlocked])})`);
  // A PROVIDER ONLY THEME BLOCKS (#3770, the owner's template-file run of 2026-11-13): provider-logo binds a variable the
  // file lacks and Theme writes, so Update file runs it after Theme (#3421) and it adds its 11 marks then. Wallet button,
  // which nests those marks, read "needs Provider logo, which this file doesn't have" and was left out of the run, in a
  // file that holds Provider logo. It now reads blocked only until Theme, like its provider; its blockers are still the
  // file's as it is now, so the hash and the reasons with Theme unticked do not move. Mutation: the after-Theme credit
  // removed (`addedAfterTheme` never filled) → `run adds/after theme` fails.
  const w4 = await runAdds();
  const THEME_VAR = 'provider-logo-test/theme-writes-this';
  const themed = providerAll.map((p, i) => (i === 0 ? { ...p, root: { ...p.root, bound: { ...p.root.bound, paddingLeft: THEME_VAR } } as PlanNode } : p));
  const afterTheme: UpdateTarget[] = [{ def: 'wallet-button', plans: walletNow }, { def: 'provider-logo', plans: themed, single: true }];
  const pre4 = await previewUpdate(w4.host, afterTheme);
  const pl4 = pre4.sets.find((p) => p.set === 'provider-logo');
  const wb4 = pre4.sets.find((p) => p.set === 'wallet-button');
  ok(JSON.stringify(pl4?.blockers) === `["1 variable Prism3 binds is not in this file (${THEME_VAR})"]` && pl4?.themeBlocked === true,
    `premise: provider-logo is blocked only by a variable Theme writes (${JSON.stringify([pl4?.blockers, pl4?.themeBlocked])})`);
  ok(wb4?.themeBlocked === true && wb4.blockers.length === 1 && wb4.blockers[0].startsWith('Not in this file: ') && buttons.every((b) => wb4.blockers[0].includes(b)),
    `run adds/after theme: wallet-button reads blocked only until Theme, as its provider does, its blockers still naming the 11 marks (${JSON.stringify([wb4?.blockers, wb4?.themeBlocked])})`);
  // A lack nothing in the run supplies still blocks outright: the after-Theme credit covers only what that provider adds.
  // Mutation: the set read blocked until Theme whenever there is an after-Theme credit (`after.theme === after.lines.length`
  // dropped) → this arm fails.
  const w5 = await runAdds();
  const short5: UpdateTarget[] = [{ def: 'wallet-button', plans: walletNow }, { def: 'provider-logo', plans: themed.filter((p) => p.coord.name !== 'button/paypal-gold'), single: true }];
  const wb5 = (await previewUpdate(w5.host, short5)).sets.find((p) => p.set === 'wallet-button');
  ok(wb5?.themeBlocked === undefined && wb5.blockers.length === 1 && buttons.every((b) => wb5.blockers[0].includes(b)),
    `run adds/after theme, unsupplied: with a mark the run never adds, wallet-button is blocked outright, not until Theme (${JSON.stringify([wb5?.blockers, wb5?.themeBlocked])})`);
}

/* ── replace ─────────────────────────────────────────────────────────────────────────────────────────── */
section('replace — a child whose type changed is the one node replaced, and the dry run listed it');
{
  const w = await world(TAG);
  const before = identityOf(w.set());
  // The plan turns the swappable leading icon into a plain frame: a type change, and its swap property goes.
  const next = w.plans.map((p) => {
    const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
    const lv = planChild(planChild(q.root, 'content'), 'leadingVisual') as unknown as Record<string, unknown>;
    lv.type = 'FRAME';
    for (const k of ['swapTarget', 'propertyRef', 'descendantFills']) delete lv[k];
    return q;
  });
  const { pre, res } = await confirm(w, [{ def: TAG, plans: next }]);
  ok(pre.sets[0].replacements.filter((r) => r.path === 'content/leadingVisual').length === 45 && pre.sets[0].properties.remove.some((x) => x.name === '↳ swap leading icon'),
    `premise: the dry run lists the replacement on every member and the swap property's removal (${pre.sets[0].replacements.length}, ${JSON.stringify(pre.sets[0].properties.remove)})`);
  ok(applyVerdict(res).ok, `replace/verdict: ${applyVerdict(res).headline} (${applyVerdict(res).lines.slice(0, 2).join(' | ').slice(0, 240)})`);
  const after = identityOf(w.set());
  const kidsMoved = [...before.members].flatMap(([name, b]) => [...b.kids].filter(([path, id]) => after.members.get(name)?.kids.get(path) !== id).map(([path]) => path));
  const expected = (p: string) => p.startsWith('content#0/leadingVisual#');
  ok(kidsMoved.length > 0 && kidsMoved.every(expected), `replace/only that child: the leading icon is replaced, every other id kept (${kidsMoved.filter((p) => !expected(p)).slice(0, 2).join('; ') || `${kidsMoved.length} under leadingVisual`})`);
  ok([...before.members].every(([name, b]) => after.members.get(name)?.key === b.key), 'replace/keys: every member keeps its key');
  const lvType = membersOf(w.set()).map((m) => String(childNamed(childNamed(m, 'content'), 'leadingVisual')?.type));
  ok(lvType.every((t) => t === 'FRAME'), `replace/written: every member's leading visual is now a frame (${[...new Set(lvType)]})`);
  const defs = (w.set().componentPropertyDefinitions ?? {}) as Record<string, unknown>;
  ok(!Object.keys(defs).some((k) => k.startsWith('↳ swap leading icon')), `replace/property removed: the swap property is gone (${Object.keys(defs).filter((k) => !k.includes('=')).join(', ')})`);
}

{
  // #2673, A LAYER THE PLAN REPLACES FOR A TYPE CHANGE: a hand edit on it would go with the old node. The dry run reads it
  // as lost, and under Keep the member is skipped whole and named; the other 44 are replaced as above. Expected values
  // typed here. Mutation: `rebuilt` not seeded from the replacements → `replace/hand-edited lost`, `/kept`.
  const w = await world(TAG);
  const NAME = 'type=select, selection=unselected, size=medium, state=rest';
  const lv = (): Node => childNamed(childNamed(membersOf(w.set()).find((m) => m.name === NAME)!, 'content'), 'leadingVisual');
  const id = String(lv().id);
  lv().opacity = 0.5;
  const next = w.plans.map((p) => {
    const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
    const x = planChild(planChild(q.root, 'content'), 'leadingVisual') as unknown as Record<string, unknown>;
    x.type = 'FRAME';
    for (const k of ['swapTarget', 'propertyRef', 'descendantFills']) delete x[k];
    return q;
  });
  const { pre, res } = await confirm(w, [{ def: TAG, plans: next }]);
  const hand = pre.sets[0].handEdits.find((h) => h.member === NAME);
  ok(hand?.path === 'content/leadingVisual' && hand.conflict === true && hand.lost === true, `replace/hand-edited lost: the dry run reads the edit on the replaced layer as lost (${JSON.stringify(hand)})`);
  const o = res.outcomes[0];
  ok(o.skipped.some((k) => k.member === NAME && k.reason === 'the update rebuilds a layer edited by hand (content/leadingVisual)') && String(lv().id) === id && lv().type === 'INSTANCE' && lv().opacity === 0.5 && o.updated.length === 44,
    `replace/hand-edited kept: the member is skipped, and its leading icon keeps its id, its type and the edit (${JSON.stringify(o.skipped)}; ${String(lv().id)} ${String(lv().type)} ${String(lv().opacity)}; ${o.updated.length} updated)`);
}

/* ── property ────────────────────────────────────────────────────────────────────────────────────────── */
section('property — a default the plan changed is edited in place, keeping the property');
{
  const w = await world(TAG);
  const defs0 = w.set().componentPropertyDefinitions as Record<string, { type: string; defaultValue?: unknown }>;
  const labelKey = Object.keys(defs0).find((k) => k.startsWith('label#'))!;
  ok(defs0[labelKey]?.defaultValue === 'Tag', `premise: the label property defaults to Tag (${String(defs0[labelKey]?.defaultValue)})`);
  const next = w.plans.map((p) => {
    const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
    const label = planChild(planChild(planChild(q.root, 'content'), 'labelCheck'), 'label') as unknown as Record<string, unknown>;
    label.characters = 'Label';
    if ('textDefault' in label) label.textDefault = 'Label';
    return q;
  });
  const { pre, res } = await confirm(w, [{ def: TAG, plans: next }]);
  ok(pre.sets[0].properties.edit.some((x) => x.name === 'label' && x.to === 'Label'), `premise: the dry run lists the default change (${JSON.stringify(pre.sets[0].properties.edit)})`);
  ok(applyVerdict(res).ok, `property/verdict: ${applyVerdict(res).headline} (${applyVerdict(res).lines.slice(0, 2).join(' | ').slice(0, 240)})`);
  const defs1 = w.set().componentPropertyDefinitions as Record<string, { type: string; defaultValue?: unknown }>;
  ok(defs1[labelKey]?.defaultValue === 'Label', `property/edited: the same property (${labelKey}) now defaults to Label (${String(defs1[labelKey]?.defaultValue)})`);
  const texts = membersOf(w.set()).map((m) => String(childNamed(childNamed(childNamed(m, 'content'), 'labelCheck'), 'label').characters));
  ok(texts.every((t) => t === 'Label'), `property/shown: every member's label reads Label (${[...new Set(texts)]})`);
}

/* ── property rename (#2759) ─────────────────────────────────────────────────────────────────────────── */
section('property rename — each of the ledger\'s property renames renames the set\'s property in place, and an instance keeps its value (#2759)');
// The renames owner decision Q345 A made, typed here rather than read off COMPONENT_RENAMES: the ledger is
// the subject, so deleting any shipped entry fails this section by its def's name (`docs/34` shape 1). Image
// placeholder's `Marker` → `marker` left with the boolean itself (#4113, OD-I2 A); the image section holds its drop.
// Switch's `State icon` → `state icon` left the same way (#5564); the switch glyphs section holds its drop.
const PROPERTY_RENAMES_Q345: readonly (readonly [def: string, from: string, to: string])[] = [
  ['tag', 'Check icon', 'check icon'],
  ['segmented-control', 'Label', 'label'],
];
for (const [def, from, to] of PROPERTY_RENAMES_Q345) {
  // A file built before Q345, by the real executor from the plans as they were: the set's switch was `from`.
  const planned = plansOf(def);
  const old = planned.map((p) => JSON.parse(JSON.stringify(p).split(`"visibleProp":${JSON.stringify(to)}`).join(`"visibleProp":${JSON.stringify(from)}`)) as AnatomyPlan);
  ok(JSON.stringify(planned).includes(`"visibleProp":${JSON.stringify(to)}`) && !JSON.stringify(old).includes(`"visibleProp":${JSON.stringify(to)}`),
    `premise: ${def}: the plans name the switch '${to}', and the file was built from plans naming it '${from}'`);
  const w = await world(def, old);
  const defs0 = w.set().componentPropertyDefinitions as Record<string, { type: string; defaultValue?: unknown }>;
  const oldKey = Object.keys(defs0).find((k) => k.split('#')[0] === from)!;
  ok(!!oldKey && defs0[oldKey].defaultValue === true, `premise: ${def}: the set as built declares '${from}', on by default (${Object.keys(defs0).filter((k) => !k.includes('=')).join(', ')})`);
  const id = oldKey.slice(oldKey.lastIndexOf('#'));
  // A designer's instance with the switch off: the value a rename must keep.
  const comps = w.api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as unknown as { name: string; createInstance: () => Node }[];
  const inst = comps.find((c) => c.name === String(membersOf(w.set())[0].name))!.createInstance();
  (inst.setProperties as (p: Record<string, boolean>) => void)({ [oldKey]: false });
  const valueOf = (): unknown => Object.entries(inst.componentProperties as Record<string, { value: unknown }>).find(([k]) => k.endsWith(id))?.[1].value;
  ok(valueOf() === false, `premise: ${def}: the instance's switch is off under '${oldKey}' (${String(valueOf())})`);
  const before = identityOf(w.set());
  const unclaimed = (await previewUpdate(w.host, [{ def, plans: planned }], undefined, [])).sets[0].properties;
  ok(unclaimed.remove.some((x) => x.name === from) && unclaimed.add.some((x) => x.name === to) && !unclaimed.rename.length,
    `premise: ${def}: with no ledger entry the dry run removes '${from}' and adds '${to}', which would reset every instance (${JSON.stringify(unclaimed)})`);
  // The engine's own ledger, so the shipped entry is what is under test.
  const pre = await previewUpdate(w.host, [{ def, plans: planned }]);
  const props = pre.sets[0].properties;
  ok(props.rename.length === 1 && props.rename[0].from === from && props.rename[0].to === to && !props.add.length && !props.remove.length,
    `property rename/dry run: ${def}: one rename, '${from}' → '${to}', nothing added or removed (${JSON.stringify(props)})`);
  const res = await applyUpdate(w.host, w.api as any, [{ def, plans: planned }], previewHashOf(pre));
  ok(applyVerdict(res).ok && pre.sets[0].counts.handEdited === 0, `property rename/verdict: ${def}: ${applyVerdict(res).headline} (${applyVerdict(res).lines.slice(0, 2).join(' | ').slice(0, 240)})`);
  const defs1 = w.set().componentPropertyDefinitions as Record<string, { type: string }>;
  const named = Object.keys(defs1).filter((k) => !k.includes('=') && k.split('#')[0].toLowerCase() === to);
  ok(named.length === 1 && named[0] === `${to}${id}`, `property rename/in place: ${def}: one property, '${to}' under the same id ${id} (${named.join(', ')})`);
  ok(valueOf() === false, `property rename/instance kept: ${def}: the instance's switch is still off (${String(valueOf())})`);
  const after = identityOf(w.set());
  ok(after.set.join() === before.set.join() && [...before.members].every(([name, b]) => after.members.get(name)?.key === b.key && after.members.get(name)?.id === b.id), `property rename/keys: ${def}: the set and every member keep their keys and ids`);
  const post = (await previewUpdate(w.host, [{ def, plans: planned }])).sets[0];
  ok(post.counts.current === post.counts.members && !post.properties.rename.length && !post.properties.add.length && !post.properties.remove.length, `property rename/settled: ${def}: a second dry run lists no property change (${JSON.stringify(post.properties)})`);
}

/* ── TEXT property rename (#3554, Q-CC19 A) ──────────────────────────────────────────────────────────────── */
section('TEXT property rename — List.Item\'s `text` property becomes `label` in place, and a placed item keeps its typed text (#3554, Q-CC19 A)');
{
  // Typed here, not read off COMPONENT_RENAMES: the ledger is the subject, so deleting the shipped entry fails this
  // section by name (`docs/34` shape 1).
  const DEF = 'list-item', FROM = 'text', TO = 'label', TYPED = 'At least 12 characters';
  const planned = plansOf(DEF);
  const ref = (p: string): string => `"propertyRef":{"field":"characters","prop":${JSON.stringify(p)}}`;
  // A file built before Q-CC19 A, by the real executor from the plans as they were: the item text's property was `text`.
  const old = planned.map((p) => JSON.parse(JSON.stringify(p).split(ref(TO)).join(ref(FROM))) as AnatomyPlan);
  ok(JSON.stringify(planned).includes(ref(TO)) && !JSON.stringify(old).includes(ref(TO)) && JSON.stringify(old).includes(ref(FROM)),
    `premise: ${DEF}: the plans name the item text's property '${TO}', and the file was built from plans naming it '${FROM}'`);
  const w = await world(DEF, old);
  const defs0 = w.set().componentPropertyDefinitions as Record<string, { type: string; defaultValue?: unknown }>;
  const oldKey = Object.keys(defs0).find((k) => k.split('#')[0] === FROM)!;
  ok(!!oldKey && defs0[oldKey].type === 'TEXT' && defs0[oldKey].defaultValue === 'List item',
    `premise: ${DEF}: the set as built declares the TEXT property '${FROM}', default "List item" (${Object.keys(defs0).filter((k) => !k.includes('=')).join(', ')})`);
  const id = oldKey.slice(oldKey.lastIndexOf('#'));
  // A designer's placed item with its own text: the value the rename must keep.
  const comps = w.api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as unknown as { name: string; createInstance: () => Node }[];
  const inst = comps.find((c) => c.name === String(membersOf(w.set())[0].name))!.createInstance();
  (inst.setProperties as (p: Record<string, string>) => void)({ [oldKey]: TYPED });
  const valueOf = (): unknown => Object.entries(inst.componentProperties as Record<string, { value: unknown }>).find(([k]) => k.endsWith(id))?.[1].value;
  ok(valueOf() === TYPED, `premise: ${DEF}: the placed item reads "${TYPED}" under '${oldKey}' (${String(valueOf())})`);
  const before = identityOf(w.set());
  const unclaimed = (await previewUpdate(w.host, [{ def: DEF, plans: planned }], undefined, [])).sets[0].properties;
  ok(unclaimed.remove.some((x) => x.name === FROM) && unclaimed.add.some((x) => x.name === TO) && !unclaimed.rename.length,
    `premise: ${DEF}: with no ledger entry the dry run removes '${FROM}' and adds '${TO}', which would reset every placed item's text (${JSON.stringify(unclaimed)})`);
  // The engine's own ledger, so the shipped entry is what is under test.
  const pre = await previewUpdate(w.host, [{ def: DEF, plans: planned }]);
  const props = pre.sets[0].properties;
  ok(props.rename.length === 1 && props.rename[0].from === FROM && props.rename[0].to === TO && props.rename[0].type === 'TEXT' && !props.add.length && !props.remove.length,
    `TEXT property rename/dry run: ${DEF}: one rename, '${FROM}' → '${TO}', nothing added or removed (${JSON.stringify(props)})`);
  const res = await applyUpdate(w.host, w.api as any, [{ def: DEF, plans: planned }], previewHashOf(pre));
  ok(applyVerdict(res).ok && pre.sets[0].counts.handEdited === 0, `TEXT property rename/verdict: ${DEF}: ${applyVerdict(res).headline} (${applyVerdict(res).lines.slice(0, 2).join(' | ').slice(0, 240)})`);
  const defs1 = w.set().componentPropertyDefinitions as Record<string, { type: string; defaultValue?: unknown }>;
  const named = Object.keys(defs1).filter((k) => !k.includes('=') && (k.split('#')[0] === TO || k.split('#')[0] === FROM));
  ok(named.length === 1 && named[0] === `${TO}${id}` && defs1[named[0]].type === 'TEXT',
    `TEXT property rename/in place: ${DEF}: one TEXT property, '${TO}' under the same id ${id}, and no '${FROM}' (${named.join(', ')})`);
  ok(valueOf() === TYPED, `TEXT property rename/text kept: ${DEF}: the placed item still reads "${TYPED}", now under '${TO}' (${String(valueOf())})`);
  const after = identityOf(w.set());
  ok(after.set.join() === before.set.join() && [...before.members].every(([name, b]) => after.members.get(name)?.key === b.key && after.members.get(name)?.id === b.id), `TEXT property rename/keys: ${DEF}: the set and every member keep their keys and ids`);
  const post = (await previewUpdate(w.host, [{ def: DEF, plans: planned }])).sets[0];
  ok(post.counts.current === post.counts.members && !post.properties.rename.length && !post.properties.add.length && !post.properties.remove.length, `TEXT property rename/settled: ${DEF}: a second dry run lists no property change (${JSON.stringify(post.properties)})`);
}

/* ── def rename (#2759) ────────────────────────────────────────────────────────────────────────────────── */
section('def rename — a set built under a def\'s earlier id is found and renamed in place, every id kept (#2759)');
{
  // A file built before Q353, by the real executor from the plans as they were: the set is named `tab`.
  const NEW = 'tab-item';
  const planned = plansOf(NEW);
  const old = planned.map((p) => ({ ...JSON.parse(JSON.stringify(p)), component: 'tab' }) as AnatomyPlan);
  ok(planned.every((p) => p.component === NEW) && old.every((p) => p.component === 'tab'), 'premise: the plans name the set `tab-item`, and the file was built from plans naming it `tab`');
  const w = await world(NEW, old);
  ok(String(w.set().name) === 'tab', `premise: the file holds the set as 'tab' (${String(w.set().name)})`);
  const before = identityOf(w.set());
  const unclaimed = await previewUpdate(w.host, [{ def: NEW, plans: planned }], undefined, []);
  ok(unclaimed.missing.includes(NEW) && unclaimed.sets.length === 0, `premise: with no ledger entry the set is not found, so an update would build a second one (${JSON.stringify(unclaimed.missing)})`);
  // The engine's own ledger, so the shipped entry is what is under test.
  const pre = await previewUpdate(w.host, [{ def: NEW, plans: planned }]);
  const p0 = pre.sets[0];
  ok(!!p0 && p0.set === NEW && p0.setRename?.from === 'tab' && p0.setRename.to === NEW && !p0.blockers.length && !p0.counts.add && !p0.counts.drop,
    `def rename/dry run: the set is read under 'tab', to be renamed '${NEW}', with nothing added or dropped (${JSON.stringify(p0 ? { set: p0.set, setRename: p0.setRename, counts: p0.counts, blockers: p0.blockers } : null)})`);
  ok(previewLine(p0).endsWith('Renamed from tab.'), `def rename/line: the dry run's line says so (${previewLine(p0)})`);
  const res = await applyUpdate(w.host, w.api as any, [{ def: NEW, plans: planned }], previewHashOf(pre));
  ok(applyVerdict(res).ok, `def rename/verdict: ${applyVerdict(res).headline} (${applyVerdict(res).lines.slice(0, 2).join(' | ').slice(0, 240)})`);
  ok(String(w.set().name) === NEW && w.page.children.filter((n) => n.type === 'COMPONENT_SET').length === 1, `def rename/in place: one set, now named '${NEW}' (${w.page.children.filter((n) => n.type === 'COMPONENT_SET').map((n) => String(n.name)).join(', ')})`);
  const after = identityOf(w.set());
  ok(after.set.join() === before.set.join() && after.members.size === before.members.size && [...before.members].every(([name, b]) => after.members.get(name)?.key === b.key && after.members.get(name)?.id === b.id),
    'def rename/ids: the set and every member keep their keys and ids, so a placed instance still points at them');
  const post = (await previewUpdate(w.host, [{ def: NEW, plans: planned }])).sets[0];
  ok(!!post && !post.setRename && post.counts.current === post.counts.members, `def rename/settled: a second dry run finds the set under '${NEW}' and reads every member current (${JSON.stringify(post?.counts)})`);
}

section('def rename, nested — a set renamed in the same run counts as present for the set that nests it (#2759)');
{
  // Tab item and Tabs as a file built before Q353 holds them: the set `tab`, and Tabs' items nesting `tab`.
  const swapId = <T,>(plans: T[]): T[] => plans.map((p) => JSON.parse(JSON.stringify(p).split('"tab-item"').join('"tab"')) as T);
  const oldItem = swapId(plansOf('tab-item')), oldTabs = swapId(plansOf('tabs'));
  ok(JSON.stringify(oldTabs).includes('"nestTarget":"tab"') && !JSON.stringify(oldTabs).includes('tab-item'), 'premise: the old Tabs plans nest `tab`');
  const all = [...oldItem, ...oldTabs];
  const page: Page = { children: [] };
  const api = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])],
    styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => planComps(p.root)).filter((c) => c !== 'tab')])],
    page, liveRoot: true, identities: true, scaleConstrained: true,
  }) as any;
  for (const plans of [oldItem, oldTabs]) { const r = await applyComponentPlan(plans, api); if (r.misses.length) throw new Error(`premise: built with ${r.misses.length} miss(es): ${r.misses[0]}`); }
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  ok(JSON.stringify(page.children.filter((n) => n.type === 'COMPONENT_SET').map((n) => String(n.name))) === '["tab","tabs"]', 'premise: the file holds the sets `tab` and `tabs`');
  const both = await previewUpdate(host, [{ def: 'tab-item', plans: plansOf('tab-item') }, { def: 'tabs', plans: plansOf('tabs') }]);
  const tabsP = both.sets.find((x) => x.set === 'tabs');
  ok(both.sets.find((x) => x.set === 'tab-item')?.setRename?.from === 'tab' && !!tabsP && !tabsP.blockers.some((b) => b.includes('tab-item')),
    `def rename, nested/together: Tab item is renamed in the run, so Tabs is not refused for lacking it (${JSON.stringify(tabsP?.blockers)})`);
  // Each nested instance's main is a member the run renames in place, so Tabs' items read as Tab item's, not the wrong set.
  const wrong = JSON.stringify(tabsP ?? null).match(/[^"]*WRONG SET[^"]*/g) ?? [];
  ok(!!tabsP && wrong.length === 0, `def rename, nested/together: Tabs' items read as instances of tab-item, with no WRONG SET line (${wrong.length}: ${wrong[0] ?? 'none'})`);
  const alone = (await previewUpdate(host, [{ def: 'tabs', plans: plansOf('tabs') }])).sets[0];
  ok(alone.blockers.some((b) => b.startsWith('Not in this file: tab-item')), `def rename, nested/alone: without Tab item in the run, Tabs is refused, naming it (${JSON.stringify(alone.blockers)})`);
}

section('def rename, single — provider logos built as `brand-mark/…` are renamed in place by one update, their nests intact (#3148)');
{
  // A file built before #3148, by the real executor from the plans as they were: the marks are `brand-mark/<kind>/<name>`
  // and the wallet button and card number field nest them under that name. One update with today's plans for all three.
  const OLD = 'brand-mark', NEW = 'provider-logo';
  const toOld = <T,>(plans: T[]): T[] => plans.map((p) => JSON.parse(JSON.stringify(p).split(NEW).join(OLD)) as T);
  const HOSTS = ['wallet-button', 'card-number-field'];
  // The shim sizes a vector from its path's numbers and misreads some real outlines, as drift Figma's importer does not
  // have (see "single, marks" above). A first build of today's marks names them; the file holds every mark, the hosts
  // nest some of those, and the verify below excuses exactly these and nothing else.
  const misread = new Set((await previewUpdate((await singleWorld(plansOf(NEW))).host, [{ def: NEW, plans: plansOf(NEW), single: true }])).sets[0]?.states.map((x) => x.member) ?? []);
  const kept = plansOf(NEW);
  const oldMarks = toOld(kept), oldHosts = HOSTS.map((id) => toOld(plansOf(id)));
  ok(oldMarks.every((p) => p.component === OLD) && JSON.stringify(oldHosts[0]).includes(`"nestTarget":"${OLD}/`) && JSON.stringify(oldHosts[1]).includes(`"swapTarget":"${OLD}/`) && !JSON.stringify(oldHosts).includes(NEW),
    'premise: the old plans name the marks `brand-mark/…`; the wallet button nests them, and the card number field\'s tile starts at one, by that name');
  const all = [...plansOf('field-label'), ...plansOf('field-message'), ...oldMarks, ...oldHosts.flat()];
  const page: Page = { children: [] };
  const api = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])],
    styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    // The marks are the built ones, never stand-ins: an instance of one must point at the component the update renames.
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => planComps(p.root)).filter((c) => !c.startsWith(`${OLD}/`) && c !== 'field-label' && c !== 'field-message')])],
    page, liveRoot: true, identities: true, liveComponents: true, scaleConstrained: true,
  }) as any;
  const misses: string[] = [];
  // The field's own parts first, as a build places them: the card number field nests both.
  for (const id of ['field-label', 'field-message']) misses.push(...(await applyComponentPlan(plansOf(id), api)).misses);
  misses.push(...(await applyComponentPlan(oldMarks, api, { emitAsComponents: true })).misses);
  for (const plans of oldHosts) misses.push(...(await applyComponentPlan(plans, api)).misses);
  ok(misses.length === 0, `premise: the old file builds with no miss (${misses.length}: ${misses[0] ?? 'none'})`);
  const every = (types: string[]): Node[] => {
    const out: Node[] = [];
    const walk = (n: Node): void => { if (types.includes(String(n.type))) out.push(n); if (n.type !== 'INSTANCE') for (const c of (n.children as Node[] | undefined) ?? []) walk(c); };
    for (const n of page.children) walk(n);
    return out;
  };
  // The page's own nodes, and the shim's stand-ins for the other components the file holds (focus ring, the swap target).
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => [...new Set([...every(c.types), ...(c.types.includes('COMPONENT') ? api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as Node[] : [])])] } } as unknown as ApplyHost;
  // A designer's own components under the old prefix, one in each shape (#3156 review): `<id>/<value>`, which the dry
  // run reads as a member not built by Prism3, and `<id>/<kind>/<x>`, a value no plan holds, which it never reads as a
  // member. Neither is stamped, so neither is Prism3's, and the update renames neither.
  const own = (name: string): Node => {
    const n = (api.createComponentFromNode as (n: Node) => Node)((api.createFrame as () => Node)());
    n.name = name;
    if (!page.children.includes(n)) page.children.push(n);
    return n;
  };
  const theirs = [own(`${OLD}/handmade`), own(`${OLD}/payment/zz-own`)];
  // A designer's Figma Duplicate of a shipped mark, renamed (#3156 delta review N1): the copy carries the original's
  // stamp, but its record names the original's id, so `builtByPrism3` refuses it, and the rename leaves it alone.
  const pd = (n: Node, k: string): string => (n.getSharedPluginData as (a: string, b: string) => string)(NS, k);
  const original = page.children.find((n) => n.type === 'COMPONENT' && n.name === `${OLD}/payment/visa`)!;
  const copy = own(`${OLD}/payment/visa-copy`);
  for (const k of [STAMP_KEY, BASELINE_KEY]) (copy.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, k, pd(original, k));
  ok(!!pd(copy, STAMP_KEY) && JSON.parse(pd(copy, BASELINE_KEY) || '{}').id === String(original.id) && copy.id !== original.id,
    `premise: the copy carries \`${OLD}/payment/visa\`'s stamp, and its record names that original's id, not its own`);
  const marks = (): Node[] => page.children.filter((n) => n.type === 'COMPONENT' && !theirs.includes(n) && n !== copy);
  // Every instance inside the two hosts' sets that points at a mark, as (instance id → its main component's id).
  const instancesIn = (n: Node): Node[] => [...(n.type === 'INSTANCE' ? [n] : []), ...(n.type === 'INSTANCE' ? [] : ((n.children as Node[] | undefined) ?? []).flatMap(instancesIn))];
  // Each instance in the two hosts' sets that points at a mark: instance id → its main's id, as Figma holds it.
  const hostSets = (): Node[] => page.children.filter((n) => n.type === 'COMPONENT_SET' && HOSTS.includes(String(n.name)));
  const nested = (): Map<string, string> => new Map(hostSets().flatMap(instancesIn).flatMap((i) => {
    const id = (i.mainComponent as { id?: unknown } | undefined)?.id;
    return marks().some((c) => c.id === id) ? [[String(i.id), String(id)] as const] : [];
  }));
  const beforeMarks = new Map(marks().map((c) => [String(c.id), { key: String(c.key), name: String(c.name) }] as const));
  const beforeNests = nested();
  ok(beforeMarks.size === oldMarks.length && [...beforeMarks.values()].every((m) => m.name.startsWith(`${OLD}/`)) && beforeNests.size > 0,
    `premise: the file holds ${beforeMarks.size} marks named \`${OLD}/…\`, and ${beforeNests.size} nested instances of them in the two hosts`);
  const targets: UpdateTarget[] = [{ def: NEW, plans: kept, single: true }, ...HOSTS.map((id) => ({ def: id, plans: plansOf(id) }))];
  const unclaimed = await previewUpdate(host, [targets[0]], undefined, []);
  ok(unclaimed.missing.includes(NEW), `premise: with no ledger entry the marks are not found, so an update would build a second set of them (${JSON.stringify(unclaimed.missing)})`);
  // The engine's own ledger, so the shipped entry is what is under test.
  const pre = await previewUpdate(host, targets);
  const pm = pre.sets.find((x) => x.set === NEW);
  ok(!!pm && pm.setRename?.from === OLD && pm.setRename.to === NEW && !pm.blockers.length && !pm.counts.add && !pm.counts.drop && pm.counts.members === oldMarks.length + 1,
    `def rename, single/dry run: the marks are read under '${OLD}', to be renamed '${NEW}', with nothing added or dropped (${JSON.stringify(pm ? { setRename: pm.setRename, counts: pm.counts, blockers: pm.blockers } : null)})`);
  ok(!!pm && pm.counts.unstamped === 1 && pm.unstamped.length === 1 && pm.unstamped[0].endsWith('=handmade') && !JSON.stringify(pm).includes('zz-own'),
    `def rename, single/theirs, read: \`${OLD}/handmade\` is the one member not built by Prism3, and \`${OLD}/payment/zz-own\` is no member at all (${JSON.stringify(pm ? { unstamped: pm.unstamped, count: pm.counts.unstamped } : null)})`);
  ok(!!pm && previewLine(pm).endsWith(`Renamed from ${OLD}.`), `def rename, single/line: the dry run's line says so (${pm ? previewLine(pm) : 'none'})`);
  for (const id of HOSTS) {
    const hp = pre.sets.find((x) => x.set === id);
    const wrong = JSON.stringify(hp ?? null).match(/[^"]*WRONG COMPONENT[^"]*/g) ?? [];
    ok(!!hp && !hp.blockers.length && wrong.length === 0 && !hp.counts.add && !hp.counts.drop,
      `def rename, single/${id}: not refused, and its nested marks read as the renamed ones, with no WRONG COMPONENT line (${JSON.stringify(hp?.blockers)}; ${wrong.length}: ${wrong[0] ?? 'none'})`);
  }
  const res = await applyUpdate(host, api, targets, previewHashOf(pre));
  const outOf = (id: string) => res.outcomes.find((o) => o.def === id);
  const stray = (outOf(NEW)?.content ?? []).filter((c) => ![...misread].some((m) => c.startsWith(`${m}/`) || c.startsWith(`${m}.`)));  // `<member>.field` is a fault on the root (#2675)
  ok(!!outOf(NEW) && outOf(NEW)!.updated.length === kept.length && outOf(NEW)!.added === 0 && stray.length === 0 && !outOf(NEW)!.misses.length,
    `def rename, single/verdict: every mark updated in place, none added, and no field differs but the ${misread.size} the shim misreads (${outOf(NEW)?.updated.length}; ${stray.length}: ${stray[0] ?? 'none'})`);
  for (const id of HOSTS) {
    const o = outOf(id);
    ok(!!o && !o.refused && !o.stopped && o.added === 0 && !o.content.length && !o.misses.length,
      `def rename, single/${id} verified: updated in place, every field as planned, its nested marks included (${o ? `${o.updated.length} updated; ${o.content[0] ?? o.misses[0] ?? 'clean'}` : 'no outcome'})`);
  }
  const afterMarks = new Map(marks().map((c) => [String(c.id), { key: String(c.key), name: String(c.name) }] as const));
  ok(afterMarks.size === beforeMarks.size && [...beforeMarks].every(([id, b]) => afterMarks.get(id)?.key === b.key && afterMarks.get(id)?.name === `${NEW}/${b.name.slice(OLD.length + 1)}`),
    `def rename, single/in place: the same ${afterMarks.size} components, each keeping its id and key, renamed \`${NEW}/…\`, and no duplicate (${marks().length} components; ${[...afterMarks.values()].filter((m) => !m.name.startsWith(`${NEW}/`)).map((m) => m.name).slice(0, 3).join(', ') || 'none left under the old name'})`);
  ok(JSON.stringify(theirs.map((n) => n.name)) === JSON.stringify([`${OLD}/handmade`, `${OLD}/payment/zz-own`]) && theirs.every((n) => page.children.includes(n)),
    `def rename, single/theirs, kept: a designer's own components under the old prefix keep their names (${JSON.stringify(theirs.map((n) => n.name))})`);
  ok(copy.name === `${OLD}/payment/visa-copy` && page.children.includes(copy),
    `def rename, single/copy, kept: a designer's duplicate of a stamped mark (the stamp copied, the record naming the original) keeps its name (${copy.name})`);
  const afterNests = nested();
  ok(afterNests.size === beforeNests.size && [...beforeNests].every(([i, m]) => afterNests.get(i) === m),
    `def rename, single/nests: every nested instance in the wallet button and card number field is the same node, pointing at the same mark (${afterNests.size} of ${beforeNests.size})`);
  const post = await previewUpdate(host, targets);
  const pp = post.sets.find((x) => x.set === NEW);
  ok(!!pp && !pp.setRename && !pp.counts.add && post.missing.length === 0 && pp.counts.current + misread.size === pp.counts.members,
    `def rename, single/settled: a second dry run finds the marks under '${NEW}', every one current but the shim's misreads, nothing to rename or add (${JSON.stringify(pp?.counts)})`);
}

/* ── the #5577 renames ─────────────────────────────────────────────────────────────────────────────────── */
section('pagination item height — a set built at a fixed height hugs above a minimum in place; ids, a hand edit and typed text kept (#1758)');
{
  // The file as main built it before the swap: every cell's height fixed at its size's variable. The literal is the
  // test's own; the plan it updates to is the engine's current one. A designer set one member's side padding to space/0
  // and typed a number into a placed instance. Mutation: `height` back in the def → `premise` and `/written`.
  const DEF = 'pagination-item';
  const plans = plansOf(DEF);
  const WANT: Record<string, string> = { small: 'size/sm/height', medium: 'size/md/height', large: 'size/lg/height' };
  const old = plans.map((p) => {
    const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
    const b = q.root.bound as Record<string, string>;
    delete b.minHeight;
    b.height = WANT[q.size!];
    q.root.counterAxisSizingMode = 'FIXED';
    return q;
  });
  ok(plans.length === 87 && plans.every((p) => (p.root.bound as Record<string, string>).height === undefined && p.root.counterAxisSizingMode === 'AUTO'),
    'premise: the 87 plans fix no height, and the file is built from plans that do');
  const w = await world(DEF, old);
  const names = new Map(((await w.api.variables.getLocalVariablesAsync()) as { id: string; name: string }[]).map((v) => [v.id, v.name]));
  const boundTo = (m: Node, f: string): string | undefined => {
    const id = (m.boundVariables as Record<string, { id: string } | undefined>)[f]?.id;
    return id === undefined ? undefined : names.get(id)!.split('/').slice(1).join('/');
  };
  const sizeOf = (m: Node): string => /size=(\w+)/.exec(String(m.name))![1];
  ok(membersOf(w.set()).every((m) => boundTo(m, 'height') === WANT[sizeOf(m)] && boundTo(m, 'minHeight') === undefined), 'premise: every member as built binds a fixed height and no minimum');
  const edited = membersOf(w.set())[0];
  const zero = (await w.api.variables.getLocalVariablesAsync()).find((v: { name: string }) => v.name.endsWith('/space/0'));
  for (const f of ['paddingLeft', 'paddingRight']) (edited.setBoundVariable as (f: string, v: unknown) => void)(f, zero);
  const comps = w.api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as unknown as { name: string; createInstance: () => Node }[];
  const inst = comps.find((c) => c.name === String(edited.name))!.createInstance();
  const labelKey = Object.keys(w.set().componentPropertyDefinitions as Record<string, unknown>).find((k) => k.split('#')[0] === 'label')!;
  (inst.setProperties as (p: Record<string, string>) => void)({ [labelKey]: '42' });
  const before = identityOf(w.set());
  const { pre, res } = await confirm(w, [{ def: DEF, plans }]);
  const p = pre.sets[0];
  ok(!!p && !p.blockers.length && p.counts.add === 0 && p.counts.drop === 0 && p.replacements.length === 0 && p.handEdits.length === 1 && p.handEdits[0].member === String(edited.name),
    `pagination height/dry run: nothing added, dropped or replaced, and the one hand edit is reported (${JSON.stringify(p?.counts)}, ${p?.handEdits.length} hand edits)`);
  const after = identityOf(w.set());
  const moved = [...before.members].filter(([name, b]) => after.members.get(name)?.key !== b.key || after.members.get(name)?.id !== b.id).map(([n]) => n);
  const kidsMoved = [...before.members].flatMap(([name, b]) => [...b.kids].filter(([path, id]) => after.members.get(name)?.kids.get(path) !== id).map(([path]) => `${name}/${path}`));
  ok(applyVerdict(res).ok && after.set.join() === before.set.join() && moved.length === 0 && kidsMoved.length === 0 && after.members.size === 87,
    `pagination height/in place: the set, every member and every layer keeps its key and id (${applyVerdict(res).headline}; ${moved.length} members, ${kidsMoved.length} layers moved)`);
  // The edited cell is kept whole, its old fixed height with it, and the run names it: Update never half-writes a hand edit.
  const wrong = membersOf(w.set()).filter((m) => m !== edited).filter((m) => boundTo(m, 'height') !== undefined || boundTo(m, 'minHeight') !== WANT[sizeOf(m)] || m.counterAxisSizingMode !== 'AUTO')
    .map((m) => `${String(m.name)}: height ${boundTo(m, 'height')}, minHeight ${boundTo(m, 'minHeight')}, ${String(m.counterAxisSizingMode)}`);
  ok(wrong.length === 0, `pagination height/written: the 86 members no one edited hug above size/{sm,md,lg}/height and fix no height (${wrong.length} off: ${wrong.slice(0, 2).join('; ')})`);
  const kept = res.outcomes[0].kept;
  ok(['paddingLeft', 'paddingRight'].every((f) => boundTo(edited, f) === 'space/0') && boundTo(edited, 'height') === WANT[sizeOf(edited)] && kept.length === 1
    && membersOf(w.set()).slice(1).every((m) => boundTo(m, 'paddingLeft') === 'space/100'),
    `pagination height/hand edit kept: the edited member keeps the designer\'s side padding and the height it had, is listed as kept, and no other member took the padding (${JSON.stringify(kept)})`);
  ok((inst.componentProperties as Record<string, { value: unknown }>)[labelKey]?.value === '42', 'pagination height/instance kept: the placed instance still reads the number typed into it');
  const post = (await previewUpdate(w.host, [{ def: DEF, plans }])).sets[0];
  ok(post?.counts.update === 0 && post.counts.current === 86 && post.handEdits.length === 1,
    `pagination height/current: the next dry run has nothing to update and still reports the hand edit (${JSON.stringify(post?.counts)})`);
}

section('field and Counter height — a set built at a fixed height hugs above a minimum in place; ids, a hand edit and typed text kept (#1758)');
{
  // The file as main built it: the control's height fixed at its size's variable, and Counter's edge one weight, with
  // ghost's focus member holding its 1px as a literal padding. Typed here; the plan it updates to is the engine's current
  // one. A designer set one member's side padding to space/0 and typed into a placed instance. Mutation: `height` back in
  // the def → `premise` and `/written`.
  const FIELD: Record<string, string> = { small: 'size/md/min-height', medium: 'size/md/min-height', large: 'size/lg/height' };
  // Small since #4017: the update also moves the minimum to the small Button's height.
  const FIELD_NOW: Record<string, string> = { ...FIELD, small: 'size/sm/height' };
  const COUNTER: Record<string, string> = { small: 'size/sm/height', medium: 'size/md/height', large: 'size/lg/height' };
  const SIDES = ['strokeTopWeight', 'strokeRightWeight', 'strokeBottomWeight', 'strokeLeftWeight'];
  for (const [DEF, count, WANT, prop, typed] of [
    ['text-field', 84, FIELD, 'entered text', 'Ada'], ['password-field', 84, FIELD, 'entered text', '••••'], ['search-field', 84, FIELD, 'entered text', 'boots'],
    ['card-number-field', 84, FIELD, 'entered text', '4111'], ['counter', 18, COUNTER, 'value', '7'],
  ] as const) {
    const plans = plansOf(DEF);
    const control = (p: AnatomyPlan): PlanNode => planChild(p.root, 'control');
    const old = plans.map((p) => {
      const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
      const c = control(q), b = c.bound as Record<string, string>;
      delete b.minHeight;
      b.height = WANT[q.size!];
      c.counterAxisSizingMode = 'FIXED';
      if (DEF === 'counter') {
        const focus = (q.coord as Record<string, string>).state === 'focus-visible';
        for (const k of SIDES) delete b[k];
        b.strokeWeight = focus ? 'focus/ring/width' : 'border-width/hairline';
        if (focus && (q.coord as Record<string, string>).appearance === 'ghost') {
          for (const k of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft']) delete b[k];
          (c as { paddingPx?: Record<string, number> }).paddingPx = { paddingTop: 1, paddingRight: 1, paddingBottom: 1, paddingLeft: 1 };
          delete (c as { strokeInLayout?: true }).strokeInLayout;
        }
      }
      return q;
    });
    ok(plans.length === count && plans.every((p) => (control(p).bound as Record<string, string>).height === undefined && control(p).counterAxisSizingMode === 'AUTO'),
      `premise ${DEF}: the ${count} plans fix no control height, and the file is built from plans that do`);
    // Password field sets its nested Button's label and Counter its nested buttons' icons, so those carry the properties.
    const w = await world(DEF, old, { extraVars: [...new Set(plans.flatMap((p) => planBoundVars(p.root)))], componentProps: {
      button: { 'label#1:0': { type: 'TEXT', defaultValue: 'Button' } }, 'flush-icon-button-neutral': { 'swap icon#1:0': { type: 'INSTANCE_SWAP', defaultValue: SWAP_TARGET } } },
      mark: DEF === 'card-number-field' ? planChild(control(plans[0]), 'cardMark').swapTarget : undefined });
    const names = new Map(((await w.api.variables.getLocalVariablesAsync()) as { id: string; name: string }[]).map((v) => [v.id, v.name]));
    const boundTo = (m: Node, f: string): string | undefined => {
      const id = (childNamed(m, 'control').boundVariables as Record<string, { id: string } | undefined>)[f]?.id;
      return id === undefined ? undefined : names.get(id)!.split('/').slice(1).join('/');
    };
    const sizeOf = (m: Node): string => /size=(\w+)/.exec(String(m.name))![1];
    ok(membersOf(w.set()).every((m) => boundTo(m, 'height') === WANT[sizeOf(m)] && boundTo(m, 'minHeight') === undefined), `premise ${DEF}: every member as built fixes its control's height and binds no minimum`);
    const edited = membersOf(w.set())[0];
    const zero = (await w.api.variables.getLocalVariablesAsync()).find((v: { name: string }) => v.name.endsWith('/space/0'));
    const box = childNamed(edited, 'control');
    for (const f of ['paddingLeft', 'paddingRight']) (box.setBoundVariable as (f: string, v: unknown) => void)(f, zero);
    const comps = w.api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as unknown as { name: string; createInstance: () => Node }[];
    const inst = comps.find((c) => c.name === String(membersOf(w.set())[1].name))!.createInstance();
    const key = Object.keys(w.set().componentPropertyDefinitions as Record<string, unknown>).find((k) => k.split('#')[0] === prop)!;
    (inst.setProperties as (p: Record<string, string>) => void)({ [key]: typed });
    const before = identityOf(w.set());
    const { pre, res } = await confirm(w, [{ def: DEF, plans }]);
    const p = pre.sets[0];
    ok(!!p && !p.blockers.length && p.counts.add === 0 && p.counts.drop === 0 && p.replacements.length === 0 && p.handEdits.length === 1 && p.handEdits[0].member === String(edited.name),
      `field height/dry run ${DEF}: nothing added, dropped or replaced, and the one hand edit is reported (${JSON.stringify(p?.counts)}, ${p?.handEdits.length} hand edits)`);
    const after = identityOf(w.set());
    const moved = [...before.members].filter(([name, b]) => after.members.get(name)?.key !== b.key || after.members.get(name)?.id !== b.id).map(([n]) => n);
    const kidsMoved = [...before.members].flatMap(([name, b]) => [...b.kids].filter(([path, id]) => after.members.get(name)?.kids.get(path) !== id).map(([path]) => `${name}/${path}`));
    ok(applyVerdict(res).ok && after.set.join() === before.set.join() && moved.length === 0 && kidsMoved.length === 0 && after.members.size === count,
      `field height/in place ${DEF}: the set, every member and every layer keeps its key and id (${applyVerdict(res).headline}; ${moved.length} members, ${kidsMoved.length} layers moved)`);
    // Every binding on each control is the plan's and nothing else, so no old height or edge weight stays behind.
    const plan = new Map(plans.map((q) => [planComponentName(q), control(q)]));
    const wrong = membersOf(w.set()).filter((m) => m !== edited).filter((m) => {
      const c = childNamed(m, 'control'), want: Record<string, string> = { ...(plan.get(String(m.name))!.bound as Record<string, string>) };
      if (want.strokeWeight) { for (const k of SIDES) want[k] = want.strokeWeight; delete want.strokeWeight; }
      const have = Object.keys(c.boundVariables as object).filter((f) => f !== 'fills' && f !== 'strokes');
      return want.minHeight !== (WANT === FIELD ? FIELD_NOW : WANT)[sizeOf(m)] || c.counterAxisSizingMode !== 'AUTO' || have.sort().join() !== Object.keys(want).sort().join() || have.some((f) => boundTo(m, f) !== want[f]);
    }).map((m) => `${String(m.name)}: height ${boundTo(m, 'height')}, minHeight ${boundTo(m, 'minHeight')}, ${String(childNamed(m, 'control').counterAxisSizingMode)}`);
    ok(wrong.length === 0, `field height/written ${DEF}: the ${count - 1} members no one edited hug above their size's minimum and bind only what the plan binds (${wrong.length} off: ${wrong.slice(0, 2).join('; ')})`);
    const kept = res.outcomes[0].kept;
    ok(['paddingLeft', 'paddingRight'].every((f) => boundTo(edited, f) === 'space/0') && boundTo(edited, 'height') === WANT[sizeOf(edited)] && kept.length === 1,
      `field height/hand edit kept ${DEF}: the edited member keeps the designer's side padding and the height it had, and is listed as kept (${JSON.stringify(kept)})`);
    ok((inst.componentProperties as Record<string, { value: unknown }>)[key]?.value === typed, `field height/instance kept ${DEF}: the placed instance still reads what was typed into it`);
    const post = (await previewUpdate(w.host, [{ def: DEF, plans }])).sets[0];
    ok(post?.counts.update === 0 && post.counts.current === count - 1 && post.handEdits.length === 1,
      `field height/current ${DEF}: the next dry run has nothing to update and still reports the hand edit (${JSON.stringify(post?.counts)})`);
  }
}

section('Select caret — a set built before the caret had its own cell updates in place; ids, a designer\'s edit and typed text kept (#4017)');
{
  // The file as main built it: the caret directly in the control at icon/size/sm, the leading icon at icon/size/sm, small at the
  // 44px floor and large with 24px side padding. Typed here; the plan it updates to is the engine's current one. A designer
  // changed one member's side padding and another's caret, and typed into a placed instance. EXPECTED, also typed: the caret's variable
  // and its cell's at each size. Mutation: `stackCentered` dropped from the def → `/caret`; the cell unwrapped → `premise`.
  const DEF = 'select', plans = plansOf(DEF);
  const CARET: Record<string, [string, string]> = { small: ['icon/size/2xs', 'icon/size/xs'], medium: ['icon/size/xs', 'icon/size/sm'], large: ['icon/size/sm', 'icon/size/md'] };
  const control = (p: AnatomyPlan): PlanNode => planChild(p.root, 'control');
  const old = plans.map((p) => {
    const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
    const c = control(q), cell = planChild(c, 'chevronCell'), caret = planChild(cell, 'chevronGlyph'), lead = planChild(planChild(c, 'content'), 'leadingVisual');
    delete (caret as { absoluteCenter?: boolean }).absoluteCenter;
    for (const n of [caret, lead]) for (const k of ['width', 'height']) (n.bound as Record<string, string>)[k] = 'icon/size/sm';
    c.children = c.children.map((k) => (k === cell ? caret : k));
    const b = c.bound as Record<string, string>;
    if (q.size === 'small') b.minHeight = 'size/md/min-height';
    if (q.size === 'large' && b.paddingLeft) { b.paddingLeft = 'space/300'; b.paddingRight = 'space/300'; }
    return q;
  });
  ok(plans.length === 84 && old.every((p) => control(p).children.some((k) => k.name === 'chevronGlyph') && !control(p).children.some((k) => k.name === 'chevronCell'))
    && plans.every((p) => control(p).children.some((k) => k.name === 'chevronCell')), 'select caret/premise: the 84 plans put the caret in a cell, and the file is built from plans that do not');
  const w = await world(DEF, old, { extraVars: [...new Set(plans.flatMap((p) => planBoundVars(p.root)))] });
  const names = new Map(((await w.api.variables.getLocalVariablesAsync()) as { id: string; name: string }[]).map((v) => [v.id, v.name]));
  const boundOf = (n: Node, f: string): string | undefined => names.get((n.boundVariables as Record<string, { id: string } | undefined>)[f]?.id ?? '')?.split('/').slice(1).join('/');
  const edited = membersOf(w.set())[0], zero = (await w.api.variables.getLocalVariablesAsync()).find((v: { name: string }) => v.name.endsWith('/space/0'))
    ?? (await w.api.variables.getLocalVariablesAsync()).find((v: { name: string }) => v.name.endsWith('/space/050'));
  for (const f of ['paddingLeft', 'paddingRight']) (childNamed(edited, 'control').setBoundVariable as (f: string, v: unknown) => void)(f, zero);
  // …and sized another member's caret.
  const resized = membersOf(w.set())[2], md = (await w.api.variables.getLocalVariablesAsync()).find((v: { name: string }) => v.name.endsWith('/icon/size/md'));
  for (const f of ['width', 'height']) (childNamed(childNamed(resized, 'control'), 'chevronGlyph').setBoundVariable as (f: string, v: unknown) => void)(f, md);
  const comps = w.api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as unknown as { name: string; createInstance: () => Node }[];
  const inst = comps.find((c) => c.name === String(membersOf(w.set())[1].name))!.createInstance();
  const key = Object.keys(w.set().componentPropertyDefinitions as Record<string, unknown>).find((k) => k.split('#')[0] === 'value')!;
  (inst.setProperties as (p: Record<string, string>) => void)({ [key]: 'Canada' });
  const before = identityOf(w.set());
  const { pre, res } = await confirm(w, [{ def: DEF, plans }]);
  const p = pre.sets[0];
  ok(!!p && !p.blockers.length && p.counts.add === 0 && p.counts.drop === 0 && p.replacements.length === 0 && new Set(p.handEdits.map((h) => h.member)).size === 2,
    `select caret/dry run: nothing added, dropped or replaced, and both hand edits are reported (${JSON.stringify(p?.counts)}, ${p?.handEdits.length} hand edits)`);
  const after = identityOf(w.set());
  const moved = [...before.members].filter(([n, b]) => after.members.get(n)?.key !== b.key || after.members.get(n)?.id !== b.id).map(([n]) => n);
  // Every layer keeps its id, the caret too: it is moved into its new cell, never drawn again, which is what keeps a
  // designer's overrides on it. So ids are compared anywhere under the member, not at the path they had. Mutation: the
  // executor rebuilding a moved layer → this arm, by name.
  const kids = [...before.members].flatMap(([n, b]) => {
    const now = new Set(after.members.get(n)?.kids.values());
    return [...b.kids].filter(([, id]) => !now.has(id)).map(([path]) => `${n}/${path}`);
  });
  ok(applyVerdict(res).ok && after.set.join() === before.set.join() && moved.length === 0 && kids.length === 0,
    `select caret/in place: the set, every member and every layer, the caret included, keeps its key and id (${applyVerdict(res).headline}; ${moved.length} members, ${kids.length} layers lost: ${kids.slice(0, 2).join('; ')})`);
  const wrong = membersOf(w.set()).filter((m) => m !== edited && m !== resized).filter((m) => {
    const c = childNamed(m, 'control'), cells = (c.children as Node[]).filter((k) => k.name === 'chevronCell'), loose = (c.children as Node[]).filter((k) => k.name === 'chevronGlyph');
    const caret = (cells[0]?.children as Node[] | undefined) ?? [], want = CARET[/size=(\w+)/.exec(String(m.name))![1]];
    return cells.length !== 1 || loose.length !== 0 || caret.length !== 1 || caret[0].layoutPositioning !== 'ABSOLUTE' || boundOf(cells[0], 'width') !== want[0] || boundOf(caret[0], 'width') !== want[1]
      || Math.abs(((caret[0].x as number) + (caret[0].width as number) / 2) - (cells[0].width as number) / 2) > 0.01;
  }).map((m) => String(m.name));
  ok(wrong.length === 0, `select caret/caret: the 82 members no one edited hold one caret, centered in one cell, at the variables typed here, with none left beside it (${wrong.length} off: ${wrong.slice(0, 2).join('; ')})`);
  // The caret can't move into its cell without rebuilding a box someone edited, so those two members stay as they were and the
  // run says so (the existing rule for a layer added or moved inside a hand edit).
  const skipped = res.outcomes[0].skipped.map((k) => k.member).sort();
  const oldCaret = (m: Node): boolean => (childNamed(m, 'control').children as Node[]).some((k) => k.name === 'chevronGlyph' && boundOf(k, 'width') === (m === resized ? 'icon/size/md' : 'icon/size/sm'));
  ok(boundOf(childNamed(edited, 'control'), 'paddingLeft') === String((zero as { name: string }).name).split('/').slice(1).join('/') && skipped.join() === [edited, resized].map((m) => String(m.name)).sort().join() && [edited, resized].every(oldCaret)
    && applyVerdict(res).lines.some((l) => l.includes('2 left as they are')),
    `select caret/hand edits left: a member whose box or caret was edited by hand keeps it and its old caret, and the run names both (${JSON.stringify(res.outcomes[0].skipped)}; ${applyVerdict(res).lines[0]})`);
  ok((inst.componentProperties as Record<string, { value: unknown }>)[key]?.value === 'Canada', 'select caret/instance kept: the placed instance still reads what was typed into it');
}

section('#5577 renames — each text the owner renamed is renamed in place, and a placed instance keeps what was typed into it');
// Typed here from the owner's decisions of 2026-12-21, not read off COMPONENT_RENAMES: the ledger is the subject, so
// deleting any shipped entry fails this section by its def's name (`docs/34` shape 1).
const RENAMES_5577: readonly (readonly [def: string, renames: readonly (readonly [from: string, to: string])[]])[] = [
  ['field-label', [['↳ required marker', '↳ required text']]],
  ['text-field', [['value', 'entered text']]],
  ['search-field', [['value', 'entered text']]],
  ['password-field', [['value', 'entered text']]],
  ['card-number-field', [['value', 'entered text']]],
  ['textarea', [['value', 'entered text'], ['count', '↳ count']]],
  ['slider', [['value text', '↳ value text'], ['range text', '↳ range text']]],
  ['pagination-item', [['previous label', '↳ previous label'], ['next label', '↳ next label']]],
];
for (const [def, renames] of RENAMES_5577) {
  // The medium members are enough: a property is the set's, and every state, status and type is still among them.
  const planned = plansOf(def).filter((p) => /size=medium/.test(planComponentName(p)));
  const ref = (p: string): string => `"propertyRef":{"field":"characters","prop":${JSON.stringify(p)}}`;
  const old = planned.map((p) => JSON.parse(renames.reduce((s, [from, to]) => s.split(ref(to)).join(ref(from)), JSON.stringify(p))) as AnatomyPlan);
  ok(planned.length > 0 && renames.every(([from, to]) => JSON.stringify(planned).includes(ref(to)) && JSON.stringify(old).includes(ref(from)) && !JSON.stringify(old).includes(ref(to))),
    `premise: ${def}: the plans name ${renames.map((r) => `'${r[1]}'`).join(' and ')}, and the file was built from plans naming ${renames.map((r) => `'${r[0]}'`).join(' and ')}`);
  const misses: string[] = [];
  const w = await world(def, old, { allowMisses: misses });
  const defsOf = (): Record<string, { type: string }> => w.set().componentPropertyDefinitions as Record<string, { type: string }>;
  const keys = renames.map(([from]) => Object.keys(defsOf()).find((k) => k.split('#')[0] === from)!);
  ok(keys.every((k) => !!k && defsOf()[k].type === 'TEXT'), `premise: ${def}: the set as built declares each old name as TEXT (${keys.join(', ')})`);
  const ids = keys.map((k) => k.slice(k.lastIndexOf('#')));
  const comps = w.api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as unknown as { name: string; createInstance: () => Node }[];
  const inst = comps.find((c) => c.name === String(membersOf(w.set())[0].name))!.createInstance();
  (inst.setProperties as (p: Record<string, string>) => void)(Object.fromEntries(keys.map((k, i) => [k, `Typed ${i}`])));
  const values = (): unknown[] => ids.map((id) => Object.entries(inst.componentProperties as Record<string, { value: unknown }>).find(([k]) => k.endsWith(id))?.[1].value);
  const before = identityOf(w.set());
  const pre = await previewUpdate(w.host, [{ def, plans: planned }]);
  const props = pre.sets[0].properties;
  ok(JSON.stringify(props.rename.map((r) => [r.from, r.to]).sort()) === JSON.stringify([...renames].sort()) && !props.add.length && !props.remove.length && !props.retype.length,
    `#5577 rename/dry run: ${def}: ${renames.map(([f, t]) => `'${f}' → '${t}'`).join(', ')}, and nothing added or removed (${JSON.stringify(props)})`);
  const res = await applyUpdate(w.host, w.api as any, [{ def, plans: planned }], previewHashOf(pre));
  // A set whose nested parts the shim holds as plain components builds with misses, so its update ends with fields to check.
  ok(misses.length > 0 ? applyVerdict(res).completed : applyVerdict(res).ok, `#5577 rename/verdict: ${def}: ${applyVerdict(res).headline} (${applyVerdict(res).lines.slice(0, 2).join(' | ').slice(0, 240)})`);
  ok(renames.every(([from, to], i) => !!defsOf()[`${to}${ids[i]}`] && !Object.keys(defsOf()).some((k) => k.split('#')[0] === from)),
    `#5577 rename/in place: ${def}: each property has its new name under the id it had (${Object.keys(defsOf()).filter((k) => ids.some((id) => k.endsWith(id))).join(', ')})`);
  ok(values().every((v, i) => v === `Typed ${i}`), `#5577 rename/text kept: ${def}: the placed instance still holds what was typed into it (${JSON.stringify(values())})`);
  const after = identityOf(w.set());
  ok(after.set.join() === before.set.join() && [...before.members].every(([n, b]) => after.members.get(n)?.id === b.id && after.members.get(n)?.key === b.key), `#5577 rename/keys: ${def}: the set and every member keep their keys and ids`);
  const post = (await previewUpdate(w.host, [{ def, plans: planned }])).sets[0].properties;
  ok(!post.rename.length && !post.add.length && !post.remove.length, `#5577 rename/settled: ${def}: a second dry run lists no property change (${JSON.stringify(post)})`);
}
{
  // PROGRESS'S `label` SWITCH IS REMOVED and its text loses the arrow (owner decision, 2026-12-22). Typed here from the
  // decision: a placed bar keeps its words, and one whose label was off shows it again. Mutation: the `property-rename`
  // entry dropped from COMPONENT_RENAMES → `#5577 progress/dry run` and `#5577 progress/words kept`.
  const DEF = 'progress', FROM = '↳ label text', TO = 'label text', SWITCH = 'label';
  const planned = plansOf(DEF);
  type PNode = { name: string; propertyRef?: { field: string; prop: string }; visibleProp?: string; children?: PNode[] };
  const labels = (n: PNode): PNode[] => [...(n.propertyRef?.prop === TO || n.propertyRef?.prop === FROM ? [n] : []), ...(n.children ?? []).flatMap(labels)];
  const old = planned.map((p) => {
    const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
    for (const l of labels(q.root as unknown as PNode)) { l.propertyRef!.prop = FROM; l.visibleProp = SWITCH; }
    return q;
  });
  const drawn = planned.flatMap((p) => labels(p.root as unknown as PNode));
  ok(drawn.length === 4 && drawn.every((l) => l.propertyRef!.prop === TO && l.visibleProp === undefined), `premise: ${DEF}: the 4 linear members draw '${TO}' with no switch on it (${drawn.length})`);
  const misses: string[] = [];
  const w = await world(DEF, old, { allowMisses: misses });
  const defsOf = (): Record<string, { type: string }> => w.set().componentPropertyDefinitions as Record<string, { type: string }>;
  const keyOf = (name: string): string => Object.keys(defsOf()).find((k) => k.split('#')[0] === name) ?? '';
  const textKey = keyOf(FROM), switchKey = keyOf(SWITCH), id = textKey.slice(textKey.lastIndexOf('#'));
  ok(defsOf()[textKey]?.type === 'TEXT' && defsOf()[switchKey]?.type === 'BOOLEAN', `premise: ${DEF}: the file's set declares '${FROM}' and the switch '${SWITCH}' (${Object.keys(defsOf()).join(', ')})`);
  const comps = w.api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as unknown as { name: string; createInstance: () => Node }[];
  const place = (props: Record<string, string | boolean>): Node => {
    const inst = comps.find((c) => c.name === String(membersOf(w.set())[0].name))!.createInstance();
    (inst.setProperties as (p: Record<string, string | boolean>) => void)(props);
    return inst;
  };
  const shown = place({ [textKey]: 'Uploading photo.jpg' }), off = place({ [textKey]: 'Saving your changes', [switchKey]: false });
  const words = (n: Node): unknown => Object.entries(n.componentProperties as Record<string, { value: unknown }>).find(([k]) => k.endsWith(id))?.[1].value;
  const before = identityOf(w.set());
  const pre = await previewUpdate(w.host, [{ def: DEF, plans: planned }]);
  const pr = pre.sets[0].properties;
  ok(JSON.stringify(pr.rename.map((r) => [r.from, r.to])) === JSON.stringify([[FROM, TO]]) && pr.remove.length === 1 && JSON.stringify(pr.remove).includes(`"${SWITCH}`) && !pr.add.length && !pr.retype.length,
    `#5577 progress/dry run: '${FROM}' → '${TO}', the '${SWITCH}' switch removed, and nothing else (${JSON.stringify(pr)})`);
  const res = await applyUpdate(w.host, w.api as any, [{ def: DEF, plans: planned }], previewHashOf(pre));
  ok(misses.length > 0 ? applyVerdict(res).completed : applyVerdict(res).ok, `#5577 progress/verdict: ${applyVerdict(res).headline} (${applyVerdict(res).lines.slice(0, 2).join(' | ').slice(0, 240)})`);
  ok(keyOf(TO) === `${TO}${id}` && !keyOf(FROM) && !keyOf(SWITCH), `#5577 progress/in place: '${TO}' is under the id it had, and no '${SWITCH}' switch is left (${Object.keys(defsOf()).join(', ')})`);
  ok(words(shown) === 'Uploading photo.jpg' && words(off) === 'Saving your changes', `#5577 progress/words kept: both placed bars keep what was typed into them (${JSON.stringify([words(shown), words(off)])})`);
  const layers = membersOf(w.set()).flatMap((m) => ((m as { findAll?: (f: (x: Node) => boolean) => Node[] }).findAll?.((x) => x.type === 'TEXT' && x.name === 'label') ?? []))
    .filter((n) => (n.componentPropertyReferences as Record<string, string> | null)?.characters === `${TO}${id}`);
  ok(layers.length === 4 && layers.every((n) => n.visible !== false && !(n.componentPropertyReferences as Record<string, string>).visible),
    `#5577 progress/label shows: on all ${layers.length} linear members the label is drawn and no switch hides it, so a bar placed with its label off shows it again`);
  const after = identityOf(w.set());
  ok(after.set.join() === before.set.join() && [...before.members].every(([n, b]) => after.members.get(n)?.id === b.id && after.members.get(n)?.key === b.key), '#5577 progress/keys: the set and every member keep their keys and ids');
  const post = (await previewUpdate(w.host, [{ def: DEF, plans: planned }])).sets[0].properties;
  ok(!post.rename.length && !post.add.length && !post.remove.length, `#5577 progress/settled: a second dry run lists no property change (${JSON.stringify(post)})`);
}
{
  // BANNER'S SLOT: its layer `richBody` → `body content`, its property `richBody` → `↳ body content`. Two old names meet here: `body` was the slot before
  // #3225 and is a switch since, and the ledger's `body` chain now ends at a name the set does not hold yet, so only the
  // type tells the switch from the slot. Mutation: drop the type check in `update-plan.ts` and `#5577 slot/dry run` and
  // `#5577 slot/switch kept` fail.
  const DEF = 'banner', FROM = 'richBody', LAYER = 'body content', TO = '↳ body content';
  const planned = plansOf(DEF);
  // The old plans had no property name of their own for a slot: the property was named for the layer.
  const old = planned.map((p) => JSON.parse(JSON.stringify(p).split(`"slotProp":${JSON.stringify(TO)},`).join('').split(JSON.stringify(LAYER)).join(JSON.stringify(FROM))) as AnatomyPlan);
  ok(JSON.stringify(planned).includes(`"name":"${LAYER}"`) && JSON.stringify(planned).includes(`"slotProp":"${TO}"`) && !JSON.stringify(old).includes(LAYER) && !JSON.stringify(old).includes('slotProp'), `premise: ${DEF}: the plans name the slot's layer '${LAYER}' and its property '${TO}', and the file was built from plans naming both '${FROM}'`);
  const w = await world(DEF, old, { allowMisses: [] });
  // Figma lists a set's slot properties last; the shim lists them first, as its combine makes them. The order decides
  // which old name the dry run meets first, so the set is read in Figma's.
  const read = Object.getOwnPropertyDescriptor(w.set(), 'componentPropertyDefinitions')!;
  Object.defineProperty(w.set(), 'componentPropertyDefinitions', { configurable: true, enumerable: true, get: () => {
    const all = Object.entries((read.get ? read.get.call(w.set()) : read.value) as Record<string, { type: string }>);
    return Object.fromEntries([...all.filter(([, d]) => d.type !== 'SLOT'), ...all.filter(([, d]) => d.type === 'SLOT')]);
  } });
  const defsOf = (): Record<string, { type: string }> => w.set().componentPropertyDefinitions as Record<string, { type: string }>;
  const keyOf = (name: string): string => Object.keys(defsOf()).find((k) => k.split('#')[0] === name) ?? '';
  const slotKey = keyOf(FROM), bodyKey = keyOf('body'), richKey = keyOf('rich body');
  ok(defsOf()[slotKey]?.type === 'SLOT' && defsOf()[bodyKey]?.type === 'BOOLEAN' && defsOf()[richKey]?.type === 'BOOLEAN', `premise: ${DEF}: the set holds a slot '${FROM}' and the switches 'body' and 'rich body' (${Object.keys(defsOf()).join(', ')})`);
  const slotIn = (n: Node): Node | undefined => (n.type === 'SLOT' ? n : n.type === 'INSTANCE' ? undefined : ((n.children as Node[] | undefined) ?? []).map(slotIn).find(Boolean));
  const slotIds = membersOf(w.set()).map((m) => String(slotIn(m)?.id));
  const comps = w.api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as unknown as { name: string; createInstance: () => Node }[];
  const inst = comps.find((c) => c.name === String(membersOf(w.set())[0].name))!.createInstance();
  (inst.setProperties as (p: Record<string, boolean>) => void)({ [bodyKey]: false, [richKey]: true });
  // What a designer put in the placed banner's slot. The shim holds no per-instance slot content, so it is modeled as the
  // host keys it: under the main's slot layer id and the slot property's id. Either one replaced, and the content is gone.
  const filled = new Map([[`${slotIds[0]}|${slotKey.slice(slotKey.lastIndexOf('#'))}`, 'A designer\'s list']]);
  const contentOf = (): string | undefined => {
    const sl = slotIn(membersOf(w.set())[0]), key = (sl?.componentPropertyReferences as Record<string, string> | null)?.slotContentId ?? '';
    return defsOf()[key]?.type === 'SLOT' ? filled.get(`${String(sl?.id)}|${key.slice(key.lastIndexOf('#'))}`) : undefined;
  };
  ok(contentOf() === 'A designer\'s list', `premise: ${DEF}: the placed banner's slot holds a designer's content`);
  const valueOf = (key: string): unknown => Object.entries(inst.componentProperties as Record<string, { value: unknown }>).find(([k]) => k.endsWith(key.slice(key.lastIndexOf('#'))))?.[1].value;
  const before = identityOf(w.set());
  const pre = await previewUpdate(w.host, [{ def: DEF, plans: planned }]);
  const p0 = pre.sets[0];
  ok(p0.properties.rename.length === 1 && p0.properties.rename[0].from === FROM && p0.properties.rename[0].to === TO && p0.properties.rename[0].type === 'SLOT' && !p0.properties.add.length && !p0.properties.remove.length && !p0.properties.retype.length,
    `#5577 slot/dry run: one rename, the slot '${FROM}' → '${TO}', and the 'body' switch is left alone (${JSON.stringify(p0.properties)})`);
  ok(!p0.changes.some((c) => c.field === 'children' || c.field === 'type') && !p0.replacements.length && !p0.blockers.length && p0.counts.handEdited === 0,
    `#5577 slot/layers: no layer is removed, added or replaced, and nothing reads as a hand edit (${JSON.stringify(p0.changes.map((c) => [c.part, c.field])).slice(0, 240)})`);
  await applyUpdate(w.host, w.api as any, [{ def: DEF, plans: planned }], previewHashOf(pre));
  const slots = Object.entries(defsOf()).filter(([, d]) => d.type === 'SLOT').map(([k]) => k);
  ok(slots.length === 1 && slots[0] === `${TO}${slotKey.slice(slotKey.lastIndexOf('#'))}`, `#5577 slot/in place: one slot property, '${TO}', under the id it had (${slots.join(', ')})`);
  ok(membersOf(w.set()).every((m, i) => String(slotIn(m)?.id) === slotIds[i] && slotIn(m)?.name === TO), `#5577 slot/layer kept: on all ${slotIds.length} members the slot layer is under the id it had, named '${TO}' for its property as Figma names it`);
  ok(membersOf(w.set()).every((m) => (slotIn(m)?.componentPropertyReferences as Record<string, string> | null)?.slotContentId === slots[0]), `#5577 slot/reference: every member's slot points at '${slots[0]}'`);
  ok(contentOf() === 'A designer\'s list', `#5577 slot/content kept: the placed banner's slot still holds what the designer put in it (${String(contentOf())})`);
  ok(keyOf('body') === bodyKey && valueOf(bodyKey) === false && valueOf(richKey) === true, `#5577 slot/switch kept: 'body' is still the switch it was, off on the placed banner, and 'rich body' still on (${keyOf('body')}: ${String(valueOf(bodyKey))}, ${String(valueOf(richKey))})`);
  const after = identityOf(w.set());
  ok(after.set.join() === before.set.join() && [...before.members].every(([n, b]) => after.members.get(n)?.id === b.id && after.members.get(n)?.key === b.key), '#5577 slot/keys: the set and every member keep their keys and ids');
  const post = (await previewUpdate(w.host, [{ def: DEF, plans: planned }])).sets[0];
  ok(post.counts.current === post.counts.members && !post.properties.rename.length && !post.properties.add.length && !post.properties.remove.length, `#5577 slot/settled: a second dry run reads every member current (${JSON.stringify(post.counts)})`);
}

{
  // A FRESH BUILD gives Banner's slot property the arrow, and Figma names the layer for it (#5789), and a set whose property still has
  // the layer's name (a build stopped before the rename) is put right by one update, under the id it had. Mutations: the
  // executor's rename dropped → `#5577 slot/fresh build`; the `layer` clause in `update-plan.ts` dropped → `#5577 slot/half-built`.
  const DEF = 'banner', LAYER = 'body content', TO = '↳ body content';
  const planned = plansOf(DEF);
  const w = await world(DEF, planned, { allowMisses: [] });
  const slotKeys = (): string[] => Object.entries(w.set().componentPropertyDefinitions as Record<string, { type: string }>).filter(([, d]) => d.type === 'SLOT').map(([k]) => k);
  const slotsOf = (n: Node): Node[] => (n.type === 'SLOT' ? [n] : n.type === 'INSTANCE' ? [] : ((n.children as Node[] | undefined) ?? []).flatMap(slotsOf));
  const layers = (): Node[] => membersOf(w.set()).flatMap(slotsOf);
  const wired = (): boolean => layers().length === planned.length && layers().every((n) => n.name === TO && (n.componentPropertyReferences as Record<string, string> | null)?.slotContentId === slotKeys()[0]);
  ok(slotKeys().length === 1 && slotKeys()[0].split('#')[0] === TO && wired(), `#5577 slot/fresh build: one slot property '${TO}', which all ${layers().length} layers point at (${slotKeys().join(', ')})`);
  const id = slotKeys()[0].split('#')[1];
  (w.set().editComponentProperty as (k: string, e: { name: string }) => string)(slotKeys()[0], { name: LAYER });
  const pre = await previewUpdate(w.host, [{ def: DEF, plans: planned }]);
  const pr = pre.sets[0].properties;
  ok(pr.rename.length === 1 && pr.rename[0].to === TO && !pr.add.length && !pr.remove.length, `#5577 slot/half-built, dry run: '${LAYER}' is renamed '${TO}', not removed (${JSON.stringify(pr)})`);
  await applyUpdate(w.host, w.api as any, [{ def: DEF, plans: planned }], previewHashOf(pre));
  ok(slotKeys().join() === `${TO}#${id}` && wired(), `#5577 slot/half-built: the property is '${TO}' under the id it had (${slotKeys().join(', ')})`);
}

{
  // A MEMBER'S SLOT UNDER A SECOND PROPERTY, named for the layer (a re-paste of a deleted member, or an update stopped
  // before its merge pass): the update merges it into the arrowed one and re-points the slot, rather than deleting it and
  // leaving that slot with none. Mutations: the SLOT `layer` clause on `properties.remove` in `update-plan.ts` dropped →
  // `#5577 slot/second property, dry run` and `, merged`; the executor's merge pass matching slots by the property's name
  // rather than the layer's → `, merged`; the `slotProp` read-back always passing → `, read back`.
  const DEF = 'banner', LAYER = 'body content', TO = '↳ body content';
  const planned = plansOf(DEF);
  const w = await world(DEF, planned, { allowMisses: [] });
  const slotKeys = (): string[] => Object.entries(w.set().componentPropertyDefinitions as Record<string, { type: string }>).filter(([, d]) => d.type === 'SLOT').map(([k]) => k);
  const slotsOf = (n: Node): Node[] => (n.type === 'SLOT' ? [n] : n.type === 'INSTANCE' ? [] : ((n.children as Node[] | undefined) ?? []).flatMap(slotsOf));
  const layers = (): Node[] => membersOf(w.set()).flatMap(slotsOf);
  const refOf = (n: Node): string | undefined => (n.componentPropertyReferences as Record<string, string> | null)?.slotContentId;
  const kept = slotKeys()[0];
  const odd = layers()[3];
  // The shim's own model of a slot made on a member already in the set (`component-shim.ts`): a property named for the layer.
  // It sets the slot's references whole, so the switch's one, which a build wires on such a slot too, is put back.
  const refs = { ...(odd.componentPropertyReferences as Record<string, string>) };
  odd.componentPropertyReferences = {};
  odd.name = LAYER;
  (w.set() as unknown as { _slotProp: (n: Node) => void })._slotProp(odd);
  odd.componentPropertyReferences = { ...refs, slotContentId: refOf(odd)! };
  ok(slotKeys().length === 2 && refOf(odd) !== kept && refOf(odd)?.split('#')[0] === LAYER && layers().length === 10 && layers().filter((n) => refOf(n) === kept).length === 9,
    `premise: ${DEF}: two slot properties, one member's slot on '${LAYER}' and nine on '${TO}' (${slotKeys().join(', ')})`);
  // The stop records what it added, as every stop does (#5895). Mutation: the layer's name dropped from `recordMade` →
  // `#5577 slot/second property, merged`.
  recordMade(w.set(), planned, Object.keys(w.set().componentPropertyDefinitions as object).filter((k) => k !== refOf(odd)));
  const pre = await previewUpdate(w.host, [{ def: DEF, plans: planned }]);
  const pr = pre.sets[0].properties, off = pre.sets[0].changes.filter((c) => c.field === 'slotProp');
  ok(!pr.remove.length && !pr.rename.length && !pr.add.length, `#5577 slot/second property, dry run: '${LAYER}' is left for the merge, not removed (${JSON.stringify(pr)})`);
  ok(off.length === 1 && off[0].members === 1, `#5577 slot/second property, read back: the one member whose slot names '${LAYER}' reads as off the plan (${JSON.stringify(off)})`);
  await applyUpdate(w.host, w.api as any, [{ def: DEF, plans: planned }], previewHashOf(pre));
  ok(slotKeys().join() === kept && layers().length === 10 && layers().every((n) => refOf(n) === kept),
    `#5577 slot/second property, merged: after one update all 10 slots point at the one property, '${kept}' (${slotKeys().join(', ')}; ${layers().filter((n) => refOf(n) === kept).length} do)`);
  const post = (await previewUpdate(w.host, [{ def: DEF, plans: planned }])).sets[0];
  ok(post.counts.current === post.counts.members && !post.properties.remove.length, `#5577 slot/second property, settled: a second update finds nothing to do (${JSON.stringify(post.counts)})`);
}

/* ── part rename (#2759) ───────────────────────────────────────────────────────────────────────────────── */
section('part rename — a layer the ledger renames is renamed in place, keeping its id, not replaced (#2759)');
{
  // A Tag built before Q350, by the real executor from the plans as they were: the check layer was `check`.
  const planned = plansOf(TAG);
  const old = planned.map((p) => JSON.parse(JSON.stringify(p).split('"checkGlyph"').join('"check"')) as AnatomyPlan);
  ok(JSON.stringify(planned).includes('"name":"checkGlyph"') && !JSON.stringify(old).includes('checkGlyph'), 'premise: the plans name the layer `checkGlyph`, and the file was built from plans naming it `check`');
  const w = await world(TAG, old);
  const selected = (): Node[] => membersOf(w.set()).filter((m) => /selection=selected/.test(String(m.name)) && /type=select/.test(String(m.name)));
  const findIn = (n: Node, name: string): Node | undefined => {
    if (n.name === name) return n;
    if (n.type === 'INSTANCE') return undefined;
    for (const c of (n.children as Node[] | undefined) ?? []) { const f = findIn(c, name); if (f) return f; }
    return undefined;
  };
  const idsBefore = new Map(selected().map((m) => [String(m.name), String(findIn(m, 'check')?.id ?? '')] as const));
  ok(idsBefore.size === 15 && [...idsBefore.values()].every(Boolean), `premise: all 15 selected members hold a 'check' layer (${idsBefore.size})`);
  const before = identityOf(w.set());
  const unclaimed = (await previewUpdate(w.host, [{ def: TAG, plans: planned }], undefined, [])).sets[0];
  ok(unclaimed.changes.some((c) => c.field === 'children') && unclaimed.changes.some((c) => c.part.endsWith('/check') && c.to.startsWith('removed')),
    `premise: with no ledger entry the dry run removes 'check' and adds 'checkGlyph' (${JSON.stringify(unclaimed.changes.filter((c) => c.field === 'children').map((c) => [c.part, c.from, c.to])).slice(0, 240)})`);
  // The engine's own ledger, so the shipped entry is what is under test.
  const pre = await previewUpdate(w.host, [{ def: TAG, plans: planned }]);
  const p0 = pre.sets[0];
  ok(!p0.changes.some((c) => c.field === 'children' || c.field === 'type') && !p0.replacements.length && !p0.blockers.length && p0.counts.handEdited === 0,
    `part rename/dry run: no layer is removed, added or replaced, and nothing reads as a hand edit (${JSON.stringify(p0.changes.map((c) => [c.part, c.field])).slice(0, 240)})`);
  const res = await applyUpdate(w.host, w.api as any, [{ def: TAG, plans: planned }], previewHashOf(pre));
  ok(applyVerdict(res).ok, `part rename/verdict: ${applyVerdict(res).headline} (${applyVerdict(res).lines.slice(0, 2).join(' | ').slice(0, 240)})`);
  const off = selected().filter((m) => { const n = findIn(m, 'checkGlyph'); return !n || String(n.id) !== idsBefore.get(String(m.name)) || !!findIn(m, 'check'); }).map((m) => String(m.name));
  ok(off.length === 0, `part rename/in place: on every selected member the layer is now 'checkGlyph' under the id it had as 'check' (${off.slice(0, 3).join('; ') || 'all 15'})`);
  const after = identityOf(w.set());
  ok(after.set.join() === before.set.join() && [...before.members].every(([name, b]) => after.members.get(name)?.id === b.id && after.members.get(name)?.key === b.key),
    'part rename/members: the set and every member keep their keys and ids');
  const post = (await previewUpdate(w.host, [{ def: TAG, plans: planned }])).sets[0];
  ok(post.counts.current === post.counts.members, `part rename/settled: a second dry run reads every member current (${JSON.stringify(post.counts)})`);
}
{
  // #3647 (owner Q192 A): Tag's × glyph was `dismissGlyph`, and is `closeGlyph`. The names are typed here, not read off
  // COMPONENT_RENAMES: the ledger is the subject, so deleting its entry fails this block by name (`docs/34` shape 1).
  // `lint-component-renames` does not check part renames (#2776), so this block is the entry's only gate.
  const FROM = 'dismissGlyph', TO = 'closeGlyph';
  const planned = plansOf(TAG);
  const old = planned.map((p) => JSON.parse(JSON.stringify(p).split(`"${TO}"`).join(`"${FROM}"`)) as AnatomyPlan);
  ok(JSON.stringify(planned).includes(`"name":"${TO}"`) && !JSON.stringify(old).includes(TO), `premise/×: the plans name the layer '${TO}', and the file was built from plans naming it '${FROM}'`);
  const w = await world(TAG, old);
  const dismissible = (): Node[] => membersOf(w.set()).filter((m) => /type=dismissible/.test(String(m.name)));
  const findIn = (n: Node, name: string): Node | undefined => {
    if (n.name === name) return n;
    if (n.type === 'INSTANCE') return undefined;
    for (const c of (n.children as Node[] | undefined) ?? []) { const f = findIn(c, name); if (f) return f; }
    return undefined;
  };
  const idsBefore = new Map(dismissible().map((m) => [String(m.name), String(findIn(m, FROM)?.id ?? '')] as const));
  ok(idsBefore.size === 15 && [...idsBefore.values()].every(Boolean), `premise/×: all 15 dismissible members hold a '${FROM}' layer (${idsBefore.size})`);
  const before = identityOf(w.set());
  const unclaimed = (await previewUpdate(w.host, [{ def: TAG, plans: planned }], undefined, [])).sets[0];
  ok(unclaimed.changes.some((c) => c.part.endsWith(`/${FROM}`) && c.to.startsWith('removed')),
    `premise/×: with no ledger entry the dry run removes '${FROM}' and adds '${TO}' (${JSON.stringify(unclaimed.changes.filter((c) => c.field === 'children').map((c) => [c.part, c.from, c.to])).slice(0, 240)})`);
  // The engine's own ledger, so the shipped entry is what is under test.
  const pre = await previewUpdate(w.host, [{ def: TAG, plans: planned }]);
  const p0 = pre.sets[0];
  ok(!p0.changes.some((c) => c.field === 'children' || c.field === 'type') && !p0.replacements.length && !p0.blockers.length && p0.counts.handEdited === 0,
    `part rename/× dry run: '${FROM}' → '${TO}' removes, adds and replaces no layer, and nothing reads as a hand edit (${JSON.stringify(p0.changes.map((c) => [c.part, c.field])).slice(0, 240)})`);
  const res = await applyUpdate(w.host, w.api as any, [{ def: TAG, plans: planned }], previewHashOf(pre));
  ok(applyVerdict(res).ok, `part rename/× verdict: ${applyVerdict(res).headline} (${applyVerdict(res).lines.slice(0, 2).join(' | ').slice(0, 240)})`);
  const off = dismissible().filter((m) => { const n = findIn(m, TO); return !n || String(n.id) !== idsBefore.get(String(m.name)) || !!findIn(m, FROM); }).map((m) => String(m.name));
  ok(off.length === 0, `part rename/× in place: on every dismissible member the layer is now '${TO}' under the id it had as '${FROM}' (${off.slice(0, 3).join('; ') || 'all 15'})`);
  const after = identityOf(w.set());
  ok(after.set.join() === before.set.join() && [...before.members].every(([name, b]) => after.members.get(name)?.id === b.id && after.members.get(name)?.key === b.key),
    'part rename/× members: the set and every member keep their keys and ids');
  const post = (await previewUpdate(w.host, [{ def: TAG, plans: planned }])).sets[0];
  ok(post.counts.current === post.counts.members, `part rename/× settled: a second dry run reads every member current (${JSON.stringify(post.counts)})`);
}

/* ── rename ──────────────────────────────────────────────────────────────────────────────────────────── */
section('rename — a declared value rename, and an added axis, rename members in place');
{
  const w = await world(TAG);
  // The file still says size=sm where the plan says size=small (a ledger rename since the build).
  for (const m of membersOf(w.set())) m.name = String(m.name).replace('size=small', 'size=sm');
  const before = identityOf(w.set());
  const ledger = [{ def: TAG, kind: 'value' as const, axis: 'size', from: 'sm', to: 'small', issue: 2265 }];
  const pre = await previewUpdate(w.host, [{ def: TAG, plans: w.plans }], undefined, ledger);
  const res = await applyUpdate(w.host, w.api as any, [{ def: TAG, plans: w.plans }], previewHashOf(pre), { ledger });
  const n = pre.sets[0].renames.length;
  ok(n > 5 && applyVerdict(res).ok && res.outcomes[0].renamed === n && applyVerdict(res).headline === `✓ renamed ${n}`, `rename/value: ${n} members renamed (${res.outcomes[0].renamed}; ${applyVerdict(res).headline})`);
  const after = identityOf(w.set());
  const keyed = [...before.members].every(([name, b]) => after.members.get(name.replace('size=sm', 'size=small'))?.key === b.key);
  ok(keyed && !membersOf(w.set()).some((m) => String(m.name).includes('size=sm,')), 'rename/keys: each renamed member keeps its key, under its new name');
  const post = (await previewUpdate(w.host, [{ def: TAG, plans: w.plans }])).sets[0];
  ok(post.counts.current === 45, `rename/current: every member reads current (${JSON.stringify(post.counts)})`);
}
{
  // The file predates the `type` axis: it holds only the first type's members, without the segment.
  const w = await world(TAG);
  const first = planComponentName(w.plans[0]).split(', ').find((x) => x.startsWith('type='))!;
  const set = w.set();
  (set as { children: Node[] }).children = membersOf(set).filter((m) => String(m.name).split(', ').includes(first));
  for (const m of membersOf(set)) m.name = String(m.name).split(', ').filter((x) => !x.startsWith('type=')).join(', ');
  const kept = membersOf(set).length;
  const before = identityOf(set);
  const { res } = await confirm(w, [{ def: TAG, plans: w.plans }]);
  ok(applyVerdict(res).ok && res.outcomes[0].renamed === kept && res.outcomes[0].added === 45 - kept,
    `rename/axis added: the ${kept} members gain ${first} in place and the other ${45 - kept} are built (${res.outcomes[0].renamed}, ${res.outcomes[0].added}; ${applyVerdict(res).headline}; ${applyVerdict(res).lines.slice(0, 2).join(' | ').slice(0, 200)})`);
  const after = identityOf(w.set());
  ok([...before.members].every(([name, b]) => [...after.members.values()].some((a) => a.key === b.key && a.id === b.id)), 'rename/axis keys: every member the file held keeps its key and id');
}

/* ── fonts ───────────────────────────────────────────────────────────────────────────────────────────── */
section('fonts — a typeface that will not load refuses the set before anything is written');
{
  const w = await world(TAG, plansOf(TAG), { extraVars: ['space/999'], looseHost: 'patches loadFontAsync so one font will not load' });
  const real = w.api.loadFontAsync as (f: { family: string; style: string }) => Promise<void>;
  // The dry run's host and the executor's port are the same `figma` in the plugin, so the font is refused on both.
  w.api.loadFontAsync = (w.host as { loadFontAsync?: unknown }).loadFontAsync = async (f: { family: string; style: string }) => { if (f.family === STYLE_FONT.family && f.style === STYLE_FONT.style) throw new Error('not installed'); return real(f); };
  const stamps = membersOf(w.set()).map((m) => (m.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY)).join();
  const { res } = await confirm(w, [{ def: TAG, plans: moveGap(w.plans) }]);
  ok(/^fonts: Inter Semi Bold will not load/.test(res.outcomes[0]?.refused ?? ''), `fonts/refused: ${res.outcomes[0]?.refused}`);
  ok(membersOf(w.set()).map((m) => (m.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY)).join() === stamps && w.api._versions.length === 0, 'fonts/nothing written: no stamp moved, no version saved');
}

{
  // A font installed between the check and the confirm (#2601 review). The check ran with it missing, so the set read
  // "can't be checked" and the designer was never shown its changes. The apply's fresh preview has no blocker; only the
  // blockers in the hash tell the two apart, so the confirm must refuse rather than write changes nobody saw.
  const w = await world(TAG, plansOf(TAG), { extraVars: ['space/999'], looseHost: 'patches loadFontAsync so one font will not load' });
  const realApi = w.api.loadFontAsync, realHost = (w.host as { loadFontAsync?: unknown }).loadFontAsync;
  const real = realApi as (f: { family: string; style: string }) => Promise<void>;
  w.api.loadFontAsync = (w.host as { loadFontAsync?: unknown }).loadFontAsync = async (f: { family: string; style: string }) => { if (f.family === STYLE_FONT.family && f.style === STYLE_FONT.style) throw new Error('not installed'); return real(f); };
  const targets = [{ def: TAG, plans: moveGap(w.plans) }];
  const pre = await previewUpdate(w.host, targets);
  w.api.loadFontAsync = realApi;
  (w.host as { loadFontAsync?: unknown }).loadFontAsync = realHost;
  const stamps = membersOf(w.set()).map((m) => (m.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY)).join();
  const res = await applyUpdate(w.host, w.api as any, targets, previewHashOf(pre));
  ok(/font/.test(pre.sets[0]?.blockers.join('; ') ?? '') && !!res.refusedAll && /the file changed since the check/.test(res.refusedAll)
    && membersOf(w.set()).map((m) => (m.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY)).join() === stamps && w.api._versions.length === 0,
    `fonts/installed since the check: the confirm is refused and no stamp moved (blockers at the check: ${pre.sets[0]?.blockers.join('; ').slice(0, 80) || 'none'}; ${res.refusedAll ?? 'not refused'})`);
}

/* ── skip ────────────────────────────────────────────────────────────────────────────────────────────── */
section('skip — a member the update cannot vouch for is left exactly as it is');
{
  const w = await world(TAG, plansOf(TAG), { extraVars: ['space/999'] });
  const [unstamped, noRecord, structural] = [membersOf(w.set())[5], membersOf(w.set())[6], membersOf(w.set())[7]];
  (unstamped.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, STAMP_KEY, '');
  (noRecord.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, BASELINE_KEY, '');
  const extra = (w.api.createFrame as () => Node)();
  extra.name = 'designer note';
  (structural.appendChild as (c: Node) => void)(extra);
  const dumpOf = (m: Node): string => JSON.stringify([m.name, [...(m._pluginData as Map<string, string>)], ...(m.findAll as () => Node[])().map((k) => [k.name, k.id, k.boundVariables])]);
  const before = [unstamped, noRecord, structural].map(dumpOf);
  // `skip` for a member with no record is the choice here; the default (`update`) is the `unrecorded/` arm's.
  const next = moveGap(w.plans);
  const pre = await previewUpdate(w.host, [{ def: TAG, plans: next }]);
  const res = await applyUpdate(w.host, w.api as any, [{ def: TAG, plans: next }], previewHashOf(pre), { choices: { noBaseline: 'skip' } });
  const o = res.outcomes[0];
  ok(o.updated.length === 42 && JSON.stringify(o.skipped.map((x) => x.reason).sort()) === JSON.stringify(['a layer was added or removed by hand', 'no as-built record', 'not built by Prism3']),
    `skip/listed: 42 updated; the three are left, each with its reason (${o.updated.length}, ${JSON.stringify(o.skipped)})`);
  ok([unstamped, noRecord, structural].map(dumpOf).every((d, i) => d === before[i]), 'skip/untouched: each of the three is exactly as it was');
}

/* ── unrecorded ──────────────────────────────────────────────────────────────────────────────────────── */
section('unrecorded — a member with no as-built record is updated and named, never read as having no hand edits');
{
  // The Ref Legacy master's field-label case: out of date when the record was captured, so never recorded.
  const w = await world(TAG, plansOf(TAG), { extraVars: ['space/999'] });
  const m = membersOf(w.set())[6];
  (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, BASELINE_KEY, '');
  const { res } = await confirm(w, [{ def: TAG, plans: moveGap(w.plans) }]);
  const o = res.outcomes[0];
  const v = applyVerdict(res);
  ok(o.updated.includes(String(m.name)) && JSON.stringify(o.unrecorded) === JSON.stringify([String(m.name)]) && v.ok,
    `unrecorded/updated: the member is brought to the plan and named as updated without a record (${JSON.stringify(o.unrecorded)}; ${v.headline})`);
  ok(v.lines[0] === 'tag: 45 updated in place, 1 of them without an as-built record.', `unrecorded/words: the set's line says so (${v.lines[0]})`);
  ok((childNamed(m, 'content').boundVariables as Record<string, { id: string }>).itemSpacing?.id === await varIdOf(w, 'space/999'), 'unrecorded/written: its content gap is the plan\'s');
  const post = (await previewUpdate(w.host, [{ def: TAG, plans: moveGap(w.plans) }])).sets[0];
  ok(post.counts.current === 45 && post.counts.noBaseline === 0, `unrecorded/recorded: it now has a record, and reads current (${JSON.stringify(post.counts)})`);
}

/* ── grid ──────────────────────────────────────────────────────────────────────────────────────────────── */
section('grid — a set laid out in another axis order reads its members as moves, on both axes, for every def (#2519)');
{
  // A SET LAID OUT IN ANOTHER ORDER: one axis's values REVERSED in a copy of the def (the state columns of button and
  // icon-button, so their members sit at another x; the size rows of select and textarea, another y), against the
  // plans as they are. Reversed rather than put in a named order so that it differs from whatever order a def holds:
  // the counts are the same before #2509's reorder (owner decision Q213) and after it, measured on both. Only Button
  // is in the canvas-furniture pilot. Mutations: `gridMoves` reading rows only → `grid/button moves`,
  // `grid/icon-button moves` (and their `… converges`, `… unrelated`); reading the pilot defs only →
  // `grid/icon-button …`, `grid/select …`, `grid/textarea …`.
  const reordered = (id: string, axis: 'state' | 'size'): AnatomyPlan[] => {
    const d = structuredClone(componentDefs.find((x) => x.id === id)!) as unknown as { figmaProperties?: { stateAxis?: { values: string[] } }; variants: Record<string, string[] | undefined>; states?: string[] };
    if (axis === 'state') {
      d.figmaProperties!.stateAxis!.values = [...d.figmaProperties!.stateAxis!.values].reverse();
      d.states = [...(d.states ?? [])].reverse();
    } else d.variants.size = [...(d.variants.size ?? [])].reverse();
    return figmaAnatomySet(d as never, { swapTarget: SWAP_TARGET });
  };
  const at = (set: Node): Map<string, string> => new Map(membersOf(set).map((m) => [String(m.name), `${m.x},${m.y}`] as const));
  // Textarea's 56 × its four `footer` values (#5424): 224.
  for (const [id, n, axis] of [['button', 576, 'x'], ['icon-button', 216, 'x'], ['select', 56, 'y'], ['textarea', 224, 'y']] as const) {
    const along = axis === 'x' ? 'state' : 'size';
    const plans = plansOf(id);
    const w = await world(id, reordered(id, along));
    const name = String(w.set().name), total = membersOf(w.set()).length;
    const pre = await previewUpdate(w.host, [{ def: id, plans }]);
    const c = pre.sets[0].counts;
    // `positions` is capped at LIST_CAP like every list a dry run carries (`truncated` says by how many); the count is whole.
    ok(c.move === n && (pre.sets[0].positions?.length ?? 0) + (pre.sets[0].truncated?.positions ?? 0) === n && c.update + c.add + c.drop + c.rename + c.handEdited + c.noBaseline === 0 && previewLine(pre.sets[0]) === `${name}: ${total} variants. ${n} to move.`,
      `grid/${id} moves: laid out in another order, ${n} members at another ${axis} read as moves, and nothing else (${previewLine(pre.sets[0])}; ${JSON.stringify(c)})`);
    const before = identityOf(w.set());
    const res = await applyUpdate(w.host, w.api as any, [{ def: id, plans }], previewHashOf(pre));
    const v = applyVerdict(res);
    const after = identityOf(w.set());
    const keptIds = [...before.members].every(([k, b]) => after.members.get(k)?.id === b.id && after.members.get(k)?.key === b.key) && after.members.size === total;
    const next = (await previewUpdate(w.host, [{ def: id, plans }])).sets[0];
    ok(v.headline === `✓ moved ${n}` && v.lines[0] === `${name}: ${n} moved.` && keptIds && previewLine(next) === `${name}: up to date (${total} variants).`,
      `grid/${id} converges: the apply moves the ${n}, keeps every id, and the next dry run reads up to date (${v.headline} | ${v.lines[0]} | ids ${keptIds ? 'kept' : 'changed'} | ${previewLine(next)})`);
    // AN UNRELATED UPDATE over the same old layout (every member's root gap moves): its moves are reported, never an
    // x or y changed silently. Every member whose place changed is one the dry run listed, and the apply counts them.
    const w2 = await world(id, reordered(id, along), { extraVars: ['space/999'] });
    const next2 = plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; (q.root as unknown as { bound: Record<string, string> }).bound = { ...((q.root as unknown as { bound?: Record<string, string> }).bound ?? {}), itemSpacing: 'space/999' }; return q; });
    const pre2 = await previewUpdate(w2.host, [{ def: id, plans: next2 }]);
    const was = at(w2.set());
    const res2 = await applyUpdate(w2.host, w2.api as any, [{ def: id, plans: next2 }], previewHashOf(pre2));
    const changed = [...at(w2.set())].filter(([k, xy]) => was.get(k) !== xy).map(([k]) => k);
    // Each member that changed place is one the dry run listed: by name where the list is whole, by count past its cap.
    const listed = new Set(pre2.sets[0].positions ?? []);
    const silent = pre2.sets[0].truncated?.positions ? changed.length - (pre2.sets[0].counts.move ?? 0) : changed.filter((k) => !listed.has(k)).length;
    ok(pre2.sets[0].counts.update === total && pre2.sets[0].counts.move === n && changed.length === n && silent === 0 && res2.outcomes[0]?.moved === n,
      `grid/${id} unrelated: an update for another reason moves the ${n} the dry run listed, counts them, and moves nothing silently (${changed.length} moved, ${silent} not listed, counted ${res2.outcomes[0]?.moved}; ${previewLine(pre2.sets[0])})`);
  }
}

{
  // A MOVE THE DRY RUN COULD NOT LIST (#2519): an update that resizes members (every member's start padding moves to
  // space/999) re-lays the grid by their NEW sizes, which the dry run, reading the file as it is, cannot know. The
  // apply still counts every member whose place changed, so no x or y changes silently. Mutation: the apply counting
  // moves only when the dry run listed some → `grid/resized`.
  const w = await world(TAG, plansOf(TAG), { extraVars: ['space/999'] });
  const next = w.plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; (q.root as unknown as { bound: Record<string, string> }).bound = { ...((q.root as unknown as { bound?: Record<string, string> }).bound ?? {}), paddingLeft: 'space/999' }; return q; });
  const pre = await previewUpdate(w.host, [{ def: TAG, plans: next }]);
  const was = new Map(membersOf(w.set()).map((m) => [String(m.name), `${m.x},${m.y}`] as const));
  const res = await applyUpdate(w.host, w.api as any, [{ def: TAG, plans: next }], previewHashOf(pre));
  const changed = membersOf(w.set()).filter((m) => was.get(String(m.name)) !== `${m.x},${m.y}`).length;
  const v = applyVerdict(res);
  ok(pre.sets[0].counts.move === undefined && changed > 0 && res.outcomes[0]?.moved === changed && v.lines[0] === `tag: 45 updated in place, ${changed} moved.`,
    `grid/resized: an update that resizes members moves ${changed} the dry run could not list, and the apply counts every one (${previewLine(pre.sets[0])} → ${v.lines[0]})`);
}

section('default member — Q347\'s three reorders reach an existing set in place: every id, key and placed instance kept (#2752)');
{
  // A SET BUILT BEFORE #2752, with the axis in its old order (typed here, the order each def held before), updated to
  // the def as it is. Figma inserts a set's top-left-most member (`ComponentSetNode.defaultVariant`), so the update has
  // to MOVE the code default's members to the top-left, and nothing else: no member rebuilt, renamed or dropped, so
  // every id and key holds and an instance placed from the old set still points at a member of it. The expected
  // default is the owner's decision, typed here, never read from the def. Mutation: the grid move dropped from the
  // apply → `default member/<def> inserted`.
  const OLD: [string, string, string[], string][] = [
    ['icon-button', 'appearance', ['filled', 'outline', 'ghost'], 'appearance=ghost'],
    ['veil', 'intensity', ['subtle', 'medium', 'strong'], 'intensity=medium'],
    ['image', 'ratio', ['2:3', '3:4', '4:5', '1:1', '4:3', '3:2', '16:9'], 'ratio=4:3'],
  ];
  /** Figma's default variant: the top-left-most member, spatially. Topmost row first, then leftmost in it. */
  const insertedOf = (set: Node): string => String([...membersOf(set)].sort((a, b) => Number(a.y) - Number(b.y) || Number(a.x) - Number(b.x))[0]?.name);
  for (const [id, axis, old, want] of OLD) {
    const d = structuredClone(componentDefs.find((x) => x.id === id)!) as unknown as { variants: Record<string, string[]> };
    d.variants[axis] = old;
    const w = await world(id, figmaAnatomySet(d as never, { swapTarget: SWAP_TARGET }));
    const set = w.set();
    const was = insertedOf(set);
    ok(!was.split(', ').includes(want), `premise: ${id} built in the old order inserts ${was}`);
    // TWO PLACED INSTANCES, on the page beside the set: one of the member the old set inserted, one of the member the
    // new one will. Each points at the live member node, as a placed instance's main component does.
    const mainOf = (name: string): Node => membersOf(set).find((m) => String(m.name) === name)!;
    const newDefault = membersOf(set).find((m) => String(m.name).split(', ').includes(want) && String(m.name) === planComponentName(plansOf(id)[0]))!;
    const placed = [mainOf(was), newDefault].map((main, i) => {
      const inst = { type: 'INSTANCE', id: `I:${id}:${i}`, name: String(main.name), x: -500, y: 100 * i, mainComponent: main, children: [] } as unknown as Node;
      w.page.children.push(inst);
      return { inst, main, mainId: String(main.id) };
    });
    const before = identityOf(set);
    const plans = plansOf(id);
    const pre = await previewUpdate(w.host, [{ def: id, plans }]);
    const c = pre.sets[0].counts;
    ok((c.move ?? 0) > 0 && c.update + c.add + c.drop + c.rename + c.handEdited + c.noBaseline === 0,
      `default member/${id} dry run: the reorder reads as moves and nothing else (${previewLine(pre.sets[0])})`);
    const res = await applyUpdate(w.host, w.api as any, [{ def: id, plans }], previewHashOf(pre));
    const now = w.set();
    const after = identityOf(now);
    const keptIds = now === set && after.set.join() === before.set.join() && after.members.size === before.members.size
      && [...before.members].every(([k, b]) => after.members.get(k)?.id === b.id && after.members.get(k)?.key === b.key);
    ok(applyVerdict(res).ok && keptIds, `default member/${id} in place: the set and every member keep their key and id (${applyVerdict(res).headline}; ids ${keptIds ? 'kept' : 'changed'})`);
    const inserted = insertedOf(now);
    ok(inserted.split(', ').includes(want) && inserted === planComponentName(plans[0]),
      `default member/${id} inserted: after the update Figma inserts the ${want} member, the set's first plan (inserts ${inserted})`);
    const live = placed.every(({ inst, main, mainId }) => w.page.children.includes(inst) && (inst as unknown as { mainComponent: Node }).mainComponent === main
      && membersOf(now).includes(main) && String(main.id) === mainId && inst.x === -500);
    ok(live, `default member/${id} instances: both placed instances stay on the page, unmoved, each on a member still in the set with its id`);
    const next = (await previewUpdate(w.host, [{ def: id, plans }])).sets[0];
    ok(previewLine(next) === `${String(now.name)}: up to date (${after.members.size} variants).`, `default member/${id} current: the next dry run reads up to date (${previewLine(next)})`);
  }
}

section('default member — #2752\'s Q1 B and Q2 A reorders reach an existing set in place: every id, key and placed instance kept');
{
  // The same proof as the section above, for the two decisions recorded on #2752 after Q347: every size ladder leads
  // with medium (Q1 B), and Button's icon slots lead with false (Q2 A). The OLD sets are built the way #2501 (Q213)
  // left them: sizes small to large and, on Button, each slot true before false. The slot order is no `variants` list,
  // so the old Button is the new plan list with each run of four slot members (trailing × leading, innermost in
  // `figmaAnatomySet`) put back in the old order: leading/trailing true/true, true/false, false/true, false/false.
  // The expected default member is the owner's decision, typed here, never read from the def. Mutation: the grid move
  // dropped from the apply → `default member/<def> inserted`.
  const OLD: [string, string[], boolean, string[]][] = [
    ['button', ['small', 'medium', 'large'], true, ['size=medium', 'leading icon=false', 'trailing icon=false']],
    ['tag', ['small', 'medium', 'large'], false, ['size=medium']],
    ['switch-control', ['small', 'medium'], false, ['size=medium']],
  ];
  const insertedOf = (set: Node): string => String([...membersOf(set)].sort((a, b) => Number(a.y) - Number(b.y) || Number(a.x) - Number(b.x))[0]?.name);
  const carries = (name: string, want: string[]): boolean => want.every((seg) => name.split(', ').includes(seg));
  for (const [id, oldSizes, slotsTrueFirst, want] of OLD) {
    const d = structuredClone(componentDefs.find((x) => x.id === id)!) as unknown as { variants: Record<string, string[]> };
    d.variants.size = oldSizes;
    let oldPlans = figmaAnatomySet(d as never, { swapTarget: SWAP_TARGET });
    if (slotsTrueFirst) {
      const OLD_SLOTS = ['leading icon=true, trailing icon=true', 'leading icon=true, trailing icon=false',
        'leading icon=false, trailing icon=true', 'leading icon=false, trailing icon=false'];
      const slotsOf = (p: (typeof oldPlans)[number]) => OLD_SLOTS.findIndex((k) => planComponentName(p).endsWith(k));
      ok(oldPlans.length % 4 === 0 && oldPlans.every((p, i) => i % 4 !== 0 || new Set(oldPlans.slice(i, i + 4).map(slotsOf)).size === 4),
        `premise: ${id}'s slot members come in runs of four, one of each slot pair (${planComponentName(oldPlans[0])})`);
      oldPlans = oldPlans.flatMap((p, i, all) => (i % 4 === 0 ? [...all.slice(i, i + 4)].sort((a, b) => slotsOf(a) - slotsOf(b)) : []));
    }
    const w = await world(id, oldPlans);
    const set = w.set();
    const was = insertedOf(set);
    ok(!carries(was, want), `premise: ${id} built in the old order inserts ${was}`);
    const mainOf = (name: string): Node => membersOf(set).find((m) => String(m.name) === name)!;
    const newDefault = membersOf(set).find((m) => carries(String(m.name), want) && String(m.name) === planComponentName(plansOf(id)[0]))!;
    ok(!!newDefault, `premise: ${id}'s old set already holds the member the update will put top-left`);
    const placed = [mainOf(was), newDefault].map((main, i) => {
      const inst = { type: 'INSTANCE', id: `I:${id}:q1q2:${i}`, name: String(main.name), x: -500, y: 100 * i, mainComponent: main, children: [] } as unknown as Node;
      w.page.children.push(inst);
      return { inst, main, mainId: String(main.id) };
    });
    const before = identityOf(set);
    const plans = plansOf(id);
    const pre = await previewUpdate(w.host, [{ def: id, plans }]);
    const c = pre.sets[0].counts;
    ok((c.move ?? 0) > 0 && c.update + c.add + c.drop + c.rename + c.handEdited + c.noBaseline === 0,
      `default member/${id} dry run: the Q1/Q2 reorder reads as moves and nothing else (${previewLine(pre.sets[0])})`);
    const res = await applyUpdate(w.host, w.api as any, [{ def: id, plans }], previewHashOf(pre));
    const now = w.set();
    const after = identityOf(now);
    const keptIds = now === set && after.set.join() === before.set.join() && after.members.size === before.members.size
      && [...before.members].every(([k, b]) => after.members.get(k)?.id === b.id && after.members.get(k)?.key === b.key);
    ok(applyVerdict(res).ok && keptIds, `default member/${id} in place (Q1/Q2): the set and every member keep their key and id (${applyVerdict(res).headline}; ids ${keptIds ? 'kept' : 'changed'})`);
    const inserted = insertedOf(now);
    ok(carries(inserted, want) && inserted === planComponentName(plans[0]),
      `default member/${id} inserted (Q1/Q2): after the update Figma inserts ${want.join(', ')}, the set's first plan (inserts ${inserted})`);
    const live = placed.every(({ inst, main, mainId }) => w.page.children.includes(inst) && (inst as unknown as { mainComponent: Node }).mainComponent === main
      && membersOf(now).includes(main) && String(main.id) === mainId && inst.x === -500);
    ok(live, `default member/${id} instances (Q1/Q2): both placed instances stay on the page, unmoved, each on a member still in the set with its id`);
    const next = (await previewUpdate(w.host, [{ def: id, plans }])).sets[0];
    ok(previewLine(next) === `${String(now.name)}: up to date (${after.members.size} variants).`, `default member/${id} current (Q1/Q2): the next dry run reads up to date (${previewLine(next)})`);
  }
}

/* ── re-lay ────────────────────────────────────────────────────────────────────────────────────────────── */
section('re-lay — an update over a set leaves a member Prism3 didn\'t build where it is, even on a planned coordinate (#2494)');
{
  // The update runs for another reason (every member's gap moves), so the build's pass re-lays the grid. One member
  // has no stamp (Prism3 didn't build it, so Adopt could claim it) and sits off the grid on its planned coordinate.
  // Mutation: the LAY OUT pass's unstamped guard removed → `relay/unbuilt left`.
  const w = await world(TAG, plansOf(TAG), { extraVars: ['space/999'] });
  const own = membersOf(w.set())[6];
  (own.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, STAMP_KEY, '');
  own.x = Number(own.x) + 300;
  own.y = Number(own.y) + 300;
  const at = JSON.stringify([own.x, own.y]);
  const next = moveGap(w.plans);
  const pre = await previewUpdate(w.host, [{ def: TAG, plans: next }]);
  ok(pre.sets[0].counts.unstamped === 1 && pre.sets[0].counts.update === 44 && pre.sets[0].adoptable.includes(String(own.name)),
    `premise: the dry run reads 44 to update and the one not built by Prism3, which Adopt could claim (${JSON.stringify(pre.sets[0].counts)})`);
  const res = await applyUpdate(w.host, w.api as any, [{ def: TAG, plans: next }], previewHashOf(pre));
  const o = res.outcomes[0];
  const gap = await varIdOf(w, 'space/999');
  const written = membersOf(w.set()).filter((m) => (childNamed(m, 'content').boundVariables as Record<string, { id: string }>).itemSpacing?.id === gap).length;
  ok(o.updated.length === 44 && written === 44 && JSON.stringify([own.x, own.y]) === at && pdOfMember(own, STAMP_KEY) === '',
    `relay/unbuilt left: the update re-lays the grid and leaves the member Prism3 didn't build exactly where it was (${at} → ${JSON.stringify([own.x, own.y])}; ${o.updated.length} updated, ${written} with the new gap)`);
  ok(o.skipped.some((x) => x.member === String(own.name) && x.reason === 'not built by Prism3'),
    `relay/unbuilt named: the verdict names it as left, not built by Prism3 (${JSON.stringify(o.skipped)})`);
}

{
  // ITS SIZE STILL COUNTS (#2511 review, Lane C): the re-lay leaves a member Prism3 didn't build where it is, but sizes
  // its row and column by it, as the dry run's `gridMoves` does. Made wider and taller than its neighbours, in its own
  // cell, the next member across starts one gap after its right edge, the next one down one gap below its bottom, and
  // no member lands on top of it. The sizes are the TEST's, through the shim's own accessors. Mutation: the LAY OUT
  // pass's measuring loop skipping unstamped members → `relay/unbuilt size counts`.
  const w = await world(TAG, plansOf(TAG), { extraVars: ['space/999'] });
  const own = membersOf(w.set())[6];
  (own.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, STAMP_KEY, '');
  const [wWas, hWas] = [Number(own.width), Number(own.height)];
  Object.defineProperty(own, 'width', { configurable: true, enumerable: true, get: () => wWas + 300 });
  Object.defineProperty(own, 'height', { configurable: true, enumerable: true, get: () => hWas + 30 });
  const at = JSON.stringify([own.x, own.y]);
  const next = moveGap(w.plans);
  await applyUpdate(w.host, w.api as any, [{ def: TAG, plans: next }], await previewUpdate(w.host, [{ def: TAG, plans: next }]).then(previewHashOf));
  const [ox, oy, ow, oh] = [Number(own.x), Number(own.y), Number(own.width), Number(own.height)];
  const others = membersOf(w.set()).filter((m) => m !== own);
  const across = others.filter((m) => Number(m.y) === oy && Number(m.x) > ox).sort((a, b) => Number(a.x) - Number(b.x))[0];
  const below = others.filter((m) => Number(m.x) === ox && Number(m.y) > oy).sort((a, b) => Number(a.y) - Number(b.y))[0];
  const overlaps = others.filter((m) => Number(m.x) < ox + ow && Number(m.x) + Number(m.width) > ox && Number(m.y) < oy + oh && Number(m.y) + Number(m.height) > oy).map((m) => String(m.name));
  ok(JSON.stringify([own.x, own.y]) === at && !!across && !!below && Number(across.x) === ox + ow + 24 && Number(below.y) === oy + oh + 24 && overlaps.length === 0,
    `relay/unbuilt size counts: a member Prism3 didn't build, wider and taller than its neighbours, still sizes its column and row: the next across starts at ${ox + ow + 24} (${across ? Number(across.x) : 'none'}), the next down at ${oy + oh + 24} (${below ? Number(below.y) : 'none'}), and ${overlaps.length} member(s) land on top of it${overlaps.length ? `: ${overlaps.slice(0, 2).join('; ')}` : ''}`);
}

{
  // A STAMP NOT PRISM3'S, AND A COPY (#2510): the dry run reads both as not built by Prism3 (`ownedView`), so the apply
  // must not move them either. One member's stamp is malformed; another's record names a third member, as a Figma
  // Duplicate's does. Both sit off the grid on their planned coordinate; the update runs for another reason, so the
  // grid is re-laid. The ownership test is shared (`builtByPrism3`), and each half is pinned BY NAME. Mutations:
  // `ownedView` reading the stamp alone again → `relay/not ours listed`; the LAY OUT pass reading the stamp alone
  // again → `relay/not ours left`.
  const w = await world(TAG, plansOf(TAG), { extraVars: ['space/999'] });
  const ms = membersOf(w.set());
  const put = (m: Node, k: string, v: string): void => (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, k, v);
  const pd = (m: Node, k: string): string => (m.getSharedPluginData as (a: string, b: string) => string)(NS, k);
  const [bad, copy, orig] = [ms[6], ms[9], ms[8]];
  put(bad, STAMP_KEY, 'not a stamp');
  put(copy, BASELINE_KEY, pd(orig, BASELINE_KEY));
  for (const m of [bad, copy]) { m.x = Number(m.x) + 300; m.y = Number(m.y) + 300; }
  const state = (m: Node): string => JSON.stringify([m.x, m.y, pd(m, STAMP_KEY), pd(m, BASELINE_KEY)]);
  const was = [state(bad), state(copy)];
  const next = moveGap(w.plans);
  const pre = await previewUpdate(w.host, [{ def: TAG, plans: next }]);
  const listed = (pre.sets[0].positions ?? []).filter((n) => n === String(bad.name) || n === String(copy.name));
  ok(pre.sets[0].counts.unstamped === 2 && listed.length === 0,
    `relay/not ours listed: the dry run reads the malformed stamp and the copy as not built by Prism3 and lists neither as a move (${JSON.stringify(pre.sets[0].counts)}; listed ${JSON.stringify(listed)})`);
  const res = await applyUpdate(w.host, w.api as any, [{ def: TAG, plans: next }], previewHashOf(pre));
  const gap = await varIdOf(w, 'space/999');
  const written = membersOf(w.set()).filter((m) => (childNamed(m, 'content').boundVariables as Record<string, { id: string }>).itemSpacing?.id === gap).length;
  const now = [state(bad), state(copy)];
  ok(res.outcomes[0].updated.length === 43 && written === 43 && now[0] === was[0] && now[1] === was[1],
    `relay/not ours left: the update re-lays the grid and leaves the malformed stamp and the copy exactly as they were (${was.join(' ')} → ${now.join(' ')}; ${res.outcomes[0].updated.length} updated, ${written} with the new gap)`);
}

/* ── sets on a page (#2542) ───────────────────────────────────────────────────────────────────────────── */
section('page — an update re-spaces the sets Prism3 built on a page as a new build would, and moves nothing else (#2542)');
{
  // The button family on one page, built as a fresh file would be: 160 apart (`SET_GAP`, #2723; these sets carry no
  // furniture, so frame to frame). Then laid out as the #2502 rule built them, 400 frame to frame, with a note of the
  // designer's own (a frame Prism3 didn't build) on the page. The set's `parent` is the page, as on the host (the shim
  // leaves it unset). Mutations: the set-move pass dropped from the dry run and the apply → `page/set moves`,
  // `page/converges`; the old rule's spot not recognized → the same.
  const IDS = ['button', 'button-destructive', 'button-neutral'];
  const plansBy = new Map(IDS.map((id) => [id, plansOf(id)] as const));
  const all = [...plansBy.values()].flat();
  const page: Page = { children: [] };
  const api = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])],
    styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => planComps(p.root))])],
    page, liveRoot: true, identities: true, scaleConstrained: true,
  }) as any;
  for (const id of IDS) { const r = await applyComponentPlan(plansBy.get(id)!, api); if (r.misses.length) throw new Error(`premise: ${id} built with ${r.misses.length} miss(es): ${r.misses[0]}`); }
  const sets = page.children.filter((n) => n.type === 'COMPONENT_SET') as Node[];
  for (const set of sets) (set as { parent?: unknown }).parent = page;
  const fresh = sets.map((n) => [Number(n.x), Number(n.y)]);
  // The #2502 spacing: each later set 400 right of the one before.
  for (let k = 1; k < sets.length; k++) sets[k].x = Number(sets[k - 1].x) + Number(sets[k - 1].width) + 400;
  const note = { type: 'FRAME', name: 'my notes', x: 0, y: 6000, width: 900, height: 200, children: [] } as unknown as Node;
  // And the page's section header above the sets, as a built page has (#2405): never moved, never in the row.
  const header = { type: 'INSTANCE', name: '_section-header', x: 0, y: -400, width: 3000, height: 152, children: [] } as unknown as Node;
  page.children.push(note, header);
  const noteAt = JSON.stringify([note.x, note.y]);
  const headerAt = JSON.stringify([header.x, header.y]);
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const targets = IDS.map((id) => ({ def: id, plans: plansBy.get(id)! }));
  const ids = (): string => JSON.stringify(sets.map((st) => [st.id, ...membersOf(st).map((m) => m.id)]));
  const idsWas = ids();
  // THE DRY RUN: the two later sets move, and nothing else does.
  const pre = await previewUpdate(host, targets);
  const moving = pre.sets.filter((p) => p.setMove).map((p) => p.set);
  const v = previewVerdict(pre);
  ok(JSON.stringify(moving) === JSON.stringify(['button-destructive', 'button-neutral']) && pre.sets.every((p) => !p.blockers.length)
    && v.headline === 'Would change 2 of 3' && v.lines.includes('2 sets to move, so the sets on each page sit as a new build spaces them.')
    && previewLine(pre.sets[1]) === 'button-destructive: 576 variants. The set moves to its place on the page.',
    `page/set moves: on a page laid out under the old 400 rule, the dry run moves the 2 later sets and nothing else (${JSON.stringify(moving)}; ${v.headline}; ${previewLine(pre.sets[1])})`);
  // THE APPLY: each set lands where a fresh build put it, every id kept, the note untouched, and the next dry run up to date.
  const res = await applyUpdate(host, api, targets, previewHashOf(pre));
  const av = applyVerdict(res);
  const at = sets.map((n) => [Number(n.x), Number(n.y)]);
  const next = await previewUpdate(host, targets);
  ok(JSON.stringify(at) === JSON.stringify(fresh) && ids() === idsWas && av.headline === '✓ 2 sets moved'
    && av.lines.includes('button-destructive: the set moved to its place on the page.') && previewVerdict(next).headline === '✓ All sets up to date',
    `page/converges: the apply puts each set where a fresh build did (${JSON.stringify(at)}, fresh ${JSON.stringify(fresh)}), keeps every set and member id, and the next dry run is up to date (${av.headline}; ${previewVerdict(next).headline})`);
  ok(JSON.stringify([note.x, note.y]) === noteAt && JSON.stringify([header.x, header.y]) === headerAt,
    `page/untouched: a frame Prism3 didn't build, and the page header, stay where they were (${noteAt} → ${JSON.stringify([note.x, note.y])}; header ${headerAt} → ${JSON.stringify([header.x, header.y])})`);
  // IN ORDER, AS LITTLE AS IT TAKES: a note far right in the row pulls no set past it, and a set Prism3 didn't build stays
  // put as an obstacle the later set goes around, never jumps over. Squeezed to 100 apart, too close, with the note
  // moved into the row: 0..828, then 988 and 1976. The measured set is 828 wide (780 before #4017, whose buttons
  // bind other icon variables, which this shim sizes by name; 864 before #4599.)
  const squeeze = (): void => { for (let k = 1; k < sets.length; k++) sets[k].x = Number(sets[k - 1].x) + Number(sets[k - 1].width) + 100; };
  squeeze();
  note.x = 9000; note.y = 0;
  const pre2 = await previewUpdate(host, targets);
  ok(JSON.stringify(pre2.sets.map((p) => p.setMove?.to ?? null)) === JSON.stringify([null, { x: 988, y: 0 }, { x: 1976, y: 0 }]),
    `page/in order: a note far right in the row pulls no set past it; the sets take the fresh spacing (${JSON.stringify(pre2.sets.map((p) => p.setMove?.to ?? null))})`);
  const neutral = sets[2];
  const stampsWas = membersOf(neutral).map((m) => (m.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY));
  for (const m of membersOf(neutral)) (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, STAMP_KEY, '');
  neutral.x = 1700;
  const pre3 = await previewUpdate(host, targets.slice(0, 2));
  // button at 0..828; the unbuilt set at 1700..2528; button-destructive would sit at 988..1816, which overlaps it, so it
  // goes past it: 2528 + 160 = 2688. The unbuilt set never moves.
  await applyUpdate(host, api, targets.slice(0, 2), previewHashOf(pre3));
  ok(pre3.sets[1]?.setMove?.to.x === 2688 && Number(sets[1].x) === 2688 && Number(neutral.x) === 1700,
    `page/around: a set Prism3 didn't build stays put, and the set that would overlap it goes just past it, in the dry run and the apply (${JSON.stringify(pre3.sets[1]?.setMove ?? null)}; applied at ${sets[1].x}; the unbuilt set at ${neutral.x})`);
  membersOf(neutral).forEach((m, k) => (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, STAMP_KEY, stampsWas[k]));
  note.x = 0; note.y = 6000;
  // SCOPED TO ONE DEF, the page does not take part: the update reads one of its three sets, so it moves none.
  squeeze();
  const one = await previewUpdate(host, [targets[1]]);
  const xsBefore = JSON.stringify(sets.map((st) => Number(st.x)));
  await applyUpdate(host, api, [targets[1]], previewHashOf(one));
  ok(!one.sets[0].setMove && JSON.stringify(sets.map((st) => Number(st.x))) === xsBefore,
    `page/scoped: an update that reads one set of the page moves no set, in the dry run or the apply (${JSON.stringify(one.sets[0].setMove ?? null)}; ${xsBefore} → ${JSON.stringify(sets.map((st) => Number(st.x)))})`);
  // A SET THE UPDATE CAN'T TOUCH holds its page still: two of button-destructive's members on one coordinate block it,
  // so neither the dry run nor the apply moves any set on the page, though the third is squeezed too.
  // Mutation: `pageSetMoves` dropping its blocked check (`here.some((f) => f.blocked) ||`) → `page/blocked`.
  const twin = membersOf(sets[1]);
  const nameWas = String(twin[1].name);
  twin[1].name = String(twin[0].name);
  const pre4 = await previewUpdate(host, targets);
  const xs4 = JSON.stringify(sets.map((st) => Number(st.x)));
  await applyUpdate(host, api, targets, previewHashOf(pre4));
  ok(pre4.sets[1].blockers.length > 0 && pre4.sets.every((p) => !p.setMove) && JSON.stringify(sets.map((st) => Number(st.x))) === xs4,
    `page/blocked: a page holding a set the update can't touch moves no set, in the dry run or the apply (${pre4.sets[1].blockers.length} blocker(s); moves ${JSON.stringify(pre4.sets.map((p) => p.setMove?.to ?? null))}; ${xs4} → ${JSON.stringify(sets.map((st) => Number(st.x)))})`);
  twin[1].name = nameWas;
  // THE RE-SPACING ONLY MAKES ROOM (owner decision Q248 A): a set moves only when it sits closer to its left neighbour
  // than a fresh build's 160, or at the old rule's 400 (#2723), and then to exactly 160. Each laid out by hand here,
  // button at 0..828 (as above).
  const movesOf = async () => (await previewUpdate(host, targets)).sets.map((p) => p.setMove?.to ?? null);
  // Spaced wider than a fresh build: 600 apart. Nothing moves. Mutation: the "only when too close" check removed → this.
  sets[1].x = 828 + 600; sets[2].x = sets[1].x + 828 + 600;
  const wider = await movesOf();
  ok(JSON.stringify(wider) === JSON.stringify([null, null, null]),
    `page/wider: sets a designer spaced wider than a fresh build (600 apart) stay exactly where they are (${JSON.stringify(wider)})`);
  // A second row: button-neutral below the first row (its top under the first row's 4984, 3480 before #1758's hug), its x inside button's span.
  // It has no Prism3 set to its left in its own row, so it stays; button-destructive, 100 from button, still moves.
  // Mutation: the left neighbour taken from any row, not the set's own → this.
  sets[1].x = 828 + 100; sets[2].x = 300; sets[2].y = 8000;
  const rows = await movesOf();
  ok(JSON.stringify(rows) === JSON.stringify([null, { x: 988, y: 0 }, null]),
    `page/second row: a set in a second row below the first stays where it is, never lifted into the first; the too-close set in the first row still moves (${JSON.stringify(rows)})`);
  sets[2].y = 0;
  // Too close by a little, 100 apart: it moves to exactly 160 clear (988), no further, and the set beyond it, already
  // 884 clear of where it lands (and 944 from where it was, not the old rule's 400), stays. Mutation: the move sent
  // past a fixed step rather than to `SET_GAP` → this.
  sets[1].x = 828 + 100; sets[2].x = 2700;
  const enough = await movesOf();
  ok(JSON.stringify(enough) === JSON.stringify([null, { x: 988, y: 0 }, null]),
    `page/just enough: a set 100 from its neighbour moves just far enough to sit 160 clear (988), and the one beyond, already clear, stays (${JSON.stringify(enough)})`);
  // NEVER ONTO A SET THAT STAYS (the UI lane's repro on #2548): button at 0, button-destructive at 924 (96 clear, too
  // close), a frame of the designer's at 1600..1700, button-neutral at 1780 (952 clear of button, so it stays). Pushed
  // past the frame alone, button-destructive would land at 1860, over button-neutral (1780..2608); it goes past that set
  // too, to 2608 + 160 = 2768. (At 988..1816 the frame has to sit inside the set's new span to be in its way.) Read after the APPLY, from the page: no two nodes in the row overlap. Mutation: the
  // obstacle push reading only the nodes Prism3 didn't build → this, and `page/respace onto a set` below.
  const post = { type: 'FRAME', name: 'my post-it', x: 1600, y: 0, width: 100, height: 200, children: [] } as unknown as Node;
  page.children.push(post);
  sets[1].x = 924; sets[2].x = 1780;
  const pre5 = await previewUpdate(host, targets);
  await applyUpdate(host, api, targets, previewHashOf(pre5));
  const row = page.children.filter((n) => n.type === 'COMPONENT_SET' || n === post) as Node[];
  const box = (n: Node) => [Number(n.x), Number(n.y), Number(n.width), Number(n.height)];
  const over = row.flatMap((a, i) => row.slice(i + 1).filter((b) => { const [ax, ay, aw, ah] = box(a), [bx, by, bw, bh] = box(b); return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by; }).map((b) => `${a.name} over ${b.name}`));
  ok(over.length === 0 && Number(sets[1].x) === 2768 && Number(sets[2].x) === 1780 && Number(post.x) === 1600,
    `page/never onto a set: a set pushed past a frame of the designer's goes past the Prism3 set that stays there too (2768), and after the apply no two nodes in the row overlap (${over.join(', ') || 'none overlap'}; at ${JSON.stringify(sets.map((st) => Number(st.x)))}; the frame at ${post.x})`);
  page.children.splice(page.children.indexOf(post), 1);
  // A SET WHOSE ONLY STAMPS ARE NOT PRISM3'S is a designer's set, by the members' shared test (`builtByPrism3`, #2510),
  // so it stays put as an obstacle and does not hold the page still as a set the update didn't read. button-neutral at
  // 1700, read by neither update: first every stamp malformed, then a single valid stamp copied with its record from
  // another member (a Duplicate), the rest blank. Either way button-destructive goes around it, to 2688. Mutation: the
  // set-level check reading "any member has a stamp" again → this.
  const nm = membersOf(neutral);
  const pdOfM = (m: Node, k: string): string => (m.getSharedPluginData as (a: string, b: string) => string)(NS, k);
  const putM = (m: Node, k: string, v: string): void => (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, k, v);
  const was6 = nm.map((m) => [pdOfM(m, STAMP_KEY), pdOfM(m, BASELINE_KEY)]);
  const around = async (): Promise<number | null> => { sets[1].x = 828 + 100; neutral.x = 1700; return (await previewUpdate(host, targets.slice(0, 2))).sets[1]?.setMove?.to.x ?? null; };
  for (const m of nm) putM(m, STAMP_KEY, 'not a stamp');
  const malformed = await around();
  nm.forEach((m, k) => putM(m, STAMP_KEY, k === 1 ? was6[0][0] : ''));
  putM(nm[1], BASELINE_KEY, was6[0][1]);
  const copied = await around();
  nm.forEach((m, k) => { putM(m, STAMP_KEY, was6[k][0]); putM(m, BASELINE_KEY, was6[k][1]); });
  ok(malformed === 2688 && copied === 2688,
    `page/not ours by its stamps: a set whose stamps are all malformed, or whose one stamp is a copy, is a designer's set the moving set goes around (malformed → ${malformed}, copied → ${copied}; want 2688 each)`);
}

/* ── sets beside a wide page header go below it (#2802, owner decision Q379 A) ───────────────────────────── */
// LIVE (#2802): on a Checkbox page whose `_section-header` (0, -232, 2517 × 125) is wider than its sets, an earlier
// build had put `checkbox-control` 160 right of the header, at the header's `y`, and the Update re-spaced its siblings
// beside it: (2677, -232), (3389, -232), (4845, -232). The oracle is a FRESH BUILD of the same three sets on an empty
// page, by the real executor, with the header placed as `page-header.ts` places one over fresh content: on the content's
// left edge, its bottom 80 above the content's top (written here, not imported). The Update must leave every set where
// that build put it relative to the header. Mutation: the header-row case dropped from `respaceSets` (`besideHeader`
// always false) → `header row/dry run`, `header row/applied`, `header row/one set`.
section('header row — sets an earlier build put beside a wide page header move below it, as a fresh build places them (#2802)');
{
  const IDS = ['checkbox-control', 'checkbox-row', 'checkbox-group'];
  const plansBy = new Map(IDS.map((id) => [id, plansOf(id)] as const));
  const all = [...plansBy.values()].flat();
  const page: Page = { children: [] };
  const api = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])],
    styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => planComps(p.root))])],
    page, liveRoot: true, identities: true, scaleConstrained: true,
  }) as any;
  for (const id of IDS) { const r = await applyComponentPlan(plansBy.get(id)!, api); if (r.misses.length) throw new Error(`premise: ${id} built with ${r.misses.length} miss(es): ${r.misses[0]}`); }
  const sets = page.children.filter((n) => n.type === 'COMPONENT_SET') as Node[];
  for (const set of sets) (set as { parent?: unknown }).parent = page;
  // THE FRESH BUILD, relative to its header: the header on the content's left edge, 80 above its top.
  const top = Math.min(...sets.map((n) => Number(n.y)));
  const left = Math.min(...sets.map((n) => Number(n.x)));
  const HEADER_H = 125;
  const freshRel = sets.map((n) => [Number(n.x) - left, Number(n.y) - (top - 80 - HEADER_H)]);
  const span = Math.max(...sets.map((n) => Number(n.x) + Number(n.width))) - left;
  // THE LIVE PAGE: a header wider than the row of sets, and the sets in its row, 160 apart, the first 160 past its right.
  const header = { type: 'INSTANCE', name: '_section-header', x: 0, y: -232, width: span + 1000, height: HEADER_H, children: [] } as unknown as Node;
  page.children.push(header);
  sets[0].x = Number(header.x) + Number(header.width) + 160;
  for (let k = 1; k < sets.length; k++) sets[k].x = Number(sets[k - 1].x) + Number(sets[k - 1].width) + 160;
  for (const set of sets) set.y = Number(header.y);
  const headerAt = JSON.stringify([header.x, header.y]);
  const rel = (): number[][] => sets.map((n) => [Number(n.x) - Number(header.x), Number(n.y) - Number(header.y)]);
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const targets = IDS.map((id) => ({ def: id, plans: plansBy.get(id)! }));
  const ids = (): string => JSON.stringify(sets.map((st) => [st.id, ...membersOf(st).map((m) => m.id)]));
  const idsWas = ids();
  const pre = await previewUpdate(host, targets);
  const to = pre.sets.map((p) => (p.setMove ? [p.setMove.to.x - Number(header.x), p.setMove.to.y - Number(header.y)] : null));
  ok(JSON.stringify(to) === JSON.stringify(freshRel) && previewLine(pre.sets[0]) === `checkbox-control: ${membersOf(sets[0]).length} variants. The set moves to its place on the page.`,
    `header row/dry run: all three sets, the first included, move to where a fresh build puts them under the header (${JSON.stringify(to)}; fresh ${JSON.stringify(freshRel)}; ${previewLine(pre.sets[0])})`);
  const res = await applyUpdate(host, api, targets, previewHashOf(pre));
  const next = await previewUpdate(host, targets);
  ok(JSON.stringify(rel()) === JSON.stringify(freshRel) && ids() === idsWas && JSON.stringify([header.x, header.y]) === headerAt
    && applyVerdict(res).headline === '✓ 3 sets moved' && previewVerdict(next).headline === '✓ All sets up to date',
    `header row/applied: every set lands where a fresh build put it relative to the header, every id kept, the header unmoved, and the next dry run up to date (${JSON.stringify(rel())}; ${applyVerdict(res).headline}; ${previewVerdict(next).headline})`);
  // ONE SET ALONE in the header's row moves too: the "fewer than two sets" short cut must not skip it. Read as a function.
  const lone = respaceSets([
    { id: 'H', type: 'INSTANCE', header: true, x: 0, y: -232, width: 2517, height: 125 },
    { id: 'A', type: 'COMPONENT_SET', prism3: true, x: 2677, y: -232, width: 312, height: 600 },
  ]);
  ok(JSON.stringify(lone.map((m) => [m.id, m.to.x, m.to.y])) === JSON.stringify([['A', 0, -232 + 125 + 80]]),
    `header row/one set: a single set beside the header goes on its left edge, 80 below it (${JSON.stringify(lone)})`);
  // A SET BELOW THE HEADER STAYS: the header is not a row member, so sets under it, a fresh build's 160 apart (no
  // furniture, so frame to frame), stay where they are.
  const under = respaceSets([
    { id: 'H', type: 'INSTANCE', header: true, x: 0, y: -302, width: 2416, height: 125 },
    { id: 'A', type: 'COMPONENT_SET', prism3: true, x: 0, y: 0, width: 864, height: 600 },
    { id: 'B', type: 'COMPONENT_SET', prism3: true, x: 1024, y: 0, width: 864, height: 600 },
  ]);
  ok(under.length === 0, `header row/below stays: sets already under a wide header, a fresh build's spacing apart, do not move (${JSON.stringify(under)})`);
  // A LIFTED SET JOINS THE ROW ALREADY UNDER THE HEADER, at that row's top, not at the header's bottom plus the gap
  // (here the row sits 177 below the header, not 80), and after its sets. Mutation: `underY` ignoring the sets below
  // the header → `header row/joins below`.
  const joins = respaceSets([
    { id: 'H', type: 'INSTANCE', header: true, x: 0, y: -302, width: 4000, height: 125 },
    { id: 'B', type: 'COMPONENT_SET', prism3: true, x: 0, y: 0, width: 864, height: 600 },
    { id: 'A', type: 'COMPONENT_SET', prism3: true, x: 4160, y: -302, width: 312, height: 600 },
  ]);
  ok(JSON.stringify(joins.map((m) => [m.id, m.to.x, m.to.y])) === JSON.stringify([['A', 864 + 160, 0]]),
    `header row/joins below: a set beside the header joins the row under it, at that row's top, after its sets (${JSON.stringify(joins)})`);
  // A LIFTED SET'S LABELS GO ON THE HEADER'S EDGE, NOT ITS FRAME (#2735), as `placeNewSet` places a new set under a
  // header: A's row labels reach 300 left of its frame, so its frame lands at 300 and its labels at 0, the header's
  // left edge. The second set, B, whose labels reach 100, lands 160 right of A's visible box (300 + 312 + 160 + 100).
  // Mutation: the lifted set's start ignoring its reach → `header row/furniture edge`.
  const edge = respaceSets([
    { id: 'H', type: 'INSTANCE', header: true, x: 0, y: -232, width: 2517, height: 125 },
    { id: 'A', type: 'COMPONENT_SET', prism3: true, x: 2677, y: -232, width: 312, height: 600 },
    { id: 'LA', type: 'INSTANCE', furniture: true, of: 'A', x: 2377, y: -200, width: 290, height: 40 },
    { id: 'B', type: 'COMPONENT_SET', prism3: true, x: 3389, y: -232, width: 400, height: 600 },
    { id: 'LB', type: 'INSTANCE', furniture: true, of: 'B', x: 3289, y: -200, width: 90, height: 40 },
  ]);
  ok(JSON.stringify(edge.map((m) => [m.id, m.to.x, m.to.y])) === JSON.stringify([['A', 300, -232 + 125 + 80], ['B', 300 + 312 + 160 + 100, -232 + 125 + 80]]),
    `header row/furniture edge: a lifted set's labels, not its frame, go on the header's left edge, and the next set sits 160 clear of its labels (${JSON.stringify(edge.map((m) => [m.id, m.to.x, m.to.y]))})`);
}

/* ── set moves and page order together (#2542 × #2568) ─────────────────────────────────────────────────── */
// One run whose only work is BOTH: sets squeezed too close on their page (#2542), and component pages out of
// alphabetical order (#2568). One named version for all of it, both done, the hash covering both, the verdict naming
// both. The expected title, headline and orders are literals. Mutations: the set's move dropped from `previewHashOf` →
// `both/hash, set`; the page list dropped from it → `both/hash, page`.
section('both — set moves and page reorders in one run: one version, both done, both in the hash and the verdict');
{
  const IDS = ['button', 'button-destructive', 'button-neutral'];
  const plansBy = new Map(IDS.map((id) => [id, plansOf(id)] as const));
  const all = [...plansBy.values()].flat();
  const page: Page = { children: [] };
  const api = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])],
    styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => planComps(p.root))])],
    page, liveRoot: true, identities: true, scaleConstrained: true,
  }) as any;
  for (const id of IDS) { const r = await applyComponentPlan(plansBy.get(id)!, api); if (r.misses.length) throw new Error(`premise: ${id} built with ${r.misses.length} miss(es): ${r.misses[0]}`); }
  const sets = page.children.filter((n) => n.type === 'COMPONENT_SET') as Node[];
  for (const set of sets) (set as { parent?: unknown }).parent = page;
  const fresh = sets.map((n) => [Number(n.x), Number(n.y)]);
  const squeeze = (): void => { for (let k = 1; k < sets.length; k++) sets[k].x = Number(sets[k - 1].x) + Number(sets[k - 1].width) + 100; };
  squeeze();
  type P = { name: string; isPageDivider?: boolean; appendChild(): void };
  const pg = (name: string, isPageDivider = false): P => ({ name, isPageDivider, appendChild() {} });
  const pages: P[] = [pg('Cover'), pg('---', true), pg('Components'), pg('↳ Tabs'), pg('↳ Badge'), pg('↳ Divider')];
  const host = { ...api, root: { ...api.root,
    findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)),
    get children() { return pages; }, insertChild(i: number, p: P) { pages.splice(pages.indexOf(p), 1); pages.splice(i, 0, p); } } } as unknown as ApplyHost;
  const names = () => pages.map((p) => p.name);
  const targets = IDS.map((id) => ({ def: id, plans: plansBy.get(id)! }));
  const pre = await previewUpdate(host, targets);
  const v = previewVerdict(pre);
  ok(JSON.stringify(pre.sets.filter((p) => p.setMove).map((p) => p.set)) === JSON.stringify(['button-destructive', 'button-neutral'])
    && JSON.stringify(pre.pages) === JSON.stringify(['↳ Tabs'])
    && v.lines.includes('2 sets to move, so the sets on each page sit as a new build spaces them.') && v.lines.includes('Component pages: 1 to reorder (Tabs).'),
    `both/dry run: the 2 later sets move and Tabs is listed to reorder (${JSON.stringify(pre.pages)}; ${v.lines.join(' | ')})`);
  const res = await applyUpdate(host, api, targets, previewHashOf(pre));
  const av = applyVerdict(res);
  ok(JSON.stringify(api._versions) === JSON.stringify(['Saved before Prism3 updated 2 sets']),
    `both/version: one named version, naming the moving sets and the page order (${JSON.stringify(api._versions)})`);
  ok(JSON.stringify(api._versionNotes) === JSON.stringify([`Engine ${ENGINE_VERSION}. Sets: button-destructive, button-neutral (2). Page order.`]),
    `both/version description: the engine, the set list and the page order (${JSON.stringify(api._versionNotes)})`);
  ok(JSON.stringify(sets.map((n) => [Number(n.x), Number(n.y)])) === JSON.stringify(fresh)
    && JSON.stringify(names()) === JSON.stringify(['Cover', '---', 'Components', '↳ Badge', '↳ Divider', '↳ Tabs']),
    `both/done: each set where a fresh build put it, and the pages in order (${JSON.stringify(sets.map((n) => Number(n.x)))}; ${JSON.stringify(names())})`);
  ok(av.ok && av.headline === '✓ 2 sets moved, reordered 1 page'
    && av.lines.includes('button-destructive: the set moved to its place on the page.') && av.lines.includes('Component pages: 1 reordered (Tabs).'),
    `both/verdict: the headline and the lines name the set moves and the reorder (${av.headline}; ${av.lines.join(' | ')})`);
  // THE HASH covers both. A set moved after the check refuses the confirm; so does a page moved after it.
  squeeze();
  const pre2 = await previewUpdate(host, targets);
  sets[2].x = Number(sets[2].x) + 50;
  const v2 = api._versions.length;
  const res2 = await applyUpdate(host, api, targets, previewHashOf(pre2));
  ok(!!res2.refusedAll && api._versions.length === v2, `both/hash, set: a set moved since the check refuses the confirm (${res2.refusedAll ?? 'applied'})`);
  pages.splice(pages.indexOf(pages.find((p) => p.name === '↳ Tabs')!), 1); pages.splice(3, 0, pg('↳ Tabs'));
  const pre3 = await previewUpdate(host, targets);
  const divider = pages.find((p) => p.name === '↳ Divider')!; pages.splice(pages.indexOf(divider), 1); pages.splice(4, 0, divider);
  const v3 = api._versions.length;
  const res3 = await applyUpdate(host, api, targets, previewHashOf(pre3));
  ok(!!res3.refusedAll && api._versions.length === v3, `both/hash, page: a page moved since the check refuses the confirm (${res3.refusedAll ?? 'applied'})`);
}

/* ── re-spacing, as a function (#2542) ─────────────────────────────────────────────────────────────────── */
section('respaceSets — a moving set never lands on another Prism3 set (#2548 review), and the gap is what a designer sees (#2723)');
{
  // The UI lane's repro, re-measured for 160: A at 0, B at 850 (50 clear, too close), a frame Prism3 didn't build at
  // 1700..1800, C at 1900, all 800 wide. B needs 960; the frame pushes it to 1960, which is past C's left edge and over
  // C (1900..2700), so it goes on to 2860. C, 1100 from A, stays.
  const nodes = [
    { id: 'A', type: 'COMPONENT_SET', prism3: true, x: 0, y: 0, width: 800, height: 800 },
    { id: 'B', type: 'COMPONENT_SET', prism3: true, x: 850, y: 0, width: 800, height: 800 },
    { id: 'frame', type: 'FRAME', x: 1700, y: 0, width: 100, height: 800 },
    { id: 'C', type: 'COMPONENT_SET', prism3: true, x: 1900, y: 0, width: 800, height: 800 },
  ];
  const moves = respaceSets(nodes);
  const at = new Map(nodes.map((n) => [n.id, n.x]));
  for (const m of moves) at.set(m.id, m.to.x);
  const over = nodes.flatMap((a, i) => nodes.slice(i + 1).filter((b) => at.get(a.id)! < at.get(b.id)! + b.width && at.get(a.id)! + a.width > at.get(b.id)!).map((b) => `${a.id} over ${b.id}`));
  ok(over.length === 0 && JSON.stringify(moves.map((m) => [m.id, m.to.x])) === JSON.stringify([['B', 2860]]),
    `page/respace onto a set: B, pushed past the frame, goes past C as well (2860) and lands on nothing (${JSON.stringify(moves.map((m) => [m.id, m.to.x]))}; ${over.join(', ') || 'none overlap'})`);
}
{
  // NEVER ONTO A SET ALREADY MOVED (the re-review's repro on #2548, re-measured for 160): A at 0 (800 wide), B at 850
  // (800), C at 900 (600), a frame Prism3 didn't build at 1400..1500, all in one row. B needs 960; the frame pushes it to
  // 1660. C, whose left neighbour is still A, needs 960 too; the frame pushes it to 1660, which is where B now sits
  // (1660..2460), so it goes on to 2620. Mutation: the obstacle push leaving out the sets already placed (`...placed`) → this.
  const nodes = [
    { id: 'A', type: 'COMPONENT_SET', prism3: true, x: 0, y: 0, width: 800, height: 800 },
    { id: 'B', type: 'COMPONENT_SET', prism3: true, x: 850, y: 0, width: 800, height: 800 },
    { id: 'C', type: 'COMPONENT_SET', prism3: true, x: 900, y: 0, width: 600, height: 800 },
    { id: 'frame', type: 'FRAME', x: 1400, y: 0, width: 100, height: 800 },
  ];
  const moves = respaceSets(nodes);
  const at = new Map(nodes.map((n) => [n.id, n.x]));
  for (const m of moves) at.set(m.id, m.to.x);
  const over = nodes.flatMap((a, i) => nodes.slice(i + 1).filter((b) => at.get(a.id)! < at.get(b.id)! + b.width && at.get(a.id)! + a.width > at.get(b.id)!).map((b) => `${a.id} over ${b.id}`));
  ok(over.length === 0 && JSON.stringify(moves.map((m) => [m.id, m.to.x])) === JSON.stringify([['B', 1660], ['C', 2620]]),
    `page/respace onto a moved set: C, pushed past the frame, goes past B where B was just moved (2620) and lands on nothing (${JSON.stringify(moves.map((m) => [m.id, m.to.x]))}; ${over.join(', ') || 'none overlap'})`);
}
{
  // FROM THE FURNITURE'S EDGE (#2723, owner decision Q335 A). A at 0..800, its row label at -200..-20 and its backdrop
  // reaching 12 past its right edge (to 812); B's frame at 900, its own row label at 700..880, 200 left of it. B's
  // labels meet A's backdrop (700 < 812), so B moves until its label is 160 clear: 812 + 160 = 972 for the label,
  // 1172 for the frame. Mutation: the reach left out (`reachOf` returning nothing) → this.
  const nodes = [
    { id: 'A', type: 'COMPONENT_SET', prism3: true, x: 0, y: 0, width: 800, height: 400 },
    { id: 'a-label', type: 'INSTANCE', furniture: true, of: 'A', x: -200, y: 0, width: 180, height: 200 },
    { id: 'a-backdrop', type: 'INSTANCE', furniture: true, of: 'A', x: -12, y: 200, width: 824, height: 212 },
    { id: 'B', type: 'COMPONENT_SET', prism3: true, x: 900, y: 0, width: 600, height: 400 },
    { id: 'b-label', type: 'INSTANCE', furniture: true, of: 'B', x: 700, y: 0, width: 180, height: 200 },
  ];
  const moves = respaceSets(nodes);
  ok(JSON.stringify(moves.map((m) => [m.id, m.to.x])) === JSON.stringify([['B', 1172]]),
    `respace/from the labels: B moves until its labels sit 160 clear of A's backdrop, frame at 1172 (${JSON.stringify(moves.map((m) => [m.id, m.to.x]))})`);
}
{
  // THE OLD RULE'S SPOT (#2723). A at 0..800. B's frame exactly 400 past A's (1200), its label reaching 150 left: 250 of
  // white space, room enough, but the spot is the #2502 rule's, not a designer's, so it moves to 160: label at 960,
  // frame at 1110. C, no furniture, sat 400 past B's frame where B was (2000 + 400 = 2400), so it follows: B's frame now
  // ends at 1910, and C goes to 2070. D, 600 past where C was, is a designer's spacing and stays. Mutation: the old
  // rule's check removed → this.
  const nodes = [
    { id: 'A', type: 'COMPONENT_SET', prism3: true, x: 0, y: 0, width: 800, height: 400 },
    { id: 'B', type: 'COMPONENT_SET', prism3: true, x: 1200, y: 0, width: 800, height: 400 },
    { id: 'b-label', type: 'INSTANCE', furniture: true, of: 'B', x: 1050, y: 0, width: 130, height: 200 },
    { id: 'C', type: 'COMPONENT_SET', prism3: true, x: 2400, y: 0, width: 800, height: 400 },
    { id: 'D', type: 'COMPONENT_SET', prism3: true, x: 3800, y: 0, width: 800, height: 400 },
  ];
  const moves = respaceSets(nodes);
  ok(JSON.stringify(moves.map((m) => [m.id, m.to.x])) === JSON.stringify([['B', 1110], ['C', 2070]]),
    `respace/old rule: sets 400 apart frame to frame close to 160 of white space, and a designer's 600 stays (${JSON.stringify(moves.map((m) => [m.id, m.to.x]))})`);
}
{
  // THE OLD RULE'S SPOT, ALREADY 160 CLEAR (#2737 review). A at 0..800, its backdrop reaching 120 past its right edge
  // (to 920); B's frame exactly 400 past A's (1200), its label reaching 120 left (to 1080): 160 of white space. The spot
  // is the #2502 rule's, and the rule's place for B is where it stands, so nothing moves, and the next dry run reads
  // the same. Mutation: the zero-length move kept (no guard) → this, with B listed to move to 1200.
  const nodes = [
    { id: 'A', type: 'COMPONENT_SET', prism3: true, x: 0, y: 0, width: 800, height: 400 },
    { id: 'a-backdrop', type: 'INSTANCE', furniture: true, of: 'A', x: -120, y: 0, width: 1040, height: 400 },
    { id: 'B', type: 'COMPONENT_SET', prism3: true, x: 1200, y: 0, width: 800, height: 400 },
    { id: 'b-label', type: 'INSTANCE', furniture: true, of: 'B', x: 1080, y: 0, width: 100, height: 200 },
  ];
  const moves = respaceSets(nodes);
  ok(moves.length === 0,
    `respace/old rule at 160: a set at the old rule's spot that already sits 160 clear does not move (${JSON.stringify(moves.map((m) => [m.id, m.to.x]))})`);
}
{
  // PRISM3'S OWN SPACING, BEFORE A REDRAW (#2734). A at 0..800 with a backdrop reaching 100 past its right (to 900);
  // B's frame 160 past that (1060); C 300 past B's frame end (2160), a designer's spacing. Only B is snug. Then A's
  // backdrop is redrawn 60 narrower (to 840): with B named, B goes back to 160 clear, frame at 1000; unnamed, it stays
  // at 220 of white space. C, 300 from where B was and 360 from where it goes, is not named, so it stays at 2160.
  // Mutations: the snug check off by one gap (`SET_GAP` read as anything else) → the first arm; the snug set ignored
  // in `respaceSets` → the second.
  const nodes = [
    { id: 'A', type: 'COMPONENT_SET', prism3: true, x: 0, y: 0, width: 800, height: 400 },
    { id: 'a-backdrop', type: 'INSTANCE', furniture: true, of: 'A', x: -100, y: 0, width: 1000, height: 400 },
    { id: 'B', type: 'COMPONENT_SET', prism3: true, x: 1060, y: 0, width: 800, height: 400 },
    { id: 'C', type: 'COMPONENT_SET', prism3: true, x: 2160, y: 0, width: 800, height: 400 },
  ];
  const snug = snugSets(nodes);
  ok(JSON.stringify([...snug]) === JSON.stringify(['B']), `respace/snug: B, 160 clear of A's backdrop, is at Prism3's spacing; C, 300 clear, is not (${JSON.stringify([...snug])})`);
  const redrawn = nodes.map((n) => (n.id === 'a-backdrop' ? { ...n, width: 940 } : n));
  const moves = respaceSets(redrawn, snug);
  const kept = respaceSets(redrawn);
  ok(JSON.stringify(moves.map((m) => [m.id, m.to.x])) === JSON.stringify([['B', 1000]]) && kept.length === 0,
    `respace/snug after a redraw: A's backdrop 60 narrower, B named goes back to 160 clear at 1000 and C stays; unnamed, nothing moves (${JSON.stringify(moves.map((m) => [m.id, m.to.x]))}; ${JSON.stringify(kept.map((m) => [m.id, m.to.x]))})`);
}

/* ── no change ───────────────────────────────────────────────────────────────────────────────────────── */
section('no change — a member the dry run calls "no changes" is written nothing but its stamp and record (#2379)');
/** Every write the host takes under `root`, from here on: a property assigned, or a method that changes the node
 *  called. Installed by the TEST on the shim's own nodes (a property becomes an accessor that logs its set; a
 *  method is wrapped), so the update's own report of what it wrote is never the witness (docs/34). */
const watchWrites = (root: Node): string[] => {
  const log: string[] = [];
  const walk = (n: Node, path: string): void => {
    for (const k of Object.keys(n)) {
      if (k === 'children' || k === 'parent') continue;
      const d = Object.getOwnPropertyDescriptor(n, k);
      if (!d || !d.configurable) continue;
      if (typeof d.value === 'function') {
        if (/^(get|find|export|load)/.test(k)) continue;
        const f = d.value as (...a: unknown[]) => unknown;
        Object.defineProperty(n, k, { configurable: true, enumerable: d.enumerable, writable: true,
          value: (...a: unknown[]) => { log.push(`${path} ${k}(${a.slice(0, 2).map((x) => (typeof x === 'string' ? x : typeof x)).join(', ')})`); return f.apply(n, a); } });
      } else if ('value' in d) {
        let v = d.value;
        Object.defineProperty(n, k, { configurable: true, enumerable: d.enumerable, get: () => v, set: (x) => { log.push(`${path} .${k} =`); v = x; } });
      }
    }
    for (const c of (n.children as Node[] | undefined) ?? []) walk(c, `${path}/${String(c.name)}`);
  };
  walk(root, String(root.name));
  return log;
};
{
  // The Ref Legacy master's 16 sets: every member built by an earlier plugin, its stamp without the executor-revision
  // field, matching its plan and its record. The dry run reads "no changes"; the apply wrote the build's whole pass
  // over them. Mutation: those members sent to the build's update pass again → `nochange/writes`.
  const w = await world(TAG);
  for (const m of membersOf(w.set())) {
    const st = (m.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY);
    (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, STAMP_KEY, st.split('|').slice(0, 2).join('|'));
  }
  const pre = await previewUpdate(w.host, [{ def: TAG, plans: w.plans }]);
  const c0 = pre.sets[0]?.counts;
  ok(c0?.revisionUnknown === 45 && /built by an earlier plugin/.test(previewVerdict(pre).lines.join(' ')) && /no changes/.test(previewVerdict(pre).lines[0] ?? ''),
    `premise: all 45 members read "built by an earlier plugin", and the set reads no changes (${JSON.stringify(c0)}; ${previewVerdict(pre).lines[0]})`);
  const log = watchWrites(w.set());
  const res = await applyUpdate(w.host, w.api as any, [{ def: TAG, plans: w.plans }], previewHashOf(pre));
  const other = log.filter((x) => !new RegExp(`setSharedPluginData\\(${NS}, (${STAMP_KEY}|${BASELINE_KEY})\\)$`).test(x));
  ok(other.length === 0, `nochange/writes: nothing is written to the set or its members but each member's stamp and record (${other.length} other writes${other.length ? `, e.g. ${other.slice(0, 3).join(' | ')}` : ''})`);
  const again = await previewUpdate(w.host, [{ def: TAG, plans: w.plans }]);
  ok(applyVerdict(res).ok && again.sets[0]?.counts.current === 45,
    `nochange/current: each member then reads current (${JSON.stringify(again.sets[0]?.counts)}; ${applyVerdict(res).headline})`);
}

/* ── the record's format ──────────────────────────────────────────────────────────────────────────────── */
section('format — a record reads the same in a copy of the file, and a record of an earlier format is no record (#2379 review)');
{
  // A DUPLICATE OF THE FILE (Lane D, on a copy of the Ref Legacy master): the same components and styles under the same names,
  // with new keys and style ids, as Figma gives a copy. A record that hashed keys read every instance and styled text
  // there as a hand edit, on sets nobody had edited. Mutations: an instance's main hashed by key → `format/duplicate`;
  // a text style hashed by id → `format/duplicate`.
  const g = globalThis as { figma?: unknown };
  const had = g.figma;
  g.figma = { getStyleByIdAsync: async (id: string) => ({ name: id.replace(/^S:(B:)?/, '') }) };
  resetStyleNames();
  try {
    const a = await world(TAG);
    const b = await world(TAG, plansOf(TAG), { keyPrefix: 'KB', styleIdPrefix: 'B:' });
    const firstOf = (set: Node, t: string): Node | undefined => (membersOf(set).flatMap((m) => (m.findAll as (f: (n: Node) => boolean) => Node[])((n) => n.type === t)))[0];
    const keyA = String(((firstOf(a.set(), 'INSTANCE')?.mainComponent ?? {}) as { key?: unknown }).key ?? '');
    const keyB = String(((firstOf(b.set(), 'INSTANCE')?.mainComponent ?? {}) as { key?: unknown }).key ?? '');
    const styled = (set: Node): string => String(membersOf(set).flatMap((m) => (m.findAll as (f: (n: Node) => boolean) => Node[])((n) => n.type === 'TEXT' && !!n.textStyleId))[0]?.textStyleId ?? '');
    ok(!!keyA && !!keyB && keyA !== keyB && styled(a.set()) !== styled(b.set()) && !!styled(b.set()),
      `premise: the copy's instances point at mains with other keys, and its text at styles with other ids (${keyA} / ${keyB}; ${styled(a.set())} / ${styled(b.set())})`);
    const byName = new Map(membersOf(a.set()).map((m) => [String(m.name), m] as const));
    for (const m of membersOf(b.set())) {
      const src = byName.get(String(m.name))!;
      const pd = (n: Node, k: string): string => (n.getSharedPluginData as (a: string, b: string) => string)(NS, k);
      (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, STAMP_KEY, pd(src, STAMP_KEY));
      (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, BASELINE_KEY, JSON.stringify({ ...JSON.parse(pd(src, BASELINE_KEY)), id: String(m.id) }));
    }
    const p = (await previewUpdate(b.host, [{ def: TAG, plans: b.plans }])).sets[0];
    ok(p.counts.handEdited === 0 && p.counts.current === 45, `format/duplicate: in a copy of the file, every member reads current and none as edited by hand (${JSON.stringify(p.counts)}; ${p.handEdits.slice(0, 2).map((h) => `${h.member} ${h.path}`).join(' | ')})`);
  } finally { g.figma = had; resetStyleNames(); }
}
{
  // A RECORD OF AN EARLIER FORMAT is no record: never compared, so never a hand edit. The members read as having none,
  // and the update brings them to the plan and records them anew (Q113 A). Its instance hashes differ, as a v2 record's
  // keyed ones do. Mutation: `readBaseline` reading another `v` → `format/earlier`.
  const w = await world(TAG);
  for (const m of membersOf(w.set())) {
    const rec = JSON.parse((m.getSharedPluginData as (a: string, b: string) => string)(NS, BASELINE_KEY)) as { v: number; nodes: Record<string, string> };
    const inst = new Set((m.findAll as (f: (n: Node) => boolean) => Node[])((n) => n.type === 'INSTANCE').map((n) => String(n.name)));
    for (const k of Object.keys(rec.nodes)) if (inst.has(k.split('/').pop()!.replace(/#\d+$/, ''))) rec.nodes[k] = '00000000';
    (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, BASELINE_KEY, JSON.stringify({ ...rec, v: BASELINE_V - 1 }));
  }
  const pre = await previewUpdate(w.host, [{ def: TAG, plans: w.plans }]);
  const p = pre.sets[0];
  ok(p.counts.handEdited === 0 && p.counts.noBaseline === 45, `format/earlier: a record of an earlier format reads as no record, never as a hand edit (${JSON.stringify(p.counts)})`);
  // Named as what it is, in the owner's words (2026-10-09), in the dry run and in the apply. Mutation: the count left
  // with the members that never had a record → `format/earlier words`.
  const dry = previewVerdict(pre).lines[0];
  const res = await applyUpdate(w.host, w.api as any, [{ def: TAG, plans: w.plans }], previewHashOf(pre));
  const done = applyVerdict(res).lines[0];
  ok(dry === 'tag: 45 variants. 45 recorded by an earlier plugin version, read as having no as-built record.' && done === 'tag: 45 updated in place, 45 of them recorded by an earlier plugin version.',
    `format/earlier words: the dry run and the apply say the record is an earlier version's (${dry} | ${done})`);
  const again = (await previewUpdate(w.host, [{ def: TAG, plans: w.plans }])).sets[0];
  ok(again.counts.current === 45, `format/earlier recorded: after the update each member has a record of this format, and reads current (${JSON.stringify(again.counts)})`);
}

/* ── damage under a current record ────────────────────────────────────────────────────────────────────── */
section('damage under a record — a member drawn wrong reads "to update" whatever its stamp and record say (#2379 review)');
{
  // Lane D's case, the Ref Legacy master's likely state: paint and glyph damage planted behind the executor, then a record
  // captured over it, and the stamp from an earlier plugin. Only the draw check can tell. Mutation: the dry run's
  // draw check dropped from its classification → `damage/dry run`, `damage/repaired`.
  const w = await world(TAG);
  const members = membersOf(w.set());
  const paintHit = members[2]; // a member whose root binds its fill
  // A second paint, not a glyph: since #2389 a set member's glyph is an icon instance, whose geometry is the icon
  // component's. Glyph damage under a current record is `single/glyph damage`'s, on the icons themselves.
  const glyphHit = members[5];
  const blacken = (n: Node): boolean => {
    for (const f of ['fills', 'strokes'] as const) {
      const ps = n[f] as { boundVariables?: { color?: unknown } }[] | undefined;
      if (Array.isArray(ps) && ps.some((p) => p?.boundVariables?.color)) { n[f] = ps.map((p) => (p?.boundVariables?.color ? { ...p, color: { r: 0, g: 0, b: 0 }, opacity: 1 } : p)); return true; }
    }
    return ((n.children as Node[] | undefined) ?? []).some(blacken);
  };
  ok(blacken(paintHit), 'premise: a bound paint on the member is left storing black, its binding intact');
  ok(blacken(glyphHit), 'premise: a second member is left storing black under its binding');
  for (const m of [paintHit, glyphHit]) (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, BASELINE_KEY, JSON.stringify({ ...baselineOf(await snapshotMember(m)), id: String(m.id) }));
  for (const m of members) {
    const st = (m.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY);
    (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, STAMP_KEY, st.split('|').slice(0, 2).join('|'));
  }
  const pre = await previewUpdate(w.host, [{ def: TAG, plans: w.plans }]);
  const st = pre.sets[0];
  const stateOf = (m: Node): string => st.states.find((x) => x.member === String(m.name))?.state ?? 'current';
  const named = new Set(st.changes.map((c) => c.field));
  ok(stateOf(paintHit) === 'update' && stateOf(glyphHit) === 'update' && st.counts.revisionUnknown === 43 && (named.has('fills') || named.has('strokes')) && previewVerdict(pre).headline === 'Would change 1 of 1',
    `damage/dry run: the two damaged members read "to update", named, though their records match and their stamps are an earlier plugin's (${stateOf(paintHit)}, ${stateOf(glyphHit)}; ${st.counts.revisionUnknown} from an earlier plugin; ${[...named].join(', ')}; ${previewVerdict(pre).headline})`);
  const res = await applyUpdate(w.host, w.api as any, [{ def: TAG, plans: w.plans }], previewHashOf(pre));
  const vars = await varsById(w.api as any);
  const left = membersOf(w.set()).flatMap((m) => drawnFaults(m, vars).map((f) => faultLine(String(m.name), f)));
  const again = (await previewUpdate(w.host, [{ def: TAG, plans: w.plans }])).sets[0];
  ok(applyVerdict(res).ok && left.length === 0 && again.counts.current === 45 && res.outcomes[0]?.updated.length === 2 && res.outcomes[0]?.restamped?.length === 43,
    `damage/repaired: the update re-applies the two, which then draw as planned; the other 43 take only their stamps; all 45 read current (${applyVerdict(res).headline}; ${res.outcomes[0]?.updated.length} updated, ${res.outcomes[0]?.restamped?.length} stamped; ${left.length} faults left${left.length ? `, e.g. ${left[0]}` : ''}; ${again.counts.current} current)`);
}
{
  // Capture never records over damage: a damaged member with no record is left out, named. Mutation: the draw faults
  // left out of `differencesOf` → `damage/capture`.
  const w = await world(TAG);
  const m = membersOf(w.set())[2];
  for (const f of ['fills', 'strokes'] as const) {
    const ps = m[f] as { boundVariables?: { color?: unknown } }[] | undefined;
    if (Array.isArray(ps) && ps.some((p) => p?.boundVariables?.color)) m[f] = ps.map((p) => (p?.boundVariables?.color ? { ...p, color: { r: 0, g: 0, b: 0 }, opacity: 1 } : p));
  }
  (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, BASELINE_KEY, '');
  const cap = await captureBaselines(w.host, [{ def: TAG, plans: w.plans }]);
  const skip = cap.sets[0]?.skipped.find((x) => x.member === String(m.name));
  ok(!!skip && (skip.differences ?? []).some((d) => d.field === 'fills' && /stored #000000/.test(d.file)) && !(m.getSharedPluginData as (a: string, b: string) => string)(NS, BASELINE_KEY),
    `damage/capture: a member drawn wrong is not recorded, and the capture names the paint (${skip?.reason}; ${JSON.stringify(skip?.differences?.slice(0, 1))})`);
}

{
  // DAMAGE OUTRANKS A HAND EDIT (#2379 review): a member whose record mismatches somewhere (a real hand edit, on its
  // content) and that also draws wrong (a paint storing black on its root) is "to update", not "edited by hand". The
  // edit is kept and still reported; the damage is repaired. With the edit read first, the default (keep) would skip
  // the member, and the black would stay. Mutation: the hand edit classified before the damage → `damage/over edit`.
  const w = await world(TAG);
  const m = membersOf(w.set())[3];
  const zero = await varIdOf(w, 'space/0');
  (childNamed(m, 'content').setBoundVariable as (f: string, v: { id: string }) => void)('itemSpacing', { id: zero });
  let hit = '';
  for (const f of ['fills', 'strokes'] as const) {
    const ps = m[f] as { boundVariables?: { color?: unknown } }[] | undefined;
    if (!hit && Array.isArray(ps) && ps.some((p) => p?.boundVariables?.color)) { m[f] = ps.map((p) => (p?.boundVariables?.color ? { ...p, color: { r: 0, g: 0, b: 0 }, opacity: 1 } : p)); hit = f; }
  }
  ok(!!hit, `premise: the member's root binds a paint, now storing black (${hit})`);
  const pre = await previewUpdate(w.host, [{ def: TAG, plans: w.plans }]);
  const st = pre.sets[0].states.find((x) => x.member === String(m.name))?.state;
  const edits = pre.sets[0].handEdits.filter((h) => h.member === String(m.name)).map((h) => h.path);
  const res = await applyUpdate(w.host, w.api as any, [{ def: TAG, plans: w.plans }], previewHashOf(pre));
  const vars = await varsById(w.api as any);
  const left = drawnFaults(m, vars);
  ok(st === 'update' && JSON.stringify(edits) === '["content"]' && left.length === 0
    && (childNamed(m, 'content').boundVariables as Record<string, { id: string }>).itemSpacing?.id === zero && res.outcomes[0]?.kept.some((k) => k.path === 'content'),
    `damage/over edit: the member reads "to update", its hand edit kept and listed, its damage repaired (${st}; edits ${JSON.stringify(edits)}; ${left.length} faults left; ${applyVerdict(res).headline})`);
}

{
  // A LAYER ADDED BY HAND OUTRANKS THE DAMAGE (#2413): a member that draws wrong (a paint storing black on its root)
  // and also has a layer a designer added is skipped by the apply under every choice (§5), so the dry run counts it
  // "edited by hand", never "to update", and still lists the paint as a difference; the apply's skip names both the
  // layer and the damage. The member is left exactly. Mutations: the dry run's damage read before the structural
  // edit → `damage/under a layer dry run`; the skip reason without the damage → `damage/under a layer skip`.
  const w = await world(TAG);
  const m = membersOf(w.set())[3];
  let hit = '';
  for (const f of ['fills', 'strokes'] as const) {
    const ps = m[f] as { boundVariables?: { color?: unknown } }[] | undefined;
    if (!hit && Array.isArray(ps) && ps.some((p) => p?.boundVariables?.color)) { m[f] = ps.map((p) => (p?.boundVariables?.color ? { ...p, color: { r: 0, g: 0, b: 0 }, opacity: 1 } : p)); hit = f; }
  }
  const extra = (w.api.createFrame as () => Node)();
  extra.name = 'designer note';
  (m.appendChild as (c: Node) => void)(extra);
  ok(!!hit, `premise: the member's root binds a paint, now storing black, and it holds a layer added by hand (${hit})`);
  const dumpOf = (n: Node): string => JSON.stringify([n.name, n[hit as 'fills'], [...(n._pluginData as Map<string, string>)], ...(n.findAll as () => Node[])().map((k) => [k.name, k.id, k.boundVariables])]);
  const before = dumpOf(m);
  const pre = await previewUpdate(w.host, [{ def: TAG, plans: w.plans }]);
  const p = pre.sets[0];
  const st = p.states.find((x) => x.member === String(m.name))?.state;
  const black = p.changes.find((c) => c.field === hit && /stored #000000/.test(c.from) && c.sample.includes(String(m.name)));
  ok(st === 'handEdited' && p.counts.update === 0 && p.counts.handEdited === 1 && !!black && previewLine(p) === `${TAG}: 45 variants. 1 variant edited by hand.`,
    `damage/under a layer dry run: the member counts as edited by hand, not to update, and its paint is still listed (${st}; ${JSON.stringify(p.counts)}; ${black ? `${black.part}.${black.field}: ${black.from}` : 'no paint line'}; ${previewLine(p)})`);
  for (const choice of ['keep', 'overwrite', 'accept'] as const) {
    // #2956: each choice meets the set with its updates on. The skip turns them off by itself (`updates off/…` and the
    // survival suite cover that), which would leave the next choice's run with no member to skip.
    (w.set().setSharedPluginData as (a: string, b: string, c: string) => void)('prism3', 'updatesOff', '');
    const res = await applyUpdate(w.host, w.api as any, [{ def: TAG, plans: w.plans }], previewHashOf(await previewUpdate(w.host, [{ def: TAG, plans: w.plans }])), { choices: { handEdits: choice } });
    const why = res.outcomes[0]?.skipped.find((x) => x.member === String(m.name))?.reason ?? '';
    ok(why.startsWith('a layer was added or removed by hand, and it draws other than Prism3 expects (') && why.includes(String(m.name)) && why.includes(`${hit}: stored #000000`) && dumpOf(m) === before,
      `damage/under a layer skip (${choice}): the skip names the layer and the damage, and the member is left exactly (${why || 'not skipped'}; ${dumpOf(m) === before ? 'untouched' : 'written'})`);
  }
}

{
  // AN ICON INSTANCE'S INK (#2389 with #2379): a set member's icon-set glyph is an instance of its icon component, inked
  // by an override on the instance's vector (`descendantFills`), which an update rewrites. That override left storing
  // black under its binding, the record matching and every stamp an earlier plugin's, reads "to update" and is repaired.
  // Mutation: the draw check skipping instances whole → `instance/ink`.
  const w = await world(TAG);
  let hitMember: Node | undefined;
  let vec: Node | undefined;
  for (const m of membersOf(w.set())) {
    for (const inst of (m.findAll as (f: (n: Node) => boolean) => Node[])((n) => n.type === 'INSTANCE')) {
      const v = ((inst.findAll as ((f: (n: Node) => boolean) => Node[]) | undefined)?.((n) => n.type === 'VECTOR') ?? [])
        .find((x) => Array.isArray(x.fills) && (x.fills as { boundVariables?: { color?: unknown } }[]).some((p) => p?.boundVariables?.color));
      if (v) { hitMember = m; vec = v; break; }
    }
    if (vec) break;
  }
  ok(!!vec, `premise: a member holds an icon instance inked by a bound override (${String(hitMember?.name)})`);
  vec!.fills = (vec!.fills as object[]).map((p) => ({ ...p, color: { r: 0, g: 0, b: 0 }, opacity: 1 }));
  for (const m of membersOf(w.set())) {
    const st = (m.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY);
    (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, STAMP_KEY, st.split('|').slice(0, 2).join('|'));
  }
  const pre = await previewUpdate(w.host, [{ def: TAG, plans: w.plans }]);
  const stateOf = pre.sets[0].states.find((x) => x.member === String(hitMember!.name))?.state;
  const res = await applyUpdate(w.host, w.api as any, [{ def: TAG, plans: w.plans }], previewHashOf(pre));
  const vars = await varsById(w.api as any);
  const left = membersOf(w.set()).flatMap((m) => drawnFaults(m, vars));
  ok(stateOf === 'update' && left.length === 0 && applyVerdict(res).ok,
    `instance/ink: an icon instance's ink override storing black reads "to update" and is repaired (${stateOf}; ${pre.sets[0].changes.map((c) => `${c.part} ${c.field}: ${c.from}`).slice(0, 2).join(' | ')}; ${left.length} faults after; ${applyVerdict(res).headline})`);
}

/* ── verify reads what the host draws ──────────────────────────────────────────────────────────────────── */
section('verify reads what the host draws — damage the HOST makes behind the executor is named by verify (#2379 review)');
{
  // The host, not the executor, misbehaves here: it ignores the base a paint is bound on (as it kept the black base
  // on the Ref Legacy master), and it does not scale an imported glyph to its frame. The executor is unchanged, so only the
  // update's own verify can catch it. Mutation: verify's draw check dropped → `verify/drawn paints`, `verify/drawn glyphs`.
  const w = await world(TAG, plansOf(TAG), { looseHost: 'patches createNodeFromSvg so the host does not scale an imported glyph' });
  for (const m of membersOf(w.set())) {
    const st = (m.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY);
    (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, STAMP_KEY, st.replace(/\|[^|]*$/, '|0'));
  }
  const bind = w.api.variables.setBoundVariableForPaint;
  w.api.variables.setBoundVariableForPaint = (p: object, f: string, v: unknown) => bind({ ...p, color: { r: 0, g: 0, b: 0 }, opacity: undefined }, f, v);
  const svg = w.api.createNodeFromSvg;
  w.api.createNodeFromSvg = (src: string) => {
    const n = svg(src) as Node;
    const resize = n.resize as (a: number, b: number) => void;
    n.resize = (a: number, b: number) => {
      const kids = ((n.children as Node[]) ?? []).map((c) => [c, c.x, c.y, c.width, c.height] as const);
      resize(a, b);
      for (const [c, x, y, cw, ch] of kids) { c.x = x; c.y = y; (c.resize as (a: number, b: number) => void)(cw as number, ch as number); }
    };
    return n;
  };
  const pre = await previewUpdate(w.host, [{ def: TAG, plans: w.plans }]);
  const res = await applyUpdate(w.host, w.api as any, [{ def: TAG, plans: w.plans }], previewHashOf(pre));
  const content = res.outcomes[0]?.content ?? [];
  ok(!applyVerdict(res).ok && content.some((l) => /\.fills: stored #000000 at 100% \(Prism3 expects .*, which resolves to #[0-9a-f]{6} at \d+%\)$/.test(l)),
    `verify/drawn paints: a paint the host left black under its binding fails verify, named (${applyVerdict(res).headline}; ${content.find((l) => /stored #000000/.test(l)) ?? content[0]})`);
}

{
  // GLYPHS, SINCE #2389, LIVE IN THE ICON AND SPINNER COMPONENTS: a set member's icon-set glyph is an instance of an icon
  // component, so its geometry is the component's. Re-applied in place by a revision bump, the host refusing to scale an
  // imported glyph to its frame (behind the executor), the update's own verify must name it. The spinner's sizes are the
  // glyphs drawn at a size other than their import's. Mutation: verify's draw check dropped → `verify/drawn glyphs`.
  const plans = plansOf('spinner');
  const w = await singleWorld(plans, [], { looseHost: 'patches createNodeFromSvg so the host does not scale an imported glyph' });
  for (const c of w.comps()) {
    const st = (c.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY);
    (c.setSharedPluginData as (a: string, b: string, cc: string) => void)(NS, STAMP_KEY, st.replace(/\|[^|]*$/, '|0'));
  }
  const svg = w.api.createNodeFromSvg;
  w.api.createNodeFromSvg = (src: string) => {
    const n = svg(src) as Node;
    const resize = n.resize as (a: number, b: number) => void;
    n.resize = (a: number, b: number) => {
      const kids = ((n.children as Node[]) ?? []).map((c) => [c, c.x, c.y, c.width, c.height] as const);
      resize(a, b);
      for (const [c, x, y, cw, ch] of kids) { c.x = x; c.y = y; (c.resize as (a: number, b: number) => void)(cw as number, ch as number); }
    };
    return n;
  };
  const t = { def: 'spinner', plans, single: true };
  const pre = await previewUpdate(w.host, [t]);
  const res = await applyUpdate(w.host, w.api as any, [t], previewHashOf(pre));
  const content = res.outcomes[0]?.content ?? [];
  ok(!applyVerdict(res).ok && content.some((l) => /\.glyph: a vector [\d.]+×[\d.]+ at [\d.]+,[\d.]+ \(Prism3 expects inside its [\d.]+×[\d.]+ frame\)$/.test(l)),
    `verify/drawn glyphs: a spinner glyph the host did not scale to its frame fails verify, named (${applyVerdict(res).headline}; ${content.find((l) => /\.glyph:/.test(l)) ?? 'no glyph line'})`);
}
{
  // The same, read by THE TEST off the shim's nodes, with the executor as it is: after an update in place, every glyph
  // the icons and the spinner hold fits its frame. Mutation: the fresh glyph import not scaled to its frame →
  // `drawn/glyphs`.
  let count = 0;
  const over: string[] = [];
  for (const id of ['icon', 'spinner']) {
    const plans = plansOf(id);
    const w = await singleWorld(plans);
    for (const c of w.comps()) {
      const st = (c.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY);
      (c.setSharedPluginData as (a: string, b: string, cc: string) => void)(NS, STAMP_KEY, st.replace(/\|[^|]*$/, '|0'));
    }
    const t = { def: id, plans, single: true };
    await applyUpdate(w.host, w.api as any, [t], previewHashOf(await previewUpdate(w.host, [t])));
    const walk = (n: Node, at: string): void => {
      const kids = (n.children as Node[] | undefined) ?? [];
      if ((n.type === 'FRAME' || n.type === 'COMPONENT') && kids.length && kids.every((k) => k.type === 'VECTOR')) {
        count++;
        for (const v of kids) if ((v.x as number) + (v.width as number) > (n.width as number) + 0.5 || (v.y as number) + (v.height as number) > (n.height as number) + 0.5)
          over.push(`${at} ${(v.width as number).toFixed(1)}×${(v.height as number).toFixed(1)} in ${n.width}×${n.height}`);
      }
      for (const k of kids) walk(k, `${at}/${String(k.name)}`);
    };
    for (const c of w.comps()) walk(c, String(c.name));
  }
  ok(count >= 42 && over.length === 0, `drawn/glyphs: every glyph the icons and the spinner hold fits its frame after an update in place (${count} glyphs; ${over.length} overflow${over.length ? `, e.g. ${over.slice(0, 2).join(' | ')}` : ''})`);
}

/* ── a mixed set ──────────────────────────────────────────────────────────────────────────────────────── */
section('mixed — in a set the build updates, a member from an earlier plugin still takes only its stamp (#2379 review)');
{
  // Half the members out of date (the executor revision bumped), half from an earlier plugin. The build updates the
  // first half; the second takes its stamp and nothing else, read by the test's write log on those members alone.
  // Its place in the set's grid is the set's layout: it moves only if the grid does, and here the grid does not.
  // Mutations: the restamp after the build's pass dropped → `mixed/stamped`; the grid writing positions that did not
  // move → `mixed/only stamps`.
  const w = await world(TAG);
  const members = membersOf(w.set());
  const earlier = members.filter((_, i) => i % 2 === 1);
  for (const [i, m] of members.entries()) {
    const st = (m.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY);
    (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, STAMP_KEY, i % 2 ? st.split('|').slice(0, 2).join('|') : st.replace(/\|[^|]*$/, '|0'));
  }
  const pre = await previewUpdate(w.host, [{ def: TAG, plans: w.plans }]);
  ok(pre.sets[0]?.counts.update === 23 && pre.sets[0]?.counts.revisionUnknown === 22, `premise: 23 members to update, 22 from an earlier plugin (${JSON.stringify(pre.sets[0]?.counts)})`);
  const logs = earlier.map((m) => watchWrites(m));
  const res = await applyUpdate(w.host, w.api as any, [{ def: TAG, plans: w.plans }], previewHashOf(pre));
  const other = logs.flat().filter((x) => !new RegExp(`setSharedPluginData\\(${NS}, (${STAMP_KEY}|${BASELINE_KEY})\\)$`).test(x));
  const again = (await previewUpdate(w.host, [{ def: TAG, plans: w.plans }])).sets[0];
  ok(res.outcomes[0]?.updated.length === 23 && res.outcomes[0]?.restamped?.length === 22 && again.counts.current === 45,
    `mixed/stamped: the 23 are updated and the 22 stamped, and all 45 then read current (${res.outcomes[0]?.updated.length} updated, ${res.outcomes[0]?.restamped?.length} stamped; ${JSON.stringify(again.counts)})`);
  ok(other.length === 0, `mixed/only stamps: the 22 from an earlier plugin take nothing but their stamps and records (${other.length} other writes${other.length ? `, e.g. ${other.slice(0, 3).join(' | ')}` : ''})`);
}

{
  // THE ICONS FROM AN EARLIER PLUGIN (#2296 with #2379): single components whose stamps predate the executor revision
  // read "no changes", and take their stamps and nothing else, found by their own names (`icon/check` for
  // `name=check`). Mutation: the restamp looked up by coordinate rather than node name → `single/stamped`.
  const plans = plansOf('icon');
  const w = await singleWorld(plans);
  for (const c of w.comps()) {
    const st = (c.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY);
    (c.setSharedPluginData as (a: string, b: string, cc: string) => void)(NS, STAMP_KEY, st.split('|').slice(0, 2).join('|'));
  }
  const t = { def: 'icon', plans, single: true };
  const pre = await previewUpdate(w.host, [t]);
  ok(pre.sets[0]?.counts.revisionUnknown === 63 && previewVerdict(pre).headline === '✓ No changes found',
    `premise: all 63 icons read "built by an earlier plugin", and nothing changes (${JSON.stringify(pre.sets[0]?.counts)}; ${previewVerdict(pre).headline})`);
  const logs = w.comps().map((c) => watchWrites(c));
  const res = await applyUpdate(w.host, w.api as any, [t], previewHashOf(pre));
  const other = logs.flat().filter((x) => !new RegExp(`setSharedPluginData\\(${NS}, (${STAMP_KEY}|${BASELINE_KEY})\\)$`).test(x));
  const again = (await previewUpdate(w.host, [t])).sets[0];
  ok(res.outcomes[0]?.restamped?.length === 63 && other.length === 0 && again.counts.current === 63,
    `single/stamped: each icon takes its stamp and nothing else, and all 63 read current (${res.outcomes[0]?.restamped?.length} stamped; ${other.length} other writes; ${JSON.stringify(again.counts)}; ${applyVerdict(res).headline})`);
}

{
  // A DAMAGED ICON UNDER A CURRENT RECORD (#2363 review): an icon's glyph vector stores black under its intact binding,
  // which its record cannot see (a bound paint is hashed by its variable), and every stamp is an earlier plugin's. The
  // draw check reads single components as it reads set members, so that icon is "to update" and is repaired; the other
  // 43 take only their stamps. Mutation: `readSingleView` read without the file's variables → `single/damage`.
  const plans = plansOf('icon');
  const w = await singleWorld(plans);
  const hit = w.comps()[0];
  const vec = (hit.findAll as (f: (n: Node) => boolean) => Node[])((n) => n.type === 'VECTOR' && Array.isArray(n.fills) && (n.fills as { boundVariables?: { color?: unknown } }[]).some((p) => p?.boundVariables?.color))[0];
  vec.fills = (vec.fills as object[]).map((p) => ({ ...p, color: { r: 0, g: 0, b: 0 }, opacity: 1 }));
  for (const c of w.comps()) {
    const st = (c.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY);
    (c.setSharedPluginData as (a: string, b: string, cc: string) => void)(NS, STAMP_KEY, st.split('|').slice(0, 2).join('|'));
  }
  const t = { def: 'icon', plans, single: true };
  const pre = await previewUpdate(w.host, [t]);
  const st = pre.sets[0];
  const stateOf = st?.states.find((x) => x.member === `name=${String(hit.name).replace(/^icon\//, '')}`)?.state;
  ok(stateOf === 'update' && st?.counts.revisionUnknown === 62 && st.changes.some((c) => c.field === 'fills' && /stored #000000/.test(c.from)),
    `single/damage: the icon drawn black under its binding reads "to update", named, though its record matches and its stamp is an earlier plugin's (${stateOf}; ${st?.counts.revisionUnknown} from an earlier plugin; ${st?.changes.map((c) => `${c.field}: ${c.from}`).join(' | ')})`);
  const res = await applyUpdate(w.host, w.api as any, [t], previewHashOf(pre));
  const vars = await varsById(w.api as any);
  const left = w.comps().flatMap((c) => drawnFaults(c, vars));
  const again = (await previewUpdate(w.host, [t])).sets[0];
  ok(applyVerdict(res).ok && res.outcomes[0]?.updated.length === 1 && res.outcomes[0]?.restamped?.length === 62 && left.length === 0 && again.counts.current === 63,
    `single/damage repaired: the update re-applies that icon, which then draws its variable's color; the other 62 take their stamps; all 63 read current (${applyVerdict(res).headline}; ${res.outcomes[0]?.updated.length} updated, ${res.outcomes[0]?.restamped?.length} stamped; ${left.length} faults; ${again.counts.current} current)`);
}

{
  // GLYPH DAMAGE ON AN ICON COMPONENT UNDER A CURRENT RECORD (#2389 with #2379): an icon's vectors left past its frame (2.5×: its glyph sits 12px in 24, so the Ref Legacy master's 1.5× still fits),
  // which its record cannot see (unbound geometry is not hashed), every stamp an earlier plugin's. The icon component's
  // root IS the glyph since #2389, and every instance of it draws what it holds. It must read "to update" and be
  // re-laid. Mutation: the draw check reading only FRAME glyphs → `single/glyph damage`.
  const plans = plansOf('icon');
  const w = await singleWorld(plans);
  const hit = w.comps()[1];
  for (const v of (hit.children as Node[])) { (v.resize as (a: number, b: number) => void)((v.width as number) * 2.5, (v.height as number) * 2.5); } // past its 24px frame
  for (const c of w.comps()) {
    const st = (c.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY);
    (c.setSharedPluginData as (a: string, b: string, cc: string) => void)(NS, STAMP_KEY, st.split('|').slice(0, 2).join('|'));
  }
  const t = { def: 'icon', plans, single: true };
  const pre = await previewUpdate(w.host, [t]);
  const st = pre.sets[0];
  const stateOf = st?.states.find((x) => x.member === `name=${String(hit.name).replace(/^icon\//, '')}`)?.state;
  const res = await applyUpdate(w.host, w.api as any, [t], previewHashOf(pre));
  const vars = await varsById(w.api as any);
  const left = w.comps().flatMap((c) => drawnFaults(c, vars));
  ok(stateOf === 'update' && st?.changes.some((c) => c.field === 'glyph') && left.length === 0 && res.outcomes[0]?.updated.length === 1,
    `single/glyph damage: an icon whose vectors overflow its frame reads "to update", named, and is re-laid (${stateOf}; ${st?.changes.map((c) => `${c.field}: ${c.from}`).join(' | ')}; ${left.length} faults after; ${applyVerdict(res).headline})`);
}

/* ── what the host draws ────────────────────────────────────────────────────────────────────────────────── */
section('what the host draws — after an update in place, every bound paint shows its own color and every glyph fits its frame (#2379)');
{
  // Read by THE TEST off the shim's nodes (docs/34: the update's own verify cannot witness itself). Four defs, built
  // and then re-applied in place by a revision bump, so every paint is rewritten and every glyph re-laid. The shim keeps a
  // paint's stored color as given (as the in-place host did) and scales SCALE children with their frame.
  // Mutations: the paint base left black → `drawn/paints`; the glyph import not scaled to its frame → `drawn/glyphs`.
  const bad: string[] = [];
  const glyphs: string[] = [];
  const hex = (c: { r: number; g: number; b: number }): string => `#${[c.r, c.g, c.b].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('')}`;
  let paints = 0, glyphCount = 0, washes = 0;
  for (const id of ['tag', 'field-message', 'checkbox-control', 'badge']) {
    const w = await world(id, plansOf(id), { extraVars: ['space/999'] });
    const vars = new Map((await w.api.variables.getLocalVariablesAsync()).map((v: { id: string }) => [v.id, v] as const));
    // Re-applied by an executor revision bump, as `corpus/in place` does: every member reads "to update".
    for (const m of membersOf(w.set())) {
      const st = (m.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY);
      (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, STAMP_KEY, st.replace(/\|[^|]*$/, '|0'));
    }
    const next = w.plans;
    const pre = await previewUpdate(w.host, [{ def: id, plans: next }]);
    await applyUpdate(w.host, w.api as any, [{ def: id, plans: next }], previewHashOf(pre));
    const glyphNames = new Set<string>();
    const planWalk = (n: AnatomyPlan['root']): void => { if (n.type === 'GLYPH') glyphNames.add(n.name); for (const c of n.children ?? []) planWalk(c); };
    for (const p of next) planWalk(p.root);
    const walk = (n: Node, at: string): void => {
      for (const field of ['fills', 'strokes'] as const) for (const p of (n[field] as { color?: { r: number; g: number; b: number }; opacity?: number; boundVariables?: { color?: { id: string } } }[] | undefined) ?? []) {
        const v = p?.boundVariables?.color ? vars.get(p.boundVariables.color.id) as { resolveForConsumer(n: unknown): { value: { r: number; g: number; b: number; a?: number } } } | undefined : undefined;
        if (!v || !p.color) continue;
        paints++;
        const want = v.resolveForConsumer(n).value;
        if (want.a !== undefined && want.a < 1) washes++;
        if (hex(p.color) !== hex(want) || Math.abs((p.opacity ?? 1) - (want.a ?? 1)) > 0.01) bad.push(`${id} ${at}.${field} ${hex(p.color)}@${p.opacity ?? 1} (resolves ${hex(want)}@${want.a ?? 1})`);
      }
      if (glyphNames.has(String(n.name)) && n.type === 'FRAME') {
        glyphCount++;
        const W = n.width as number, H = n.height as number;
        for (const v of ((n.children as Node[]) ?? []).filter((k) => k.type === 'VECTOR'))
          if ((v.x as number) + (v.width as number) > W + 0.5 || (v.y as number) + (v.height as number) > H + 0.5) glyphs.push(`${id} ${at} ${(v.width as number).toFixed(1)}×${(v.height as number).toFixed(1)} in ${W}×${H}`);
      }
      for (const c of (n.children as Node[] | undefined) ?? []) walk(c, `${at}/${String(c.name)}`);
    };
    walk(w.set(), id);
  }
  ok(paints > 100 && washes > 0 && bad.length === 0, `drawn/paints: every bound paint, after an update in place, stores the color and alpha its variable resolves to (${paints} paints, ${washes} washes; ${bad.length} wrong${bad.length ? `, e.g. ${bad.slice(0, 2).join(' | ')}` : ''})`);
}

{
  // #2364, the Ref Legacy master's first live apply: EVERY member of the set was out of date when the record was captured,
  // so none was recorded, and the plan then moved (a lever). Each member reads `noBaseline`, none `update`. The dry
  // run said "Would change"; the apply called the set already up to date and wrote nothing, and the next dry run
  // read the same differences. Mutation: `noBaseline` left out of the apply's "nothing to do" count →
  // `unrecorded/all`, `unrecorded/all written`, `unrecorded/all converges`, `unrecorded/honest`.
  const w = await world(TAG, plansOf(TAG), { extraVars: ['space/999'] });
  for (const m of membersOf(w.set())) (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, BASELINE_KEY, '');
  const next = moveGap(w.plans);
  const pre = await previewUpdate(w.host, [{ def: TAG, plans: next }]);
  const c0 = pre.sets[0]?.counts;
  ok(c0?.noBaseline === 45 && c0.update === 0 && previewVerdict(pre).headline === 'Would change 1 of 1',
    `premise: every member reads no as-built record, none "to update", and the dry run says the set would change (${JSON.stringify(c0)}; ${previewVerdict(pre).headline})`);
  const res = await applyUpdate(w.host, w.api as any, [{ def: TAG, plans: next }], previewHashOf(pre));
  const o = res.outcomes[0];
  const v = applyVerdict(res);
  ok(o?.updated.length === 45 && o.unrecorded.length === 45,
    `unrecorded/all: every member the dry run listed is updated, each named as without a record (${o?.updated.length} updated, ${o?.unrecorded.length} unrecorded; ${v.headline})`);
  const gap = await varIdOf(w, 'space/999');
  const written = membersOf(w.set()).filter((m) => (childNamed(m, 'content').boundVariables as Record<string, { id: string }>).itemSpacing?.id === gap).length;
  ok(written === 45, `unrecorded/all written: every member's content gap is the plan's (${written} of 45)`);
  const again = await previewUpdate(w.host, [{ def: TAG, plans: next }]);
  ok(again.sets[0]?.counts.current === 45 && previewVerdict(again).headline === '✓ All sets up to date',
    `unrecorded/all converges: the next dry run reads every member current (${JSON.stringify(again.sets[0]?.counts)}; ${previewVerdict(again).headline})`);
  // The verdict says ✓ only when the next dry run finds nothing left of what this one previewed.
  const left = (again.sets[0]?.changes ?? []).filter((x) => x.field !== 'stamp').length;
  ok(!v.ok || left === 0, `unrecorded/honest: no ✓ verdict while a previewed difference is left in the file (${v.headline}; ${left} left)`);
}
{
  // The same set under `choices.noBaseline: 'skip'` (#2364 review): every member is left, by the choice, so nothing
  // the dry run listed is done. The verdict is NOT UPDATED, never "already up to date" (the owner's choice, 2026-10-08).
  // Mutation: the all-skipped set not counted as not updated → `unrecorded/skip` (the headline falls back to ✓).
  const w = await world(TAG, plansOf(TAG), { extraVars: ['space/999'] });
  for (const m of membersOf(w.set())) (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, BASELINE_KEY, '');
  const next = moveGap(w.plans);
  const pre = await previewUpdate(w.host, [{ def: TAG, plans: next }]);
  const before = (pre.sets[0]?.changes ?? []).filter((x) => x.field !== 'stamp').length;
  const res = await applyUpdate(w.host, w.api as any, [{ def: TAG, plans: next }], previewHashOf(pre), { choices: { noBaseline: 'skip' } });
  const o = res.outcomes[0];
  const v = applyVerdict(res);
  ok(!v.ok && v.headline === '✗ 1 set not updated' && o?.skipped.length === 45 && o.skipped.every((x) => x.reason === 'no as-built record') && v.lines[0] === 'tag: 45 left as they are.',
    `unrecorded/skip: with noBaseline: 'skip' every member is left, named, and the verdict says the set was not updated (${v.headline}; ${o?.skipped.length} left; ${v.lines[0]})`);
  const again = await previewUpdate(w.host, [{ def: TAG, plans: next }]);
  const after = (again.sets[0]?.changes ?? []).filter((x) => x.field !== 'stamp').length;
  ok(before > 0 && after === before && previewVerdict(again).headline === 'Would change 1 of 1',
    `unrecorded/skip left: the next dry run lists the same differences (${before} before, ${after} after; ${previewVerdict(again).headline})`);
}

{
  // #2364 on the Ref Legacy master's own fields: Button, every record cleared, then the two levers that moved there. The plan
  // changes each member's minimum width and its label's text style; the update must write both, every member.
  const def = componentDefs.find((d) => d.id === 'button')!;
  const was = figmaAnatomySet(materializeForBrand(def, null), { swapTarget: SWAP_TARGET });
  const next = figmaAnatomySet(materializeForBrand(def, { buttonLabelWeight: 'default', buttonMinWidthMultiplier: 1 } as never), { swapTarget: SWAP_TARGET });
  const w = await world('button', was, {
    extraVars: next.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]),
    extraStyles: next.flatMap((p) => planTextStyles(p.root)),
    extraComps: next.flatMap((p) => planComps(p.root)),
  });
  for (const m of membersOf(w.set())) (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, BASELINE_KEY, '');
  const pre = await previewUpdate(w.host, [{ def: 'button', plans: next }]);
  const fields = new Set((pre.sets[0]?.changes ?? []).map((c) => c.field));
  ok(pre.sets[0]?.counts.update === 0 && fields.has('minWidth') && fields.has('textStyle') && previewVerdict(pre).headline === 'Would change 1 of 1',
    `premise: no member reads "to update", and the dry run names minWidth and textStyle (${[...fields].join(', ')}; ${previewVerdict(pre).headline})`);
  const res = await applyUpdate(w.host, w.api as any, [{ def: 'button', plans: next }], previewHashOf(pre));
  const members = membersOf(w.set()).length;
  ok(res.outcomes[0]?.updated.length === members && applyVerdict(res).ok,
    `unrecorded/levers: every button member is updated (${res.outcomes[0]?.updated.length} of ${members}; ${applyVerdict(res).headline})`);
  const again = await previewUpdate(w.host, [{ def: 'button', plans: next }]);
  ok(again.sets[0]?.counts.current === members && previewVerdict(again).headline === '✓ All sets up to date',
    `unrecorded/levers converge: the next dry run reads every member current, minWidth and textStyle included (${JSON.stringify(again.sets[0]?.changes.map((c) => c.field))}; ${previewVerdict(again).headline})`);
}

{
  // #3527: a SOLID-TINT brand's outline hover and pressed members read as hand-edited after a theme moved the tinted
  // wash. The plan binds `interactive.<c>.subtle-fill.<state>` there; the host keeps the variable's alpha as the bound
  // paint's opacity, and writes it again when Apply Theme rewrites the variable. The as-built record hashed that
  // opacity, so Keep held 48 members per set on the old minimum width. Built here under `solid-tint`, the wash rewritten
  // as Apply Theme would, then updated with Keep to a new min-width ratio: nothing is hand-edited, and both sets verify.
  // The house example brand, with the lever set here. Mutations: `baselineDiff` comparing the whole node hash again (the
  // `tint` branch dropped) → `tint/not hand-edited`, `tint/updated`; `finishUpdated` recording a kept node's `tint` hash
  // from the host → `tint/kept still reported`.
  const brand = parseDesignMd(readFileSync(new URL('../../packages/engine/examples/prism3.design.md', import.meta.url), 'utf8')).input as BrandInput;
  const tint = { ...brand, outlineInteraction: 'solid-tint' } as BrandInput;
  const ids = ['button', 'button-destructive'];
  const plansFor = (input: BrandInput): AnatomyPlan[][] => ids.map((id) => figmaAnatomySet(materializeForBrand(componentDefs.find((d) => d.id === id)!, input), { swapTarget: SWAP_TARGET }));
  const was = plansFor(tint);
  const next = plansFor({ ...tint, buttonMinWidthMultiplier: 2.5 } as BrandInput);
  const every = [...was, ...next].flat();
  const page: Page = { children: [] };
  const api = makeShim({
    vars: [...new Set([...every.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])],
    styles: [...new Set(every.flatMap((p) => planTextStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...every.flatMap((p) => planComps(p.root))])],
    page, liveRoot: true, identities: true, scaleConstrained: true,
  }) as any;
  for (const plans of was) {
    const built = await applyComponentPlan(plans, api);
    if (built.misses.length) throw new Error(`premise: solid-tint button built with ${built.misses.length} miss(es): ${built.misses[0]}`);
  }
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const sets = (): Node[] => page.children.filter((n) => n.type === 'COMPONENT_SET') as Node[];
  const washed = (m: Node): boolean => ((m.fills as { boundVariables?: { color?: { id?: string } } }[] | undefined) ?? []).some((f) => /subtle-fill/.test(f.boundVariables?.color?.id ?? ''));
  const washMembers = sets().flatMap((s) => membersOf(s).filter(washed));
  // Apply Theme rewrites each wash with the step the brand now has: the host stores its alpha as the bound paint's opacity.
  for (const v of await api.variables.getLocalVariablesAsync()) if (/subtle-fill/.test(v.name)) v.setValueForMode('m', { r: 0.2, g: 0.3, b: 0.9, a: 0.2 });
  const moved = washMembers.filter((m) => (m.fills as { opacity?: number }[])[0]?.opacity === 0.2).length;
  ok(washMembers.length >= 96 && moved === washMembers.length,
    `premise: every outline hover and pressed member binds a subtle-fill wash, and the rewrite moved its paint opacity (${moved} of ${washMembers.length})`);
  const targets = ids.map((def, i) => ({ def, plans: next[i] }));
  const pre = await previewUpdate(host, targets);
  const edited = pre.sets.map((p) => `${p.set} ${p.counts.handEdited}`);
  ok(pre.sets.length === 2 && pre.sets.every((p) => p.counts.handEdited === 0 && p.handEdits.length === 0),
    `tint/not hand-edited: no button or button-destructive member reads as edited by hand after the wash moved (${edited.join(', ')})`);
  const res = await applyUpdate(host, api, targets, previewHashOf(pre), { choices: { handEdits: 'keep' } });
  const v = applyVerdict(res);
  const kept = res.outcomes.reduce((a, o) => a + o.kept.length + o.skipped.length, 0);
  ok(v.ok && res.outcomes.length === 2 && kept === 0 && res.outcomes.every((o) => o.updated.length === pre.sets.find((p) => p.set === o.set)!.counts.update),
    `tint/updated: with Keep, every member the new min width reaches is updated, none kept or skipped, and both sets verify (${v.headline}; ${kept} kept or skipped)`);
  const again = await previewUpdate(host, targets);
  ok(again.sets.every((p) => p.counts.current === p.counts.members) && previewVerdict(again).headline === '✓ All sets up to date',
    `tint/converges: the next dry run reads every member current (${previewVerdict(again).headline})`);
  // The opacity is left out, never the binding: a wash swapped for another variable by hand is still a hand edit.
  const m = membersOf(sets()[0]).find(washed)!;
  const other = (await api.variables.getLocalVariablesAsync()).find((x: { name: string }) => x.name.endsWith('/color/interactive/primary/fill/rest'));
  // Stored on the variable's own color, as the host draws a rebound paint, so it reads as an edit and not as damage.
  const { r, g, b } = other.resolveForConsumer(m).value as { r: number; g: number; b: number };
  m.fills = [api.variables.setBoundVariableForPaint({ type: 'SOLID', color: { r, g, b } }, 'color', other)];
  const swapped = await previewUpdate(host, targets);
  ok(!!other && swapped.sets[0].counts.handEdited === 1 && swapped.sets[0].handEdits.some((h) => h.member === m.name && h.path === '.'),
    `tint/binding still seen: a wash member rebound to another variable by hand reads as hand-edited (${swapped.sets[0].counts.handEdited})`);
  // And kept, it stays reported: an update that rewrites the member around it keeps the node's recorded hash, this one
  // included, or the edit would be recorded as built and go quiet.
  const back = ids.map((def, i) => ({ def, plans: was[i] }));
  const pre2 = await previewUpdate(host, back);
  await applyUpdate(host, api, back, previewHashOf(pre2), { choices: { handEdits: 'keep' } });
  const post = (await previewUpdate(host, back)).sets[0];
  ok(post.handEdits.length === 1 && post.handEdits[0].member === m.name && post.handEdits[0].path === '.',
    `tint/kept still reported: after an update that kept it, the next dry run still reports the rebound wash (${JSON.stringify(post.handEdits)})`);
}

{
  // #2369: a member ROOT the plan gives no fill keeps the fill it was built with. Button under "Text button hover:
  // Fill" washes its text hover and pressed members on the member root; under the default "Text & icon only" the
  // plan gives those roots no fill. The update must clear it, and its verify must see it when it does not.
  // Mutations: the in-place root skipped by the executor's neutral claims → `root/cleared` (the verify then fails
  // the verdict, so `root/verified` holds); with the verify's unpainted check dropped too → `root/verified` as well.
  const def = componentDefs.find((d) => d.id === 'button')!;
  const was = figmaAnatomySet(materializeForBrand(def, { buttonTextHover: 'fill' } as never), { swapTarget: SWAP_TARGET });
  const next = figmaAnatomySet(materializeForBrand(def, null), { swapTarget: SWAP_TARGET });
  const w = await world('button', was, {
    extraVars: next.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]),
    extraStyles: next.flatMap((p) => planTextStyles(p.root)),
  });
  const bare = new Set(next.filter((p) => !p.root.paints?.fills && !p.root.gradientFill).map((p) => planComponentName(p)));
  const painted = (m: Node): boolean => ((m.fills as { visible?: boolean }[] | undefined) ?? []).some((f) => f.visible !== false);
  const washed = membersOf(w.set()).filter((m) => bare.has(String(m.name)) && painted(m)).length;
  ok(washed === 48, `premise: under Fill, 48 members the default plan leaves unfilled carry a wash on the member root (${washed})`);
  const pre = await previewUpdate(w.host, [{ def: 'button', plans: next }]);
  const res = await applyUpdate(w.host, w.api as any, [{ def: 'button', plans: next }], previewHashOf(pre));
  const left = membersOf(w.set()).filter((m) => bare.has(String(m.name)) && painted(m)).map((m) => String(m.name));
  ok(left.length === 0, `root/cleared: every member root the plan gives no fill is left with none (${left.length} still washed${left.length ? `, e.g. ${left[0]}` : ''})`);
  const v = applyVerdict(res);
  ok(v.ok === (left.length === 0), `root/verified: the verdict fails exactly when a member root keeps a fill the plan does not give it (${v.headline}; ${left.length} washed)`);
}

{
  // #2675 (owner Q135 A): a verify line about a member's ROOT names the member alone, `<member>.fills`, never
  // `<member>/..fills`. The host here keeps the wash on every root the plan gives no fill (its `fills` setter ignores
  // an empty list), so verify's unpainted check fires at the root. The expected lines are spelled out here. Mutations:
  // the unpainted line's call site, or the field line's, back to `${name}/${at}` → `root/named`.
  const def = componentDefs.find((d) => d.id === 'button')!;
  const was = figmaAnatomySet(materializeForBrand(def, { buttonTextHover: 'fill' } as never), { swapTarget: SWAP_TARGET });
  const next = figmaAnatomySet(materializeForBrand(def, null), { swapTarget: SWAP_TARGET });
  const w = await world('button', was, {
    extraVars: next.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]),
    extraStyles: next.flatMap((p) => planTextStyles(p.root)),
  });
  const bare = new Set(next.filter((p) => !p.root.paints?.fills && !p.root.gradientFill).map((p) => planComponentName(p)));
  for (const m of membersOf(w.set()).filter((x) => bare.has(String(x.name)))) {
    let held = m.fills;
    Object.defineProperty(m, 'fills', { configurable: true, enumerable: true, get: () => held, set: (v: unknown) => { if (Array.isArray(v) && v.length) held = v; } });
  }
  // And one of those members stores MIN for its root's main-axis alignment whenever it is written (it reads as built
  // until then, so the dry run sees no hand edit), so `diffAnatomy`'s field line fires at a root too.
  const held = membersOf(w.set()).find((x) => bare.has(String(x.name)) && ((x.fills as unknown[] | undefined) ?? []).length > 0)!;
  let align = held.primaryAxisAlignItems;
  Object.defineProperty(held, 'primaryAxisAlignItems', { configurable: true, enumerable: true, get: () => align, set: () => { align = 'MIN'; } });
  const pre = await previewUpdate(w.host, [{ def: 'button', plans: next }]);
  const res = await applyUpdate(w.host, w.api as any, [{ def: 'button', plans: next }], previewHashOf(pre));
  const content = res.outcomes[0]?.content ?? [];
  const member = [...bare].find((n) => content.some((c) => c.startsWith(`${n}.fills: `))) ?? '';
  const want = `${member}.fills: 1 paint(s) (Prism3 expects none)`;
  const wantField = `${String(held.name)}.primaryAxisAlignItems: MIN (Prism3 expects CENTER)`;
  ok(!!member && content.includes(want) && content.includes(wantField) && !content.some((c) => c.includes('/..')),
    `root/named: a root's verify lines name the member alone (${want}; ${wantField}; ${content.find((c) => c.includes('/..')) ?? `${content.length} content lines`})`);
}

/* ── the veil's gradient stops ───────────────────────────────────────────────────────────────────────── */
section("veil — every directional member's gradient stops store the colors their variables resolve to, fresh and in place (#2391)");
{
  // Read by THE TEST off the shim's nodes, against values authored HERE (docs/34): each veil variable's alpha is the
  // emitted veil's (dark 50/60/70%, light 40/50/60%, clear 0), and one member's two stops are spelled out in full. The
  // shim keeps a stop's stored color as written, as the host draws it. Mutations: the stops based on the placeholder →
  // `veil/fresh`, `veil/repaired`, `veil/current`; gradient stops dropped from the draw check → `veil/dry run`,
  // `veil/repaired`, `veil/verify`;
  // verify's draw check dropped → `veil/verify`.
  const ALPHA: Record<string, number> = { 'dark/subtle': 50, 'dark/medium': 60, 'dark/strong': 70, 'dark/clear': 0, 'light/subtle': 40, 'light/medium': 50, 'light/strong': 60, 'light/clear': 0 };
  const MEMBER = 'value=dark, intensity=strong, direction=from-top';
  const MEMBER_STOPS = 'color/veil/dark/strong #b64d3c at 70% | color/veil/dark/clear #4229c0 at 0%';
  const hex = (c: { r: number; g: number; b: number }): string => `#${[c.r, c.g, c.b].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('')}`;
  type Stop = { color: { r: number; g: number; b: number; a?: number }; boundVariables?: { color?: { id: string } } };
  const gradientMembers = (w: World): Node[] => membersOf(w.set()).filter((m) => (m.fills as { type?: string }[] | undefined)?.[0]?.type === 'GRADIENT_LINEAR');
  const stopsOf = (m: Node): Stop[] => ((m.fills as { gradientStops?: Stop[] }[])[0].gradientStops ?? []);
  /** Each stop as `<variable> <stored hex> at <stored alpha>`, and every stop whose alpha is not its variable's. */
  const read = async (w: World) => {
    const names = new Map((await w.api.variables.getLocalVariablesAsync()).map((v: { id: string; name: string }) => [v.id, v.name.slice(v.name.indexOf('/') + 1)] as const));
    const shown = new Map<string, string>();
    const wrong: string[] = [];
    let stops = 0;
    for (const m of gradientMembers(w)) {
      const line = stopsOf(m).map((st) => {
        stops++;
        const v = String(names.get(st.boundVariables?.color?.id ?? '') ?? 'UNBOUND');
        const a = Math.round((st.color.a ?? 1) * 100);
        const at = `${v} ${hex(st.color)} at ${a}%`;
        if (a !== ALPHA[v.replace(/^color\/veil\//, '')] || hex(st.color) === '#000000') wrong.push(`${String(m.name)}: ${at}`);
        return at;
      }).join(' | ');
      shown.set(String(m.name), line);
    }
    return { members: gradientMembers(w).length, stops, shown, wrong };
  };
  const earlier = (w: World): void => {
    for (const m of membersOf(w.set())) {
      const st = (m.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY);
      (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, STAMP_KEY, st.split('|').slice(0, 2).join('|'));
    }
  };

  // FRESH: built, then read.
  {
    const w = await world('veil');
    const r = await read(w);
    ok(r.members === 24 && r.stops === 48 && r.wrong.length === 0 && r.shown.get(MEMBER) === MEMBER_STOPS,
      `veil/fresh: a veil built fresh stores each of its 48 stops at its variable's color and alpha (${r.members} gradient members, ${r.stops} stops; ${r.wrong.length} wrong${r.wrong.length ? `, e.g. ${r.wrong[0]}` : ''}; ${MEMBER}: ${r.shown.get(MEMBER)})`);
  }

  // DAMAGED: every stop left storing black under its binding (the Ref Legacy master after an in-place update), records
  // matching and every stamp an earlier plugin's, so only the draw check can tell.
  {
    const w = await world('veil');
    for (const m of gradientMembers(w)) {
      const [g] = m.fills as { gradientStops: Stop[] }[];
      m.fills = [{ ...g, gradientStops: g.gradientStops.map((st) => ({ ...st, color: { r: 0, g: 0, b: 0, a: 1 } })) }];
      (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, BASELINE_KEY, JSON.stringify({ ...baselineOf(await snapshotMember(m)), id: String(m.id) }));
    }
    earlier(w);
    const pre = await previewUpdate(w.host, [{ def: 'veil', plans: w.plans }]);
    const st = pre.sets[0];
    const toUpdate = st.states.filter((x) => x.state === 'update').length;
    const black = st.changes.filter((c) => c.field === 'fills' && c.from === 'stored #000000 at 100%');
    ok(toUpdate === 24 && black.reduce((n, c) => n + c.members, 0) === 48 && st.counts.revisionUnknown === 6 && previewVerdict(pre).headline === 'Would change 1 of 1',
      `veil/dry run: the 24 members whose stops store black read "to update", each stop named "stored #000000 at 100%" (${toUpdate} to update; ${black.reduce((n, c) => n + c.members, 0)} stops named, e.g. ${black[0] ? `${black[0].from} (Prism3 expects ${black[0].to})` : 'none'}; ${st.counts.revisionUnknown} from an earlier plugin; ${previewVerdict(pre).headline})`);
    const res = await applyUpdate(w.host, w.api as any, [{ def: 'veil', plans: w.plans }], previewHashOf(pre));
    const r = await read(w);
    ok(applyVerdict(res).ok && res.outcomes[0]?.updated.length === 24 && r.wrong.length === 0 && r.shown.get(MEMBER) === MEMBER_STOPS,
      `veil/repaired: the apply re-applies the 24, verified, and every stop then stores its variable's color and alpha (${applyVerdict(res).headline}; ${res.outcomes[0]?.updated.length} updated; ${r.wrong.length} wrong${r.wrong.length ? `, e.g. ${r.wrong[0]}` : ''}; ${MEMBER}: ${r.shown.get(MEMBER)})`);
    const again = await previewUpdate(w.host, [{ def: 'veil', plans: w.plans }]);
    ok(again.sets[0]?.counts.current === 30 && previewVerdict(again).headline === '✓ All sets up to date',
      `veil/current: the next dry run reads all 30 members current (${JSON.stringify(again.sets[0]?.counts)}; ${previewVerdict(again).headline})`);
  }

  // THE HOST BEHIND THE EXECUTOR: re-applied by a revision bump, the host keeps black on every stop it is given (as it
  // kept the placeholder on the Ref Legacy master). The executor is unchanged, so only the update's own verify can name it.
  {
    const w = await world('veil');
    for (const m of membersOf(w.set())) {
      const st = (m.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY);
      (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, STAMP_KEY, st.replace(/\|[^|]*$/, '|0'));
    }
    for (const m of gradientMembers(w)) {
      let held = m.fills;
      Object.defineProperty(m, 'fills', {
        configurable: true, enumerable: true, get: () => held,
        set: (v: unknown) => {
          held = Array.isArray(v) ? v.map((p: { type?: string; gradientStops?: Stop[] }) => (p?.type === 'GRADIENT_LINEAR' ? { ...p, gradientStops: (p.gradientStops ?? []).map((st) => ({ ...st, color: { r: 0, g: 0, b: 0, a: 1 } })) } : p)) : v;
        },
      });
    }
    const pre = await previewUpdate(w.host, [{ def: 'veil', plans: w.plans }]);
    const res = await applyUpdate(w.host, w.api as any, [{ def: 'veil', plans: w.plans }], previewHashOf(pre));
    const content = res.outcomes[0]?.content ?? [];
    const line = `${MEMBER}.fills: stored #000000 at 100% (Prism3 expects color/veil/dark/strong, which resolves to #b64d3c at 70%)`;
    ok(!applyVerdict(res).ok && content.includes(line),
      `veil/verify: a stop the host left black under its binding fails verify, named (${applyVerdict(res).headline}; ${content.find((l) => l.startsWith(MEMBER)) ?? content[0] ?? 'no content line'})`);
  }

  // THE RIGHT COLOR AT THE WRONG ALPHA: every stop keeps its variable's RGB but stores 100% (a solid wash, the same
  // visible defect as black), records matching and stamps an earlier plugin's, and the host keeps 100% on every stop it
  // is given. Only the alpha half of the draw check can tell: the dry run reads the 24 "to update", and verify fails.
  // Mutation: the alpha comparison dropped from `drawn.ts`'s gradient branch → `veil/alpha dry run`, `veil/alpha verify`.
  {
    const w = await world('veil');
    const opaque = (v: unknown): unknown => Array.isArray(v) ? v.map((p: { type?: string; gradientStops?: Stop[] }) => (p?.type === 'GRADIENT_LINEAR' ? { ...p, gradientStops: (p.gradientStops ?? []).map((st) => ({ ...st, color: { ...st.color, a: 1 } })) } : p)) : v;
    for (const m of gradientMembers(w)) {
      let held = opaque(m.fills);
      Object.defineProperty(m, 'fills', { configurable: true, enumerable: true, get: () => held, set: (v: unknown) => { held = opaque(v); } });
      (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, BASELINE_KEY, JSON.stringify({ ...baselineOf(await snapshotMember(m)), id: String(m.id) }));
    }
    earlier(w);
    const pre = await previewUpdate(w.host, [{ def: 'veil', plans: w.plans }]);
    const st = pre.sets[0];
    const toUpdate = st.states.filter((x) => x.state === 'update').length;
    const solid = st.changes.filter((c) => c.field === 'fills' && /^stored #(?!000000)[0-9a-f]{6} at 100%$/.test(String(c.from)));
    const first = `stored #b64d3c at 100%`;
    const firstTo = solid.find((c) => c.from === first)?.to;
    ok(toUpdate === 24 && solid.reduce((n, c) => n + c.members, 0) === 48 && /color\/veil\/dark\/strong, which resolves to #b64d3c at 70%/.test(String(firstTo)) && previewVerdict(pre).headline === 'Would change 1 of 1',
      `veil/alpha dry run: the 24 members whose stops keep their color at 100% read "to update", each stop named (${toUpdate} to update; ${solid.reduce((n, c) => n + c.members, 0)} stops named, e.g. ${firstTo ? `${first} (Prism3 expects ${firstTo})` : solid[0] ? `${solid[0].from} (Prism3 expects ${solid[0].to})` : 'none'}; ${previewVerdict(pre).headline})`);
    const res = await applyUpdate(w.host, w.api as any, [{ def: 'veil', plans: w.plans }], previewHashOf(pre));
    const content = res.outcomes[0]?.content ?? [];
    const line = `${MEMBER}.fills: stored #b64d3c at 100% (Prism3 expects color/veil/dark/strong, which resolves to #b64d3c at 70%)`;
    ok(!applyVerdict(res).ok && content.includes(line),
      `veil/alpha verify: a stop the host left at 100% under its binding fails verify, named (${applyVerdict(res).headline}; ${content.find((l) => l.startsWith(MEMBER)) ?? content[0] ?? 'no content line'})`);
  }
}

/* ── swap ────────────────────────────────────────────────────────────────────────────────────────────── */
section('swap — an instance the plan points elsewhere is swapped in place, and the swap default follows');
{
  const w = await world(TAG, plansOf(TAG), { extraComps: ['icon/other'] });
  const before = identityOf(w.set());
  const next = w.plans.map((p) => {
    const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
    (planChild(planChild(q.root, 'content'), 'leadingVisual') as unknown as Record<string, unknown>).swapTarget = 'icon/other';
    return q;
  });
  const { res } = await confirm(w, [{ def: TAG, plans: next }]);
  ok(applyVerdict(res).ok, `swap/verdict: ${applyVerdict(res).headline} (${applyVerdict(res).lines.slice(0, 2).join(' | ').slice(0, 240)})`);
  const lvs = membersOf(w.set()).map((m) => childNamed(childNamed(m, 'content'), 'leadingVisual'));
  ok(lvs.every((n) => (n.mainComponent as { name?: string } | undefined)?.name === 'icon/other'), `swap/pointed: every leading icon now instances icon/other (${[...new Set(lvs.map((n) => (n.mainComponent as { name?: string }).name))]})`);
  const after = identityOf(w.set());
  ok([...before.members].every(([name, b]) => [...b.kids].every(([p, id]) => after.members.get(name)?.kids.get(p) === id)), 'swap/ids: every instance and every other child keeps its id');
  const defs = w.set().componentPropertyDefinitions as Record<string, { type: string; defaultValue?: unknown }>;
  const other = (w.api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as { name: string; id: string }[]).find((c) => c.name === 'icon/other')!;
  const k = Object.keys(defs).find((x) => x.startsWith('↳ swap leading icon'))!;
  ok(defs[k]?.defaultValue === other.id, `swap/default: the swap property's default is icon/other's id (${String(defs[k]?.defaultValue)} vs ${other.id})`);
}
{
  const ROW = 'checkbox-row';
  const w = await world(ROW, plansOf(ROW), { extraComps: ['radio-control'] });
  const before = identityOf(w.set());
  const next = w.plans.map((p) => {
    const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
    (planChild(planChild(planChild(q.root, 'content'), 'controlCell'), 'control') as unknown as Record<string, unknown>).nestTarget = 'radio-control';
    return q;
  });
  const { res } = await confirm(w, [{ def: ROW, plans: next }]);
  const ctrls = membersOf(w.set()).map((m) => childNamed(childNamed(childNamed(m, 'content'), 'controlCell'), 'control'));
  ok(ctrls.every((n) => (n.mainComponent as { name?: string } | undefined)?.name === 'radio-control'), `nest/pointed: every row's control now instances radio-control (${[...new Set(ctrls.map((n) => (n.mainComponent as { name?: string }).name))]}; ${applyVerdict(res).headline})`);
  const after = identityOf(w.set());
  ok([...before.members].every(([name, b]) => [...b.kids].every(([p, id]) => after.members.get(name)?.kids.get(p) === id)), 'nest/ids: every nested instance keeps its id');
}

/* ── child ───────────────────────────────────────────────────────────────────────────────────────────── */
section('child — a part the plan no longer has is removed from every member; the rest keep their ids');
{
  const w = await world(TAG);
  const before = identityOf(w.set());
  const next = w.plans.map((p) => {
    const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
    const content = planChild(q.root, 'content');
    content.children = content.children!.filter((c) => c.name !== 'leadingVisual');
    return q;
  });
  const { res } = await confirm(w, [{ def: TAG, plans: next }]);
  ok(membersOf(w.set()).every((m) => !childNamed(childNamed(m, 'content'), 'leadingVisual')), `child/removed: no member holds a leading icon (${applyVerdict(res).headline})`);
  const after = identityOf(w.set());
  const kept = [...before.members].flatMap(([name, b]) => [...b.kids].filter(([p]) => !p.startsWith('content#0/leadingVisual#')).filter(([p, id]) => {
    const now = [...(after.members.get(name)?.kids ?? new Map())].find(([q, v]) => v === id);
    return !now;
  }).map(([p]) => `${name}/${p}`));
  ok(kept.length === 0, `child/ids: every other child keeps its id (${kept.length} lost: ${kept.slice(0, 2).join('; ')})`);
  ok(applyVerdict(res).ok, `child/verdict: ${applyVerdict(res).headline} (${applyVerdict(res).lines.slice(0, 2).join(' | ').slice(0, 200)})`);
}

/* ── verify ──────────────────────────────────────────────────────────────────────────────────────────── */
section("verify — the update's own checks fail when the host does not hold what it wrote");
{
  // The host replaces one child's node partway through the run (its id changes), as a set-level operation can.
  const w = await world(TAG, plansOf(TAG), { extraVars: ['space/999'] });
  const victim = childNamed(membersOf(w.set())[3], 'content');
  let yields = 0;
  const next = moveGap(w.plans);
  const pre = await previewUpdate(w.host, [{ def: TAG, plans: next }]);
  const res = await applyUpdate(w.host, w.api as any, [{ def: TAG, plans: next }], previewHashOf(pre), {
    yieldTo: async () => { if (++yields === 1) { victim.id = 'N:replaced'; membersOf(w.set())[10].id = 'N:member'; } },
  });
  const o = res.outcomes[0];
  ok(o.identity.some((x) => x.startsWith(`${String(membersOf(w.set())[10].name)}: replaced`) && x.includes('N:member')),
    `verify/member: a member whose id changed under the update is named (${o.identity.filter((x) => x.includes('N:member')).join('')})`);
  ok(o.identity.some((x) => x.includes(String(membersOf(w.set())[3].name)) && x.includes('content') && x.includes('N:replaced')) && !applyVerdict(res).ok,
    `verify/identity: a child whose id changed under the update is named, and the verdict fails (${o.identity.slice(0, 1).join('')}; ${applyVerdict(res).headline})`);
}
{
  // The host drops one binding after the members are configured: the content check reads it.
  const w = await world(TAG, plansOf(TAG), { extraVars: ['space/999'] });
  const victim = childNamed(membersOf(w.set())[3], 'content');
  let yields = 0;
  const next = moveGap(w.plans);
  const pre = await previewUpdate(w.host, [{ def: TAG, plans: next }]);
  const total = Math.ceil(45 / 4);
  const res = await applyUpdate(w.host, w.api as any, [{ def: TAG, plans: next }], previewHashOf(pre), {
    yieldTo: async () => { if (++yields === total + 1) delete (victim.boundVariables as Record<string, unknown>).itemSpacing; },
  });
  const o = res.outcomes[0];
  ok(o.content.some((x) => x.includes(String(membersOf(w.set())[3].name)) && x.includes('content.bound')) && !applyVerdict(res).ok,
    `verify/content: a field the host does not hold is reported, and the verdict fails (${o.content.slice(0, 1).join('').slice(0, 160)}; ${applyVerdict(res).headline})`);
}

/* ── corpus ──────────────────────────────────────────────────────────────────────────────────────────── */
section('edge — a file built when the disabled edge bound an icon role is corrected in place (Q346, #2749)');
{
  // Each def is built from a copy whose `disabled.border` is the retired `color.disabled.icon` (#1349, #1697): the
  // file an earlier plugin left. The update then runs against the CURRENT def. What the test reads is the shim's
  // own nodes: which variable each disabled member's stroke is bound to, and every key and id it captured before.
  for (const id of ['tag', 'button', 'icon-button']) {
    const def = componentDefs.find((d) => d.id === id)!;
    const old = { ...def, tokens: { ...def.tokens, 'disabled.border': 'color.disabled.icon' } };
    // Button and IconButton carry a `surface` axis, so half their disabled edges are the inverse twins.
    const w = await world(id, figmaAnatomySet(old, { swapTarget: SWAP_TARGET }), { extraVars: ['color/disabled/border', 'color/inverse/disabled/border'] });
    const vars = new Map<string, string>((await w.api.variables.getLocalVariablesAsync()).map((v: { id: string; name: string }) => [v.id, v.name.slice(v.name.indexOf('/') + 1)] as [string, string]));
    const strokeVar = (m: Node): string | undefined => {
      const vid = ((m.strokes as { boundVariables?: { color?: { id: string } } }[] | undefined) ?? [])[0]?.boundVariables?.color?.id;
      const v = vid ? (vars.get(vid) ?? vid) : undefined;
      return v === 'color/border/transparent' ? undefined : v;   // #5637: no edge to see, on the filled and text members
    };
    const isIcon = (v?: string) => /^color\/(inverse\/)?disabled\/icon$/.test(v ?? '');
    const isBorder = (v?: string) => /^color\/(inverse\/)?disabled\/border$/.test(v ?? '');
    const was = membersOf(w.set()).filter((m) => /state=disabled/.test(String(m.name)) && !!strokeVar(m));
    ok(was.length > 0 && was.every((m) => isIcon(strokeVar(m))), `premise: ${id}'s old build strokes ${was.length} disabled member(s) with the disabled icon role (${[...new Set(was.map(strokeVar))].join(', ')})`);
    const before = identityOf(w.set());
    const { pre, res } = await confirm(w, [{ def: id, plans: plansOf(id) }]);
    ok(pre.sets[0].counts.update >= was.length && applyVerdict(res).ok, `edge/${id} dry run: the ${was.length} disabled edge(s) read to update, and the apply succeeds (${pre.sets[0].counts.update}; ${applyVerdict(res).headline})`);
    const now = membersOf(w.set()).filter((m) => was.some((x) => x.name === m.name));
    ok(now.length === was.length && now.every((m) => isBorder(strokeVar(m)) && strokeVar(m)!.includes('inverse') === strokeVar(was.find((x) => x.name === m.name)!)!.includes('inverse')),
      `edge/${id} rebound: every disabled edge is now bound to the disabled border role, on its own surface (${now.filter((m) => !isBorder(strokeVar(m))).length} still not)`);
    const after = identityOf(w.set());
    const moved = [...before.members].filter(([name, b]) => after.members.get(name)?.key !== b.key || after.members.get(name)?.id !== b.id).map(([n]) => n);
    ok(moved.length === 0 && JSON.stringify(after.set) === JSON.stringify(before.set), `edge/${id} in place: the set and every member keep their key and id (${moved.length} changed)`);
    const post = (await previewUpdate(w.host, [{ def: id, plans: plansOf(id) }])).sets[0];
    ok(post.counts.current === before.members.size, `edge/${id} current: the next dry run reads all ${before.members.size} current (${JSON.stringify(post.counts)})`);
  }
}

section('transparent edge — a file built when it was an unbound black at 0% takes the variable in place (#5637)');
{
  // The old stroke, by the real executor: a literal black at alpha 0 is the paint the executor wrote before #5637, one solid
  // at opacity 0, bound to nothing. One set per shape of the change: a member root, a nested frame, a halo two frames down,
  // per-side weights, and a control on a 2px edge. The counts are typed (`test-roundtrip.ts` holds all twenty).
  const EDGE = 'color/border/transparent';
  const eachNode = (n: Node): Node[] => [n, ...(n.type === 'INSTANCE' ? [] : ((n.children as Node[] | undefined) ?? []).flatMap(eachNode))];
  type Paint = { type: string; color: { r: number; g: number; b: number }; opacity?: number; boundVariables?: { color?: { id: string } } };
  const strokesOf = (n: Node): Paint[] => (n.strokes as Paint[] | undefined) ?? [];
  const asBuiltBefore = (plans: AnatomyPlan[]): AnatomyPlan[] => plans.map((p) => {
    const q = structuredClone(p);
    const walk = (n: PlanNode): void => {
      if (n.paints?.strokes === EDGE) { delete n.paints.strokes; if (!Object.keys(n.paints).length) delete n.paints; n.literalPaints = { ...n.literalPaints, strokes: '#00000000' }; }
      n.children.forEach(walk);
    };
    walk(q.root);
    return q;
  });
  for (const [id, count] of [['icon-button', 144], ['step-item', 12], ['_slider-thumb', 12], ['nav-item', 36], ['checkbox-control', 36]] as const) {
    const now = plansOf(id);
    const w = await world(id, asBuiltBefore(now), { extraVars: [EDGE] });
    const edge = await varIdOf(w, EDGE);
    const clearNodes = (): Node[] => membersOf(w.set()).flatMap(eachNode).filter((n) => strokesOf(n).some((s) => s.opacity === 0));
    const sizes = (): string => JSON.stringify(membersOf(w.set()).map((m) => [m.name, eachNode(m).map((n) => [n.x, n.y, n.width, n.height])]));
    const was = clearNodes();
    ok(was.length === count && was.every((n) => strokesOf(n).length === 1 && !strokesOf(n)[0].boundVariables),
      `premise: ${id}'s old build draws ${was.length} of ${count} unbound strokes at 0%`);
    // TWO HAND EDITS: one member's edge drawn in red, and another's corner or clipping, neither the update's to touch.
    const holder = (m: Node): Node | undefined => eachNode(m).find((n) => was.includes(n));
    const [red, other] = membersOf(w.set()).filter((m) => holder(m));
    const redNode = holder(red)!;
    redNode.strokes = [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 }, opacity: 1 }];
    other.opacity = 0.5;
    const before = identityOf(w.set()), sizesBefore = sizes();
    const { pre, res } = await confirm(w, [{ def: id, plans: now }]);
    const v = applyVerdict(res);
    const hand = [...new Set(pre.sets[0].handEdits.map((h) => h.member))].sort();
    ok(JSON.stringify(hand) === JSON.stringify([String(red.name), String(other.name)].sort()),
      `transparent edge/${id} hand edit read: the dry run names the member whose edge was drawn by hand and the one with another edit, and no other (${hand.length}: ${hand.slice(0, 3).join(' | ')})`);
    const kept = strokesOf(redNode)[0];
    ok(kept?.color.r === 1 && kept.opacity === 1 && !kept.boundVariables && other.opacity === 0.5,
      `transparent edge/${id} hand edit kept: the red edge and the other edit are as they were left (${JSON.stringify(strokesOf(redNode))}, ${String(other.opacity)})`);
    const left = clearNodes().filter((n) => strokesOf(n)[0].boundVariables?.color?.id !== edge);
    const rebound = clearNodes().length - left.length;
    const keptWhole = holder(other) === other ? 1 : 0;   // an edit on the very node that holds the edge keeps that node
    ok(v.ok && rebound === count - 1 - keptWhole && left.length === keptWhole,
      `transparent edge/${id} bound: every edge no one edited is bound to the variable, still at 0% (${rebound} of ${count - 1 - keptWhole}; ${left.length} kept with a hand edit on its node; ${v.headline})`);
    const after = identityOf(w.set());
    const ids = JSON.stringify([after.set, [...after.members].map(([n, x]) => [n, x.key, x.id, [...x.kids]])]) === JSON.stringify([before.set, [...before.members].map(([n, x]) => [n, x.key, x.id, [...x.kids]])]);
    ok(ids && sizes() === sizesBefore, `transparent edge/${id} in place: the set, every member and every layer keep their id, and every layer its position and size (${ids ? 'ids kept' : 'ids moved'}, ${sizes() === sizesBefore ? 'sizes kept' : 'sizes moved'})`);
  }
}

section('field style — a field set built in one Field style is redrawn in place in the other, both ways, in one Update (#2695 Q16 A, #2774)');
{
  // Each field is built from `materializeForBrand` under one style, then updated with the plans of the other: the
  // brand switching its Field style on a file that already holds the sets. Q16 A promises Update redraws them in
  // place. Underline → Outline is the direction #2774 found: an underline hover paints the opaque `field.fill`, an
  // outline hover the translucent wash, and the host resets a bound paint's opacity on the first assignment that
  // changes its variable. Everything below is read off the shim's nodes, never off the plans' own claims, except
  // which members carry a wash, which is what the plan asks for.
  const findPart = (n: Node, name: string): Node | undefined => n.name === name ? n : (n.type === 'INSTANCE' ? undefined : ((n.children as Node[] | undefined) ?? []).map((c) => findPart(c, name)).find(Boolean));
  for (const id of ['text-field', 'password-field', 'select', 'textarea']) {
    const def = componentDefs.find((d) => d.id === id)!;
    const outline = figmaAnatomySet(materializeForBrand(def, { fieldStyle: 'outline' } as never), { swapTarget: SWAP_TARGET });
    const underline = figmaAnatomySet(materializeForBrand(def, { fieldStyle: 'underline' } as never), { swapTarget: SWAP_TARGET });
    // Password field's Show button is Button's instance: its TEXT property is the one Button's own def declares.
    const buttonTexts = Object.fromEntries(Object.entries(componentDefs.find((d) => d.id === 'button')!.figmaProperties?.texts ?? {}).map(([k, t], i) => [`${k}#7:${i}`, { type: 'TEXT', defaultValue: t.default }]));
    const extra = (ps: AnatomyPlan[]) => ({ extraVars: ps.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), extraStyles: ps.flatMap((p) => planTextStyles(p.root)), extraComps: ps.flatMap((p) => planComps(p.root)), componentProps: { button: buttonTexts } });
    for (const [from, to, fromName, toName] of [[underline, outline, 'underline', 'outline'], [outline, underline, 'outline', 'underline']] as const) {
      const tag = `${id} ${fromName}→${toName}`;
      const w = await world(id, [...from], extra([...to]));
      const n = membersOf(w.set()).length;
      const before = identityOf(w.set());
      const { pre, res } = await confirm(w, [{ def: id, plans: [...to] }]);
      const v = applyVerdict(res);
      ok(pre.sets[0].counts.update === n && v.ok, `field style/${tag}: all ${n} members read to update, and one apply succeeds (${JSON.stringify(pre.sets[0].counts)}; ${v.headline}${v.ok ? '' : ` — ${v.lines.slice(0, 2).join(' | ').slice(0, 240)}`})`);
      const after = identityOf(w.set());
      // THE RING IS UNDERLINE'S ALONE (#3399, Q22 A): the outline edge's border is the focus edge and draws no ring, so
      // Underline → Outline removes the focus members' ring node, and that node only. Every other node keeps its id; the
      // ring is checked gone, and the exclusion is checked to have excluded something.
      const RING = /(^|\/)focusRing#\d+$/;
      const dropsRing = toName === 'outline';
      const lost = [...before.members].filter(([name, b]) => after.members.get(name)?.key !== b.key || [...b.kids].some(([path, kid]) => !(dropsRing && RING.test(path)) && after.members.get(name)?.kids.get(path) !== kid)).map(([x]) => x);
      const ringsBefore = [...before.members.values()].filter((b) => [...b.kids.keys()].some((k) => RING.test(k))).length;
      const ringsAfter = [...after.members.values()].filter((b) => [...b.kids.keys()].some((k) => RING.test(k))).length;
      ok(lost.length === 0 && JSON.stringify(after.set) === JSON.stringify(before.set), `field style/${tag} in place: the set, every member and every node under it keep their keys and ids${dropsRing ? ', but for the ring Outline does not draw' : ''} (${lost.slice(0, 2).join('; ') || 'all kept'})`);
      // 24 = 3 sizes × 4 statuses × the 2 focus states, typed; textarea's × its 4 `footer` values (#5424), 96.
      const FOCUS = id === 'textarea' ? 96 : 24;
      ok(dropsRing ? ringsBefore === FOCUS && ringsAfter === 0 : ringsBefore === 0 && ringsAfter === FOCUS,
        `field style/${tag} ring (#3399): the focus ring is on all ${FOCUS} focus members under underline and on none under outline (before ${ringsBefore}, after ${ringsAfter})`);
      // THE WASH (#2774, then #2926): until #2926 an outline hover washed and had to draw translucent; since #2926 no
      // field washes under either style, so no plan asks for one in either direction.
      const washed = to.filter((p) => /\/overlay\//.test(String(findPart(p.root as unknown as Node, 'control')?.paints?.fills ?? ''))).map((p) => planComponentName(p));
      ok(washed.length === 0,
        `field style/${tag} wash: no member asks for the wash, under either style (#2926) (${washed.slice(0, 2).join('; ') || 'ok'})`);
      // Q346 on the line: a disabled member's edge binds the disabled BORDER role, never an icon or text role.
      const vars = new Map<string, string>((await w.api.variables.getLocalVariablesAsync()).map((x: { id: string; name: string }) => [x.id, x.name.slice(x.name.indexOf('/') + 1)] as [string, string]));
      const edges = membersOf(w.set()).filter((m) => /state=disabled/.test(String(m.name))).map((m) => vars.get(String(((findPart(m, 'control')?.strokes as { boundVariables?: { color?: { id: string } } }[] | undefined) ?? [])[0]?.boundVariables?.color?.id)));
      ok(edges.length > 0 && edges.every((e) => e === 'color/disabled/border'), `field style/${tag} Q346: every disabled edge binds color/disabled/border (${[...new Set(edges)].join(', ')})`);
      const post = (await previewUpdate(w.host, [{ def: id, plans: [...to] }])).sets[0];
      ok(post.counts.current === n, `field style/${tag} converges: the next dry run reads all ${n} current (${JSON.stringify(post.counts)})`);
    }
  }
}

section('tag style — a Tag set built in one Tag style is redrawn in place in the other, both ways, in one Update (#2887)');
{
  // The Tag set is built from `materializeForBrand` under one style, then updated with the plans of the other: a brand
  // switching its Tag style on a file that already holds the set. The build plan promises additive consumer impact:
  // the same 45 members and layers, so Update rewrites strokes, the corner, the height floor and paint in place and
  // instances stay linked. Read off the shim's nodes, never off the plans' own claims.
  const def = componentDefs.find((d) => d.id === 'tag')!;
  const pill = figmaAnatomySet(materializeForBrand(def, { tagStyle: 'pill' } as never), { swapTarget: SWAP_TARGET });
  const underline = figmaAnatomySet(materializeForBrand(def, { tagStyle: 'underline' } as never), { swapTarget: SWAP_TARGET });
  const extra = (ps: AnatomyPlan[]) => ({ extraVars: ps.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), extraStyles: ps.flatMap((p) => planTextStyles(p.root)), extraComps: ps.flatMap((p) => planComps(p.root)) });
  for (const [from, to, fromName, toName] of [[pill, underline, 'pill', 'underline'], [underline, pill, 'underline', 'pill']] as const) {
    const tag = `tag ${fromName}→${toName}`;
    const w = await world('tag', [...from], extra([...to]));
    const n = membersOf(w.set()).length;
    const before = identityOf(w.set());
    const { pre, res } = await confirm(w, [{ def: 'tag', plans: [...to] }]);
    const v = applyVerdict(res);
    ok(n === 45 && pre.sets[0].counts.update === n && v.ok, `tag style/${tag}: all ${n} of 45 members read to update, and one apply succeeds (${JSON.stringify(pre.sets[0].counts)}; ${v.headline}${v.ok ? '' : ` — ${v.lines.slice(0, 2).join(' | ').slice(0, 240)}`})`);
    const after = identityOf(w.set());
    const lost = [...before.members].filter(([name, b]) => after.members.get(name)?.key !== b.key || [...b.kids].some(([path, kid]) => after.members.get(name)?.kids.get(path) !== kid)).map(([x]) => x);
    ok(lost.length === 0 && JSON.stringify(after.set) === JSON.stringify(before.set), `tag style/${tag} in place: the set, every member and every node under it keep their keys and ids (${lost.slice(0, 2).join('; ') || 'all kept'})`);
    // The drawn result, off the stored nodes: under underline no member keeps a fill and the bottom side carries the
    // line; under pill the four sides are one weight again (no side at none).
    const vars = new Map<string, string>((await w.api.variables.getLocalVariablesAsync()).map((x: { id: string; name: string }) => [x.id, x.name.slice(x.name.indexOf('/') + 1)] as [string, string]));
    const off = membersOf(w.set()).filter((m) => {
      const bv = (m.boundVariables ?? {}) as Record<string, { id?: string } | undefined>;
      const top = vars.get(String(bv.strokeTopWeight?.id)), bottom = vars.get(String(bv.strokeBottomWeight?.id));
      const fills = (m.fills as unknown[] | undefined) ?? [];
      return toName === 'underline' ? !(top === 'border-width/none' && /^border-width\/(hairline|thick)$/.test(String(bottom)) && fills.length === 0) : top === 'border-width/none';
    }).map((m) => String(m.name));
    ok(off.length === 0, `tag style/${tag} drawn: ${toName === 'underline' ? 'every member draws the bottom line alone and no fill' : 'no member keeps a side at none'} (${off.slice(0, 2).join('; ') || 'ok'})`);
    const post = (await previewUpdate(w.host, [{ def: 'tag', plans: [...to] }])).sets[0];
    ok(post.counts.current === n, `tag style/${tag} converges: the next dry run reads all ${n} current (${JSON.stringify(post.counts)})`);
  }
}

section('reach — a member stamped under an older revision is to update only when a revision since redraws its set (#3101)');
{
  // No revision since 42 redrew the accordion's indicator (`executor-reach.json`; Tag was the set here until revision 56,
  // #3527, named it). A set whose members carry 42 is current under today's revision; the same set stamped below the
  // record's floor is to update, as every member was before #3101. Read off the dry run of the host's own members; the
  // stamps are rewritten on the host, as an older plugin left them.
  const QUIET = '_accordion-indicator';
  // Revision 74 (#2865, the description record) redraws every set (`"all"`), so the record is read here with QUIET left
  // out of every entry since 42, an "all" entry as every other projected set, and put back after.
  const committedReach = EXECUTOR_REACH.reach;
  const everySet = componentDefs.filter((d) => d.figmaProperties).map((d) => d.id);
  (EXECUTOR_REACH as { reach: typeof committedReach }).reach = Object.fromEntries(Object.entries(committedReach).map(([k, v]) => [k, Number(k) > 42 ? (v === 'all' ? everySet : v).filter((id) => id !== QUIET) : v]));
  try {
  ok(!reaches(QUIET, 42, EXECUTOR_REVISION), `reach premise: no revision since 42 names ${QUIET}`);
  for (const [rev, want] of [[42, 'current'], [EXECUTOR_REACH.floor - 1, 'update']] as const) {
    const w = await world(QUIET);
    for (const m of membersOf(w.set())) {
      const st = (m.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY);
      (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, STAMP_KEY, st.replace(/\|[^|]*$/, `|${rev}`));
    }
    const n = membersOf(w.set()).length;
    const c = (await previewUpdate(w.host, [{ def: QUIET, plans: w.plans }])).sets[0].counts;
    ok(c[want] === n, `reach/dry run ${rev}: a ${QUIET} set stamped under revision ${rev} reads all ${n} members ${want === 'current' ? 'current' : 'to update'} (${JSON.stringify(c)})`);
  }
  } finally { (EXECUTOR_REACH as { reach: typeof committedReach }).reach = committedReach; }
}

section('glyph layer — a glyph\'s layer named like a sibling part is never taken for that part (#2795)');
{
  // Progress's ring holds the full-ring glyph (`ringGlyph`) and, after it, the arc glyph (`arcGlyph`) as siblings. The
  // full ring's one SVG layer is renamed here to `arcGlyph`, in the plans only, as #2795 found it authored: the
  // executor's re-find of a part by name searched depth first and reached that vector before the sibling part, so the
  // arc's size bindings landed on the ring's vector, and the next update re-imported it under new ids.
  const plans = plansOf('progress').map((p) => {
    const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
    const walk = (n: { name: string; glyphSvg?: string; children?: unknown[] }): void => {
      if (n.name === 'ringGlyph' && n.glyphSvg) n.glyphSvg = n.glyphSvg.replace(/\bid="[^"]*"/, 'id="arcGlyph"');
      for (const c of (n.children ?? []) as typeof n[]) walk(c);
    };
    walk(q.root as never);
    return q;
  });
  const rings = (set: Node): Node[] => membersOf(set).flatMap((m) => ((m as { findAll?: (f: (x: Node) => boolean) => Node[] }).findAll?.((x) => x.name === 'ringGlyph') ?? []));
  // Progress's nested message texts are misses this shim reports on a build too (the corpus allows them the same way).
  const builtMisses: string[] = [];
  const w = await world('progress', plans, { allowMisses: builtMisses });
  const collided = rings(w.set()).filter((r) => ((r.children as Node[]) ?? []).some((v) => v.name === 'arcGlyph'));
  ok(collided.length > 0, `glyph layer premise: ${collided.length} ring glyph(s) hold a layer named arcGlyph`);
  // Built: the ring's vector carries no binding of its own; the arc part's size is the arc part's.
  const boundVec = collided.flatMap((r) => (r.children as Node[]).filter((v) => Object.keys((v.boundVariables ?? {}) as object).length)).length;
  ok(boundVec === 0, `glyph layer/build: no ring vector carries a binding written for the arcGlyph part (${boundVec} bound)`);
  for (const m of membersOf(w.set())) {
    const st = (m.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY);
    (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, STAMP_KEY, st.replace(/\|[^|]*$/, '|0'));
  }
  const before = identityOf(w.set());
  const { res } = await confirm(w, [{ def: 'progress', plans }]);
  const after = identityOf(w.set());
  const changed = [...before.members].flatMap(([name, b]) => [...b.kids].filter(([p, id]) => after.members.get(name)?.kids.get(p) !== id).map(([p]) => `${name}/${p}`));
  const extra = res.outcomes[0]?.misses.filter((x) => !builtMisses.includes(x)) ?? ['no outcome'];
  ok(!res.failed && extra.length === 0 && changed.length === 0, `glyph layer/in place: re-applied with no miss the build lacks, every node id under every member kept (${changed.length} changed: ${changed.slice(0, 2).join('; ')}; ${extra.slice(0, 1).join('')})`);
}

section('corpus — every def, re-applied in place by an executor revision bump, keeps every key and reads back as its plan');
{
  // A newer executor revision makes every member out of date with nothing else moved, so the update configures
  // every node of every member: the configure path over every node kind the corpus has. The stamps are rewritten
  // to revision 0 on the host, which is what a file built by an older plugin holds.
  const defs = componentDefs.filter((d) => d.figmaProperties && !d.figmaProperties.emitAsComponents);
  let ran = 0;
  const bad: string[] = [];
  for (const d of defs) {
    // A def this shim cannot build clean (its layout model reports footprint misses on a build) still has to update
    // without ADDING any: the update's misses must be exactly the build's.
    const builtMisses: string[] = [];
    // A file holds the icon set, so a nested instance's swap OVERRIDE (Toast's close, #2668) has its glyph component
    // to point at; the world otherwise holds only what the plan nests or swaps to itself.
    type OvNode = { nestOverrides?: { type: string; value: string }[]; children?: OvNode[] };
    const overrideTargets = (n: OvNode): string[] => [
      ...(n.nestOverrides ?? []).filter((x) => x.type === 'INSTANCE_SWAP').map((x) => x.value),
      ...(n.children ?? []).flatMap(overrideTargets),
    ];
    const extraComps = [...new Set(plansOf(d.id).flatMap((p) => overrideTargets(p.root as unknown as OvNode)))];
    const w = await world(d.id, plansOf(d.id), { allowMisses: builtMisses, extraComps });
    for (const m of membersOf(w.set())) {
      const st = (m.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY);
      (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, STAMP_KEY, st.replace(/\|[^|]*$/, '|0'));
    }
    const before = identityOf(w.set());
    const { pre, res } = await confirm(w, [{ def: d.id, plans: w.plans }]);
    const v = applyVerdict(res);
    const after = identityOf(w.set());
    const changed = [...before.members].flatMap(([name, b]) => {
      const a = after.members.get(name);
      if (!a || a.key !== b.key || a.id !== b.id) return [`${name} (member)`];
      return [...b.kids].filter(([p, id]) => a.kids.get(p) !== id).map(([p]) => `${name}/${p}`);
    });
    const post = (await previewUpdate(w.host, [{ def: d.id, plans: w.plans }])).sets[0];
    const o = res.outcomes[0];
    if (pre.sets[0].counts.update !== before.members.size) bad.push(`${d.id}: premise — ${pre.sets[0].counts.update} of ${before.members.size} out of date`);
    else if (!v.ok && !builtMisses.length) bad.push(`${d.id}: ${v.headline} — ${v.lines.slice(0, 2).join(' | ').slice(0, 240)}`);
    else if (changed.length) bad.push(`${d.id}: ${changed.length} ids changed (${changed.slice(0, 2).join('; ')})`);
    else if (post.counts.current !== before.members.size) bad.push(`${d.id}: after, ${post.counts.current} of ${before.members.size} current (${JSON.stringify(post.counts)})`);
    else if (JSON.stringify([...o.misses].sort()) !== JSON.stringify([...builtMisses].sort()))
      bad.push(`${d.id}: misses differ from the build's (${o.misses.filter((x) => !builtMisses.includes(x)).slice(0, 1).join('').slice(0, 160)} | ${builtMisses.filter((x) => !o.misses.includes(x)).length} of the build's gone)`);
    else ran++;
  }
  ok(bad.length === 0 && ran === defs.length, `corpus/in place: all ${defs.length} defs re-applied with every key and id kept, read back clean, and current after (${ran} clean; ${bad.slice(0, 4).join(' || ')})`);
}

/* ── image-placeholder → image (#4113) ─────────────────────────────────────────────────────────────── */
section('image — a file\'s 7-member Image placeholder set is renamed Image in place, each member on status=empty, 21 added, the marker boolean gone (#4113)');
{
  // THE FILE AS #2345 LEFT IT: the set named `image-placeholder`, seven ratio members, the marker in every member behind
  // the Figma-only `marker` boolean, and square corners with no radius binding. Reconstructed from today's def by putting
  // those facts back, so the subject is the real def's projection on both sides. Every expectation is typed here from
  // the owner decisions (OD-I1 A: renamed in place; OD-I2 A: `empty` leads, the boolean retires), never read from the def.
  const OLD = 'image-placeholder', NEW = 'image';
  const now = componentDefs.find((x) => x.id === NEW)!;
  const { presentWhen: _w, ...oldMarker } = now.anatomy.parts.markerGlyph;
  void _w;
  const { radius: _r, ...oldFrame } = now.anatomy.parts.frame as typeof now.anatomy.parts.frame & { radius?: string };
  void _r;
  const before4113 = {
    ...now,
    id: OLD,
    variants: { ratio: now.variants.ratio },
    axisKinds: { ratio: 'authoring' },
    anatomy: { ...now.anatomy, parts: { frame: { ...oldFrame, children: ['markerGlyph'] }, markerGlyph: { ...oldMarker, optional: true } } },
    figmaProperties: { ...now.figmaProperties, variantAxes: ['ratio'], booleans: { marker: { part: 'markerGlyph', default: true, figmaName: 'marker', figmaOnly: true } } },
  } as typeof now;
  const oldPlans = figmaAnatomySet(before4113, { swapTarget: SWAP_TARGET });
  const newPlans = plansOf(NEW);
  // The file holds what today's plans bind and nest that the old set did not: the corner variable and Skeleton.
  const w = await world(NEW, oldPlans, { extraComps: ['skeleton'], extraVars: ['radius/none'] });
  const RATIOS = ['4:3', '2:3', '3:4', '4:5', '1:1', '3:2', '16:9'];
  ok(String(w.set().name) === OLD && JSON.stringify(membersOf(w.set()).map((m) => String(m.name))) === JSON.stringify(RATIOS.map((r) => `ratio=${r}`)),
    `premise: the file holds the set as '${OLD}', its seven ratio members (${String(w.set().name)}: ${membersOf(w.set()).map((m) => m.name).join(', ')})`);
  const oldProps = Object.keys((w.set().componentPropertyDefinitions ?? {}) as object).map((k) => k.split('#')[0]);
  ok(oldProps.includes('marker'), `premise: the file's set declares the marker boolean (${oldProps.join(', ')})`);
  const before = identityOf(w.set());
  const { pre, res } = await confirm(w, [{ def: NEW, plans: newPlans }]);
  const p = pre.sets[0];
  ok(!!p && p.setRename?.from === OLD && p.setRename.to === NEW && p.counts.rename === 7 && p.counts.add === 21 && p.counts.drop === 0 && !p.blockers.length,
    `img/dry run: read under '${OLD}', to be renamed '${NEW}'; the seven members renamed onto status=empty, 21 added, none dropped (${JSON.stringify(p ? { setRename: p.setRename, counts: p.counts, blockers: p.blockers } : null)})`);
  const v = applyVerdict(res);
  ok(v.ok, `img/verdict: ${v.headline} (${v.lines.slice(0, 2).join(' | ').slice(0, 240)})`);
  ok(String(w.set().name) === NEW && w.page.children.filter((n) => n.type === 'COMPONENT_SET').length === 1, `img/in place: one set, now named '${NEW}' (${w.page.children.filter((n) => n.type === 'COMPONENT_SET').map((n) => String(n.name)).join(', ')})`);
  const after = identityOf(w.set());
  ok(JSON.stringify(after.set) === JSON.stringify(before.set), 'img/set kept: the set keeps its key and id');
  // Each old member is now its ratio's empty member, keeping its key and id, so a placed instance looks as it did.
  const moved = [...before.members].filter(([name, b]) => {
    const to = `${name}, status=empty`;
    return after.members.get(to)?.key !== b.key || after.members.get(to)?.id !== b.id;
  }).map(([n]) => n);
  ok(moved.length === 0, `img/members kept: each ratio member is now its status=empty member, key and id kept (${moved.join(', ') || 'none moved'})`);
  const markerMoved = [...before.members].filter(([name, b]) => {
    const was = [...b.kids].find(([path]) => path.startsWith('markerGlyph#'))?.[1];
    return !was || ![...(after.members.get(`${name}, status=empty`)?.kids.values() ?? [])].includes(was);
  }).map(([n]) => n);
  ok(markerMoved.length === 0, `img/marker kept: each empty member's marker keeps its node id (${markerMoved.join(', ') || 'none replaced'})`);
  const WANT = RATIOS.flatMap((r) => ['empty', 'loading', 'loaded', 'error'].map((st) => `ratio=${r}, status=${st}`));
  ok(JSON.stringify([...after.members.keys()].sort()) === JSON.stringify([...WANT].sort()) && res.outcomes[0].added === 21,
    `img/added: the set holds the 28 ratio × status members, 21 of them added (${after.members.size}; added ${res.outcomes[0].added})`);
  const props = Object.keys((w.set().componentPropertyDefinitions ?? {}) as object).map((k) => k.split('#')[0]);
  ok(!props.includes('marker'), `img/property: the marker boolean is gone from the set (${props.join(', ')})`);
  const post = (await previewUpdate(w.host, [{ def: NEW, plans: newPlans }])).sets[0];
  ok(!!post && !post.setRename && post.counts.current === 28 && post.handEdits.length === 0, `img/current: the next dry run finds the set under '${NEW}' and reads all 28 current (${JSON.stringify(post?.counts)})`);
}

/* ── switch: the thumb glyphs and the state icon switch removed (#5564) ──────────────────────────────── */
section('banner placement — a Banner built before #5047 moves its action and fills its body text in place, its typed text and its slot kept');
// THE FILE: Banner as main built it before #5047, its parts typed here: one column holding the title, a body row that wraps
// on the baseline around a text hugging up to a frozen max width, the slot, and the action's row with its own space above.
// EXPECTED, from the owner's decisions: the same 10 members; every layer keeps its id, the title, the body row and the slot
// now inside a new `textColumn`, in the plan's order; the row wraps with a 200px text column; the body text's old max width is
// gone; a placed banner keeps its typed title and body and its switches. The slot also keeps its property and its link to `rich
// body`, which with its layer's id is what a placed banner's content hangs from (the trace on #5789). The stand-in holds no
// per-instance slot content, so that the content itself survives is a live reading.
// Mutations, each on a `wip:` commit: the executor's clearing of a max width the plan dropped (`MIN_MAX_SIZE`) skipped →
// `#5047 update/body text`; its move of a kept child into a frame the plan inserts (`adoptions`, #2595) skipped, or a slot
// matched by its layer's name (`layerPart`, #5839) → `#5047 update/ids kept`.
{
  const DEF = 'banner', def = uncelled(componentDefs.find((x) => x.id === DEF)!), P = def.anatomy!.parts;
  const { textColumn: _column, ...keep } = P;
  const box = (direction: 'row' | 'column', more: object) => ({ kind: 'box', role: 'presentation', ...more, layout: { direction, align: 'start', justify: 'start', sizing: { x: 'fill', y: 'hug' }, ...((more as { layout?: object }).layout ?? {}) } });
  const old = { ...def, anatomy: { ...def.anatomy!, parts: {
    ...keep,
    content: box('column', { grow: true, gap: 'content-gap', children: ['titleBox', 'bodyRow', 'body content', 'actions'], layout: { sizing: { x: 'hug', y: 'hug' } }, note: 'The content column.' }),
    bodyRow: box('row', { optional: true, crossAxisFill: true, gap: 'link-gap', children: ['bodyText', 'link'], layout: { align: 'baseline', wrap: true }, note: 'The body row.' }),
    bodyText: { ...P.bodyText, wrap: 'hug' },
    actions: { ...P.actions, paddingTop: 'actions-gap' },
  } } } as unknown as typeof def;
  const planned = plansOf(DEF), oldPlans = figmaAnatomySet(old, { swapTarget: SWAP_TARGET });
  // The nested Link, Button and close declare the properties the plans override on them, as a real file's do, so the build
  // and the update must land every one.
  const label = { 'label#1:0': { type: 'TEXT', defaultValue: 'Label' } };
  const opts = { extraVars: planned.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]),
    componentProps: { link: label, 'button-neutral': label, button: label, 'flush-icon-button-neutral': { 'swap icon#9:1': { type: 'INSTANCE_SWAP', defaultValue: 'icon/close' } } } };
  const w = await world(DEF, oldPlans, opts);
  // Figma names the slot's layer for its property, `↳ body content` (#5839); these arms spell it as the part.
  const spelled = (n: Node): string => (n.type === 'SLOT' ? String(n.name).replace('↳ ', '') : String(n.name));
  const under = (n: Node, name: string): Node | undefined => (spelled(n) === name ? n : n.type === 'INSTANCE' ? undefined : ((n.children as Node[] | undefined) ?? []).map((c) => under(c, name)).find(Boolean));
  const nodesOf = (n: Node): Node[] => [n, ...(n.type === 'INSTANCE' ? [] : ((n.children as Node[] | undefined) ?? []).flatMap(nodesOf))];
  const idName = (): Map<string, string>[] => membersOf(w.set()).map((m) => new Map(nodesOf(m).map((n) => [String(n.id), spelled(n)])));
  const before = identityOf(w.set()), layers0 = idName();
  const count0 = layers0.reduce((n, m) => n + m.size, 0);
  ok(membersOf(w.set()).length === 10 && membersOf(w.set()).every((m) => !under(m, 'textColumn') && under(m, 'bodyRow')?.layoutWrap === 'WRAP' && typeof under(m, 'bodyText')?.maxWidth === 'number'),
    `premise: #5047 update: the file holds the 10 members as built before, no text column, the body row wrapping around a text with a max width (${membersOf(w.set()).map((m) => String(under(m, 'bodyText')?.maxWidth)).join(', ')})`);
  // The designer's placed banner: a typed title and body, the action, the close and the rich body slot on.
  const defsOf = (): Record<string, { type: string }> => w.set().componentPropertyDefinitions as Record<string, { type: string }>;
  const keyOf = (name: string): string => Object.keys(defsOf()).find((k) => k.split('#')[0] === name) ?? '';
  const inst = (w.api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as { name: string; createInstance: () => Node }[]).find((c) => c.name === String(membersOf(w.set())[0].name))!.createInstance();
  const typed: Record<string, string | boolean> = { '↳ title text': 'Payment failed', '↳ body text': 'Update your card to keep your plan.', actions: true, close: true, 'rich body': true };
  (inst.setProperties as (p: Record<string, unknown>) => void)(Object.fromEntries(Object.entries(typed).map(([k, v]) => [keyOf(k), v])));
  const values = (): Record<string, unknown> => Object.fromEntries(Object.entries(inst.componentProperties as Record<string, { value: unknown }>).map(([k, v]) => [k.split('#')[0], v.value]));
  const keptValues = (): string[] => Object.entries(typed).filter(([k, v]) => values()[k] !== v).map(([k]) => k);
  /** The ids of the SLOT property and the switch a member's slot points at (`103:4 103:9`), the part a rename leaves alone. */
  const slotProp = (m: Node): string => { const x = (under(m, 'body content')?.componentPropertyReferences ?? {}) as Record<string, string>; return x.slotContentId && x.visible ? `${x.slotContentId.split('#')[1]} ${x.visible.split('#')[1]}` : 'none'; };
  const slots0 = membersOf(w.set()).map(slotProp), keys0 = Object.keys(defsOf()).join();
  ok(keptValues().length === 0 && !slots0.includes('none') && new Set(slots0).size === 1, `premise: #5047 update: the placed banner holds its typed values, and all 10 slots point at one property (${keptValues().join(', ') || 'all held'})`);

  const { pre, res } = await confirm(w, [{ def: DEF, plans: planned }]);
  const p0 = pre.sets[0];
  ok(p0.counts.update === 10 && p0.counts.add === 0 && p0.counts.drop === 0 && p0.counts.handEdited === 0 && !p0.replacements.length && !p0.blockers.length && !p0.properties.add.length && !p0.properties.remove.length && !p0.properties.rename.length && !p0.properties.retype.length,
    `#5047 update/dry run: 10 members updated in place, no layer replaced, no property moved, nothing refused or read as a hand edit (${JSON.stringify(p0.counts)}, ${p0.replacements.length} replacements, ${p0.blockers.join('; ') || 'no blockers'})`);
  ok(applyVerdict(res).ok, `#5047 update/verdict: ${applyVerdict(res).headline} (${applyVerdict(res).lines.slice(0, 2).join(' | ').slice(0, 240)})`);
  const after = identityOf(w.set()), layers1 = idName();
  const lost = layers0.flatMap((m, i) => [...m].filter(([id, name]) => layers1[i]?.get(id) !== name).map(([, name]) => `member ${i + 1}: ${name}`));
  const added = layers1.flatMap((m, i) => [...m].filter(([id]) => !layers0[i]?.has(id)).map(([, name]) => name));
  ok(count0 === 118 && lost.length === 0 && [...new Set(added)].sort().map((n) => `${n} ${added.filter((x) => x === n).length}`).join() === 'closeCell 10,closeLine 10,iconCell 8,iconLine 8,textColumn 10' && after.set.join() === before.set.join() && [...before.members].every(([n, b]) => after.members.get(n)?.id === b.id && after.members.get(n)?.key === b.key),
    `#5047 update/ids kept: the set, its members and all ${count0} of its layers keep their ids, the 10 slots included, and the new layers are the text column and the two cells with their lines (lost: ${lost.slice(0, 3).join('; ') || 'none'}; added: ${[...new Set(added)].join(', ')} ×${added.length})`);
  const kids = (n: Node | undefined): string => ((n?.children as Node[] | undefined) ?? []).map(spelled).join('+');
  const order = (m: Node): string => `${kids(m)} / ${kids(under(m, 'bodyRow'))}`;
  const misplaced = membersOf(w.set()).filter((m) => { const c = under(m, 'content'), t = under(m, 'textColumn'); return !(kids(c) === 'textColumn+actions' && c?.layoutMode === 'HORIZONTAL' && c.layoutWrap === 'WRAP' && c.counterAxisAlignItems === 'CENTER' && t?.minWidth === 200 && t.layoutGrow === 1 && kids(t) === 'titleBox+bodyRow+body content' && !(under(m, 'actions')?.boundVariables as Record<string, unknown> | undefined)?.paddingTop && !under(m, 'actions')?.paddingTop); });
  ok(misplaced.length === 0, `#5047 update/placement: on all 10 members the row wraps, the text column keeps 200px and holds the title, the body and the slot in that order, before the action, and the action's old space above is gone (${misplaced.map((m) => String(m.name)).slice(0, 2).join('; ') || 'none off'})`);
  const orders = [...new Set(membersOf(w.set()).map(order))].sort().join(' | ');
  ok(orders === 'content+closeCell / bodyText+link | iconCell+content+closeCell / bodyText+link', `#5047 update/layer order: glyph, content, close, and the link after the body text, in every member (${orders})`);
  // ONE-LINE CENTERING on a file built before it: the kept glyph and close move into their cells, over the invisible line, and the
  // cell takes the switch each of them has, so a hidden icon or close leaves no gap. The layer keeps its own link to the same
  // switch and agrees with the cell: on a real host, writing a linked layer against its switch may move the switch itself.
  const ref = (n: Node | undefined): string => String(((n?.componentPropertyReferences ?? {}) as Record<string, string>).visible ?? '-').split('#')[0]!;
  const uncentered = membersOf(w.set()).filter((m) => {
    const cell = (c: string, line: string, glyph: string, prop: string): boolean => { const x = under(m, c), l = under(m, line), g = under(m, glyph); return kids(x) === `${line}+${glyph}` && ref(x) === prop && ref(g) === prop && x?.visible === g?.visible && g?.layoutPositioning === 'ABSOLUTE' && l?.opacity === 0 && l?.characters === 'x'; };
    return m.counterAxisAlignItems !== 'BASELINE' || !cell('closeCell', 'closeLine', 'close', 'close') || (!/tone=neutral/.test(String(m.name)) && !cell('iconCell', 'iconLine', 'toneGlyph', 'icon'));
  });
  ok(uncentered.length === 0, `#5047 update/first line: on all 10 members the row aligns on the baseline, and the glyph and the close button sit in cells on the same switches (${uncentered.map((m) => String(m.name)).slice(0, 3).join('; ') || 'none off'})`);
  const narrow = membersOf(w.set()).filter((m) => { const t = under(m, 'bodyText'), r = under(m, 'bodyRow'); return typeof t?.maxWidth === 'number' || t?.textAutoResize !== 'HEIGHT' || t?.layoutAlign !== 'STRETCH' || r?.layoutMode !== 'VERTICAL' || r?.layoutWrap === 'WRAP'; });
  ok(narrow.length === 0, `#5047 update/body text: on all 10 members the body text lost its old max width and fills the column, in a row that no longer wraps (${narrow.map((m) => `${String(m.name)}: ${String(under(m, 'bodyText')?.maxWidth)}`).slice(0, 2).join('; ') || 'none off'})`);
  ok(keptValues().length === 0 && Object.keys(defsOf()).join() === keys0, `#5047 update/overrides kept: the placed banner keeps its typed title and body, and its action, close and rich body stay on (moved: ${keptValues().join(', ') || 'none'})`);
  const slots1 = membersOf(w.set()).map(slotProp);
  ok(slots1.join() === slots0.join(), `#5047 update/slot property kept: every member's slot still points at the SLOT property and the switch it had, by id (${slots1.filter((s, i) => s !== slots0[i]).length} moved)`);
  const post = (await previewUpdate(w.host, [{ def: DEF, plans: planned }])).sets[0];
  ok(post.counts.current === 10 && post.counts.members === 10, `#5047 update/settled: a second dry run reads all 10 current (${JSON.stringify(post.counts)})`);
}

section('kept slots — an Update that moves a native slot, or a part holding one, keeps the slot (#5047)');
// THE FILE: Banner as built, ten members, each with the native slot `body content`. Each case below re-parents that slot, or
// the column it sits in, by hand-written plan edits, so the answers are known here and not read from a def.
// EXPECTED, typed here: the slot keeps its layer id, its type, its SLOT property and its link to the `rich body` switch in all 10
// members, sits where the plan puts it, and the update lists nothing to check.
// THE HOST (`slotsMove` in the shim), as measured live on 2026-12-22: a slot outside its component keeps its id and type and
// its references read null; back inside, its SLOT property reads as before and its `visible` link is gone.
// THE ORDER IS HELD BY `slot link/stopped run` ALONE. The executor puts a new frame in the member before it moves the slot in, so
// the slot never leaves its component. The other way round the link is lost at the move, and is back only once the wire
// loop, after the last member, writes it again: `slot stays/…` reads a finished run, so it passes either way.
// WHAT THESE ARMS DO NOT SHOW: why live Figma gave Banner's slot a new id in all 10 members. `slot edited/rebuilt` below pins
// the one way the update itself makes a kept slot anew: the check read the slot as edited by hand, and Overwrite was chosen.
// Mutations, each on a `wip:` commit: no kept child moved into a new frame (`offer` always empty) → `#5047 slot stays/into a
// new frame`, `/inside a part` and `/between frames`; the shim's `slotsMove` calls removed → `#5047 host/slot outside`; the
// old order (`adopt?.attach(node)` dropped from `build`) → `#5047 slot link/stopped run`; an
// edited slot let through `adoptions` → `#5047 slot edited/rebuilt`.
{
  const DEF = 'banner', SLOT = 'body content';
  // The nested Link, Button and close declare the properties the plans override on them, as a real file's do.
  const label = { 'label#1:0': { type: 'TEXT', defaultValue: 'Label' } };
  const componentProps = { link: label, 'button-neutral': label, button: label, 'flush-icon-button-neutral': { 'swap icon#9:1': { type: 'INSTANCE_SWAP', defaultValue: 'icon/close' } } };
  const clone = (n: PlanNode): PlanNode => JSON.parse(JSON.stringify(n)) as PlanNode;
  const edit = (f: (root: PlanNode) => void): AnatomyPlan[] => plansOf(DEF).map((p) => { const q = { ...p, root: clone(p.root) }; f(q.root); return q; });
  // Found by search, never by a fixed path, so a change to Banner's own columns does not move these arms.
  const trail = (n: PlanNode, at: PlanNode[] = []): PlanNode[] | undefined => {
    for (const c of n.children ?? []) { const hit = c.name === SLOT ? [...at, n] : trail(c, [...at, n]); if (hit) return hit; }
    return undefined;
  };
  /** `parent`'s children named in `names`, moved into a new frame `name`: a copy of the slot's own column, so its layout is a real frame's. */
  const wrapIn = (parent: PlanNode, name: string, names: string[], column: PlanNode): void => {
    const kids = parent.children!, held = kids.filter((c) => names.includes(c.name));
    const frame = { ...clone(column), name, children: held } as PlanNode;
    parent.children = kids.filter((c) => !held.includes(c));
    parent.children.splice(kids.indexOf(held[0]), 0, frame);
  };
  const holderOf = (r: PlanNode): PlanNode => trail(r)!.at(-1)!;
  const HOLDER = trail(plansOf(DEF)[0].root)!.slice(1).map((n) => n.name).join('/'), PART = HOLDER.split('/')[0];
  const column = (name: string) => edit((r) => { const h = holderOf(r); wrapIn(h, name, h.children!.map((c) => c.name), h); });
  // The slot's layer is named for its property (`↳ body content`), so these arms spell it as the part, arrow off.
  const spelled = (n: Node): string => (n.type === 'SLOT' ? String(n.name).replace('↳ ', '') : String(n.name));
  const pathTo = (n: Node, name: string, at = ''): string | undefined => {
    for (const c of (n.type === 'INSTANCE' ? [] : (n.children as Node[] | undefined) ?? [])) {
      const here = at ? `${at}/${spelled(c)}` : spelled(c);
      const hit = spelled(c) === name ? here : pathTo(c, name, here);
      if (hit) return hit;
    }
    return undefined;
  };
  const nodeAt = (n: Node, path: string): Node => path.split('/').reduce((k, name) => (k.children as Node[]).find((c) => spelled(c) === name)!, n);
  const slotOf = (m: Node) => { const path = pathTo(m, SLOT) ?? 'missing', s = path === 'missing' ? undefined : nodeAt(m, path);
    return { path, id: String(s?.id), type: String(s?.type), prop: String((s?.componentPropertyReferences as Record<string, string> | null | undefined)?.slotContentId), link: String((s?.componentPropertyReferences as Record<string, string> | null | undefined)?.visible) }; };

  const cases: { name: string; from: AnatomyPlan[]; to: AnatomyPlan[]; at: string }[] = [
    { name: 'into a new frame', from: plansOf(DEF), to: column('newColumn'), at: `${HOLDER}/newColumn/${SLOT}` },
    { name: 'inside a part', from: plansOf(DEF), to: edit((r) => wrapIn(r, 'newColumn', [PART], holderOf(r))), at: `newColumn/${HOLDER}/${SLOT}` },
    { name: 'between frames', from: column('oldColumn'), to: column('newColumn'), at: `${HOLDER}/newColumn/${SLOT}` },
    { name: 'out of a removed frame', from: column('oldColumn'), to: plansOf(DEF), at: `${HOLDER}/${SLOT}` },
    { name: 're-ordered', from: plansOf(DEF), to: edit((r) => { const h = holderOf(r); h.children = [planChild(h, SLOT), ...h.children!.filter((k) => k.name !== SLOT)]; }), at: `${HOLDER}/${SLOT}` },
  ];
  for (const c of cases) {
    const w = await world(DEF, c.from, { extraVars: c.to.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), componentProps });
    const was = membersOf(w.set()).map(slotOf);
    ok(was.length === 10 && was.every((s) => s.type === 'SLOT' && s.prop !== 'undefined') && (c.name === 're-ordered' || was.every((s) => s.path !== c.at)), `premise: #5047 slot stays/${c.name}: 10 members hold the slot, before the move (${was[0].path})`);
    const { pre, res } = await confirm(w, [{ def: DEF, plans: c.to }]);
    const now = membersOf(w.set()).map(slotOf);
    const off = now.filter((s, i) => s.id !== was[i].id || s.type !== 'SLOT' || s.prop !== was[i].prop || s.link !== was[i].link || s.link === 'undefined' || s.path !== c.at);
    ok(pre.sets[0].counts.update === 10 && now.length === 10 && off.length === 0 && applyVerdict(res).ok && !res.outcomes[0].content.length,
      `#5047 slot stays/${c.name}: in all 10 members the slot keeps its layer id, type, property and switch link at ${c.at}, and nothing is listed to check (${off.length} off${off[0] ? `: ${JSON.stringify(off[0])}` : ''}; ${res.outcomes[0].content.length} listed)`);
  }

  // A RUN THAT STOPS BEFORE THE WIRE LOOP (an error, or the plugin closed) after every member was built: the file is left as the
  // moves left it. EXPECTED: each slot is in its new frame and the `rich body` switch still shows and hides it.
  {
    const to = column('newColumn');
    const w = await world(DEF, plansOf(DEF), { extraVars: to.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), componentProps });
    const was = membersOf(w.set()).map(slotOf), targets = [{ def: DEF, plans: to }], pre = await previewUpdate(w.host, targets);
    let boundary = 0;
    const res = await applyUpdate(w.host, w.api as any, targets, previewHashOf(pre), { chunk: 1, yieldTo: async () => { if (++boundary === 10) throw new Error('the plugin was closed'); } });
    const now = membersOf(w.set()).map(slotOf), moved = now.filter((s) => s.path === `${HOLDER}/newColumn/${SLOT}`).length;
    ok(boundary === 10 && /the plugin was closed/.test(String(res.outcomes[0].stopped)) && moved === 10 && was.every((s) => s.link !== 'undefined'), `premise: #5047 slot link: the run stopped once all 10 members were built, with the slot moved in each (${moved} moved; ${res.outcomes[0].stopped})`);
    const cut = now.filter((s, i) => s.link !== was[i].link);
    ok(cut.length === 0, `#5047 slot link/stopped run: an update that stops part-way leaves the rich body switch linked to the slot in all 10 members (${cut.length} unlinked${cut[0] ? `: visible reads ${cut[0].link}` : ''})`);
  }

  // THE HOST ITSELF, held to the live reading: in a loose frame, alone or inside a part, the slot keeps its id and type and
  // its references read null; back in its component its SLOT property reads as before and its `visible` link is gone; moved
  // within its component, nothing changes.
  {
    const w = await world(DEF, plansOf(DEF), { componentProps });
    const [m0, m1, m2, m3] = membersOf(w.set()), content = (m: Node) => nodeAt(m, HOLDER);
    const put = (to: Node, n: Node, at?: number) => (at === undefined ? (to.appendChild as (c: Node) => void)(n) : (to.insertChild as (i: number, c: Node) => void)(at, n));
    const loose = () => w.api.createFrame() as Node;
    const trip = (m: Node, out: (slot: Node, frame: Node) => void, back: (slot: Node, frame: Node) => void): string => {
      const s = nodeAt(content(m), SLOT), f = loose(), id = s.id, refs = JSON.stringify(s.componentPropertyReferences);
      const { visible: link, ...rest } = s.componentPropertyReferences as Record<string, string>;
      if (!link || !rest.slotContentId) throw new Error('premise: the slot has a visible link and a SLOT property before it moves');
      const say = () => `${s.type} ${s.id === id ? 'same id' : 'new id'} ${s.componentPropertyReferences === null ? 'null' : JSON.stringify(s.componentPropertyReferences) === refs ? 'refs' : JSON.stringify(s.componentPropertyReferences) === JSON.stringify(rest) ? 'refs but visible' : 'other refs'}`;
      out(s, f); const away = say(); back(s, f);
      return `${away}, then ${say()}`;
    };
    const got = [
      trip(m0, (s, f) => put(f, s), (_s, f) => put(content(m0), f)),
      trip(m1, (s, f) => put(f, s, 0), (s) => put(content(m1), s, 0)),
      trip(m2, (_s, f) => put(f, content(m2)), (_s, f) => put(m2, f)),
      trip(m3, (s, f) => { put(content(m3), f); put(f, s); }, (s) => put(content(m3), s, 0)),
    ];
    const LEFT = 'SLOT same id null, then SLOT same id refs but visible';
    ok(got.join(' | ') === [LEFT, LEFT, LEFT, 'SLOT same id refs, then SLOT same id refs'].join(' | '),
      `#5047 host/slot outside: in a loose frame, alone or inside a part, a slot keeps its id and type and its references read null; back inside it has its SLOT property and no visible link; moved within its component, all of it stays (${got.join(' | ')})`);
  }

  // A SLOT THE CHECK READS AS EDITED IS MADE AGAIN UNDER OVERWRITE. `adoptions` never moves an edited child into a new frame, so
  // the plan's slot is built fresh and `toSlots` makes it a SLOT with a new id, still on the property it had. A pin of what
  // the update does today, not an owner decision that it should. The edit here: the slot's `visible` link taken off.
  {
    const to = column('newColumn');
    const w = await world(DEF, plansOf(DEF), { extraVars: to.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), componentProps });
    const was = membersOf(w.set()).map(slotOf);
    for (const m of membersOf(w.set())) { const s = nodeAt(m, pathTo(m, SLOT)!), { visible: _off, ...rest } = s.componentPropertyReferences as Record<string, string>; s.componentPropertyReferences = rest; }
    const targets = [{ def: DEF, plans: to }], pre = await previewUpdate(w.host, targets);
    const res = await applyUpdate(w.host, w.api as any, targets, previewHashOf(pre), { choices: { handEdits: 'overwrite' } });
    const now = membersOf(w.set()).map(slotOf);
    ok(pre.sets[0].counts.handEdited === 10 && res.outcomes[0].updated.length === 10 && now.every((s, i) => s.id !== was[i].id && s.type === 'SLOT' && s.prop === was[i].prop && s.path === `${HOLDER}/newColumn/${SLOT}`),
      `#5047 slot edited/rebuilt: a slot read as edited, updated with Overwrite, is a new layer on the same property in all 10 members (${pre.sets[0].counts.handEdited} read as edited, ${now.filter((s, i) => s.id !== was[i].id).length} new ids, property ${was[0].prop} → ${now[0].prop})`);
  }
}

section('slot names — Figma names a slot\'s layer for its property, and an Update still finds the slot (#5789)');
// THE FILE, as the live trace read it (2026-12-22): Banner's slot layer reads `↳ body content`, its property's name, where the
// plan's part is `body content`. The update looked for a child of the part's name, made a plain frame, took the real slot out and
// made another in all 10 members, and its read-back listed 10 `ABSENT` notes. EXPECTED, typed here: every slot keeps its layer
// id, its type, its property's id and its switch, a placed banner keeps what it holds, and nothing is listed to check.
// THREE FILES: `main`, whose record paths hold the arrow as main's builds wrote them; `last release`, whose slot layer and
// property are both `richBody`; and `this build`.
// Mutations, each on a `wip:` commit: `layerPart` reading the layer's own name → Banner's build reports 10 lost links, which
// `world` refuses as a premise; `plainPaths` returning its input → the `main` arms and `/hand edit`; the slot's property renamed after the
// layers, as before → `#5789 slot named/last release, …/layer`.
{
  const DEF = 'banner', PART = 'body content', NAMED = '↳ body content';
  const label = { 'label#1:0': { type: 'TEXT', defaultValue: 'Label' } };
  const componentProps = { link: label, 'button-neutral': label, button: label, 'flush-icon-button-neutral': { 'swap icon#9:1': { type: 'INSTANCE_SWAP', defaultValue: 'icon/close' } } };
  type Kid = { name: string; type?: string; children?: Kid[] };
  const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
  const slotsUnder = (n: Node): Node[] => (n.type === 'SLOT' ? [n] : n.type === 'INSTANCE' ? [] : ((n.children as Node[] | undefined) ?? []).flatMap(slotsUnder));
  const refsOf = (n: Node): Record<string, string> => (n.componentPropertyReferences as Record<string, string> | null) ?? {};
  const idOfProp = (k?: string): string => String(k).replace(/^.*#/, '#');
  const readSlots = (w: World) => membersOf(w.set()).flatMap((m) => slotsUnder(m).map((s) => ({ member: String(m.name), id: String(s.id), prop: idOfProp(refsOf(s).slotContentId), link: idOfProp(refsOf(s).visible) })));
  /** Each native slot of the plan put in a new frame of its own: the holder's layout, one level down. */
  const wrapSlots = (plans: AnatomyPlan[]): AnatomyPlan[] => plans.map((p) => {
    const q = clone(p);
    const walk = (n: Kid): void => { n.children = (n.children ?? []).map((c) => { walk(c); return c.type === 'CONTENT_SLOT' ? { ...clone({ ...n, children: [] }), type: 'FRAME', name: `new ${c.name}`, children: [c] } : c; }); };
    walk(q.root as unknown as Kid);
    return q;
  });
  const varsIn = (plans: AnatomyPlan[]) => plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]);
  const planned = plansOf(DEF);
  const older = planned.map((p) => JSON.parse(JSON.stringify(p).split(`"slotProp":${JSON.stringify(NAMED)},`).join('').split(JSON.stringify(PART)).join('"richBody"')) as AnatomyPlan);
  /** What main's builds wrote: the record's paths under the layer's own name. */
  const asMain = (w: World): number => membersOf(w.set()).filter((m) => {
    const was = pdOfMember(m, BASELINE_KEY), now = was.split(`/${PART}"`).join(`/${NAMED}"`);
    (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, BASELINE_KEY, now);
    return now !== was;
  }).length;

  {
    const built: string[] = [];
    const w = await world(DEF, planned, { componentProps, allowMisses: built });
    const slots = membersOf(w.set()).flatMap(slotsUnder);
    ok(!built.length && slots.length === 10 && slots.every((s) => s.name === NAMED && idOfProp(refsOf(s).visible) !== '#undefined' && refsOf(s).visible?.startsWith('rich body#')),
      `#5789 slot named/fresh build: a build reports nothing it could not bind, and all ${slots.length} slots, their layers named '${String(slots[0]?.name)}', are shown by 'rich body' (${built.length} listed${built[0] ? `: ${built[0]}` : ''})`);
  }

  for (const file of ['main', 'last release', 'this build'] as const) for (const [change, to] of [['a gap', moveGap(planned)], ['a new column', wrapSlots(planned)]] as const) {
    const w = await world(DEF, file === 'last release' ? older : planned, { componentProps, extraVars: [...varsIn(planned), ...varsIn(to)] });
    const main = file === 'main' ? asMain(w) : 10;
    const was = readSlots(w), names = [...new Set(membersOf(w.set()).flatMap(slotsUnder).map((s) => String(s.name)))].join();
    ok(main === 10 && was.length === 10 && names === (file === 'last release' ? 'richBody' : NAMED), `premise: #5789 slot named/${file}, ${change}: 10 slots, their layers named '${names}'`);
    // What a placed banner's slot holds, keyed as the host keys it: the main's slot layer and the slot property's id.
    const held = new Map([[`${was[0].id}|${was[0].prop}`, 'A designer\'s list']]);
    // A layer's name is its property's, so the update may not write one: the property is renamed, and Figma names the layer.
    let namings = 0;
    for (const s of membersOf(w.set()).flatMap(slotsUnder)) {
      const d = Object.getOwnPropertyDescriptor(s, 'name')!;
      Object.defineProperty(s, 'name', { ...d, set: (v: string) => { namings++; d.set!.call(s, v); } });
    }
    const { pre, res } = await confirm(w, [{ def: DEF, plans: to }]);
    const now = readSlots(w), off = was.filter((s, i) => JSON.stringify(s) !== JSON.stringify(now[i]) || s.link === '#undefined');
    ok(pre.sets[0].counts.handEdited === 0 && !pre.sets[0].replacements.length && !off.length && now.length === 10 && held.get(`${now[0].id}|${now[0].prop}`) === 'A designer\'s list',
      `#5789 slot named/${file}, ${change}/update: every slot keeps its layer id, property and switch, and a placed banner its content (${off.length} off; ${pre.sets[0].counts.handEdited} read as edited)`);
    ok(applyVerdict(res).ok && !res.outcomes[0].content.length && !res.outcomes[0].misses.length && !res.outcomes[0].identity.length,
      `#5789 slot named/${file}, ${change}/read back: nothing is listed to check (${[...res.outcomes[0].content, ...res.outcomes[0].misses, ...res.outcomes[0].identity].slice(0, 2).join(' | ') || 'none'})`);
    ok(namings === 0 && membersOf(w.set()).flatMap(slotsUnder).every((s) => s.name === NAMED), `#5789 slot named/${file}, ${change}/layer: the update names no slot layer itself, and each reads '${NAMED}' (${namings} written)`);
    const post = (await previewUpdate(w.host, [{ def: DEF, plans: to }])).sets[0];
    ok(post.counts.current === 10, `#5789 slot named/${file}, ${change}/settled: a second dry run reads every member current (${JSON.stringify(post.counts)})`);
  }

  // A SLOT EDITED BY HAND IN A FILE MAIN BUILT is reported under its part's path and kept, as any other layer's edit is.
  {
    const w = await world(DEF, planned, { componentProps, extraVars: varsIn(moveGap(planned)) });
    asMain(w);
    const slot = slotsUnder(membersOf(w.set())[0])[0], id = slot.id;
    slot.clipsContent = !slot.clipsContent;
    const edit = slot.clipsContent;
    const { pre, res } = await confirm(w, [{ def: DEF, plans: moveGap(planned) }]);
    const paths = pre.sets[0].handEdits.flatMap((h) => JSON.stringify(h).includes(`/${PART}`) ? [PART] : []);
    const now = slotsUnder(membersOf(w.set())[0])[0];
    ok(pre.sets[0].counts.handEdited === 1 && paths.length === 1 && now.id === id && now.clipsContent === edit && applyVerdict(res).completed,
      `#5789 slot named/hand edit: one member reads as edited, at the slot's part, and the update keeps the slot and the edit (${pre.sets[0].counts.handEdited} edited; ${JSON.stringify(pre.sets[0].handEdits).slice(0, 160)})`);
  }

  // A LINK THAT REALLY IS MISSING IS STILL NAMED (#5753): the host drops the `visible` write on one member's slot.
  {
    const w = await world(DEF, planned, { componentProps, extraVars: varsIn(moveGap(planned)) });
    const slot = slotsUnder(membersOf(w.set())[3])[0];
    let kept: Record<string, string> = refsOf(slot);
    Object.defineProperty(slot, 'componentPropertyReferences', { configurable: true, get: () => kept, set: (v: Record<string, string>) => { const { visible: _dropped, ...rest } = v; kept = rest; } });
    // This host never takes the write, so the update tries all six of its waits (`REF_BACKOFF_MS`, 67.5 s in all) before it
    // says so. Each is answered at once here (#6153): time is not what this arm asks about, and `test-write-components.ts`
    // holds the schedule itself on a virtual clock (#1664).
    const { res } = await confirm(w, [{ def: DEF, plans: moveGap(planned) }], { yieldTo: () => new Promise<void>((next) => { setImmediate(next); }) });
    const said = res.outcomes[0].misses.concat(res.outcomes[0].editedMisses ?? []).filter((x) => x.includes('body content.visible'));
    ok(said.length === 1 && said[0].includes(String(membersOf(w.set())[3].name)), `#5789 slot named/link missing: a slot whose switch link the host drops is named, once, on its member (${said.join(' | ') || 'nothing said'})`);
  }

  // EVERY SET WITH A NATIVE SLOT, not Banner alone: each slot moved into a frame the plan gains.
  const sets = componentDefs.filter((d) => d.figmaProperties && planSetProperties(plansOf(d.id)).some((p) => p.type === 'SLOT')).map((d) => d.id);
  ok(sets.length === 18 && sets.includes(DEF), `premise: #5789 every slot: ${sets.length} sets hold a native slot (${sets.join(', ')})`);
  for (const def of sets) {
    const plans = plansOf(def), to = wrapSlots(plans);
    // The nested components here are plain stand-ins with none of their sets' properties, so a build names each value it could
    // not write on one. Those are collected; one that names a slot or a lost link fails the arm.
    const built: string[] = [];
    const w = await world(def, plans, { extraVars: varsIn(to), componentProps, allowMisses: built });
    const was = readSlots(w);
    const { pre, res } = await confirm(w, [{ def, plans: to }]);
    const now = new Map(readSlots(w).map((s) => [s.id, s])), off = was.filter((s) => JSON.stringify(now.get(s.id)) !== JSON.stringify(s));
    const absent = [...built, ...res.outcomes[0].content, ...res.outcomes[0].misses].filter((x) => /ABSENT|\.slot |DISCARDED|REFUSED/.test(x));
    ok(was.length > 0 && now.size === was.length && !off.length && !absent.length && pre.sets[0].counts.handEdited === 0,
      `#5789 every slot/${def}: all ${was.length} slots keep their layer id, property and switch (${off.length} off; ${absent.slice(0, 1).join('') || 'nothing listed'})`);
  }
}

section('switch glyphs — a file built before #5564 drops the check, the X and the `state icon` switch on Update, every other id and override kept');
// THE FILE: switch-control as main built it before #5564 (a check at on, an X at off, both behind the `state icon`
// boolean) and Switch.Row nesting it live. Reconstructed from today's def by putting the glyphs back; the row's plans
// did not move. A designer placed one switch with the icon hidden and one row with its own label, and set the icon off
// on one row member's nested switch. EXPECTED, typed here from the owner's decision: the property gone, 40 glyph nodes
// gone (one per member), every member and every other node keeping its id, the placed instances still on their members,
// and the row set untouched, its nested switches in place.
// Mutations, each on a `wip:` commit: the glyphs put back in the def → `sw5564/dry run`, `/glyphs`, `/property`; the two
// `property` entries dropped from COMPONENT_RENAMES → `lint-component-renames`, by name (the update itself removes any
// property the plan no longer declares, so this section holds without them).
for (const NAME of ['state icon', 'State icon']) {
  const CTL = 'switch-control', ROW = 'switch-row', TYPED = 'Airplane mode';
  const def = componentDefs.find((x) => x.id === CTL)!;
  const glyph = (g: string, at: string) => ({ kind: 'vector', mirror: 'never', glyph: g, size: 'size.{size}.dot', optional: true, presentWhen: { selection: [at] }, note: 'A thumb glyph.' });
  const old = {
    ...def,
    tokens: { ...def.tokens, 'off.icon': 'color.foreground.secondary', 'on.icon': 'color.interactive.primary.fill.selected', 'disabled.icon.on-fill': 'color.disabled.fill' },
    anatomy: { ...def.anatomy!, parts: { ...def.anatomy!.parts,
      thumb: { ...def.anatomy!.parts.thumb, children: ['onGlyph', 'offGlyph'] }, onGlyph: glyph('check', 'on'), offGlyph: glyph('close', 'off') } },
    figmaProperties: { ...def.figmaProperties!, booleans: { showStateLabel: { part: ['onGlyph', 'offGlyph'], default: true, figmaName: NAME } } },
  } as unknown as typeof def;
  const oldCtl = figmaAnatomySet(old, { swapTarget: SWAP_TARGET }), newCtl = plansOf(CTL), row = plansOf(ROW);
  const all = [...oldCtl, ...newCtl, ...row];
  const page: Page = { children: [] };
  const api = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])],
    styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => planComps(p.root))])].filter((c) => c !== CTL),
    page, liveRoot: true, identities: true, scaleConstrained: true, wrapNode: figmaInstances(page),
  }) as any;
  const misses = [...(await applyComponentPlan(oldCtl, api)).misses, ...(await applyComponentPlan(row, api)).misses];
  const file = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const setOf = (name: string): Node => page.children.find((n) => n.type === 'COMPONENT_SET' && n.name === name) as Node;
  const isGlyph = (path: string): boolean => /(^|\/)(onGlyph|offGlyph)#/.test(path);
  const propsOf = (n: Node): string[] => Object.entries((n.componentPropertyDefinitions ?? {}) as Record<string, { type: string }>).filter(([, d]) => d.type !== 'VARIANT').map(([k]) => k);
  const ctl0 = identityOf(setOf(CTL)), row0 = identityOf(setOf(ROW));
  const glyphs0 = [...ctl0.members.values()].flatMap((m) => [...m.kids.keys()].filter(isGlyph));
  const iconKey = propsOf(setOf(CTL)).find((k) => k.split('#')[0] === NAME)!;
  ok(misses.length === 0 && ctl0.members.size === 40 && glyphs0.length === 40 && !!iconKey && row0.members.size === 4,
    `sw5564 premise (${NAME}): the file holds 40 switches with one glyph each behind '${NAME}', and 4 rows (${misses[0] ?? 'no miss'}; ${ctl0.members.size}, ${glyphs0.length}, ${propsOf(setOf(CTL)).join(', ')}, ${row0.members.size})`);
  // The designer's file: a placed switch with its icon hidden and half transparent, a placed row with its own label, and
  // one row member whose nested switch has the icon off.
  const comps = api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as { name: string; createInstance: () => Node }[];
  const onName = 'selection=on, status=default, size=medium, state=rest';
  const placed = comps.find((c) => c.name === onName)!.createInstance();
  (placed.setProperties as (p: Record<string, boolean>) => void)({ [iconKey]: false });
  (placed as unknown as { opacity: number }).opacity = 0.5;
  const placedRow = comps.find((c) => c.name === String(membersOf(setOf(ROW))[0].name))!.createInstance();
  const labelKey = Object.keys(placedRow.componentProperties as object).find((k) => k.split('#')[0] === 'label')!;
  (placedRow.setProperties as (p: Record<string, string>) => void)({ [labelKey]: TYPED });
  const nested = childNamed(childNamed(membersOf(setOf(ROW))[0], 'controlCell'), 'control');
  (nested.setProperties as (p: Record<string, boolean>) => void)({ [iconKey]: false });
  ok((placed.componentProperties as Record<string, { value: unknown }>)[iconKey]?.value === false && (nested.componentProperties as Record<string, { value: unknown }>)[iconKey]?.value === false,
    `sw5564 premise (${NAME}): the placed switch and the row's nested switch have the icon off`);

  const targets = [{ def: CTL, plans: newCtl }, { def: ROW, plans: row }];
  const pre = await previewUpdate(file, targets);
  const pc = pre.sets.find((s) => s.set === CTL)!;
  ok(JSON.stringify(pc.properties.remove.map((x) => x.name)) === JSON.stringify([NAME]) && !pc.properties.add.length && !pc.properties.rename.length
    && pc.counts.update === 40 && pc.counts.add === 0 && pc.counts.drop === 0 && !pc.blockers.length && !pc.replacements.length,
    `sw5564/dry run (${NAME}): '${NAME}' listed as removed, 40 members updated in place, none added, dropped, replaced or refused (${JSON.stringify(pc.properties)}, ${JSON.stringify(pc.counts)}, ${pc.replacements.length} replacements, ${pc.blockers.join('; ') || 'no blockers'})`);
  // While the set still declares the switch, turning it off on the nested one IS a hand edit (#5648, review of #5772).
  // Mutation: `instTwin` giving its second spelling with a property set (`if (props) return JSON.stringify(rest)`) → here.
  const rowEdits = pre.sets.find((s) => s.set === ROW)!.handEdits;
  ok(rowEdits.length === 1 && rowEdits[0].member === String(membersOf(setOf(ROW))[0].name) && rowEdits[0].path === 'controlCell/control',
    `sw5564/declared edit #5648 (${NAME}): the nested switch flipped by hand, on a property its set still declares, is a hand edit (${JSON.stringify(rowEdits.map((h) => `${h.member} › ${h.path}`))})`);
  const res = await applyUpdate(file, api, targets, previewHashOf(pre));
  ok(applyVerdict(res).ok, `sw5564/verdict (${NAME}): ${applyVerdict(res).headline} (${applyVerdict(res).lines.slice(0, 2).join(' | ').slice(0, 240)})`);
  const ctl1 = identityOf(setOf(CTL)), row1 = identityOf(setOf(ROW));
  const left = [...ctl1.members.values()].flatMap((m) => [...m.kids.keys()].filter(isGlyph));
  ok(left.length === 0, `sw5564/glyphs (${NAME}): no check or X is left on any member (${left.length} left)`);
  ok(propsOf(setOf(CTL)).length === 0, `sw5564/property (${NAME}): the set declares no component property (${propsOf(setOf(CTL)).join(', ') || 'none'})`);
  const lost = [...ctl0.members].flatMap(([name, b]) => {
    const now = ctl1.members.get(name);
    const ids = new Set(now?.kids.values() ?? []);
    return [...(now?.key === b.key && now?.id === b.id ? [] : [name]), ...[...b.kids].filter(([p, id]) => !isGlyph(p) && !ids.has(id)).map(([p]) => `${name}: ${p}`)];
  });
  ok(JSON.stringify(ctl1.set) === JSON.stringify(ctl0.set) && ctl1.members.size === 40 && lost.length === 0,
    `sw5564/ids kept (${NAME}): the set, all 40 members and every node but the glyphs keep their keys and ids (${lost.slice(0, 3).join('; ') || 'none lost'})`);
  const rowLost = [...row0.members].filter(([name, b]) => JSON.stringify([...(row1.members.get(name)?.kids ?? [])]) !== JSON.stringify([...b.kids]) || row1.members.get(name)?.id !== b.id).map(([n]) => n);
  const mainOf = (n: Node): string => { const m = n.mainComponent as { name: string; parent: { name: string } }; return `${m.parent.name}/${m.name}`; };
  const rowMains = membersOf(setOf(ROW)).map((m) => mainOf(childNamed(childNamed(m, 'controlCell'), 'control')));
  ok(JSON.stringify(row1.set) === JSON.stringify(row0.set) && rowLost.length === 0 && rowMains.length === 4 && rowMains.every((m) => m.startsWith(`${CTL}/selection=off, `)),
    `sw5564/row kept (${NAME}): the row set, its 4 members and each nested switch keep their ids, still on switch-control (${rowLost.join('; ') || 'none moved'}; ${rowMains[0]})`);
  ok(mainOf(placed) === `${CTL}/${onName}` && (placed as unknown as { opacity: number }).opacity === 0.5 && Object.keys(placed.componentProperties as object).length === 0,
    `sw5564/placed switch (${NAME}): still on its member with its own opacity, and '${NAME}' is no longer on it (${mainOf(placed)}, ${JSON.stringify(placed.componentProperties)})`);
  ok((placedRow.componentProperties as Record<string, { value: unknown }>)[labelKey]?.value === TYPED,
    `sw5564/placed row (${NAME}): the row still reads "${TYPED}" (${String((placedRow.componentProperties as Record<string, { value: unknown }>)[labelKey]?.value)})`);
  // NO LEFTOVER (#5648): the row member whose nested switch had the icon off was a hand edit, made on a property that is
  // gone, so there is nothing left to keep and it reads current. A real edit on that same instance still reads as one.
  // Mutation: `instTwin` dropped from `hashDiffers` → `sw5564/current`.
  const read = async (): Promise<string> => {
    const { sets } = await previewUpdate(file, targets);
    return sets.map((s) => `${s.set} ${s.counts.current}/${s.counts.members} [${s.handEdits.map((h) => h.path).join(', ')}]`).join('; ');
  };
  const post = await read();
  ok(post === 'switch-control 40/40 []; switch-row 4/4 []',
    `sw5564/current #5648 (${NAME}): the next check reads all 44 members current, the edit on the removed '${NAME}' included (${post})`);
  const live = childNamed(childNamed(membersOf(setOf(ROW))[0], 'controlCell'), 'control');
  (live as unknown as { strokes: unknown[] }).strokes = [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 }, visible: true, opacity: 1, blendMode: 'NORMAL' }];
  const real = await read();
  ok(real === 'switch-control 40/40 []; switch-row 3/4 [controlCell/control]',
    `sw5564/real edit #5648 (${NAME}): a border color set by hand on that same nested switch is still a hand edit (${real})`);
  await applyUpdate(file, api, targets, previewHashOf(await previewUpdate(file, targets)), { choices: { handEdits: 'overwrite' } });
  const cleared = await read();
  ok(cleared === 'switch-control 40/40 []; switch-row 4/4 []', `sw5564/overwrite (${NAME}): Overwrite clears the border edit, and all 44 members read current (${cleared})`);
}

/* ── sign-in button: a fixed height becomes a minimum (#1758) ────────────────────────────────────────── */
section('sign-in height — a file built with the fixed height hugs above the minimum after Update, every id, key and placed instance kept (#1758)');
// THE FILE: the set as main built it before this change: `height` bound and fixed, Google's small block padding at
// `space.075`. Reconstructed from today's def by putting those facts back. A designer placed one Google small button at
// half opacity. EXPECTED, typed here: the heights 36, 44 and 56, before and after; a label twice as tall as its button
// overflows the old member and grows the new one.
// Mutation: the def's container back to a fixed `height` → `sign-in height/written`, `sign-in height/grows`.
{
  const id = 'sign-in-button';
  const now = componentDefs.find((x) => x.id === id)!;
  const { minHeight: _m, ...container } = now.anatomy!.parts.container;
  const old = {
    ...now,
    tokens: { ...now.tokens, 'size.small.google.padding-y': 'space.075' },
    anatomy: { ...now.anatomy!, parts: { ...now.anatomy!.parts, container: { ...container, height: 'size.{size}.height', layout: { ...container.layout!, sizing: { x: 'hug', y: 'fixed' } } } } },
  } as ComponentDef;
  const HEIGHT: Record<string, number> = { small: 36, medium: 44, large: 56 };
  const RUNG: Record<string, string> = { small: 'sm', medium: 'md', large: 'lg' };
  const plans = plansOf(id);
  // The provider logo is a stand-in with no size here, so its aspect lock is the build's one miss (as in `tint` below).
  const allowMisses: string[] = [];
  const w = await world(id, figmaAnatomySet(old, { swapTarget: SWAP_TARGET }), {
    allowMisses, extraVars: plans.flatMap((q) => planBoundVars(q.root)),
    varPx: { 'size/sm/height': 36, 'size/md/height': 44, 'size/lg/height': 56, 'icon/size/2xs': 16, 'icon/size/sm': 20, 'icon/size/md': 24 },
  });
  const boundOf = (m: Node, k: string) => (m.boundVariables as Record<string, { id: string } | undefined>)[k]?.id;
  const sizeOf = (m: Node): string => /size=(\w+)/.exec(String(m.name))![1];
  const offHeight = (): string[] => membersOf(w.set()).filter((m) => m.height !== HEIGHT[sizeOf(m)]).map((m) => `${String(m.name)}: ${String(m.height)}`);
  // A label twice as tall as the button's floor, on the host's own node, then put back.
  const withTallLabel = (m: Node): number => {
    const label = childNamed(m, 'label'), was = label.minHeight;
    label.minHeight = 2 * HEIGHT[sizeOf(m)];
    const h = m.height as number;
    label.minHeight = was as number;
    return h;
  };
  const NAME = 'provider=google, style=light, size=small, state=rest';
  const memberAt = (): Node => membersOf(w.set()).find((m) => m.name === NAME)!;
  ok(allowMisses.every((x) => x.startsWith('mark.aspectLock -> ')) && membersOf(w.set()).length === 96 && !!memberAt()
    && membersOf(w.set()).every((m) => !!boundOf(m, 'height') && !boundOf(m, 'minHeight')) && offHeight().length === 0 && withTallLabel(memberAt()) === 36,
    `sign-in height/premise: 96 members with a fixed height at 36, 44 and 56, and a tall label overflows one (${membersOf(w.set()).length}; ${offHeight()[0] ?? 'heights right'}; ${withTallLabel(memberAt())})`);
  const comps = w.api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as unknown as { name: string; createInstance: () => Node }[];
  const placed = comps.find((c) => c.name === NAME)!.createInstance();
  (placed as unknown as { opacity: number }).opacity = 0.5;
  const mainId = String((placed.mainComponent as Node).id);
  const before = identityOf(w.set());
  const { pre, res } = await confirm(w, [{ def: id, plans }]);
  const p = pre.sets[0];
  ok(p.counts.update === 96 && p.counts.add === 0 && p.counts.drop === 0 && !p.blockers.length && !p.replacements.length,
    `sign-in height/dry run: all 96 members update in place, none added, dropped, replaced or refused (${JSON.stringify(p.counts)}, ${p.replacements.length} replacements, ${p.blockers.join('; ') || 'no blockers'})`);
  const after = identityOf(w.set());
  const lost = [...before.members].filter(([name, b]) => {
    const n = after.members.get(name);
    return n?.key !== b.key || n?.id !== b.id || JSON.stringify([...n.kids]) !== JSON.stringify([...b.kids]);
  }).map(([n]) => n);
  ok(res.outcomes[0].updated.length === 96 && JSON.stringify(after.set) === JSON.stringify(before.set) && after.members.size === 96 && lost.length === 0,
    `sign-in height/ids kept: the set, all 96 members and every layer in them keep their keys and ids (${lost.slice(0, 2).join('; ') || 'none lost'})`);
  const floors = Object.fromEntries(await Promise.all(Object.keys(RUNG).map(async (z) => [z, await varIdOf(w, `size/${RUNG[z]}/height`)] as const)));
  const wrong = membersOf(w.set()).filter((m) => boundOf(m, 'height') || boundOf(m, 'minHeight') !== floors[sizeOf(m)] || m.counterAxisSizingMode !== 'AUTO').map((m) => String(m.name));
  ok(wrong.length === 0 && boundOf(memberAt(), 'paddingTop') === await varIdOf(w, 'space/050'),
    `sign-in height/written: every member unbinds its height, binds the same variable as its minimum and hugs, and Google's small block padding is space/050 (${wrong.slice(0, 2).join('; ') || 'all written'})`);
  ok(offHeight().length === 0, `sign-in height/same height: every member still stands at 36, 44 or 56 (${offHeight().slice(0, 2).join('; ') || 'all right'})`);
  // 72 of label, 4 above and below, and the two 1px edges.
  ok(withTallLabel(memberAt()) === 82, `sign-in height/grows: a 72px label now makes the small Google button 82px tall (${withTallLabel(memberAt())})`);
  ok(String((placed.mainComponent as Node).id) === mainId && mainId === String(memberAt().id) && (placed as unknown as { opacity: number }).opacity === 0.5,
    `sign-in height/placed: the placed button is still on its member, with its own opacity (${String((placed as unknown as { opacity: number }).opacity)})`);
}

/* ── inline glyph → icon instance (#2380) ────────────────────────────────────────────────────────────── */
section('icons — a set built with inline glyphs updates to icon instances, as a named difference (#2380)');
{
  // THE PRE-#2380 SHAPE, rebuilt from today's plans: every icon instance turned back into the inline glyph it
  // replaced — a GLYPH importing the icon's outline at the same binding, and checkbox's inset frame back into a
  // glyph on the padded artboard (`-3 -3 30 30`, #1346). The file has the icon components already (built first,
  // as the dry run requires), so only the members change.
  // Each icon's own document, as the `icon` def projects it (the outline the inline glyph imported), and the same
  // document on the padded artboard for the inset.
  const iconDoc = new Map(plansOf('icon').map((p) => [`icon/${String(p.coord.name)}`, String(p.root.glyphSvg)] as const));
  const doc = (target: string, padded: boolean): string => {
    const d = iconDoc.get(target);
    if (!d) throw new Error(`premise: no icon document for ${target}`);
    return padded ? d.replace('width="24" height="24" viewBox="0 0 24 24"', 'width="30" height="30" viewBox="-3 -3 30 30"') : d;
  };
  const legacy = (plans: AnatomyPlan[]): AnatomyPlan[] => plans.map((p) => {
    const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
    const walk = (n: PlanNode): PlanNode => {
      const inset = n.type === 'FRAME' && n.children.length === 1 && n.children[0].glyphInset ? n.children[0] : undefined;
      if (inset) {
        const { nestTarget, descendantFills } = inset;
        return { ...n, type: 'GLYPH', glyphSvg: doc(nestTarget!, true), glyphViewBox: [30, 30], ...(descendantFills ? { descendantFills } : {}), children: [] };
      }
      if (n.type === 'NESTED_INSTANCE' && n.nestTarget?.startsWith('icon/')) {
        const { nestTarget, ...rest } = n;
        return { ...rest, type: 'GLYPH', glyphSvg: doc(nestTarget, false), glyphViewBox: [24, 24] };
      }
      return { ...n, children: n.children.map(walk) };
    };
    q.root = walk(q.root);
    return q;
  });
  const iconsOf = (plans: AnatomyPlan[]): string[] => [...new Set(plans.flatMap((p) => planComps(p.root)).filter((c) => c.startsWith('icon/')))];
  const findPart = (n: Node, name: string): Node | undefined => {
    if (n.name === name) return n;
    if (n.type === 'INSTANCE') return undefined;
    for (const c of (n.children as Node[] | undefined) ?? []) { const f = findPart(c, name); if (f) return f; }
    return undefined;
  };
  const mainName = (n: Node | undefined): string => String((n as { mainComponent?: { name?: string } } | undefined)?.mainComponent?.name ?? '(not an instance)');

  // FIELD-MESSAGE: the glyph's node is REPLACED — a FRAME cannot become an INSTANCE — so its id changes.
  {
    const plans = plansOf('field-message');
    const w = await world('field-message', legacy(plans), { extraComps: iconsOf(plans) });
    const err = (): Node | undefined => { const m = membersOf(w.set()).find((x) => String(x.name) === 'status=error'); return m && findPart(m, 'errorGlyph'); };
    const before = identityOf(w.set());
    const oldErr = err();
    ok(oldErr?.type === 'FRAME', `premise: the error member's glyph is an inline FRAME before the update (${String(oldErr?.type)})`);
    const { pre, res } = await confirm(w, [{ def: 'field-message', plans }]);
    const named = pre.sets[0].changes.filter((c) => c.part.endsWith('errorGlyph') && (c.field === 'type' || c.field === 'nestTarget'));
    // The read-back's `nestTarget` predicate is what names it: the file holds a FRAME where the plan wants an instance.
    ok(named.some((c) => c.field === 'nestTarget' && /^FRAME/.test(c.from) && /icon\/status-danger/.test(c.to)),
      `icons/dry run: the error glyph's move is NAMED — the file's FRAME against the plan's instance of icon/status-danger — not a silent re-apply (${JSON.stringify(named.map((c) => [c.field, c.from, c.to]))})`);
    // The default member draws no glyph, so it is current; the three status members change.
    ok(pre.sets[0].counts.update === 3 && pre.sets[0].counts.current === 1 && !pre.sets[0].blockers.length, `icons/dry run: the 3 status members read out of date and the glyph-free default current, none blocked (${JSON.stringify(pre.sets[0].counts)})`);
    ok(applyVerdict(res).ok, `icons/apply: ${applyVerdict(res).headline} (${JSON.stringify(applyVerdict(res).lines).slice(0, 240)})`);
    const after = identityOf(w.set());
    const newErr = err();
    ok(newErr?.type === 'INSTANCE' && mainName(newErr) === 'icon/status-danger', `icons/after: the error glyph is an INSTANCE of icon/status-danger (${String(newErr?.type)} of ${mainName(newErr)})`);
    ok(!!oldErr && !!newErr && oldErr.id !== newErr.id, `icons/child id: the glyph's node is replaced, so its id CHANGES (${String(oldErr?.id)} → ${String(newErr?.id)}) — an override on the old inline glyph does not carry over`);
    const membersKept = [...before.members].every(([name, b]) => after.members.get(name)?.id === b.id && after.members.get(name)?.key === b.key);
    ok(membersKept, 'icons/members: every member keeps its key and id; only the glyph node is new');
    const post = (await previewUpdate(w.host, [{ def: 'field-message', plans }])).sets[0];
    ok(post.counts.current === 4, `icons/current: the next dry run reads all 4 current (${JSON.stringify(post.counts)})`);
  }

  // CHECKBOX-CONTROL: the `mark` frame still fits, so it is KEPT (its id stays) and only its contents change.
  {
    const plans = plansOf('checkbox-control');
    const w = await world('checkbox-control', legacy(plans), { extraComps: iconsOf(plans) });
    const checked = (): Node => membersOf(w.set()).find((x) => /selection=checked/.test(String(x.name)))!;
    const oldMark = findPart(checked(), 'checkGlyph');
    ok(oldMark?.type === 'FRAME' && ((oldMark.children as Node[]) ?? []).some((c) => c.type === 'VECTOR'), `premise: the check is an inline glyph frame holding a VECTOR before the update`);
    const { pre, res } = await confirm(w, [{ def: 'checkbox-control', plans }]);
    ok(applyVerdict(res).ok && !pre.sets[0].blockers.length, `icons/apply: ${applyVerdict(res).headline}`);
    const mark = findPart(checked(), 'checkGlyph');
    const glyph = ((mark?.children as Node[] | undefined) ?? []).find((c) => c.name === 'glyph');
    ok(!!mark && mark.id === oldMark?.id, `icons/mark id: the mark frame is kept, so its id stays (${String(oldMark?.id)} → ${String(mark?.id)})`);
    ok(glyph?.type === 'INSTANCE' && mainName(glyph) === 'icon/check' && ((mark?.children as Node[]) ?? []).length === 1,
      `icons/mark contents: the inline VECTOR is gone and the frame holds one INSTANCE of icon/check (${((mark?.children as Node[]) ?? []).map((c) => `${c.type}:${mainName(c)}`).join(', ')})`);
  }

  // NOT IN THIS FILE: an update that needs an icon the file lacks is refused, naming it, and writes nothing.
  {
    const plans = plansOf('field-message');
    const w = await world('field-message', legacy(plans));
    const stamps = membersOf(w.set()).map((m) => (m.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY)).join();
    const pre = await previewUpdate(w.host, [{ def: 'field-message', plans }]);
    const b = pre.sets[0].blockers.join('; ');
    ok(/Not in this file: icon\/status-danger, icon\/status-success, icon\/status-warning\. Build icon first/.test(b), `icons/absent: the dry run refuses the set and names the icons to build first (${b})`);
    await applyUpdate(w.host, w.api as any, [{ def: 'field-message', plans }], previewHashOf(pre));
    ok(membersOf(w.set()).map((m) => (m.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY)).join() === stamps, 'icons/absent: nothing is written — every stamp is as it was');
  }
}

/* ── option rows before #3153 ─────────────────────────────────────────────────────────────────────────── */
// THE ROWS AS MAIN BUILT THEM BEFORE #3153 (owner Q852, Q853 A): the label one size up (`body.sm/md/lg`), the control
// cell a FIXED height bound to the control rung's `control.size.*.line-box`, the label straight under `content`, no
// text column, no description and no description properties. Reconstructed from today's def by putting those facts
// back, so the subject is the real def's projection on both sides (as the #2894 and #2594 sections do).
const OLD_TEXT: Record<string, string> = { small: 'type.body.sm.default', medium: 'type.body.md.default', large: 'type.body.lg.default' };
const OLD_BOX: Record<string, string> = { small: 'control.size.sm.line-box', medium: 'control.size.md.line-box', large: 'control.size.lg.line-box' };
const before3153 = (now: ComponentDef): ComponentDef => {
  const tokens = Object.fromEntries(Object.entries(now.tokens).filter(([k]) => !/label-inset|description|indicator/.test(k)));
  for (const size of Object.keys(OLD_TEXT)) {
    if (tokens[`size.${size}.text`]) tokens[`size.${size}.text`] = OLD_TEXT[size];
    if (tokens[`size.${size}.control-box`]) tokens[`size.${size}.control-box`] = OLD_BOX[size];
  }
  const a = now.anatomy!;
  const { textStack: _t, description: _d, ...parts } = a.parts;
  const { minHeight: _m, ...cell } = parts.controlCell;
  parts.controlCell = { ...cell, height: 'size.{size}.control-box', layout: { ...cell.layout!, sizing: { ...cell.layout!.sizing, y: 'fixed' } } };
  parts.content = { ...parts.content, children: parts.content.children!.map((c) => (c === 'textStack' ? 'label' : c)) };
  const fp = now.figmaProperties!;
  const { description: _dt, ...texts } = fp.texts ?? {};
  const { description: _db, ...booleans } = fp.booleans ?? {};
  return { ...now, tokens, anatomy: { ...a, parts }, figmaProperties: { ...fp, texts, booleans } } as ComponentDef;
};

/* ── option rows' content box (#2894, #2933) ─────────────────────────────────────────────────────────── */
section('option rows — a set built before the content box (#2894, owner Q539) takes the box in place, every member and node kept');
// THE FILE AS A BUILD AT MAIN BEFORE #2894 LEFT IT: the row top-aligned with no floor, holding the control cell and the
// label directly with the gap on itself, a constant 12px block pad (`space.150`) on Radio.Row and Checkbox.Row and none
// on Switch.Row, and no `content`. Reconstructed from today's def by putting those facts back, so the subject is the
// real def's projection on both sides (Accordion's #2594 section above). EXPECTED is typed here: each row's member count
// and its two flow children, which the dry run lists as moving into `content`, kept. Mutations: the executor offering the
// new frame no children → `rows/moved children`, `rows/agree`; the dry run listing no moves → `rows/dry run moves`.
// Switch.Row left this loop at #5435: its root now holds the text column and the control cell itself, with no `content`,
// so no reconstruction from today's def is its #2894 shape. Its update from the shape main last built is the #5435
// section below.
for (const [ROW, MEMBERS, FLOW] of [['radio-row', 6, ['controlCell', 'label']], ['checkbox-row', 6, ['controlCell', 'label']]] as const) {
  // The #2894 target is the row as #2894 built it, which #3153 has since changed: `before3153` puts that back.
  const now = before3153(componentDefs.find((x) => x.id === ROW)!) as typeof componentDefs[number];
  const { content, ...restParts } = now.anatomy.parts;
  const padded = true;
  const { padding: _p, minHeight: _m, ...rowRest } = now.anatomy.parts.row;
  const before2894 = {
    ...now,
    tokens: padded ? { ...now.tokens, 'pad-y': 'space.150' } : now.tokens,
    anatomy: { ...now.anatomy, parts: { ...restParts, row: { ...rowRest, layout: { ...now.anatomy.parts.row.layout!, align: 'start' }, gap: content.gap, children: [...content.children!], ...(padded ? { padding: { block: 'pad-y', inlineLabel: 'pad-x' } } : {}) } } },
  } as typeof now;
  const kids = (n: Node | undefined): string[] => ((n?.children as Node[] | undefined) ?? []).map((c) => String(c.name));
  // The file's variables are today's (an Update follows a token sync), so it holds the ones the new plans bind.
  const newPlans = figmaAnatomySet(now, { swapTarget: SWAP_TARGET });
  const w = await world(ROW, figmaAnatomySet(before2894, { swapTarget: SWAP_TARGET }), { extraVars: newPlans.flatMap((q) => [...planBoundVars(q.root), ...planPaintVars(q.root)]) });
  ok(membersOf(w.set()).length === MEMBERS && membersOf(w.set()).every((m) => JSON.stringify(kids(m)) === JSON.stringify(FLOW) && m.counterAxisAlignItems === 'MIN'),
    `${ROW} premise: the file holds ${MEMBERS} members built before #2894, each top-aligned and holding [${FLOW.join(', ')}] directly (${kids(membersOf(w.set())[0]).join(', ')}; ${String(membersOf(w.set())[0].counterAxisAlignItems)})`);
  const before = identityOf(w.set());
  const { pre, res } = await confirm(w, [{ def: ROW, plans: newPlans }]);
  const p = pre.sets[0];
  ok(p.counts.update === MEMBERS && p.counts.add === 0 && p.counts.drop === 0 && p.renames.length === 0 && !p.blockers.length && !p.replacements.length,
    `${ROW} rows/dry run: all ${MEMBERS} members read update, none added, dropped, renamed or replaced, and nothing refused (${JSON.stringify(p.counts)}, ${p.blockers.join('; ') || 'no blockers'}, ${p.replacements.length} replacements)`);
  const lines = previewVerdict(pre).lines;
  const moves = FLOW.map((part) => p.changes.find((c) => c.part === part && c.field === 'moves into'));
  ok(moves.every((c) => c?.to === 'content' && c.members === MEMBERS)
    && FLOW.every((part) => lines.includes(`${ROW} · ${part} · moves into content, kept (${MEMBERS} variants).`))
    && !p.changes.some((c) => /removed/.test(c.to)),
    `${ROW} rows/dry run moves: [${FLOW.join(', ')}] are listed as moving into content, kept, and nothing as removed (${JSON.stringify(p.changes.map((c) => [c.part, c.field, c.to, c.members])).slice(0, 300)})`);
  ok(applyVerdict(res).ok, `${ROW} rows/verdict: ${applyVerdict(res).headline} (${applyVerdict(res).lines.slice(0, 2).join(' | ').slice(0, 240)})`);
  const after = identityOf(w.set());
  const movedMembers = [...before.members].filter(([name, b]) => after.members.get(name)?.key !== b.key || after.members.get(name)?.id !== b.id).map(([n]) => n);
  ok(JSON.stringify(after.set) === JSON.stringify(before.set) && movedMembers.length === 0 && after.members.size === MEMBERS,
    `${ROW} rows/members kept: the set and all ${MEMBERS} members keep their keys and ids (${movedMembers.join('; ') || 'none moved'})`);
  // MOVED, NOT REBUILT (#2595): every node that sat under the control cell or the label, the nested control instance
  // included, keeps its id, now under `content`. Read off the shim's nodes by id.
  const was = new RegExp(`^(${FLOW.join('|')})#`);
  const lost: string[] = [];
  for (const [name, b] of before.members) {
    const old = [...b.kids].filter(([path]) => was.test(path));
    const under = new Set([...(after.members.get(name)?.kids ?? [])].filter(([path]) => /^content#\d+\//.test(path)).map(([, id]) => id));
    if (!old.length || !old.every(([, id]) => under.has(id))) lost.push(`${name}: ${old.filter(([, id]) => !under.has(id)).map(([path]) => path).slice(0, 2).join(', ') || 'nothing to move'}`);
  }
  ok(lost.length === 0, `${ROW} rows/moved children: the control cell, the nested control and the label keep their ids under content (${lost.slice(0, 2).join('; ') || `all ${MEMBERS}`})`);
  const movedIds = new Set([...before.members.values()].flatMap((b) => [...b.kids].filter(([path]) => was.test(path)).map(([, id]) => id)));
  const gone = (w.api._removed as Node[]).filter((x) => movedIds.has(String(x.id)));
  ok(movedIds.size > 0 && gone.length === 0, `${ROW} rows/agree: the apply removed none of the ${movedIds.size} nodes the dry run listed as moving (${gone.slice(0, 3).map((x) => `${String(x.name)} ${String(x.id)}`).join(', ') || 'none removed'})`);
  // The new structure, read off the shim's nodes: the row centers one `content` box, which holds the flow children
  // top-aligned (Q539, Q?3 A).
  const shape = membersOf(w.set()).filter((m) => !(m.counterAxisAlignItems === 'CENTER' && JSON.stringify(kids(m)) === '["content"]' && childNamed(m, 'content').counterAxisAlignItems === 'MIN' && JSON.stringify(kids(childNamed(m, 'content'))) === JSON.stringify(FLOW)));
  ok(shape.length === 0, `${ROW} rows/structure: every member centers content, which holds [${FLOW.join(', ')}] top-aligned (${shape.slice(0, 2).map((m) => `${String(m.name)}: ${String(m.counterAxisAlignItems)} [${kids(m).join(', ')}]`).join('; ') || `all ${MEMBERS}`})`);
  const post = (await previewUpdate(w.host, [{ def: ROW, plans: newPlans }])).sets[0];
  ok(post.counts.current === MEMBERS && post.handEdits.length === 0, `${ROW} rows/current: the next dry run reads all ${MEMBERS} current (${JSON.stringify(post.counts)})`);
}

/* ── option rows' 14px label and description (#3153) ─────────────────────────────────────────────────── */
section('option rows — a set built before #3153 (owner Q852, Q853 A) takes the text column, the description and the line-box cell in place, every member and node kept, a hand edit reported');
// THE FILE: each row as main built it before #3153 (`before3153`). THE UPDATE: today's plans, through one Update file.
// EXPECTED, typed here: each row's member count; on the two option rows, `content` holding [controlCell, textStack] and
// the text column holding [label, description] with the description hidden. Every node
// that was in the member before keeps its id (the label MOVES into the text column), the set gains the description's
// two properties (off by default), and a designer's binding on one member's label is kept and reported as a hand edit.
// Mutation: the description boolean defaulting on → `rows3153/structure`, `rows3153/description`.
// Switch.Row left this loop at #5435 (see the #5435 section): its description arrived then, on a different structure.
for (const [ROW, MEMBERS] of [['checkbox-row', 6], ['radio-row', 6]] as const) {
  const def = componentDefs.find((x) => x.id === ROW)!;
  const old = before3153(def);
  const newPlans = plansOf(ROW);
  const w = await world(ROW, figmaAnatomySet(old, { swapTarget: SWAP_TARGET }), {
    extraVars: newPlans.flatMap((q) => [...planBoundVars(q.root), ...planPaintVars(q.root)]),
    extraStyles: newPlans.flatMap((q) => planTextStyles(q.root)),
  });
  const kids = (n: Node | undefined): string[] => ((n?.children as Node[] | undefined) ?? []).map((c) => String(c.name));
  const content0 = childNamed(membersOf(w.set())[0], 'content');
  ok(membersOf(w.set()).length === MEMBERS && !kids(content0).includes('textStack'),
    `${ROW} rows3153 premise: the file holds ${MEMBERS} members built before #3153, with no text column (${kids(content0).join(', ')})`);
  // A designer's edit on one member's row: the control-to-label gap bound to `space/0`, a step the plan does not name.
  const edited = membersOf(w.set())[1];
  const editVar = await varIdOf(w, 'space/0');
  (childNamed(edited, 'content').setBoundVariable as (f: string, v: { id: string }) => void)('itemSpacing', { id: editVar });
  const before = identityOf(w.set());
  const { pre, res } = await confirm(w, [{ def: ROW, plans: newPlans }]);
  const p = pre.sets[0];
  ok(p.counts.update + p.counts.handEdited === MEMBERS && p.counts.add === 0 && p.counts.drop === 0 && p.renames.length === 0 && !p.blockers.length && !p.replacements.length,
    `${ROW} rows3153/dry run: all ${MEMBERS} members read update, none added, dropped, renamed or replaced, nothing refused (${JSON.stringify(p.counts)}, ${p.blockers.join('; ') || 'no blockers'})`);
  ok(p.handEdits.length === 1 && p.handEdits[0].member === edited.name && p.handEdits[0].path === 'content',
    `${ROW} rows3153/hand edit reported: the dry run reports the designer's edit on ${String(edited.name)}'s content, and nothing else (${JSON.stringify(p.handEdits).slice(0, 240)})`);
  // #2956 point 2 (owner decision 2026-10-23): on the option rows the update changes the edited member's structure (the
  // text column), so Keep skips that member whole and names it, its gap and its old layers as they were.
  const gapKept = (childNamed(edited, 'content').boundVariables as Record<string, { id: string }>).itemSpacing?.id === editVar;
  ok(res.outcomes[0].kept.length === 0 && JSON.stringify(res.outcomes[0].skipped) === JSON.stringify([{ member: edited.name, reason: 'hand-edited, and the update changes its structure' }]) && gapKept
      && JSON.stringify(kids(childNamed(edited, 'content'))) === '["controlCell","label"]',
    `${ROW} rows3153/hand edit skipped: the edited member is skipped and named, its gap and its layers as the designer left them (${JSON.stringify(res.outcomes[0].skipped)}; [${kids(childNamed(edited, 'content')).join(', ')}])`);
  ok(applyVerdict(res).ok, `${ROW} rows3153/verdict: ${applyVerdict(res).headline} (${applyVerdict(res).lines.slice(0, 2).join(' | ').slice(0, 240)})`);
  const after = identityOf(w.set());
  const movedMembers = [...before.members].filter(([name, b]) => after.members.get(name)?.key !== b.key || after.members.get(name)?.id !== b.id).map(([n]) => n);
  ok(JSON.stringify(after.set) === JSON.stringify(before.set) && movedMembers.length === 0 && after.members.size === MEMBERS,
    `${ROW} rows3153/members kept: the set and all ${MEMBERS} members keep their keys and ids (${movedMembers.join('; ') || 'none moved'})`);
  // KEPT, BY ID: every node the member held before is still in it (wherever it now sits), and none was removed.
  const lost: string[] = [];
  for (const [name, b] of before.members) {
    const now = new Set([...(after.members.get(name)?.kids.values() ?? [])]);
    const miss = [...b.kids].filter(([, id]) => !now.has(id));
    if (miss.length) lost.push(`${name}: ${miss.map(([path]) => path).slice(0, 2).join(', ')}`);
  }
  ok(lost.length === 0, `${ROW} rows3153/kept: every node keeps its id, the label moved rather than rebuilt (${lost.slice(0, 2).join('; ') || `all ${MEMBERS}`})`);
  // THE NEW STRUCTURE, read off the shim's nodes.
  const shape = membersOf(w.set()).filter((m) => m.name !== edited.name).filter((m) => {
    const c = childNamed(m, 'content');
    const t = childNamed(c, 'textStack');
    return !(JSON.stringify(kids(c)) === JSON.stringify(['controlCell', 'textStack']) && JSON.stringify(kids(t)) === JSON.stringify(['label', 'description']) && childNamed(t, 'description').visible === false);
  });
  ok(shape.length === 0, `${ROW} rows3153/structure: every member but the skipped one: content holds [controlCell, textStack], the text column [label, description], the description hidden (${shape.slice(0, 2).map((m) => `${String(m.name)}: [${kids(childNamed(m, 'content')).join(', ')}]`).join('; ') || `all ${MEMBERS}`})`);
  {
    const defs = w.set().componentPropertyDefinitions as Record<string, { type: string; defaultValue?: unknown }>;
    const bool = Object.entries(defs).find(([k, d]) => d.type === 'BOOLEAN' && /^description/.test(k));
    const text = Object.entries(defs).find(([k, d]) => d.type === 'TEXT' && /^↳ description text/.test(k));
    ok(!!bool && bool[1].defaultValue === false && !!text, `${ROW} rows3153/description: the set gains a description boolean, off by default, and its text property (${JSON.stringify(Object.keys(defs))})`);
  }
  const post = (await previewUpdate(w.host, [{ def: ROW, plans: newPlans }])).sets[0];
  ok(post.counts.current === MEMBERS - 1 && post.handEdits.length === 1 && post.handEdits[0].member === edited.name,
    `${ROW} rows3153/current: the next dry run reads the other ${MEMBERS - 1} current and still reports the one hand edit (${JSON.stringify(post.counts)}, ${JSON.stringify(post.handEdits).slice(0, 200)})`);
}

/* ── option rows' control-to-label gap (#3173) ──────────────────────────────────────────────────────────── */
section('option rows — a set built before #3173 (owner Q3173 A) takes the 12px medium gap in place, every member and node kept');
// THE FILE: each row as main built it before #3173, the medium gap on `space.100` (8px); small and large were already
// 8 and 12. THE UPDATE: today's plans, through one Update file. EXPECTED, typed here: the gap variable per size,
// `space/100` / `space/150` / `space/150`, so only the medium members read update; every key and id kept.
const GAP_VAR_3173: Record<string, string> = { small: 'space/100', medium: 'space/150', large: 'space/150' };
// Switch.Row left this loop at #5435: its gap moved from `content` to the row, which the #5435 section measures.
for (const [ROW, MEMBERS] of [['checkbox-row', 6], ['radio-row', 6]] as const) {
  const def = componentDefs.find((x) => x.id === ROW)!;
  const old = { ...def, tokens: { ...def.tokens, 'size.medium.gap': 'space.100' } } as typeof def;
  const newPlans = plansOf(ROW);
  const w = await world(ROW, figmaAnatomySet(old, { swapTarget: SWAP_TARGET }), {
    extraVars: newPlans.flatMap((q) => [...planBoundVars(q.root), ...planPaintVars(q.root)]),
    extraStyles: newPlans.flatMap((q) => planTextStyles(q.root)),
  });
  const sizeOf = (m: Node): string => /size=(\w+)/.exec(String(m.name))?.[1] ?? '?';
  const gapOf = (m: Node): string | undefined => (childNamed(m, 'content').boundVariables as Record<string, { id: string }> | undefined)?.itemSpacing?.id;
  const medium = membersOf(w.set()).filter((m) => sizeOf(m) === 'medium');
  const v100 = await varIdOf(w, 'space/100');
  ok(membersOf(w.set()).length === MEMBERS && medium.length > 0 && medium.every((m) => gapOf(m) === v100),
    `${ROW} rows3173 premise: the file holds ${MEMBERS} members built before #3173, the ${medium.length} medium ones with the gap on space/100`);
  const before = identityOf(w.set());
  const { pre, res } = await confirm(w, [{ def: ROW, plans: newPlans }]);
  const p = pre.sets[0];
  ok(p.counts.update === medium.length && p.counts.current === MEMBERS - medium.length && p.counts.add === 0 && p.counts.drop === 0 && p.renames.length === 0 && !p.blockers.length && !p.replacements.length && p.handEdits.length === 0,
    `${ROW} rows3173/dry run: the ${medium.length} medium members read update and the rest current, none added, dropped, renamed or replaced (${JSON.stringify(p.counts)}, ${p.blockers.join('; ') || 'no blockers'})`);
  ok(applyVerdict(res).ok, `${ROW} rows3173/verdict: ${applyVerdict(res).headline}`);
  const off: string[] = [];
  for (const m of membersOf(w.set())) {
    const want = await varIdOf(w, GAP_VAR_3173[sizeOf(m)]);
    if (gapOf(m) !== want) off.push(`${String(m.name)}: ${gapOf(m)} (want ${GAP_VAR_3173[sizeOf(m)]})`);
  }
  ok(off.length === 0, `${ROW} rows3173/gap: every member's control-to-label gap binds space/100, space/150, space/150 by size (${off.slice(0, 2).join('; ') || `all ${MEMBERS}`})`);
  const after = identityOf(w.set());
  const lost: string[] = [];
  for (const [name, b] of before.members) {
    const a = after.members.get(name);
    if (!a || a.key !== b.key || a.id !== b.id) { lost.push(`${name}: member`); continue; }
    const now = new Set(a.kids.values());
    const miss = [...b.kids].filter(([, id]) => !now.has(id));
    if (miss.length) lost.push(`${name}: ${miss.map(([path]) => path).slice(0, 2).join(', ')}`);
  }
  ok(JSON.stringify(after.set) === JSON.stringify(before.set) && lost.length === 0 && after.members.size === MEMBERS,
    `${ROW} rows3173/kept: the set, all ${MEMBERS} members and every node keep their keys and ids (${lost.slice(0, 2).join('; ') || 'none moved'})`);
  const post = (await previewUpdate(w.host, [{ def: ROW, plans: newPlans }])).sets[0];
  ok(post.counts.current === MEMBERS && post.handEdits.length === 0, `${ROW} rows3173/current: the next dry run reads all ${MEMBERS} current (${JSON.stringify(post.counts)})`);
}

/* ── switch row's trailing switch and description (#5435) ─────────────────────────────────────────────── */
section('switch row — a set built before #5435 (owner decision A) takes the space-between root, the text column and the description, every node kept but the removed content frame (#5466)');
// THE FILE: Switch.Row as main built it before #5435: the row centers one `content` box, which holds [label, controlCell]
// top-aligned with the gap on itself; no text column, no description, no description properties. Reconstructed from
// today's def by putting those facts back, so the subject is the real def's projection on both sides. THE UPDATE: today's
// plans, through one Update file. EXPECTED, typed here: 4 members; the row holding [textStack, controlCell], centered and
// space-between; the text column [label, description] with the description hidden; the set gaining the description's two
// properties, off by default; every member and every node but the removed `content` frame keeps its id, the label and the
// control cell lifted out of it (#5466); the next dry run current.
// Mutations: the row's justify back to start in the def → `switch5435/structure`; `lifts` returning an empty map →
// `switch5435/kept`, `switch5435/dry run lifts`; its edit rule read at the new path → `switch5435/edited`.
{
  const ROW = 'switch-row', MEMBERS = 4;
  const def = componentDefs.find((x) => x.id === ROW)!;
  const a = def.anatomy!;
  const { textStack: _t, description: _d, ...restParts } = a.parts;
  const { gap: rowGap, ...rowRest } = a.parts.row;
  const fp = def.figmaProperties!;
  const { description: _dt, ...texts } = fp.texts ?? {};
  const { description: _db, ...booleans } = fp.booleans ?? {};
  const old = {
    ...def,
    tokens: Object.fromEntries(Object.entries(def.tokens).filter(([k]) => !/description|indicator/.test(k))),
    anatomy: { ...a, parts: {
      ...restParts,
      row: { ...rowRest, layout: { ...rowRest.layout!, justify: 'start' }, children: ['content'] },
      content: { kind: 'box', role: 'presentation', layout: { direction: 'row', align: 'start', justify: 'start', sizing: { x: 'hug', y: 'hug' } }, gap: rowGap, children: ['label', 'controlCell'] },
    } },
    figmaProperties: { ...fp, texts, booleans },
  } as typeof def;
  const newPlans = plansOf(ROW);
  const w = await world(ROW, figmaAnatomySet(old, { swapTarget: SWAP_TARGET }), {
    extraVars: newPlans.flatMap((q) => [...planBoundVars(q.root), ...planPaintVars(q.root)]),
    extraStyles: newPlans.flatMap((q) => planTextStyles(q.root)),
  });
  const kids = (n: Node | undefined): string[] => ((n?.children as Node[] | undefined) ?? []).map((c) => String(c.name));
  ok(membersOf(w.set()).length === MEMBERS && membersOf(w.set()).every((m) => JSON.stringify(kids(m)) === '["content"]' && JSON.stringify(kids(childNamed(m, 'content'))) === '["label","controlCell"]'),
    `switch5435 premise: the file holds ${MEMBERS} members built before #5435, each centering content, which holds [label, controlCell] (${kids(membersOf(w.set())[0]).join(', ')})`);
  const before = identityOf(w.set());
  const { pre, res } = await confirm(w, [{ def: ROW, plans: newPlans }]);
  const p = pre.sets[0];
  ok(p.counts.update === MEMBERS && p.counts.add === 0 && p.counts.drop === 0 && p.renames.length === 0 && !p.blockers.length && !p.replacements.length,
    `switch5435/dry run: all ${MEMBERS} members read update, none added, dropped, renamed or replaced, nothing refused (${JSON.stringify(p.counts)}, ${p.blockers.join('; ') || 'no blockers'}, ${p.replacements.length} replacements)`);
  ok(applyVerdict(res).ok, `switch5435/verdict: ${applyVerdict(res).headline} (${applyVerdict(res).lines.slice(0, 2).join(' | ').slice(0, 240)})`);
  const after = identityOf(w.set());
  const movedMembers = [...before.members].filter(([name, b]) => after.members.get(name)?.key !== b.key || after.members.get(name)?.id !== b.id).map(([n]) => n);
  ok(JSON.stringify(after.set) === JSON.stringify(before.set) && movedMembers.length === 0 && after.members.size === MEMBERS,
    `switch5435/members kept: the set and all ${MEMBERS} members keep their keys and ids (${movedMembers.join('; ') || 'none moved'})`);
  // LIFTED, NOT REBUILT (#5466): the label and the control cell leave `content` with their ids, the label into the text
  // column the update inserts and the control cell up to the row; the nested switch goes with its cell. Only the removed
  // `content` frame itself loses its id, once per member. Read off the shim's nodes by id. Mutation: `lifts` returning
  // an empty map → `switch5435/kept` (the 16 nodes of #5435's reflow rebuilt again).
  const lost: string[] = [], outside: string[] = [], frames: string[] = [];
  for (const [name, b] of before.members) {
    const now = new Set([...(after.members.get(name)?.kids.values() ?? [])]);
    for (const [path, id] of b.kids) if (!now.has(id)) (/^content#\d+$/.test(path) ? frames : /^content#\d+\//.test(path) ? lost : outside).push(`${name}: ${path}`);
  }
  ok(outside.length === 0 && lost.length === 0 && frames.length === MEMBERS,
    `switch5435/kept: every node keeps its id but the removed content frame, once per member; the label, the control cell and the nested switch are lifted out of it (outside lost: ${outside.slice(0, 2).join('; ') || 'none'}; under content lost: ${lost.length}${lost.length ? `, ${lost.slice(0, 3).join('; ')}` : ''}; frames removed: ${frames.length})`);
  // THE MOVES, as the dry run lists them (#5466): two per member, the label into the text column and the control cell up
  // to the row, each kept; neither is listed as removed, nor its new place as added. Typed here from the issue.
  const moveOf = (part: string) => p.changes.find((c) => c.part === part && c.field === 'moves into');
  const liftLines = [moveOf('content/label'), moveOf('content/controlCell')].map((c) => [c?.to, c?.members]);
  const addedAt = p.changes.filter((c) => c.field === 'children' && c.to === 'present' && (c.part === 'controlCell' || c.part === 'textStack/label'));
  const removedUnder = p.changes.filter((c) => /^content\//.test(c.part) && /removed/.test(c.to));
  ok(JSON.stringify(liftLines) === JSON.stringify([['textStack', MEMBERS], ['.', MEMBERS]]) && !addedAt.length && !removedUnder.length,
    `switch5435/dry run lifts: the label moves into textStack and the control cell up to the member, on all ${MEMBERS}, none removed and added (${JSON.stringify(p.changes.map((c) => [c.part, c.field, c.to, c.members]))})`);
  // NOTHING IS REBUILT HERE, SO NOTHING WARNS (#5466, owner decision C): every child of the removed frame is lifted, and
  // the frame itself is removed for good. Mutation: every layer in a removed frame read as rebuilt → `switch5435/rebuild silent`.
  ok(p.rebuiltLayers === undefined && !previewVerdict(pre).lines.some((l) => /Rebuilt with a new id/.test(l)) && !('rebuilds' in checkedSetOf(p, ROW)),
    `switch5435/rebuild silent: with every layer lifted, the dry run warns of no rebuild, in its lines or on the set's row (${JSON.stringify(p.rebuiltLayers ?? null)})`);
  const shape = membersOf(w.set()).filter((m) => {
    const t = childNamed(m, 'textStack');
    return !(JSON.stringify(kids(m)) === '["textStack","controlCell"]' && m.counterAxisAlignItems === 'CENTER' && m.primaryAxisAlignItems === 'SPACE_BETWEEN'
      && JSON.stringify(kids(t)) === '["label","description"]' && childNamed(t, 'description').visible === false);
  });
  ok(shape.length === 0, `switch5435/structure: every member's row holds [textStack, controlCell], centered and space-between, the text column [label, description], the description hidden (${shape.slice(0, 2).map((m) => `${String(m.name)}: ${String(m.primaryAxisAlignItems)} [${kids(m).join(', ')}]`).join('; ') || `all ${MEMBERS}`})`);
  const defs = w.set().componentPropertyDefinitions as Record<string, { type: string; defaultValue?: unknown }>;
  const bool = Object.entries(defs).find(([k, d]) => d.type === 'BOOLEAN' && /^description/.test(k));
  const text = Object.entries(defs).find(([k, d]) => d.type === 'TEXT' && /^↳ description text/.test(k));
  ok(!!bool && bool[1].defaultValue === false && !!text, `switch5435/description: the set gains a description boolean, off by default, and its text property (${JSON.stringify(Object.keys(defs))})`);
  const post = (await previewUpdate(w.host, [{ def: ROW, plans: newPlans }])).sets[0];
  ok(post.counts.current === MEMBERS && post.handEdits.length === 0, `switch5435/current: the next dry run reads all ${MEMBERS} current (${JSON.stringify(post.counts)})`);

  // A LABEL A DESIGNER EDITED IS NOT LIFTED (#5466): the edit rule reads the OLD path, `content/label`, so that member's
  // label is rebuilt in the text column with `content` (here under Overwrite, which rebuilds as asked) while its control
  // cell is still lifted, and the other members lift both. The dry run says the same before the apply. Mutation: the
  // rule read at the new path → `switch5435/edited`.
  const e = await world(ROW, figmaAnatomySet(old, { swapTarget: SWAP_TARGET }), {
    extraVars: newPlans.flatMap((q) => [...planBoundVars(q.root), ...planPaintVars(q.root)]),
    extraStyles: newPlans.flatMap((q) => planTextStyles(q.root)),
  });
  const m0 = membersOf(e.set())[0];
  const oldLabel = childNamed(childNamed(m0, 'content'), 'label'), oldCell = childNamed(childNamed(m0, 'content'), 'controlCell');
  (oldLabel as unknown as { opacity: number }).opacity = 0.5;
  const labelIds = membersOf(e.set()).slice(1).map((x) => String(childNamed(childNamed(x, 'content'), 'label').id));
  const ePre = await previewUpdate(e.host, [{ def: ROW, plans: newPlans }]);
  const ep = ePre.sets[0];
  const eMoves = ['content/label', 'content/controlCell'].map((part) => ep.changes.find((c) => c.part === part && c.field === 'moves into')?.members);
  const eEdits = ep.handEdits.filter((h) => h.member === String(m0.name)).map((h) => h.path);
  // A NAME IN TWO PLACES (#5466): which layer is rebuilt is read by where it is, not by its name alone. Both read the set
  // before the write, its records left out so no edit keeps a label from lifting. (1) The plan also builds a second `label`,
  // deeper in the new text column: the file's label still lifts, so nothing warns. (2) The file holds a second `label`
  // deeper in the removed frame: it is only removed, since the plan's label is the one lifted. Mutations: `rebuiltIn`
  // ignoring `movedFrom` → `rebuild/lifted beside a new twin`; `freshParts` ignoring `landed` → `rebuild/removed twin`.
  const view = await readSetView(e.set() as never), ports = await hostPorts(e.host as unknown as UpdateHost);
  const bare = { ...view, members: view.members.map((m) => ({ ...m, baseline: null })) };
  const twinPlans = newPlans.map((q) => {
    const c = JSON.parse(JSON.stringify(q)) as AnatomyPlan;
    const stack = planChild(c.root, 'textStack') as unknown as { children: { name: string; children?: unknown[] }[] };
    stack.children.push({ ...JSON.parse(JSON.stringify(stack)), name: 'inner', children: [JSON.parse(JSON.stringify(stack.children.find((x) => x.name === 'label')))] });
    return c;
  });
  const lifted = (p: { changes: { part: string; field: string; members: number }[] }) => p.changes.find((c) => c.part === 'content/label' && c.field === 'moves into')?.members;
  const twin = dryRunSet(ROW, twinPlans, bare as never, ports);
  ok(lifted(twin) === MEMBERS && twin.rebuiltLayers === undefined, `rebuild/lifted beside a new twin: a label the update lifts is not warned of when the plan also builds another of its name (lifted on ${lifted(twin)}; ${JSON.stringify(twin.rebuiltLayers ?? null)})`);
  const deep = { ...bare, members: bare.members.map((m) => {
    const snap = JSON.parse(JSON.stringify(m.snap)) as { children: { name: string; children: { name: string }[] }[] };
    const box = snap.children.find((k) => k.name === 'content')!;
    box.children.push({ ...JSON.parse(JSON.stringify(box)), name: 'inner', children: [JSON.parse(JSON.stringify(box.children.find((k) => k.name === 'label')))] });
    return { ...m, snap };
  }) };
  const gone = dryRunSet(ROW, newPlans, deep as never, ports);
  ok(lifted(gone) === MEMBERS && gone.rebuiltLayers === undefined, `rebuild/removed twin: a second label deeper in the removed frame is removed, not rebuilt, when the first is the one lifted (lifted on ${lifted(gone)}; ${JSON.stringify(gone.rebuiltLayers ?? null)})`);
  await applyUpdate(e.host, e.api as any, [{ def: ROW, plans: newPlans }], previewHashOf(ePre), { choices: { handEdits: 'overwrite' } });
  const n0 = membersOf(e.set())[0];
  const nowLabel = childNamed(childNamed(n0, 'textStack'), 'label');
  const others = membersOf(e.set()).slice(1).map((x) => String(childNamed(childNamed(x, 'textStack'), 'label')?.id));
  ok(JSON.stringify(eEdits) === JSON.stringify(['content/label']) && JSON.stringify(eMoves) === JSON.stringify([MEMBERS - 1, MEMBERS])
    && !!nowLabel && String(nowLabel.id) !== String(oldLabel.id) && ![...idsUnder(n0).values()].includes(String(oldLabel.id))
    && String(childNamed(n0, 'controlCell')?.id) === String(oldCell.id) && JSON.stringify(others) === JSON.stringify(labelIds),
    `switch5435/edited: with content/label edited by hand, the dry run lifts that member's control cell but not its label, and the apply rebuilds the label and keeps the cell by id; the other ${MEMBERS - 1} lift both (edits ${JSON.stringify(eEdits)}; moves ${JSON.stringify(eMoves)}; label ${String(oldLabel.id)} → ${String(nowLabel?.id)}; cell ${String(oldCell.id)} → ${String(childNamed(n0, 'controlCell')?.id)}; others changed ${others.filter((id, i) => id !== labelIds[i]).length})`);

  // THE WARNING (#5466, owner decision C): that one label is the only layer rebuilt, and the dry run said so before the
  // write, naming the set and the layer, in its lines (Activity's and the agent's) and on the set's row, and that it is
  // rebuilt only if the edit is overwritten. The sentence is the owner's, typed here. Mutation: `rebuiltIn` finding nothing → `switch5435/rebuild warned`.
  const WARN = 'content/label (1 variant, if overwritten) · Rebuilt with a new id: overrides on placed instances may reset.';
  const warned = previewVerdict(ePre).lines.filter((l) => /Rebuilt with a new id/.test(l));
  ok(JSON.stringify(ep.rebuiltLayers) === JSON.stringify([{ path: 'content/label', members: 1, ifOverwritten: 1 }]) && JSON.stringify(warned) === JSON.stringify([`${ep.set} · ${WARN}`])
    && previewVerdict(ePre).summary.includes(WARN) && checkedSetOf(ep, ROW).rebuilds === WARN,
    `switch5435/rebuild warned: the dry run names the one layer the apply rebuilds with a new id, in its lines and on the set's row (${JSON.stringify(ep.rebuiltLayers ?? null)}; ${warned.join(' | ') || 'no line'})`);

  // THE LIFT RULE ITSELF (#5466), on hand-built inputs whose answers are known in advance (docs/34). Each case is one
  // guard of `lifts`; dropping that guard fails its line by name.
  const got = (x: Map<string, string>) => JSON.stringify([...x]);
  const plan = [{ name: 'stack', type: 'FRAME', children: [{ name: 'a', type: 'TEXT' }] }, { name: 'b', type: 'FRAME' }];
  const box = (kids: string[]) => ({ name: 'box', type: 'FRAME', children: kids.map((k) => ({ name: k })) });
  const cases: [string, Map<string, string>, string, string][] = [
    ['lifts', lifts(plan, [box(['a', 'b'])]), '[["box/a","stack"],["box/b","."]]', 'a child the gained frame names moves into it, one the node names moves up'],
    ['lifts once', lifts(plan, [box(['a', 'b']), { name: 'b', type: 'FRAME' }]), '[["box/a","stack"]]', 'a name the node already holds is not lifted, since picking one would be order deciding'],
    ['lifts kept frame', lifts([...plan, { name: 'box', type: 'FRAME' }], [box(['a', 'b'])]), '[]', 'a frame the plan still has gives up nothing'],
    ['lifts claimed', lifts([...plan, { name: 'more', type: 'FRAME', children: [{ name: 'a', type: 'TEXT' }] }], [box(['a', 'b'])]), '[["box/b","."]]', 'a name two plan targets claim stays'],
    ['lifts swap', lifts([{ name: 's', type: 'INSTANCE_SWAP' }], [box(['s'])]), '[]', 'an INSTANCE_SWAP is never lifted'],
    ['lifts edited', lifts(plan, [box(['a', 'b'])], new Set(['row/box/a/inner', 'row/b']), 'row'), '[["box/b","."]]', 'an edit under a child\'s old path keeps it out, an edit at its new path does not'],
    ['lifts frame only', lifts(plan, [{ ...box(['a', 'b']), type: 'GROUP' }]), '[]', 'only a FRAME the plan drops gives up its children'],
  ];
  for (const [tag, m, want, says] of cases) ok(got(m) === want, `switch5435/${tag}: ${says} (${got(m)})`);
}

section('rebuild warning — what the check names is what a real write rebuilds (#5466)');
// Each case builds a file on the shim, reads the check's warning, applies the update, and compares the warning with the
// layers whose ids the write changed, read off the shim's nodes by the test and never by the plan code. The plans are
// Switch.Row's, reshaped per case: 4 members. Expected paths and counts are typed here.
{
  const ROW = 'switch-row', ALL = 4;
  type P = { name: string; type: string; children: P[] } & Record<string, unknown>;
  const plans = plansOf(ROW);
  const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
  /** Today's plans, each member's root children replaced by `shape`, which is handed a fresh copy of the row's parts. */
  const reshape = (shape: (parts: { label: P; description: P; cell: P; control: P; stack: P }, frame: (name: string, children: P[]) => P, text: (name: string) => P) => P[]): AnatomyPlan[] => plans.map((q) => {
    const c = copy(q);
    const stack = planChild(c.root, 'textStack') as unknown as P, cell = planChild(c.root, 'controlCell') as unknown as P;
    const label = stack.children.find((x) => x.name === 'label')!, description = stack.children.find((x) => x.name === 'description')!;
    const text = (name: string): P => { const t = copy(label); delete t.propertyRef; return { ...t, name }; };
    (c.root as unknown as P).children = shape({ label, description, cell, control: cell.children[0], stack }, (name, children) => ({ ...copy(stack), name, children }), text);
    return c;
  });
  const fileOf = (file: AnatomyPlan[], next: AnatomyPlan[]) => world(ROW, file, {
    extraVars: next.flatMap((q) => [...planBoundVars(q.root), ...planPaintVars(q.root)]), extraStyles: next.flatMap((q) => planTextStyles(q.root)),
    extraComps: next.flatMap((q) => planComps(q.root)) });
  /** The layers a write rebuilt: each whose id is gone from its member while a layer of its name there has an id it did
   *  not have, by the path it had, with how many members. A layer under a rebuilt one goes with it. */
  const rebuiltBy = (before: ReturnType<typeof identityOf>, after: ReturnType<typeof identityOf>): Record<string, number> => {
    const out: Record<string, number> = {};
    for (const [name, b] of before.members) {
      const now = after.members.get(name)!.kids, had = new Set(b.kids.values()), has = new Set(now.values());
      const leaf = (path: string): string => path.replace(/#\d+$/, '').split('/').pop()!;
      const fresh = new Set([...now].filter(([, id]) => !had.has(id)).map(([path]) => leaf(path)));
      const gone = [...b.kids].filter(([path, id]) => !has.has(id) && fresh.has(leaf(path))).map(([path]) => path);
      for (const path of gone.filter((x) => !gone.some((g) => x.startsWith(`${g}/`)))) { const k = path.replace(/#\d+/g, ''); out[k] = (out[k] ?? 0) + 1; }
    }
    return out;
  };
  const sorted = (x: Record<string, number>): string => JSON.stringify(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1)));
  const warnedOf = (p: { rebuiltLayers?: { path: string; members: number }[] }): Record<string, number> => Object.fromEntries((p.rebuiltLayers ?? []).map((x) => [x.path, x.members]));
  const lineOf = (pre: Awaited<ReturnType<typeof previewUpdate>>): string => previewVerdict(pre).lines.filter((l) => /Rebuilt with a new id/.test(l)).join(' | ');
  const run = async (w: World, next: AnatomyPlan[], handEdits: 'keep' | 'accept' | 'overwrite') => {
    const t = [{ def: ROW, plans: next }];
    const before = identityOf(w.set()), pre = await previewUpdate(w.host, t);
    const res = await applyUpdate(w.host, w.api as any, t, previewHashOf(pre), { choices: { handEdits } });
    return { pre, p: pre.sets[0], res, did: rebuiltBy(before, identityOf(w.set())), same: JSON.stringify([...identityOf(w.set()).members].map(([k, m]) => [k, m.id, [...m.kids]])) === JSON.stringify([...before.members].map(([k, m]) => [k, m.id, [...m.kids]])) };
  };
  const TAIL = ' · Rebuilt with a new id: overrides on placed instances may reset.';
  const LINE = (layers: string): string => `switch-row · ${layers}${TAIL}`;

  // ---- the shape alone, no hand edit: [tag, the file, the update, what the write rebuilds, what it proves]
  const cases: [string, AnatomyPlan[], AnatomyPlan[], Record<string, number>, string][] = [
    // S1. Mutation: `freshParts` skipping a part whose type changes → this arm.
    ['type change takes a layer in', reshape(({ label, cell }, _f, text) => [text('textStack'), label, cell]), plans, { textStack: ALL, label: ALL },
      'a part that changes type is rebuilt, and so is the layer it takes in from elsewhere'],
    // S2. Mutation: `movesOf` not walking a node it moves → these three.
    ['lifted, gains a frame', reshape(({ label, cell }, f) => [f('content', [label, cell])]), reshape(({ stack, cell, control }, f) => [stack, { ...cell, children: [f('wrap', [control])] }]), {},
      'a layer inside a lifted one, moved into a frame gained there, keeps its id and is not warned of'],
    ['lifted, loses a frame', reshape(({ label, cell, control }, f) => [f('content', [label, { ...cell, children: [f('wrap', [control])] }])]), plans, {},
      'a layer inside a lifted one, lifted out of a frame lost there, keeps its id and is not warned of'],
    ['moved in, gains a frame', reshape(({ stack, cell }) => [stack, cell]), reshape(({ stack, cell, control }, f) => [stack, f('group', [{ ...cell, children: [f('wrap', [control])] }])]), {},
      'the same inside a layer moved into a frame the plan inserts'],
    // THE PATH IS THE FILE'S (S2), and the review's mutation 7: `freshParts` not run over the moved layers → this arm.
    // Extras inside a moved layer read at its new place → this arm.
    ['rebuilt inside a lifted layer', reshape(({ label, cell, control }, f) => [f('content', [label, { ...cell, children: [f('outer', [f('inner', [control])])] }])]), plans, { 'content/controlCell/outer/inner/control': ALL },
      'a layer two levels down in a lifted one is rebuilt, named by its path in the file'],
    // Mutation: a replaced part inside a moved layer named by its new place → this arm.
    ['replaced inside a lifted layer', reshape(({ label, cell }, f, text) => [f('content', [label, { ...cell, children: [text('control')] }])]), plans, { 'content/controlCell/control': ALL },
      'a layer that changes type inside a lifted one is named by its path in the file'],
  ];
  for (const [tag, file, next, want, says] of cases) {
    const r = await run(await fileOf(file, next), next, 'keep');
    const post = applyVerdict(r.res);
    ok(post.ok && sorted(r.did) === sorted(want) && sorted(warnedOf(r.p)) === sorted(r.did) && !r.p.rebuiltLayers?.some((x) => x.ifOverwritten),
      `rebuild write/${tag}: ${says} (the write rebuilt ${sorted(r.did)}; warned ${sorted(warnedOf(r.p))}; ${post.headline})`);
  }

  // THE MOVE INSIDE A MOVE IS LISTED, by its path in the file, and its new place is not listed as added. Mutations: the
  // inner move read from its new place → `rebuild write/move listed`; the landing filter kept to the root's own → the same.
  {
    const [, file, next] = cases.find(([tag]) => tag === 'lifted, loses a frame')!;
    const { p } = await run(await fileOf(file, next), next, 'keep');
    const moved = p.changes.filter((c) => c.field === 'moves into').map((c) => [c.part, c.to, c.members]);
    const added = p.changes.filter((c) => c.field === 'children' && c.to === 'present').map((c) => c.part);
    ok(JSON.stringify(moved) === JSON.stringify([['content/label', 'textStack', ALL], ['content/controlCell', '.', ALL], ['content/controlCell/wrap/control', 'controlCell', ALL]]) && !added.includes('controlCell/control'),
      `rebuild write/move listed: a layer lifted inside a lifted one is listed as a move from its path in the file, not as added (${JSON.stringify(moved)}; added ${JSON.stringify(added)})`);
  }

  // ---- the cap: 10 layers change type; the line names 8 and counts the other 2. Review's mutation 8: the cap dropped → this arm.
  {
    const ten = Array.from({ length: 10 }, (_, i) => `part${i}`);
    const next = reshape(({ stack, cell }, f) => [stack, cell, ...ten.map((x) => f(x, []))]);
    const r = await run(await fileOf(reshape(({ stack, cell }, _f, text) => [stack, cell, ...ten.map((x) => text(x))]), next), next, 'keep');
    ok(sorted(r.did) === sorted(Object.fromEntries(ten.map((x) => [x, ALL]))) && sorted(warnedOf(r.p)) === sorted(r.did)
      && lineOf(r.pre) === LINE(`${ten.slice(0, 8).map((x) => `${x} (4 variants)`).join(', ')} and 2 more layers`),
      `rebuild write/cap: the write rebuilds 10 layers; the data names all 10, the line 8 and "2 more layers" (${sorted(r.did)}; ${lineOf(r.pre)})`);
  }

  // ---- a variant edited by hand (the review's Q2, option B): the check runs before the choice, so it says "if
  // overwritten", and each choice does what it says. Then the set whose updates the run turned off (M1).
  const old = reshape(({ label, cell }, f) => [f('content', [label, cell])]);
  const editLabel = (w: World): string => { const m = membersOf(w.set())[0]; (childNamed(childNamed(m, 'content'), 'label') as unknown as { opacity: number }).opacity = 0.5; return String(m.name); };
  for (const choice of ['keep', 'accept', 'overwrite'] as const) {
    const w = await fileOf(old, plans);
    editLabel(w);
    const r = await run(w, plans, choice);
    // Mutations: the "if overwritten" words dropped, or `ifOverwritten` never counted → these arms.
    ok(lineOf(r.pre) === LINE('content/label (1 variant, if overwritten)') && sorted(r.did) === sorted(choice === 'overwrite' ? { 'content/label': 1 } : {}),
      `rebuild write/edited, ${choice}: a label edited by hand is warned of as rebuilt only if overwritten, and ${choice === 'overwrite' ? 'is' : 'is not'} (the write rebuilt ${sorted(r.did)}; ${lineOf(r.pre)})`);
    if (choice !== 'keep') continue;
    // M1. The run above left the edited variant and turned the set's updates off. The check says so and warns of nothing,
    // and a run changes no id, whatever its choice. Mutation: the updates-off guard on `rebuiltLayers` dropped → this arm.
    const again = await run(w, plans, 'overwrite');
    ok(!!again.p.updatesOff && again.same && lineOf(again.pre) === '' && again.p.rebuiltLayers === undefined && !('rebuilds' in checkedSetOf(again.p, ROW)),
      `rebuild write/updates off: a set whose updates are off warns of nothing, in its lines, its data or its row, and Overwrite changes no id (updates off: ${String(again.p.updatesOff)}; ids ${again.same ? 'unchanged' : 'changed'}; ${lineOf(again.pre) || 'no line'}; ${JSON.stringify(again.p.rebuiltLayers ?? null)})`);
  }
  // One layer rebuilt on every variant, one of them edited by hand: the line counts both.
  for (const choice of ['keep', 'overwrite'] as const) {
    const w = await fileOf(reshape(({ stack, cell }, _f, text) => [stack, { ...cell, children: [text('control')] }]), plans);
    (childNamed(childNamed(membersOf(w.set())[0], 'textStack'), 'label') as unknown as { opacity: number }).opacity = 0.5;
    const r = await run(w, plans, choice);
    ok(lineOf(r.pre) === LINE('controlCell/control (4 variants, 1 if overwritten)') && sorted(r.did) === sorted({ 'controlCell/control': choice === 'overwrite' ? 4 : 3 }),
      `rebuild write/some edited, ${choice}: with 1 of 4 variants edited by hand, the line says so, and the write rebuilds the layer on ${choice === 'overwrite' ? 4 : 3} (the write rebuilt ${sorted(r.did)}; ${lineOf(r.pre)})`);
  }
  // A DAMAGED VARIANT reads "to update" though it has a hand edit, and Keep still skips it when the update would lose that
  // edit (#2673). Mutation: `ifOverwritten` read from the hand-edited state alone → this arm.
  {
    const w = await fileOf(old, plans);
    const name = editLabel(w);
    const view = await readSetView(w.set() as never), ports = await hostPorts(w.host as unknown as UpdateHost);
    const odd = { ...view, members: view.members.map((m) => (m.name === name ? { ...m, drawn: [{ part: 'content/controlCell', field: 'height', file: '1', want: '2' }] } : m)) };
    const p = dryRunSet(ROW, plans, odd as never, ports);
    ok(p.states.find((x) => x.member === name)?.state === 'update' && JSON.stringify(p.rebuiltLayers) === JSON.stringify([{ path: 'content/label', members: 1, ifOverwritten: 1 }]),
      `rebuild write/damaged and edited: a damaged variant whose edited label would be lost is rebuilt only if overwritten (${JSON.stringify(p.rebuiltLayers ?? null)}; ${p.states.find((x) => x.member === name)?.state})`);
  }
}

/* ── accordion header row (#2594) ────────────────────────────────────────────────────────────────────── */
section('accordion — a set built before the header row (#2594, owner Q276 A) takes the row in place, every member kept');
{
  // THE FILE AS A BUILD AT MAIN BEFORE #2594 LEFT IT: the header top-aligned, holding the indicators and the title
  // directly with the gap on itself, and no `titleRow`. Reconstructed from today's def by putting those facts back,
  // so the subject is the real def's projection on both sides (as `image` above does).
  const ACC = 'accordion';
  const now = componentDefs.find((x) => x.id === ACC)!;
  const { titleRow, ...restParts } = now.anatomy.parts;
  const before2594 = {
    ...now,
    anatomy: { ...now.anatomy, parts: { ...restParts, header: { ...now.anatomy.parts.header, layout: { ...now.anatomy.parts.header.layout!, align: 'start' }, gap: titleRow.gap, children: [...titleRow.children!, 'focusRing'] } } },
  } as typeof now;
  const oldPlans = figmaAnatomySet(before2594, { swapTarget: SWAP_TARGET });
  const newPlans = plansOf(ACC);
  const w = await world(ACC, oldPlans);
  const header = (m: Node): Node => childNamed(m, 'header');
  const kids = (n: Node | undefined): string[] => ((n?.children as Node[] | undefined) ?? []).map((c) => String(c.name));
  ok(membersOf(w.set()).length === 48 && membersOf(w.set()).every((m) => !childNamed(header(m), 'titleRow') && kids(header(m)).includes('titleBox') && header(m).counterAxisAlignItems === 'MIN'),
    `premise: the file holds 48 members built before #2594, each header top-aligned and holding the title directly (${kids(header(membersOf(w.set())[0])).join(', ')}; ${String(header(membersOf(w.set())[0]).counterAxisAlignItems)})`);
  const before = identityOf(w.set());
  const keptIds = (m: Node) => ({ header: String(header(m).id), divider: String(childNamed(m, 'divider')?.id) });
  const beforeKept = new Map(membersOf(w.set()).map((m) => [String(m.name), keptIds(m)] as const));
  const { pre, res } = await confirm(w, [{ def: ACC, plans: newPlans }]);
  const p = pre.sets[0];
  ok(p.counts.update === 48 && p.counts.add === 0 && p.counts.drop === 0 && p.renames.length === 0 && !p.blockers.length && !p.replacements.length,
    `acc/dry run: all 48 members read update, none added, dropped, renamed or replaced, and nothing refused (${JSON.stringify(p.counts)}, ${p.blockers.join('; ') || 'no blockers'}, ${p.replacements.length} replacements)`);
  ok(p.changes.some((c) => c.part === 'header' && c.field === 'counterAxisAlignItems' && c.from === 'MIN' && c.to === 'CENTER' && c.members === 48) && p.changes.some((c) => c.part === 'header/titleRow' && c.field === 'children' && c.to === 'present'),
    `acc/dry run: the header's centering and the added row are named differences (${JSON.stringify(p.changes.map((c) => [c.part, c.field, c.members])).slice(0, 240)})`);
  // THE MOVES, as the dry run lists them (#2595): the indicators and the title move into the row and are kept, never
  // listed as removed. Typed here from the def's anatomy (the leading or trailing indicator on half the members each,
  // the title on all 48) and the issue's option A wording.
  const lines = previewVerdict(pre).lines;
  const moveLines = ['header/leadingIndicator', 'header/titleBox', 'header/trailingIndicator'].map((part) => p.changes.find((c) => c.part === part));
  ok(JSON.stringify(moveLines.map((c) => [c?.field, c?.to, c?.members])) === JSON.stringify([['moves into', 'header/titleRow', 24], ['moves into', 'header/titleRow', 48], ['moves into', 'header/titleRow', 24]])
    && lines.includes('accordion · header/titleBox · moves into header/titleRow, kept (48 variants).')
    && lines.includes('accordion · header/leadingIndicator · moves into header/titleRow, kept (24 variants).')
    && !p.changes.some((c) => /removed/.test(c.to)),
    `acc/dry run moves: the indicators and the title are listed as moving into the row, kept, and nothing as removed (${JSON.stringify(p.changes.map((c) => [c.part, c.field, c.to, c.members]))})`);
  const v = applyVerdict(res);
  ok(v.ok, `acc/verdict: ${v.headline} (${v.lines.slice(0, 2).join(' | ').slice(0, 240)})`);
  const after = identityOf(w.set());
  ok(JSON.stringify(after.set) === JSON.stringify(before.set), 'acc/set kept: the set keeps its key and id');
  const moved = [...before.members].filter(([name, b]) => after.members.get(name)?.key !== b.key || after.members.get(name)?.id !== b.id).map(([n]) => n);
  ok(moved.length === 0 && after.members.size === 48, `acc/members kept: all 48 members keep their keys and ids (${moved.join('; ') || 'none moved'})`);
  const lostHost = membersOf(w.set()).filter((m) => JSON.stringify(keptIds(m)) !== JSON.stringify(beforeKept.get(String(m.name)))).map((m) => String(m.name));
  ok(lostHost.length === 0, `acc/header kept: each member's header and Divider keep their node ids; the row is added inside the header in place (${lostHost.slice(0, 2).join('; ') || 'all 48'})`);
  // The new structure, read off the shim's nodes: the header centers one row, and the row holds the indicator and
  // the title, top-aligned. Typed here from Q276 A.
  const shape = membersOf(w.set()).map((m) => {
    const h = header(m), row = childNamed(h, 'titleRow');
    const side = /icon position=leading/.test(String(m.name)) ? 'leadingIndicator' : 'trailingIndicator';
    const want = side === 'leadingIndicator' ? ['leadingIndicator', 'titleBox'] : ['titleBox', 'trailingIndicator'];
    return { m: String(m.name), ok: h.counterAxisAlignItems === 'CENTER' && !!row && row.counterAxisAlignItems === 'MIN' && JSON.stringify(kids(row)) === JSON.stringify(want) && !kids(h).includes('titleBox') && !kids(h).includes(side), got: `${String(h.counterAxisAlignItems)} [${kids(h).join(', ')}] / ${String(row?.counterAxisAlignItems)} [${kids(row).join(', ')}]` };
  });
  ok(shape.every((x) => x.ok), `acc/structure: every header is centered and holds the row, which holds the indicator and the title top-aligned (${shape.filter((x) => !x.ok).slice(0, 2).map((x) => `${x.m}: ${x.got}`).join('; ') || 'all 48'})`);
  const post = (await previewUpdate(w.host, [{ def: ACC, plans: newPlans }])).sets[0];
  ok(post.counts.current === 48 && post.handEdits.length === 0, `acc/current: the next dry run reads all 48 current (${JSON.stringify(post.counts)})`);
  // MOVED, NOT REBUILT (#2595): the indicators and the title move into the row the update inserts, so every node in
  // them, their nested glyph instances included, keeps its id, now under the row. A placed instance's override on
  // them carries over. Read off the shim's nodes by id. Mutations: the executor offering a new frame no children
  // (`offer` empty) → `acc/moved children`, `acc/agree`, `acc/edited agree`; the dry run listing no moves →
  // `acc/dry run moves`, `acc/edited dry run`.
  const lost: string[] = [];
  for (const [name, b] of before.members) {
    const was = [...b.kids].filter(([path]) => /^header#0\/(titleBox|leadingIndicator|trailingIndicator)#/.test(path));
    const underRow = new Set([...(after.members.get(name)?.kids ?? [])].filter(([path]) => /^header#0\/titleRow#\d+\//.test(path)).map(([, id]) => id));
    if (!was.length || !was.every(([, id]) => underRow.has(id))) lost.push(`${name}: ${was.filter(([, id]) => !underRow.has(id)).map(([path]) => path).slice(0, 2).join(', ') || 'nothing to move'}`);
  }
  ok(lost.length === 0, `acc/moved children: the indicator and the title, and every node in them, keep their ids under the row (${lost.slice(0, 2).join('; ') || 'all 48'})`);
  // THE DRY RUN SAID SO: no node under a part the dry run listed as moving was removed. Counted off the shim's own
  // removals, by id.
  const movedIds = new Set([...before.members.values()].flatMap((b) => [...b.kids].filter(([path]) => /^header#0\/(titleBox|leadingIndicator|trailingIndicator)#/.test(path)).map(([, id]) => id)));
  const gone = (w.api._removed as Node[]).filter((x) => movedIds.has(String(x.id)));
  ok(movedIds.size > 0 && gone.length === 0, `acc/agree: the apply removed none of the ${movedIds.size} nodes the dry run listed as moving (${gone.slice(0, 3).map((x) => `${String(x.name)} ${String(x.id)}`).join(', ') || 'none removed'})`);
  // ADOPTED, NOT RE-CREATED, ONCE THERE: a later update (here an executor revision bump, every member out of date
  // with nothing else moved) pairs the row the first update added, and every node under it keeps its id.
  for (const m of membersOf(w.set())) {
    const st = (m.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY);
    (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, STAMP_KEY, st.replace(/\|[^|]*$/, '|0'));
  }
  const rowIds = (m: Node): string => JSON.stringify([...idsUnder(childNamed(header(m), 'titleRow'))]);
  const beforeRow = new Map(membersOf(w.set()).map((m) => [String(m.name), rowIds(m)] as const));
  const again = await confirm(w, [{ def: ACC, plans: newPlans }]);
  ok(again.pre.sets[0].counts.update === 48 && applyVerdict(again.res).ok, `acc/again: a revision bump reads all 48 out of date and updates them (${JSON.stringify(again.pre.sets[0].counts)}; ${applyVerdict(again.res).headline})`);
  const reRow = membersOf(w.set()).filter((m) => rowIds(m) !== beforeRow.get(String(m.name))).map((m) => String(m.name));
  ok(reRow.length === 0, `acc/row adopted: a later update keeps the row and every node under it, by id, on every member (${reRow.slice(0, 2).join('; ') || 'all 48'})`);
}
// A NODE A DESIGNER EDITED IS NOT MOVED (#2595): the move is decided before the hand-edit choice is made, so a node
// with a hand edit at or under it is left out of the moves whatever the choice. The dry run lists it as removed on that
// member and moved on the rest. Twice: an edit ON the moved node, and one UNDER it (its label), which must block the
// move as surely (#2595 review). Mutations: the executor ignoring `edited` → `acc/edited overwrite agree`; `adoptions`
// dropping its under-a-node arm → `acc/edited under overwrite agree`, `acc/edited under dry run`.
// #2673 (owner decision follows #2956: pending confirmation): REBUILDING THAT NODE WOULD LOSE THE EDIT, so the dry run
// reads it as a conflict the update would lose (`lost`), and under Keep the apply skips the member whole and names
// it, as it skips a layer added by hand. Before, the title was rebuilt in the row without the edit while the verdict
// counted it "kept". Overwrite still rebuilds it, as asked. Mutations: the dry run's `lost` dropped →
// `acc/<edit> lost`, `acc/<edit> keep skipped`, `acc/<edit> keep byte-identical`; the apply's skip dropped →
// `acc/<edit> keep skipped`, `acc/<edit> keep byte-identical`, and the same under accept; the skip limited to Keep →
// `acc/<edit> accept skipped`, `acc/<edit> accept byte-identical`.
const ACC_BEFORE_ROW = (patch: (parts: Record<string, any>) => Record<string, any> = (x) => x) => {
  const now = componentDefs.find((x) => x.id === 'accordion')!;
  const { titleRow, ...restParts } = now.anatomy.parts;
  return {
    ...now,
    anatomy: { ...now.anatomy, parts: patch({ ...restParts, header: { ...now.anatomy.parts.header, layout: { ...now.anatomy.parts.header.layout!, align: 'start' }, gap: titleRow.gap, children: [...titleRow.children!, 'focusRing'] } }) },
  } as typeof now;
};
for (const edit of [
  { tag: 'edited', path: 'header/titleBox', on: (m: Node) => childNamed(childNamed(m, 'header'), 'titleBox'), apply: async (w: any, n: Node) => (n.setBoundVariable as (f: string, v: { id: string }) => void)('itemSpacing', { id: await varIdOf(w, 'space/0') }),
    read: (n: Node) => JSON.stringify((n.boundVariables as Record<string, { id: string }> | undefined)?.itemSpacing?.id ?? null), want: '"V:space/0"' },
  { tag: 'edited under', path: 'header/titleBox/label', on: (m: Node) => childNamed(childNamed(childNamed(m, 'header'), 'titleBox'), 'label'), apply: async (_w: any, n: Node) => { (n as unknown as { opacity: number }).opacity = 0.5; },
    read: (n: Node) => JSON.stringify(n.opacity), want: '0.5' },
]) for (const choice of ['keep', 'accept', 'overwrite'] as const) {
  const ACC = 'accordion';
  const w = await world(ACC, figmaAnatomySet(ACC_BEFORE_ROW(), { swapTarget: SWAP_TARGET }));
  const m = membersOf(w.set())[0];
  await edit.apply(w, edit.on(m));
  const boxId = String(childNamed(childNamed(m, 'header'), 'titleBox').id);
  const others = membersOf(w.set()).slice(1).map((x) => String(childNamed(childNamed(x, 'header'), 'titleBox').id));
  // Under the default choice (keep). The dry run is made before any choice, so it is the same under every one.
  const pre = await previewUpdate(w.host, [{ def: ACC, plans: plansOf(ACC) }]);
  const p = pre.sets[0];
  const edits = p.handEdits.filter((h) => h.member === String(m.name)).map((h) => h.path);
  const move = p.changes.find((c) => c.part === 'header/titleBox' && c.field === 'moves into');
  const removed = p.changes.find((c) => c.part === 'header/titleBox' && /removed/.test(c.to));
  ok(JSON.stringify(edits) === JSON.stringify([edit.path]) && move?.members === 47 && removed?.members === 1 && removed.sample[0] === String(m.name),
    `acc/${edit.tag} dry run: with ${edit.path} edited, the title is listed as removed on its member, moved on the other 47 (${JSON.stringify(edits)}; moves ${move?.members}; removed ${removed?.members} on ${removed?.sample.join(', ')})`);
  const hand = p.handEdits.find((h) => h.member === String(m.name));
  ok(hand?.conflict === true && hand?.lost === true, `acc/${edit.tag} lost: the dry run reads the edit as a conflict the update would lose (${JSON.stringify(hand)})`);
  const res = await applyUpdate(w.host, w.api as any, [{ def: ACC, plans: plansOf(ACC) }], previewHashOf(pre), { choices: { handEdits: choice } });
  const row = (x: Node): Node | undefined => childNamed(childNamed(x, 'header'), 'titleRow');
  const kept = membersOf(w.set()).slice(1).map((x) => String(childNamed(row(x)!, 'titleBox')?.id));
  const mNow = membersOf(w.set())[0];
  if (choice !== 'overwrite') {
    // Keep and Accept alike: Accept keeps the edit and records it, so rebuilding the layer would lose it there too.
    const o = res.outcomes[0];
    const skip = o.skipped.find((k) => k.member === String(mNow.name));
    ok(!o.updated.includes(String(mNow.name)) && skip?.reason === `the update rebuilds a layer edited by hand (${edit.path})` && !o.kept.some((k) => k.member === String(mNow.name)),
      `acc/${edit.tag} ${choice} skipped: under ${choice} the member is skipped and named, never counted as a hand edit kept (${JSON.stringify(skip)}; kept ${JSON.stringify(o.kept)})`);
    const box = childNamed(childNamed(mNow, 'header'), 'titleBox');
    ok(!row(mNow) && String(box?.id) === boxId && edit.read(edit.on(mNow)) === edit.want,
      `acc/${edit.tag} ${choice} byte-identical: the title stays where the designer left it, by id, with the edit as made (${String(box?.id)}; ${box ? edit.read(edit.on(mNow)) : 'gone'})`);
    ok(JSON.stringify(kept) === JSON.stringify(others), `acc/${edit.tag} ${choice} others moved: the other 47 move their title into the row, by id (${kept.filter((id, i) => id !== others[i]).length} changed)`);
  } else {
    const nowBox = String(childNamed(row(mNow)!, 'titleBox')?.id);
    ok(nowBox !== boxId && (w.api._removed as Node[]).some((x) => String(x.id) === boxId) && JSON.stringify(kept) === JSON.stringify(others),
      `acc/${edit.tag} overwrite agree: with ${edit.path} edited, Overwrite rebuilds the title in the row on its member, as the dry run listed it, and moves it, by id, on the other 47 (${boxId} → ${nowBox}; ${kept.filter((id, i) => id !== others[i]).length} others changed)`);
  }
}
{
  // A MOVED NODE IS STILL COMPARED TO ITS PLAN (#2595 review): the dry run diffs each moved subtree at its new path,
  // so a field the apply changes on a moved node is listed beside the move line, never hidden by it. Here the file's
  // title column has no top padding where the plan pads it, so `paddingTop` is a named difference at the title's NEW
  // path on every member. Mutation: the moved subtrees not diffed → `acc/moved diffed`.
  const ACC = 'accordion';
  const w = await world(ACC, figmaAnatomySet(ACC_BEFORE_ROW((parts) => ({ ...parts, titleBox: { ...parts.titleBox, paddingTop: undefined } })), { swapTarget: SWAP_TARGET }));
  const p = (await previewUpdate(w.host, [{ def: ACC, plans: plansOf(ACC) }])).sets[0];
  const field = p.changes.filter((c) => c.part === 'header/titleRow/titleBox' && /paddingTop/.test(`${c.field} ${c.from} ${c.to}`));
  const move = p.changes.find((c) => c.part === 'header/titleBox' && c.field === 'moves into');
  ok(field.length > 0 && field.reduce((a, c) => a + c.members, 0) === 48 && move?.members === 48,
    `acc/moved diffed: the title's missing top padding is listed at its new path on all 48 members, beside its move (${JSON.stringify(field.map((c) => [c.field, c.from, c.to, c.members]))}; moves ${move?.members})`);
}
{
  // THE MOVE RULE ITSELF (#2595 review), on hand-built inputs whose answers are known in advance (docs/34). Each case
  // is one guard of `adoptions`; dropping that guard fails its line by name.
  const row = [{ name: 'row', type: 'FRAME', children: [{ name: 'a', type: 'FRAME' }, { name: 'b', type: 'TEXT' }] }];
  const got = (m: Map<string, string>) => JSON.stringify([...m]);
  ok(got(adoptions(row, ['a', 'b'])) === '[["a","row"],["b","row"]]', `acc/adoptions: both children the new row names move into it (${got(adoptions(row, ['a', 'b']))})`);
  ok(got(adoptions(row, ['a', 'a', 'b'])) === '[["b","row"]]', `acc/adoptions once: a name the file holds twice moves neither, since picking one would be order deciding (${got(adoptions(row, ['a', 'a', 'b']))})`);
  ok(got(adoptions(row, ['a', 'b', 'row'])) === '[]', `acc/adoptions present: a row the file already holds takes nothing (${got(adoptions(row, ['a', 'b', 'row']))})`);
  ok(got(adoptions([...row, { name: 'a', type: 'TEXT' }], ['a', 'b'])) === '[["b","row"]]', `acc/adoptions claimed: a name another plan child claims stays (${got(adoptions([...row, { name: 'a', type: 'TEXT' }], ['a', 'b']))})`);
  ok(got(adoptions(row, ['a', 'b'], new Set(['header/a/inner']), 'header')) === '[["b","row"]]', `acc/adoptions edited under: an edit under a child keeps it out (${got(adoptions(row, ['a', 'b'], new Set(['header/a/inner']), 'header'))})`);
  ok(got(adoptions(row, ['a', 'b'], new Set(['header/ab']), 'header')) === '[["a","row"],["b","row"]]', `acc/adoptions edited prefix: an edit on a sibling whose name merely starts the same blocks nothing (${got(adoptions(row, ['a', 'b'], new Set(['header/ab']), 'header'))})`);
  const swapRow = [{ name: 'row', type: 'FRAME', children: [{ name: 's', type: 'INSTANCE_SWAP' }] }];
  ok(got(adoptions(swapRow, ['s'])) === '[]', `acc/adoptions swap: an INSTANCE_SWAP is never moved, since its host type depends on the file and the dry run cannot read it (${got(adoptions(swapRow, ['s']))})`);
  const slotRow = [{ name: 'row', type: 'CONTENT_SLOT', children: [{ name: 'a', type: 'FRAME' }] }];
  ok(got(adoptions(slotRow, ['a'])) === '[]', `acc/adoptions frame only: only a FRAME the plan inserts is offered children, never another type that carries them (${got(adoptions(slotRow, ['a']))})`);
}

section('spinner sizes — the 16px Spinner is renamed 2x-small in place and an 18px x-small is added (#4017)');
{
  // THE FILE AS A BUILD BEFORE #4017 LEFT IT: four sizes, `spinner/x-small` at 16px. Its width is bound to the variable
  // Apply Theme has since renamed `icon/size/2xs`, so the old def is today's with that one name put back. EXPECTED is
  // typed: a component keeps its id and key, and what it draws in px. The name `spinner/x-small` is in use again, so
  // each state a file can be in is run twice. MUTATIONS: the `reused` ledger entry dropped → `old file`; the width check
  // in `ledgerForMember` dropped → `second update`; `reused` left out of the merge test → `both at 16`.
  const PX = { 'icon/size/2xs': 16, 'icon/size/xs': 18, 'icon/size/sm': 20, 'icon/size/md': 24, 'icon/size/lg': 32 };
  const now = componentDefs.find((x) => x.id === 'spinner')!;
  const { 'size.2x-small': _gone, ...kept } = now.tokens as Record<string, string>;
  const oldDef = { ...now, variants: { ...now.variants, size: ['x-small', 'small', 'medium', 'large'] }, tokens: { ...kept, 'size.x-small': 'icon.size.2xs' } } as typeof now;
  const oldPlans = figmaAnatomySet(oldDef, { swapTarget: SWAP_TARGET });
  const plans = plansOf('spinner');
  const t = { def: 'spinner', plans, single: true };
  const WANT: Record<string, number> = { 'spinner/2x-small': 16, 'spinner/x-small': 18, 'spinner/small': 20, 'spinner/medium': 24, 'spinner/large': 32 };
  const w0 = async (ps: AnatomyPlan[]) => singleWorld(ps, Object.keys(PX), { varPx: PX });
  type SW = Awaited<ReturnType<typeof w0>>;
  const at = (w: SW, name: string): Node => w.comps().find((c) => c.name === name)!;
  // A PLACED INSTANCE, modelled as `dialog size` below models one: it points at its main by node, draws at the main's
  // width, and Figma reaches it from the main through `getInstancesAsync`.
  const place = (w: SW, name: string): Node => {
    const m = at(w, name) as Node & { getInstancesAsync?: () => Promise<Node[]> };
    const i = { type: 'INSTANCE', name, mainComponent: m, get width() { return Number(this.mainComponent.width); }, get height() { return Number(this.mainComponent.height); },
      resize() { /* the widths never differ here */ }, swapComponent(c: Node) { this.mainComponent = c as typeof m; } } as unknown as Node;
    const before = m.getInstancesAsync;
    m.getInstancesAsync = async () => [...(before ? await before() : []), i];
    return i;
  };
  const sizes = (w: SW): string => JSON.stringify(Object.fromEntries(w.comps().map((c) => [String(c.name), Number(c.width)]).sort()));
  const wantSizes = JSON.stringify(Object.fromEntries(Object.entries(WANT).sort()));
  const run = async (w: SW) => {
    const pre = await previewUpdate(w.host, [t]);
    return { p: pre.sets[0], res: await applyUpdate(w.host, w.api as any, [t], previewHashOf(pre)) };
  };
  const settled = async (w: SW, label: string): Promise<void> => {
    const ids = JSON.stringify(w.comps().map((c) => [c.id, c.name, c.width]).sort());
    const { p } = await run(w);
    ok(p.counts.current === 5 && !p.blockers.length && p.moves.length === 0 && JSON.stringify(w.comps().map((c) => [c.id, c.name, c.width]).sort()) === ids,
      `#4017 spinner/${label}, second update: all 5 are current, and nothing is renamed, added or resized (${JSON.stringify(p.counts)}; ${p.blockers.join('; ') || 'no blockers'})`);
  };
  {
    const w = await w0(oldPlans);
    const old = at(w, 'spinner/x-small');
    const was = { id: old.id, key: old.key }, inst = place(w, 'spinner/x-small');
    ok(w.comps().length === 4 && old.width === 16 && inst.width === 16, `premise: the old file holds four spinners, x-small at 16px with one placed (${sizes(w)})`);
    const { p, res } = await run(w);
    const main = inst.mainComponent as Node;
    ok(applyVerdict(res).ok && p.counts.rename === 1 && p.counts.add === 1 && p.counts.drop === 0 && sizes(w) === wantSizes
      && old.name === 'spinner/2x-small' && old.id === was.id && old.key === was.key && main === old && inst.width === 16,
    `#4017 spinner/old file: the 16px component is renamed spinner/2x-small with its id and key, its placed instance stays on it at 16px, and an 18px x-small is added (${applyVerdict(res).headline}; ${sizes(w)}; placed ${String(main?.name)} ${String(inst.width)}px)`);
    await settled(w, 'old file');
  }
  {
    // Stopped between the rename and the add.
    const w = await w0(oldPlans);
    const old = at(w, 'spinner/x-small'); old.name = 'spinner/2x-small';
    const { res } = await run(w);
    ok(applyVerdict(res).ok && sizes(w) === wantSizes && at(w, 'spinner/2x-small') === old,
      `#4017 spinner/stopped halfway: the renamed component is kept and only x-small is added (${applyVerdict(res).headline}; ${sizes(w)})`);
    await settled(w, 'stopped halfway');
  }
  {
    // 2x-small deleted from an updated file: the 18px x-small is the new one, so it is not renamed onto the gap.
    const w = await w0(plans);
    const xs = at(w, 'spinner/x-small');
    (at(w, 'spinner/2x-small') as unknown as { remove: () => void }).remove();
    const { res } = await run(w);
    ok(applyVerdict(res).ok && sizes(w) === wantSizes && at(w, 'spinner/x-small') === xs,
      `#4017 spinner/x-small at 18 alone: it stays, and 2x-small is added (${applyVerdict(res).headline}; ${sizes(w)})`);
    await settled(w, 'x-small at 18 alone');
  }
  {
    // A build that needed a 16px spinner added 2x-small before any update ran, so the old x-small sits beside it.
    const w = await w0(oldPlans);
    const old = at(w, 'spinner/x-small'), a = place(w, 'spinner/x-small');
    const built = await applyComponentPlan(plans, w.api, { emitAsComponents: true });
    const added = at(w, 'spinner/2x-small');
    ok(built.added === 1 && old.width === 16 && added.width === 16, `premise: a build beside the old set adds 2x-small and leaves x-small at 16px (${sizes(w)})`);
    const b = place(w, 'spinner/2x-small');
    const { p, res } = await run(w);
    const mains = [a, b].map((i) => i.mainComponent as Node);
    ok(applyVerdict(res).ok && !p.blockers.length && sizes(w) === wantSizes && at(w, 'spinner/2x-small') === old && mains.every((x) => x === old) && a.width === 16 && b.width === 16,
      `#4017 spinner/both at 16: the old component is kept as 2x-small, the added one merges into it, and both placed instances stay at 16px (${applyVerdict(res).headline}; ${applyVerdict(res).lines.join(' | ')}; ${p.blockers.join('; ') || 'no blockers'}; ${sizes(w)}; on ${mains.map((x) => String(x?.name)).join(', ')})`);
    await settled(w, 'both at 16');
  }
  {
    // #5896 review: a component with no set is read for what its record doesn't hold, as one in a set is. Prism3 writes these
    // a description, so its own is no edit. Mutation: `theirs` read in a set only → `spinner/edits beyond`.
    const EDITS: [string, (n: Node) => void][] = [
      ['a description', (n) => { n.description = 'Use in tables'; }], ['a documentation link', (n) => { n.documentationLinks = [{ uri: 'https://example.com' }]; }],
      ['an annotation', (n) => { n.annotations = [{ label: 'Ask first' }]; }], ['a rotation', (n) => { n.rotation = 45; }],
    ];
    const beside = async (): Promise<{ w: Awaited<ReturnType<typeof w0>>; added: Node }> => {
      const w = await w0(oldPlans);
      await applyComponentPlan(plans, w.api, { emitAsComponents: true, descriptionFor: () => 'A small spinner.' });
      return { w, added: at(w, 'spinner/2x-small') };
    };
    const lost: string[] = [];
    for (const [name, edit] of EDITS) {
      const { w, added } = await beside();
      edit(added);
      await run(w);
      if ((added as { removed?: boolean }).removed || !String(added.name).endsWith('(edited)')) lost.push(name);
    }
    const { w, added } = await beside();
    const said = String(added.description);
    await run(w);
    ok(!lost.length && said === 'A small spinner.' && (added as { removed?: boolean }).removed === true,
      `#5896 spinner/edits beyond: a description, a link, an annotation or a rotation keeps it, and one with Prism3's own description merges (lost: ${lost.join(', ') || 'none'}; "${said}")`);
  }
  {
    // #5896: the same file, the added 2x-small recolored by hand. It is kept under a name of its own, and the instance on it
    // stays. Mutation: `ownWork` always null → `spinner/edited copy kept`.
    const w = await w0(oldPlans);
    const old = at(w, 'spinner/x-small');
    await applyComponentPlan(plans, w.api, { emitAsComponents: true });
    const added = at(w, 'spinner/2x-small'), b = place(w, 'spinner/2x-small');
    added.fills = [{ type: 'SOLID', color: { r: 0.8, g: 0.1, b: 0.1 } }];
    const { res } = await run(w);
    ok(sizes(w).replace('"spinner size=2x-small (edited)":16,', '') === wantSizes && at(w, 'spinner/2x-small') === old && !(added as { removed?: boolean }).removed && String(added.name) === 'spinner size=2x-small (edited)' && JSON.stringify(added.fills).includes('"r":0.8') && b.mainComponent === added,
      `#5896 spinner/edited copy kept: an edited component an update would merge away is kept beside the rest, renamed (${added.name}; ${sizes(w)}; ${applyVerdict(res).lines.join(' | ')})`);
  }
}

section('stepdown — Segmented control, Tab and Tag built on the 1:1 rung take 16 / 18 / 20 in place (#2725, #4017)');
{
  // The oldest file, two decisions behind: `label icons` below updates the 16 / 20 / 24 one.
  // THE FILE AS A BUILD BEFORE #2725 LEFT IT: each def's glyph on the 1:1 rung. Reconstructed from today's def by
  // putting those three bindings back, so the subject is the real def's projection on both sides (as `accordion` does).
  const OLD_RUNG: Record<string, string> = { 'size.small.icon': 'icon.size.sm', 'size.medium.icon': 'icon.size.md', 'size.large.icon': 'icon.size.lg' };
  // EXPECTED, typed from the decision: the variable each size binds and the px it carries (the shim's `varPx`).
  const WANT: Record<string, [string, number]> = { small: ['icon/size/2xs', 16], medium: ['icon/size/xs', 18], large: ['icon/size/sm', 20] };
  const PX = { 'icon/size/2xs': 16, 'icon/size/xs': 18, 'icon/size/sm': 20, 'icon/size/md': 24, 'icon/size/lg': 32 };
  const CASES: Array<{ id: string; parts: string[]; members: number }> = [
    { id: 'segmented-control-segment', parts: ['leadingVisual'], members: 30 },
    { id: 'tab-item', parts: ['leadingVisual'], members: 30 },
    { id: 'tag', parts: ['leadingVisual', 'checkGlyph', 'closeGlyph'], members: 45 },
  ];
  const sizeOf = (m: Node): string => /size=(small|medium|large)/.exec(String(m.name))?.[1] ?? '?';
  const glyphsOf = (m: Node, parts: string[]): Node[] => {
    const out: Node[] = [];
    const walk = (n: Node) => { if (parts.includes(String(n.name))) out.push(n); if (n.type !== 'INSTANCE') for (const c of (n.children as Node[] | undefined) ?? []) walk(c); };
    walk(m);
    return out;
  };
  for (const { id, parts, members } of CASES) {
    const now = componentDefs.find((x) => x.id === id)!;
    const old = { ...now, tokens: { ...now.tokens, ...OLD_RUNG } } as typeof now;
    const oldPlans = figmaAnatomySet(old, { swapTarget: SWAP_TARGET });
    const newPlans = plansOf(id);
    const w = await world(id, oldPlans, { extraVars: ['icon/size/2xs', 'icon/size/xs'], varPx: PX });
    const names = new Map(((await w.api.variables.getLocalVariablesAsync()) as { id: string; name: string }[]).map((v) => [v.id, v.name]));
    const boundName = (n: Node, f: 'width' | 'height'): string => {
      const vid = (n.boundVariables as Record<string, { id?: string }> | undefined)?.[f]?.id;
      const full = vid ? names.get(vid) ?? '' : '';
      return Object.keys(PX).find((k) => full === k || full.endsWith(`/${k}`)) ?? (full || 'unbound');
    };
    const wrongGlyph = (want: Record<string, [string, number]>): string[] => membersOf(w.set()).flatMap((m) => {
      const [wv, wpx] = want[sizeOf(m)] ?? ['?', NaN];
      return glyphsOf(m, parts).filter((g) => boundName(g, 'width') !== wv || boundName(g, 'height') !== wv || g.width !== wpx || g.height !== wpx)
        .map((g) => `${String(m.name)} ${String(g.name)} (${boundName(g, 'width')} ${String(g.width)}×${String(g.height)}, want ${wv} ${wpx})`);
    });
    const seen = new Set(membersOf(w.set()).flatMap((m) => glyphsOf(m, parts).map((g) => `${String(g.name)}@${sizeOf(m)}`)));
    const want1to1: Record<string, [string, number]> = { small: ['icon/size/sm', 20], medium: ['icon/size/md', 24], large: ['icon/size/lg', 32] };
    const pre1 = wrongGlyph(want1to1);
    ok(membersOf(w.set()).length === members && parts.every((n) => ['small', 'medium', 'large'].every((s) => seen.has(`${n}@${s}`))) && pre1.length === 0,
      `premise: ${id}'s ${members} members were built on the 1:1 rung, 20 / 24 / 32, every glyph part [${parts.join(', ')}] at every size (${pre1.slice(0, 2).join('; ') || 'all'})`);
    const before = identityOf(w.set());
    const { pre, res } = await confirm(w, [{ def: id, plans: newPlans }]);
    const p = pre.sets[0];
    ok(p.counts.update > 0 && p.counts.add === 0 && p.counts.drop === 0 && !p.blockers.length,
      `stepdown/${id} dry run: members read update, none added or dropped, nothing refused (${JSON.stringify(p.counts)}, ${p.blockers.join('; ') || 'no blockers'})`);
    ok(applyVerdict(res).ok, `stepdown/${id} verdict: ${applyVerdict(res).headline} (${applyVerdict(res).lines.slice(0, 2).join(' | ').slice(0, 200)})`);
    const wrong = wrongGlyph(WANT);
    ok(wrong.length === 0, `stepdown/${id} rebound: every glyph binds icon/size/2xs / xs / sm and is 16 / 18 / 20px at small / medium / large (${wrong.slice(0, 3).join('; ') || 'all'})`);
    const after = identityOf(w.set());
    const moved = [...before.members].filter(([name, b]) => after.members.get(name)?.key !== b.key || after.members.get(name)?.id !== b.id).map(([n]) => n);
    ok(JSON.stringify(after.set) === JSON.stringify(before.set) && moved.length === 0 && after.members.size === members,
      `stepdown/${id} kept: the set and all ${members} members keep their keys and ids (${moved.slice(0, 2).join('; ') || 'none moved'})`);
    const post = (await previewUpdate(w.host, [{ def: id, plans: newPlans }])).sets[0];
    ok(post.counts.current === members && post.handEdits.length === 0, `stepdown/${id} current: the next dry run reads all ${members} current (${JSON.stringify(post.counts)})`);
  }
}

section('label icons — the seven controls built at 16 / 20 / 24 take 16 / 18 / 20 in place (#4017, owner Q-FG3 A)');
{
  // THE FILE AS A BUILD BEFORE #4017 LEFT IT, reconstructed from today's def by putting its old bindings back.
  // EXPECTED, typed from the owner's decision of 2026-12-22: the px per size, and how many variants the question listed as due.
  const PX = { 'icon/size/2xs': 16, 'icon/size/xs': 18, 'icon/size/sm': 20, 'icon/size/md': 24, 'icon/size/lg': 32, 'size/sm/height': 36, 'size/md/height': 44, 'size/lg/height': 56 };
  const OLD: Record<string, number> = { small: 16, medium: 20, large: 24 }, NEW: Record<string, number> = { small: 16, medium: 18, large: 20 };
  const CASES: { id: string; parts: string[]; members: number; due: number; key?: string }[] = [
    { id: 'toggle-button', parts: ['leadingVisual'], members: 120, due: 40 },
    { id: 'tag', parts: ['leadingVisual', 'checkGlyph', 'closeGlyph'], members: 45, due: 30 },
    { id: 'tab-item', parts: ['leadingVisual'], members: 30, due: 20 },
    { id: 'segmented-control-segment', parts: ['leadingVisual'], members: 30, due: 20 },
    { id: 'pagination-item', parts: ['previousGlyph', 'nextGlyph', 'gapGlyph'], members: 87, due: 42 },
    { id: '_accordion-indicator', parts: ['.'], members: 12, due: 8 },
    { id: 'sign-in-button', parts: ['mark'], members: 96, due: 64, key: 'mark' },
  ];
  const sizeOf = (m: Node): string => /size=(small|medium|large)/.exec(String(m.name))?.[1] ?? '?';
  const iconsOf = (m: Node, parts: string[]): Node[] => {
    if (parts[0] === '.') return [m];
    const out: Node[] = [];
    const walk = (n: Node): void => { if (parts.includes(String(n.name))) out.push(n); if (n.type !== 'INSTANCE') for (const c of (n.children as Node[] | undefined) ?? []) walk(c); };
    walk(m);
    return out;
  };
  for (const { id, parts, members, due, key = 'icon' } of CASES) {
    const now = componentDefs.find((x) => x.id === id)!;
    const old = { ...now, tokens: { ...now.tokens, [`size.medium.${key}`]: 'icon.size.sm', [`size.large.${key}`]: 'icon.size.md' } } as typeof now;
    const newPlans = plansOf(id);
    const w = await world(id, figmaAnatomySet(old, { swapTarget: SWAP_TARGET }), { extraVars: newPlans.flatMap((q) => planBoundVars(q.root)), varPx: PX, ...(key === 'mark' ? { mark: [...new Set(newPlans.flatMap((q) => planComps(q.root)).filter((c) => c.startsWith('provider-logo/')))] } : {}) });
    const off = (want: Record<string, number>, skip?: Node): string[] => membersOf(w.set()).filter((m) => m !== skip).flatMap((m) => iconsOf(m, parts).filter((g) => g.height !== want[sizeOf(m)]).map((g) => `${String(m.name)} ${String(g.name)} ${String(g.width)}×${String(g.height)}`));
    const drawn = new Set(membersOf(w.set()).flatMap((m) => iconsOf(m, parts).map((g) => `${parts[0] === '.' ? '.' : String(g.name)}@${sizeOf(m)}`)));
    ok(membersOf(w.set()).length === members && parts.every((n) => Object.keys(OLD).every((z) => drawn.has(`${n}@${z}`))) && off(OLD).length === 0,
      `premise: ${id}'s ${members} variants were built at 16 / 20 / 24px, every icon [${parts.join(', ')}] at every size (${off(OLD).slice(0, 2).join('; ') || 'all'})`);
    // A designer gave one medium variant's icon a size of their own.
    const edited = parts[0] === '.' ? undefined : membersOf(w.set()).find((m) => sizeOf(m) === 'medium' && iconsOf(m, parts).length)!;
    const lg = (await w.api.variables.getLocalVariablesAsync()).find((v: { name: string }) => v.name.endsWith('/icon/size/2xs'));
    if (edited) for (const f of key === 'mark' ? ['height'] : ['width', 'height']) (iconsOf(edited, parts)[0].setBoundVariable as (f: string, v: unknown) => void)(f, lg);
    const heights = (): string => Object.keys(OLD).map((z) => [...new Set(membersOf(w.set()).filter((m) => sizeOf(m) === z).map((m) => m.height))].sort().join('+')).join(' / ');
    const before = identityOf(w.set()), was = heights();
    const { pre, res } = await confirm(w, [{ def: id, plans: newPlans }]);
    const p = pre.sets[0];
    ok(p.counts.update + p.counts.handEdited === due && p.counts.handEdited === (edited ? 1 : 0) && p.counts.current === members - due && p.counts.add === 0 && p.counts.drop === 0 && !p.blockers.length && p.replacements.length === 0,
      `label icons/${id} dry run: ${due} of ${members} variants are due, none added, dropped or replaced (${JSON.stringify(p.counts)}; ${p.blockers.join('; ') || 'no blockers'})`);
    ok(applyVerdict(res).ok && off(NEW, edited).length === 0, `label icons/${id} written: every icon is 16 / 18 / 20px (${off(NEW, edited).slice(0, 3).join('; ') || 'all'}; ${applyVerdict(res).headline})`);
    if (edited) ok(iconsOf(edited, parts)[0].height === 16 && p.handEdits.length > 0 && p.handEdits.every((h) => h.member === edited.name),
      `label icons/${id} hand edit kept: an icon sized by hand stays 16px and is reported (${String(iconsOf(edited, parts)[0].height)}; ${JSON.stringify(p.handEdits.map((h) => h.path))})`);
    if (id !== '_accordion-indicator') ok(heights() === was, `label icons/${id} heights: no variant's height moves (${was} → ${heights()})`);
    const after = identityOf(w.set());
    const moved = [...before.members].filter(([n, b]) => { const a = after.members.get(n); return a?.key !== b.key || a.id !== b.id || [...b.kids].some(([path, kid]) => a.kids.get(path) !== kid); }).map(([n]) => n);
    ok(JSON.stringify(after.set) === JSON.stringify(before.set) && moved.length === 0 && after.members.size === members,
      `label icons/${id} kept: the set, every variant and every layer keep their ids (${moved.slice(0, 2).join('; ') || 'none moved'})`);
  }
  // TEXT TYPED ON A PLACED COPY, on the one of the seven most often placed alone.
  {
    const now = componentDefs.find((x) => x.id === 'toggle-button')!, newPlans = plansOf('toggle-button');
    const old = { ...now, tokens: { ...now.tokens, 'size.medium.icon': 'icon.size.sm', 'size.large.icon': 'icon.size.md' } } as typeof now;
    const w = await world('toggle-button', figmaAnatomySet(old, { swapTarget: SWAP_TARGET }), { extraVars: newPlans.flatMap((q) => planBoundVars(q.root)), varPx: PX });
    const comps = w.api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as unknown as { name: string; createInstance: () => Node }[];
    const inst = comps.find((c) => c.name === String(membersOf(w.set()).find((m) => sizeOf(m) === 'medium')!.name))!.createInstance();
    const label = Object.keys(w.set().componentPropertyDefinitions as Record<string, unknown>).find((k) => k.split('#')[0] === 'label')!;
    (inst.setProperties as (q: Record<string, string>) => void)({ [label]: 'Follow' });
    await confirm(w, [{ def: 'toggle-button', plans: newPlans }]);
    ok((inst.componentProperties as Record<string, { value: unknown }>)[label]?.value === 'Follow', 'label icons/placed copy: it still reads what was typed into it');
  }
  // THE ACCORDION: its 32 medium and large variants lose the title's 2px, and nothing else is due.
  {
    const now = componentDefs.find((x) => x.id === 'accordion')!, newPlans = plansOf('accordion');
    const old = { ...now, tokens: { ...now.tokens, 'size.medium.title-offset': 'space.025', 'size.large.title-offset': 'space.025' } } as typeof now;
    const w = await world('accordion', figmaAnatomySet(old, { swapTarget: SWAP_TARGET }), { extraVars: newPlans.flatMap((q) => planBoundVars(q.root)), varPx: PX });
    const names = new Map(((await w.api.variables.getLocalVariablesAsync()) as { id: string; name: string }[]).map((v) => [v.id, v.name.split('/').slice(-2).join('/')]));
    const titlePad = (m: Node): string | undefined => names.get((childNamed(childNamed(childNamed(m, 'header'), 'titleRow'), 'titleBox').boundVariables as Record<string, { id: string } | undefined>).paddingTop?.id ?? '');
    const titles = (): string => Object.keys(OLD).map((z) => [...new Set(membersOf(w.set()).filter((m) => sizeOf(m) === z).map(titlePad))].join('+')).join(' / ');
    const was = titles(), before = identityOf(w.set());
    const { pre, res } = await confirm(w, [{ def: 'accordion', plans: newPlans }]);
    const c = pre.sets[0].counts;
    ok(was === 'space/025 / space/025 / space/025' && titles() === 'space/025 / space/0 / space/0' && c.update === 32 && c.current === 16 && applyVerdict(res).ok && JSON.stringify(identityOf(w.set()).set) === JSON.stringify(before.set),
      `label icons/accordion: 32 of 48 variants are due, and the title's top padding goes ${was} → ${titles()} (${JSON.stringify(c)}; ${applyVerdict(res).headline})`);
  }
}

section('button icons — a file built at 16 / 20 / 24 takes 16 / 18 / 20 in place, the pending spinner with it (#4017)');
{
  // THE FILE AS A BUILD BEFORE #4017 LEFT IT, reconstructed from today's def by putting its two bindings back.
  // EXPECTED, typed from the owner's decision of 2026-12-22. Mutation: medium back to `icon.size.sm` → `button icons/written`.
  const id = 'button';
  const now = componentDefs.find((x) => x.id === id)!;
  const old = { ...now, tokens: { ...now.tokens, 'size.medium.icon': 'icon.size.sm', 'size.large.icon': 'icon.size.md' } } as typeof now;
  const PX = { 'icon/size/2xs': 16, 'icon/size/xs': 18, 'icon/size/sm': 20, 'icon/size/md': 24, 'size/sm/height': 36, 'size/md/height': 44, 'size/lg/height': 56 };
  // One slice of the 576: every size with an icon on each side, at rest and pending.
  const slice = (d: ComponentDef) => figmaAnatomySet(d, { swapTarget: SWAP_TARGET }).filter((q) => ['rest', 'pending'].includes(String(q.coord.state)) && q.coord.appearance === 'filled' && q.coord.surface === 'default');
  const newPlans = slice(now);
  // The spinner sizes the new plans swap in are in the file: Update file runs Spinner before the sets that nest it.
  const w = await world(id, slice(old), { extraVars: newPlans.flatMap((q) => planBoundVars(q.root)), extraComps: newPlans.flatMap((q) => planComps(q.root)), varPx: PX });
  const sizeOf = (m: Node): string => /size=(small|medium|large)/.exec(String(m.name))?.[1] ?? '?';
  const PARTS = ['leadingVisual', 'trailingVisual', 'spinner'];
  const read = (): string => {
    const seen: Record<string, Set<string>> = {};
    for (const m of membersOf(w.set())) for (const g of (m.children as Node[]).filter((c) => PARTS.includes(String(c.name))))
      (seen[`${sizeOf(m)} ${g.name === 'spinner' ? 'spinner' : 'icon'}`] ??= new Set()).add(`${String(g.width)}×${String(g.height)}`);
    return Object.entries(seen).map(([k, v]) => `${k} ${[...v].join('+')}`).sort().join(', ');
  };
  const heights = (): string => ['small', 'medium', 'large'].map((z) => [...new Set(membersOf(w.set()).filter((m) => sizeOf(m) === z).map((m) => m.height))].join('+')).join('/');
  ok(read() === 'large icon 24×24, large spinner 24×24, medium icon 20×20, medium spinner 20×20, small icon 16×16, small spinner 16×16', `premise: the old buttons carry 16 / 20 / 24px icons and spinners (${read()})`);
  const before = identityOf(w.set()), oldHeights = heights();
  const { pre, res } = await confirm(w, [{ def: id, plans: newPlans }]);
  const c = pre.sets[0].counts;
  ok(c.update > 0 && c.add === 0 && c.drop === 0 && !pre.sets[0].blockers.length && applyVerdict(res).ok,
    `button icons/dry run: members update in place, none added or dropped, and the update applies (${JSON.stringify(c)}; ${applyVerdict(res).headline})`);
  ok(read() === 'large icon 20×20, large spinner 20×20, medium icon 18×18, medium spinner 18×18, small icon 16×16, small spinner 16×16', `button icons/written: icons and the pending spinner are 16 / 18 / 20px (${read()})`);
  ok(heights() === oldHeights, `button icons/heights: no button's height moves (${oldHeights} → ${heights()})`);
  const after = identityOf(w.set());
  ok(JSON.stringify(after.set) === JSON.stringify(before.set) && JSON.stringify([...after.members]) === JSON.stringify([...before.members]), 'button icons/kept: the set and every member keep their keys and ids');
  const post = (await previewUpdate(w.host, [{ def: id, plans: newPlans }])).sets[0];
  ok(post.counts.current === newPlans.length, `button icons/current: the next dry run reads all ${newPlans.length} current (${JSON.stringify(post.counts)})`);
}

/* ── stretched mode (#2696) ──────────────────────────────────────────────────────────────────────────── */
// A HUGGING AXIS THE PARENT STRETCHES IS THE PARENT'S SIZE, so the host may hold FIXED there where the plan says AUTO.
// The host is modeled by the test: Accordion's indicator (a row in the row `titleRow`, `layoutAlign: STRETCH`) switches
// its counter axis to FIXED when the stretch is written, at medium and large and not at small, as the live file read.
// One member's `titleRow`, which nothing stretches, and its `header`, stretched on its other axis, hold FIXED whatever is
// written (the record cleared, so the update writes them rather than keeping a hand edit): the controls the rule must
// still fail, with an open member's `content` held AUTO where the plan holds its stretched axis FIXED. The expected
// lines are literals from the def's anatomy, never the read-back's output. Mutations: the rule dropped, or the parent's
// plan not threaded to it → `stretch/verify`, `stretch/dry run`, `stretch/agree`, `stretch/lost`; the host's stretch
// not required → `stretch/lost`; the axis ignored → the same four; a planned FIXED relaxed too → the same four; the
// plan's stretch not required (the control's `titleRow` is stretched on the host alone) → `stretch/verify`,
// `stretch/dry run`, `stretch/agree`, `stretch/lost`.
section('stretched mode — an axis the parent stretches: the verify and the dry run agree on it, both ways (#2696)');
{
  const ACC = 'accordion';
  const w = await world(ACC);
  const titleRow = (m: Node): Node => childNamed(childNamed(m, 'header'), 'titleRow');
  const indicator = (m: Node): Node => (titleRow(m).children as Node[]).find((c) => /^(leading|trailing)Indicator$/.test(String(c.name)))!;
  const sizeOf = (m: Node): string => /size=(\w+)/.exec(String(m.name))?.[1] ?? '';
  const members = membersOf(w.set());
  for (const m of members) {
    if (sizeOf(m) === 'small') continue;
    const n = indicator(m) as Record<string, unknown>;
    let la = n.layoutAlign;
    Object.defineProperty(n, 'layoutAlign', { configurable: true, enumerable: true, get: () => la, set: (v: unknown) => { la = v; if (v === 'STRETCH') n.counterAxisSizingMode = 'FIXED'; } });
  }
  const control = members.find((m) => sizeOf(m) === 'medium')!;
  Object.defineProperty(titleRow(control), 'counterAxisSizingMode', { configurable: true, enumerable: true, get: () => 'FIXED', set: () => {} });
  // The host also holds it STRETCHED where the plan does not stretch it (a designer's stretch). It shares `header`'s
  // row direction, so the stretch would fill its counter axis: only the plan's half of the rule keeps it named, and
  // no `layoutAlign` comparison exists for a part the plan does not stretch (`FIELDS.layoutAlign`).
  Object.defineProperty(titleRow(control), 'layoutAlign', { configurable: true, enumerable: true, get: () => 'STRETCH', set: () => {} });
  // …and its `header`, a row the column root stretches ACROSS, which is the header's primary axis, not its counter one.
  Object.defineProperty(childNamed(control, 'header'), 'counterAxisSizingMode', { configurable: true, enumerable: true, get: () => 'FIXED', set: () => {} });
  // Its record cleared, so the FIXED reads as the host's and not a designer's: the update writes it and records it after.
  (control.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, BASELINE_KEY, '');
  // THE OTHER DIRECTION: a stretched axis the plan holds FIXED is never relaxed (#1751: left AUTO, it hugs). An open
  // member's `content`, a column the column root stretches across, held AUTO whatever is written, record cleared too.
  const open = members.find((m) => sizeOf(m) === 'small' && /expansion=expanded/.test(String(m.name)))!;
  Object.defineProperty(childNamed(open, 'content'), 'counterAxisSizingMode', { configurable: true, enumerable: true, get: () => 'AUTO', set: () => {} });
  (open.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, BASELINE_KEY, '');
  const outOfDate = (): void => {
    for (const m of membersOf(w.set())) {
      const st = (m.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY);
      (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, STAMP_KEY, st.replace(/\|[^|]*$/, '|0'));
    }
  };
  const want = [`${control.name}/header.counterAxisSizingMode: FIXED (Prism3 expects AUTO)`, `${control.name}/header/titleRow.counterAxisSizingMode: FIXED (Prism3 expects AUTO)`,
    `${open.name}/content.counterAxisSizingMode: AUTO (Prism3 expects FIXED)`].sort();
  outOfDate();
  const first = await confirm(w, [{ def: ACC, plans: w.plans }]);
  const modes = members.map((m) => `${sizeOf(m)}:${String(indicator(m).counterAxisSizingMode)}:${String(indicator(m).layoutAlign)}`);
  ok(members.length === 48 && modes.filter((x) => x === 'small:AUTO:STRETCH').length === 16 && modes.filter((x) => /^(medium|large):FIXED:STRETCH$/.test(x)).length === 32,
    `premise: after the update the host holds the indicator FIXED at medium and large, AUTO at small, stretched at all three (${[...new Set(modes)].join(', ')})`);
  ok(JSON.stringify([...first.res.outcomes[0].content].sort()) === JSON.stringify(want),
    `stretch/verify: the apply's verify names the controls (a header, a titleRow, an open content) and no indicator (${JSON.stringify(first.res.outcomes[0].content.slice(0, 3))})`);
  const current = (await previewUpdate(w.host, [{ def: ACC, plans: w.plans }])).sets[0];
  ok(current.counts.current === 48, `stretch/current: the next dry run reads all 48 current (${JSON.stringify(current.counts)})`);
  // THE DRY RUN COMPARING: every member out of date, so it diffs each one against its plan, by the same predicate.
  outOfDate();
  const second = await confirm(w, [{ def: ACC, plans: w.plans }]);
  const modeLines = second.pre.sets[0].changes.filter((c) => /SizingMode$/.test(c.field)).map((c) => `${c.part}.${c.field}: ${c.from} → ${c.to} × ${c.members}`).sort();
  ok(JSON.stringify(modeLines) === JSON.stringify(['content.counterAxisSizingMode: AUTO → FIXED × 1', 'header.counterAxisSizingMode: FIXED → AUTO × 1', 'header/titleRow.counterAxisSizingMode: FIXED → AUTO × 1']),
    `stretch/dry run: the dry run lists the same three controls and no indicator (${JSON.stringify(modeLines)})`);
  ok(JSON.stringify([...second.res.outcomes[0].content].sort()) === JSON.stringify(want), `stretch/agree: the apply's verify names the same three nodes (${JSON.stringify(second.res.outcomes[0].content.slice(0, 3))})`);
  // A NODE THAT LOST ITS STRETCH IS COMPARED RAW: the host holds INHERIT where the plan stretches it, and FIXED,
  // whatever is written (its record cleared, as the control's was).
  const lost = members.find((m) => sizeOf(m) === 'large')!;
  const ind = indicator(lost) as Record<string, unknown>;
  Object.defineProperty(ind, 'layoutAlign', { configurable: true, enumerable: true, get: () => 'INHERIT', set: () => {} });
  Object.defineProperty(ind, 'counterAxisSizingMode', { configurable: true, enumerable: true, get: () => 'FIXED', set: () => {} });
  (lost.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, BASELINE_KEY, '');
  const lostAt = String(ind.name);
  outOfDate();
  const third = await confirm(w, [{ def: ACC, plans: w.plans }]);
  const thirdModes = third.pre.sets[0].changes.filter((c) => /SizingMode$/.test(c.field)).map((c) => `${c.part}.${c.field}: ${c.from} → ${c.to} × ${c.members}`).sort();
  ok(JSON.stringify(thirdModes) === JSON.stringify(['content.counterAxisSizingMode: AUTO → FIXED × 1', 'header.counterAxisSizingMode: FIXED → AUTO × 1', 'header/titleRow.counterAxisSizingMode: FIXED → AUTO × 1', `header/titleRow/${lostAt}.counterAxisSizingMode: FIXED → AUTO × 1`].sort())
    && third.res.outcomes[0].content.includes(`${lost.name}/header/titleRow/${lostAt}.counterAxisSizingMode: FIXED (Prism3 expects AUTO)`),
    `stretch/lost: an indicator the host no longer stretches is listed by the dry run and named by the verify (${JSON.stringify(thirdModes)}; ${JSON.stringify(third.res.outcomes[0].content.slice(0, 4))})`);
}

section('group labels — a group built with its FieldLabel fixed exposes emphasis and weight in place, bold kept (#2748, owner Q348 A)');
for (const G of ['checkbox-group', 'radio-group', 'segmented-control']) {
  // THE FILE AS A BUILD AT MAIN BEFORE #2748 LEFT IT: the label nested `nest-fixed` at the same coordinate, nothing
  // exposed. Reconstructed from today's def by putting that one fact back, so both sides are the real def's projection.
  const now = componentDefs.find((x) => x.id === G)!;
  const label = now.anatomy.parts.label;
  const nesting = label.nesting as { kind: string; variant: Record<string, string>; follow?: readonly string[] };
  const before2748 = { ...now, anatomy: { ...now.anatomy, parts: { ...now.anatomy.parts, label: { ...label, nesting: { kind: 'nest-fixed', variant: nesting.variant, follow: nesting.follow } } } } } as typeof now;
  const oldPlans = figmaAnatomySet(before2748, { swapTarget: SWAP_TARGET });
  const newPlans = plansOf(G);
  // FieldLabel's real set in the file, so each label instances a MEMBER and its coordinate is readable off the host.
  const w = await world(G, oldPlans, { fileSets: [{ name: 'field-label', variants: plansOf('field-label').map(planComponentName) }] });
  const labelOf = (m: Node): Node => childNamed(m, 'label');
  // The member count each set holds, typed here: the two groups are status × size since #2751 (owner Q354).
  const N = ({ 'checkbox-group': 6, 'radio-group': 6, 'segmented-control': 3 } as Record<string, number>)[G];
  const n = membersOf(w.set()).length;
  ok(n === N && membersOf(w.set()).every((m) => labelOf(m)?.isExposedInstance === false),
    `${G}/premise: the file holds ${n} members built before #2748, each nested label not exposed`);
  const before = identityOf(w.set());
  const labelIds = new Map(membersOf(w.set()).map((m) => [String(m.name), String(labelOf(m).id)] as const));
  const { pre, res } = await confirm(w, [{ def: G, plans: newPlans }]);
  const p = pre.sets[0];
  ok(p.counts.update === N && p.counts.add === 0 && p.counts.drop === 0 && !p.blockers.length && !p.replacements.length,
    `${G}/dry run: all ${N} members read update, none added, dropped or replaced, nothing refused (${JSON.stringify(p.counts)}, ${p.blockers.join('; ') || 'no blockers'})`);
  const v = applyVerdict(res);
  ok(v.ok, `${G}/verdict: ${v.headline} (${v.lines.slice(0, 2).join(' | ').slice(0, 240)})`);
  const after = identityOf(w.set());
  const moved = [...before.members].filter(([name, b]) => after.members.get(name)?.key !== b.key || after.members.get(name)?.id !== b.id).map(([x]) => x);
  ok(JSON.stringify(after.set) === JSON.stringify(before.set) && moved.length === 0 && after.members.size === N,
    `${G}/kept: the set and all ${N} members keep their keys and ids (${moved.join('; ') || 'none moved'})`);
  const lost = [...before.members].filter(([name, b]) => [...b.kids].some(([path, id]) => after.members.get(name)?.kids.get(path) !== id)).map(([x]) => x);
  ok(lost.length === 0 && membersOf(w.set()).every((m) => String(labelOf(m).id) === labelIds.get(String(m.name))),
    `${G}/ids: every node under every member, the nested label included, keeps its id (${lost.join('; ') || 'all kept'})`);
  // The exposure and the look, read off the shim's nodes. The weight is typed here from Q348 A: bold stays.
  const read = membersOf(w.set()).map((m) => ({ m: String(m.name), exposed: labelOf(m).isExposedInstance, main: String((labelOf(m).mainComponent as { name?: string } | undefined)?.name) }));
  ok(read.every((x) => x.exposed === true), `${G}/exposed: every member's nested label is now an exposed instance (${read.filter((x) => x.exposed !== true).map((x) => x.m).join('; ') || `all ${N}`})`);
  ok(read.every((x) => /emphasis=primary/.test(x.main) && /weight=bold/.test(x.main) && x.main.includes(`size=${/size=(\w+)/.exec(x.m)?.[1]}`)),
    `${G}/bold kept: every label instances the primary (#3200), bold member at its group's size (${[...new Set(read.map((x) => x.main))].join(' | ')})`);
  const post = (await previewUpdate(w.host, [{ def: G, plans: newPlans }])).sets[0];
  ok(post.counts.current === N && post.handEdits.length === 0, `${G}/current: the next dry run reads all ${N} current (${JSON.stringify(post.counts)})`);
}

/* ── segmented control (#2724) ───────────────────────────────────────────────────────────────────────── */
section('segmented control — sets built with the tinted, outlined look (#2418) take the flat pill and the filled track in place (#2724, owner Q336 A, Q342 A)');
{
  // THE FILE AS A BUILD AT MAIN BEFORE #2724 LEFT IT: the selected indicator tinted in the overlay slot with a 2px
  // primary outline stepping per state, a disabled outline, and the control's track a 1px neutral outline with no
  // fill. Reconstructed from today's defs by putting those facts back, so the subject is the real defs' projection on
  // both sides (as `image` and `accordion` above do). Every expectation below is read off the shim's
  // nodes by the test. Mutations: the executor's in-place stroke clear skipped → `seg/border removed`,
  // `seg/track outline removed`.
  const SEG = 'segmented-control-segment', CTL = 'segmented-control';
  const segNow = componentDefs.find((x) => x.id === SEG)!;
  const ctlNow = componentDefs.find((x) => x.id === CTL)!;
  const { 'selected.fill': _f, 'disabled.fill': _d, ...segKept } = segNow.tokens;
  void _f; void _d;
  const seg2418 = {
    ...segNow,
    tokens: {
      ...segKept,
      'unselected.border-width': 'border-width.none',
      'selected.border-width': 'border-width.thick',
      'selected.overlay': 'color.interactive.primary.subtle-fill.selected',
      'selected.border': 'color.interactive.primary.border.rest',
      'selected.border.hover': 'color.interactive.primary.border.hover',
      'selected.border.pressed': 'color.interactive.primary.border.pressed',
      'disabled.border': 'color.disabled.border',
    },
    anatomy: { ...segNow.anatomy, parts: { ...segNow.anatomy.parts, indicator: { ...segNow.anatomy.parts.indicator, paintSlots: ['overlay', 'border'], strokeWidth: '{selection}.border-width' } } },
  } as typeof segNow;
  const { fill: _t, ...ctlKept } = ctlNow.tokens;
  void _t;
  const ctl2418 = {
    ...ctlNow,
    tokens: { ...ctlKept, 'border-width': 'border-width.hairline', border: 'color.interactive.neutral.border.rest' },
    anatomy: { ...ctlNow.anatomy, parts: { ...ctlNow.anatomy.parts, track: { ...ctlNow.anatomy.parts.track, paintSlots: ['border'], strokeWidth: 'border-width' } } },
  } as typeof ctlNow;
  const stroked = (n: Node | undefined): boolean => ((n?.strokes as { visible?: boolean }[] | undefined) ?? []).some((p) => p.visible !== false);
  const filledWith = async (w: World, n: Node | undefined): Promise<string> => {
    const id = ((n?.fills as { boundVariables?: { color?: { id: string } } }[] | undefined) ?? [])[0]?.boundVariables?.color?.id;
    const v = id && (await w.api.variables.getLocalVariablesAsync()).find((x: { id: string }) => x.id === id);
    return v ? String(v.name).replace(/^[^/]+\//, '') : 'none';
  };

  // THE OPTION SET.
  const segOld = figmaAnatomySet(seg2418, { swapTarget: SWAP_TARGET });
  const segNew = plansOf(SEG);
  const ws = await world(SEG, segOld, { extraVars: segNew.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]) });
  const ind = (m: Node): Node => childNamed(m, 'indicator');
  const selected = (m: Node) => /selection=selected/.test(String(m.name));
  const wasEdged = membersOf(ws.set()).filter((m) => selected(m) && stroked(ind(m))).length;
  ok(membersOf(ws.set()).length === 30 && wasEdged === 15, `premise: the file holds 30 options, the 15 selected ones with an outlined indicator (${membersOf(ws.set()).length}, ${wasEdged} outlined)`);
  const segBefore = identityOf(ws.set());
  const sres = await confirm(ws, [{ def: SEG, plans: segNew }]);
  ok(sres.pre.sets[0].counts.update === 30 && applyVerdict(sres.res).ok, `seg/updated: all 30 options read out of date and are updated in place (${JSON.stringify(sres.pre.sets[0].counts)}; ${applyVerdict(sres.res).headline})`);
  const stillEdged = membersOf(ws.set()).filter((m) => stroked(ind(m))).map((m) => String(m.name));
  ok(stillEdged.length === 0, `seg/border removed: no option's indicator keeps a stroke (${stillEdged.length} still outlined${stillEdged.length ? `, e.g. ${stillEdged[0]}` : ''})`);
  // Typed here: the pill is the page surface at every selected state, disabled included.
  const pills = await Promise.all(membersOf(ws.set()).filter(selected).map(async (m) => [String(m.name), await filledWith(ws, ind(m))] as const));
  const offPill = pills.filter(([, v]) => v !== 'color/foreground/primary');
  ok(pills.length === 15 && offPill.length === 0, `seg/pill: every selected option's indicator is filled with color/foreground/primary (#5185) (${offPill.length} off${offPill.length ? `, e.g. ${offPill[0].join(' → ')}` : ''})`);
  const segAfter = identityOf(ws.set());
  const segMoved = [...segBefore.members].filter(([name, b]) => segAfter.members.get(name)?.key !== b.key || segAfter.members.get(name)?.kids.get('indicator#0') !== b.kids.get('indicator#0')).map(([n]) => n);
  ok(segMoved.length === 0, `seg/kept: every option keeps its key and its indicator's node id (${segMoved.slice(0, 2).join(', ') || 'none moved'})`);
  const segPost = (await previewUpdate(ws.host, [{ def: SEG, plans: segNew }])).sets[0];
  ok(segPost.counts.current === 30, `seg/current: the next dry run reads all 30 current (${JSON.stringify(segPost.counts)})`);

  // THE CONTROL SET.
  const ctlOld = figmaAnatomySet(ctl2418, { swapTarget: SWAP_TARGET });
  const ctlNew = plansOf(CTL);
  const wc = await world(CTL, ctlOld, { extraVars: ctlNew.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]) });
  const track = (m: Node): Node => childNamed(m, 'track');
  ok(membersOf(wc.set()).length === 3 && membersOf(wc.set()).every((m) => stroked(track(m))), `premise: the file holds 3 controls, each track outlined (${membersOf(wc.set()).filter((m) => stroked(track(m))).length} outlined)`);
  const ctlBefore = identityOf(wc.set());
  const cres = await confirm(wc, [{ def: CTL, plans: ctlNew }]);
  ok(cres.pre.sets[0].counts.update === 3 && applyVerdict(cres.res).ok, `seg/control updated: all 3 controls are updated in place (${JSON.stringify(cres.pre.sets[0].counts)}; ${applyVerdict(cres.res).headline})`);
  const outlined = membersOf(wc.set()).filter((m) => stroked(track(m))).map((m) => String(m.name));
  ok(outlined.length === 0, `seg/track outline removed: no control's track keeps a stroke (${outlined.length} still outlined${outlined.length ? `, e.g. ${outlined[0]}` : ''})`);
  const tracks = await Promise.all(membersOf(wc.set()).map((m) => filledWith(wc, track(m))));
  ok(tracks.every((t) => t === 'color/foreground/secondary'), `seg/track fill: every track is filled with color/foreground/secondary (#5185) (${tracks.join(', ')})`);
  const ctlAfter = identityOf(wc.set());
  const ctlMoved = [...ctlBefore.members].filter(([name, b]) => ctlAfter.members.get(name)?.key !== b.key || ctlAfter.members.get(name)?.kids.get('track#1') !== b.kids.get('track#1')).map(([n]) => n);
  ok(ctlMoved.length === 0, `seg/control kept: every control keeps its key and its track's node id (${ctlMoved.join(', ') || 'none moved'})`);
  const ctlPost = (await previewUpdate(wc.host, [{ def: CTL, plans: ctlNew }])).sets[0];
  ok(ctlPost.counts.current === 3, `seg/control current: the next dry run reads all 3 current (${JSON.stringify(ctlPost.counts)})`);
}

/* ── overrides (#2645) ──────────────────────────────────────────────────────────────────────────────── */
section('overrides — a nested instance with no override yet gains it in place on Update; a hand edit is kept (#2645)');
{
  // A List built BEFORE its items carried their numbers: the same plans with every `nestOverrides` taken out, built by
  // the real executor. List.Item's two TEXT properties are declared on the host with ids the plan cannot know.
  const LIST = 'list';
  const planned = plansOf(LIST);
  const strip = (n: PlanNode): PlanNode => {
    const { nestOverrides: _drop, ...rest } = n as PlanNode & { nestOverrides?: unknown };
    void _drop;
    return { ...rest, children: (n.children ?? []).map(strip) } as PlanNode;
  };
  const old = planned.map((p) => ({ ...p, root: strip(p.root) }));
  ok(planned.every((p) => JSON.stringify(p).includes('"nestOverrides"')) && old.every((p) => !JSON.stringify(p).includes('nestOverrides')),
    'premise: every List plan carries overrides, and the plans the file was built from carry none');
  const NUM = 'number#7:2';
  const w = await world(LIST, old, { componentProps: { 'list-item': { 'label#7:1': { type: 'TEXT', defaultValue: 'List item' }, [NUM]: { type: 'TEXT', defaultValue: '1.' } } } });
  // List's items sit in its `items` slot (#2649), three of them, so each is found at any depth under the member.
  const deep = (n: Node, name: string): Node | undefined => ((n.children as Node[] | undefined) ?? []).map((c) => (c.name === name ? c : deep(c, name))).find(Boolean);
  const items = (m: Node): Node[] => [1, 2, 3].map((i) => deep(m, `item${i}`)!);
  const numberOf = (n: Node): unknown => (n.componentProperties as Record<string, { value: unknown }>)[NUM]?.value;
  ok(membersOf(w.set()).every((m) => items(m).every((n) => numberOf(n) === '1.')), 'premise: as built, every item of every member reads "1."');
  // A designer's own number on ONE item of ONE member, typed before the update.
  const edited = membersOf(w.set())[0];
  (items(edited)[1].setProperties as (p: Record<string, string>) => void)({ [NUM]: '2)' });
  const before = identityOf(w.set());
  const { pre, res } = await confirm(w, [{ def: LIST, plans: planned }]);
  const set0 = pre.sets[0];
  const fields = new Set(set0.changes.map((c) => `${c.part}:${c.field}`));
  ok([2, 3].every((i) => fields.has(`items/item${i}:nestOverrides`)) && !fields.has('items/item1:nestOverrides') && set0.replacements.length === 0,
    `overrides/dry run: the dry run lists the override on items 2 and 3 as a change, not on item 1, and replaces nothing (${[...fields].filter((f) => f.endsWith('nestOverrides')).join(', ')}; ${set0.replacements.length} replacements)`);
  ok(set0.handEdits.some((h) => h.member === String(edited.name) && h.path === 'items/item2'),
    `overrides/hand edit reported: the typed number reads as a hand edit (${JSON.stringify(set0.handEdits).slice(0, 200)})`);
  ok(applyVerdict(res).ok, `overrides/verdict: ${applyVerdict(res).headline} (${applyVerdict(res).lines.slice(0, 2).join(' | ').slice(0, 240)})`);
  const wrong = membersOf(w.set()).flatMap((m) => items(m).map((n, i) => {
    const want = m === edited && i === 1 ? '2)' : `${i + 1}.`;
    return numberOf(n) === want ? null : `${String(m.name)}/item${i + 1}=${String(numberOf(n))} (want ${want})`;
  })).filter(Boolean);
  ok(wrong.length === 0, `overrides/written in place: every item now reads its own number, "1." to "3.", and the hand-typed "2)" is kept (${wrong.length} off: ${wrong.slice(0, 3).join('; ')})`);
  const after = identityOf(w.set());
  ok([...before.members].every(([name, b]) => after.members.get(name)?.key === b.key && [...b.kids].every(([p, id]) => after.members.get(name)?.kids.get(p) === id)),
    'overrides/ids: every member and every nested item keeps its key and id: nothing was rebuilt');
  const post = (await previewUpdate(w.host, [{ def: LIST, plans: planned }])).sets[0];
  ok(post.counts.update === 0 && post.counts.current === 11 && post.handEdits.some((h) => h.member === String(edited.name) && h.path === 'items/item2'),
    `overrides/current: the next dry run reads the other 11 members current (12 since #3330) and still reports the hand edit (${JSON.stringify(post.counts)}; ${JSON.stringify(post.changes).slice(0, 200)})`);
}

/* ── the fields' nested label (#2738) ───────────────────────────────────────────────────────────────── */
section("label dims — a field built while its label read at rest on every member dims it on the disabled members in place (#2738)");
{
  // THE FILE AS A BUILD BEFORE #2738 LEFT IT: every member's nested FieldLabel at `state=rest`. Reconstructed from
  // today's plans by putting that one fact back, so both sides are the real def's projection. FieldLabel is in the
  // file as a SET (its members named by coordinate, typed here), so the instance resolves to a member and an update
  // can only reach the disabled one by swapping it.
  const LABEL_MEMBERS = ['medium', 'small', 'large'].flatMap((size) => ['primary', 'secondary'].flatMap((emphasis) => ['regular', 'bold'].flatMap((weight) =>
    ['rest', 'disabled'].map((state) => `size=${size}, emphasis=${emphasis}, weight=${weight}, state=${state}`))));
  const atRest = (n: PlanNode): PlanNode => ({
    ...n,
    ...((n as { nestTarget?: string }).nestTarget === 'field-label' ? { nestVariant: { ...(n as { nestVariant: Record<string, string> }).nestVariant, state: 'rest' } } : {}),
    children: (n.children ?? []).map(atRest),
  } as PlanNode);
  const labelOf = (m: Node): Node | undefined => {
    const walk = (n: Node): Node | undefined => n.name === 'label' && n.type === 'INSTANCE' ? n : ((n.children as Node[] | undefined) ?? []).map(walk).find(Boolean);
    return walk(m);
  };
  const stateOf = (n: Node | undefined): string => /state=([a-z-]+)/.exec(String((n?.mainComponent as { name?: string } | undefined)?.name ?? ''))?.[1] ?? '(none)';
  for (const id of ['text-field', 'password-field', 'select', 'textarea']) {
    const planned = plansOf(id);
    const old = planned.map((p) => ({ ...p, root: atRest(p.root) }));
    // The Password field's Show button sets its own text, so the file's Button declares its `label` TEXT property.
    const componentProps = id === 'password-field' ? { button: { 'label#7:1': { type: 'TEXT', defaultValue: 'Button' } } } : undefined;
    const w = await world(id, old, { fileSets: [{ name: 'field-label', variants: LABEL_MEMBERS }], componentProps });
    const members = membersOf(w.set());
    const disabled = (m: Node): boolean => String(m.name).split(', ').includes('state=disabled');
    // Textarea's set is the others' × its four `footer` values (#5424).
    const k = id === 'textarea' ? 4 : 1;
    const [ALL, DIS, REST] = [84 * k, 12 * k, 72 * k];
    ok(members.length === ALL && members.filter(disabled).length === DIS && members.every((m) => stateOf(labelOf(m)) === 'rest'),
      `premise: the ${id} file holds ${ALL} members, ${DIS} disabled, each label instancing FieldLabel at state=rest (${members.length}; ${[...new Set(members.map((m) => stateOf(labelOf(m))))].join(', ')})`);
    const labelIds = new Map(members.map((m) => [String(m.name), String(labelOf(m)?.id)] as const));
    const before = identityOf(w.set());
    const { pre, res } = await confirm(w, [{ def: id, plans: planned }]);
    const p = pre.sets[0];
    ok(p.counts.update === DIS && p.counts.current === REST && p.counts.add + p.counts.drop === 0 && !p.blockers.length && !p.replacements.length,
      `${id} label/dry run: the ${DIS} disabled members read update, the other ${REST} current, nothing added, dropped or replaced (${JSON.stringify(p.counts)}; ${p.replacements.length} replacements)`);
    const v = applyVerdict(res);
    ok(v.ok, `${id} label/verdict: ${v.headline} (${v.lines.slice(0, 2).join(' | ').slice(0, 240)})`);
    const wrong = membersOf(w.set()).filter((m) => stateOf(labelOf(m)) !== (disabled(m) ? 'disabled' : 'rest')).map((m) => `${String(m.name)}=${stateOf(labelOf(m))}`);
    ok(wrong.length === 0, `${id} label/dimmed: the label instances FieldLabel at state=disabled on the ${DIS} disabled members and at state=rest on the ${REST} others (${wrong.length} off: ${wrong.slice(0, 2).join('; ')})`);
    const after = identityOf(w.set());
    const moved = membersOf(w.set()).filter((m) => String(labelOf(m)?.id) !== labelIds.get(String(m.name))
      || after.members.get(String(m.name))?.key !== before.members.get(String(m.name))?.key).map((m) => String(m.name));
    ok(moved.length === 0 && JSON.stringify(after.set) === JSON.stringify(before.set),
      `${id} label/in place: the set, every member's key and every label instance's id are kept, so the label was swapped, not rebuilt (${moved.slice(0, 2).join('; ') || `all ${ALL}`})`);
    const post = (await previewUpdate(w.host, [{ def: id, plans: planned }])).sets[0];
    ok(post.counts.current === ALL, `${id} label/current: the next dry run reads all ${ALL} current (${JSON.stringify(post.counts)})`);
  }
}

section('label leads — every field host built with its FieldLabel at emphasis=secondary takes primary in place, ids and hand edits kept (#3200, owner Q-PH1 A)');
{
  // THE FILE AS A BUILD BEFORE #3200 LEFT IT: every host's nested FieldLabel at `emphasis=secondary`. Reconstructed from
  // today's plans by putting that one fact back, so both sides are the real def's projection. FieldLabel is in the file
  // as a SET, its members under their coordinates, so the instance resolves to a member and an update can reach the
  // primary one only by swapping it. TWO HAND EDITS, on two members: the label instance itself (its opacity), which the
  // update must leave as the designer left it (owner decision Q1: keep and report), and the member's own root, which
  // holds that node only, so the label under it still takes primary. Expected values are literals typed here.
  // Mutations, each failing the arm it names: the def's nested emphasis left at secondary → `<host> leads/premise`
  // (nothing to update); the executor's in-place `swapComponent` skipped → `<host> leads/primary`, and since #3206
  // `<host> leads/verdict` too, because the apply's verify now reads each nested instance's member off the host
  // (`nestedMemberFaults`); the `kept` check dropped from the nested-instance path → `<host> leads/hand edit kept`; the
  // verify's hand-edit test dropped from `nestedMemberFaults` → `<host> leads/verdict` (the kept label is listed).
  const HOSTS = ['text-field', 'password-field', 'search-field', 'card-number-field', 'textarea', 'select', 'code-input', 'counter', 'checkbox-group', 'radio-group', 'segmented-control', 'slider'];
  const LABEL_MEMBERS = plansOf('field-label').map(planComponentName);
  const HARNESS_LIMITED = ['card-number-field', 'code-input', 'counter', 'slider'];
  const atSecondary = (n: PlanNode): PlanNode => ({
    ...n,
    ...((n as { nestTarget?: string }).nestTarget === 'field-label' ? { nestVariant: { ...(n as { nestVariant: Record<string, string> }).nestVariant, emphasis: 'secondary' } } : {}),
    children: (n.children ?? []).map(atSecondary),
  } as PlanNode);
  const labelOf = (m: Node): Node | undefined => {
    const walk = (n: Node): Node | undefined => n.name === 'label' && n.type === 'INSTANCE' ? n : ((n.children as Node[] | undefined) ?? []).map(walk).find(Boolean);
    return walk(m);
  };
  const emphasisOf = (n: Node | undefined): string => /emphasis=([a-z]+)/.exec(String((n?.mainComponent as { name?: string } | undefined)?.name ?? ''))?.[1] ?? '(none)';
  for (const id of HOSTS) {
    const planned = plansOf(id);
    const old = planned.map((p) => ({ ...p, root: atSecondary(p.root) }));
    const componentProps = id === 'password-field' ? { button: { 'label#7:1': { type: 'TEXT', defaultValue: 'Button' } } } : undefined;
    const allowMisses: string[] = [];
    const w = await world(id, old, { fileSets: [{ name: 'field-label', variants: LABEL_MEMBERS }], componentProps, allowMisses });
    const members = membersOf(w.set());
    const labelled = members.filter((m) => !!labelOf(m));
    ok(labelled.length > 0 && labelled.every((m) => emphasisOf(labelOf(m)) === 'secondary') && planned.some((p) => /"emphasis":"primary"/.test(JSON.stringify(p.root))),
      `${id} leads/premise: the file's ${labelled.length} labels instance FieldLabel at emphasis=secondary, and today's plans nest it at primary (${[...new Set(labelled.map((m) => emphasisOf(labelOf(m))))].join(', ')}; ${allowMisses.length} build misses)`);
    // The two hand edits, on the first two labelled members.
    const [onLabel, onRoot] = labelled;
    (labelOf(onLabel) as Record<string, unknown>).opacity = 0.5;
    if (onRoot) (onRoot as Record<string, unknown>).opacity = 0.9;
    const labelIds = new Map(labelled.map((m) => [String(m.name), String(labelOf(m)?.id)] as const));
    const before = identityOf(w.set());
    const { pre, res } = await confirm(w, [{ def: id, plans: planned }]);
    const p = pre.sets[0];
    ok(!!p && !p.blockers.length && p.counts.add + p.counts.drop === 0 && !p.replacements.length && p.counts.update + p.counts.handEdited === labelled.length,
      `${id} leads/dry run: every labelled member reads update or hand-edited, nothing added, dropped, replaced or refused (${JSON.stringify(p?.counts)}; ${p?.blockers.join('; ') || 'no blockers'})`);
    // FOUR HOSTS' NESTED PARTS take overrides this harness's file cannot hold (a nested set's own TEXT and SWAP
    // properties, the card mark's aspect lock), so their verify lists those fields on every member, before and after
    // this change alike. For them the arm is that no listed field is the label's; for the other eight, a clean verdict.
    const v = applyVerdict(res);
    const labelFaults = res.outcomes[0].content.filter((c) => /(^|\/)label[./]/.test(c.split(':')[0]));
    ok(HARNESS_LIMITED.includes(id) ? labelFaults.length === 0 && res.outcomes[0].content.length > 0 : v.ok && res.outcomes[0].content.length === 0,
      `${id} leads/verdict: ${HARNESS_LIMITED.includes(id) ? `no field the verify lists is the label's (${res.outcomes[0].content.length} listed, ${labelFaults.length} on the label${labelFaults.length ? `: ${labelFaults[0]}` : ''})` : `${v.headline} (${v.lines.slice(0, 2).join(' | ').slice(0, 240)})`}`);
    const wrong = labelled.filter((m) => m !== onLabel && emphasisOf(labelOf(m)) !== 'primary').map((m) => `${String(m.name)}=${emphasisOf(labelOf(m))}`);
    ok(wrong.length === 0 && labelled.length > 1, `${id} leads/primary: every other member's label now instances FieldLabel at emphasis=primary, the root-edited member's included (${wrong.length} off: ${wrong.slice(0, 2).join('; ')})`);
    ok(emphasisOf(labelOf(onLabel)) === 'secondary' && labelOf(onLabel)?.opacity === 0.5 && (onRoot as Record<string, unknown>).opacity === 0.9
      && res.outcomes[0].kept.some((k) => k.member === String(onLabel.name)) && res.outcomes[0].kept.some((k) => k.member === String(onRoot.name) && k.path === '.'),
      `${id} leads/hand edit kept: the hand-edited label keeps its opacity and its secondary member, the hand-edited root keeps its opacity, and both are listed as kept (${emphasisOf(labelOf(onLabel))}, ${String(labelOf(onLabel)?.opacity)}, ${String((onRoot as Record<string, unknown>).opacity)}; kept ${JSON.stringify(res.outcomes[0].kept.map((k) => `${k.member}:${k.path}`)).slice(0, 200)})`);
    const after = identityOf(w.set());
    const moved = labelled.filter((m) => String(labelOf(m)?.id) !== labelIds.get(String(m.name)) || after.members.get(String(m.name))?.key !== before.members.get(String(m.name))?.key || after.members.get(String(m.name))?.id !== before.members.get(String(m.name))?.id).map((m) => String(m.name));
    ok(moved.length === 0 && JSON.stringify(after.set) === JSON.stringify(before.set) && after.members.size === before.members.size,
      `${id} leads/in place: the set, every member's key and id, and every label instance's id are kept, so the label was swapped, not rebuilt (${moved.slice(0, 2).join('; ') || `all ${labelled.length}`})`);
  }
}

section('nest dry run — a member stamped and recorded current whose nested FieldLabel is another member reads to update in the dry run (#3242)');
{
  // THE FILE: built with every host's nested FieldLabel at `emphasis=secondary`, then each member given the stamp
  // today's plan writes, so its stamp reads current and its record (taken at the build) matches it. Only the nested
  // instance's member is wrong: what an executor that skipped the in-place swap left behind before #3206. Before
  // #3242 the dry run read every such member current (`diffAnatomy` holds the instance to its set, not its member), so
  // the apply never ran. Expected values are literals typed here; the expected coordinate is the plan's own.
  const LABEL_MEMBERS = plansOf('field-label').map(planComponentName);
  const atSecondary = (n: PlanNode): PlanNode => ({
    ...n,
    ...((n as { nestTarget?: string }).nestTarget === 'field-label' ? { nestVariant: { ...(n as { nestVariant: Record<string, string> }).nestVariant, emphasis: 'secondary' } } : {}),
    children: (n.children ?? []).map(atSecondary),
  } as PlanNode);
  const labelOf = (m: Node): Node | undefined => {
    const walk = (n: Node): Node | undefined => n.name === 'label' && n.type === 'INSTANCE' ? n : ((n.children as Node[] | undefined) ?? []).map(walk).find(Boolean);
    return walk(m);
  };
  const emphasisOf = (n: Node | undefined): string => /emphasis=([a-z]+)/.exec(String((n?.mainComponent as { name?: string } | undefined)?.name ?? ''))?.[1] ?? '(none)';
  for (const id of ['text-field', 'select']) {
    const planned = plansOf(id);
    const byName = new Map(planned.map((p) => [planComponentName(p), p] as const));
    const w = await world(id, planned.map((p) => ({ ...p, root: atSecondary(p.root) })), { fileSets: [{ name: 'field-label', variants: LABEL_MEMBERS }] });
    const members = membersOf(w.set());
    for (const m of members) (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, STAMP_KEY, memberStamp(byName.get(String(m.name))!));
    const labelled = members.filter((m) => !!labelOf(m));
    ok(labelled.length > 0 && labelled.every((m) => emphasisOf(labelOf(m)) === 'secondary') && members.every((m) => byName.has(String(m.name))),
      `nest dry run/${id} premise: every member carries today's stamp, and its ${labelled.length} labels instance FieldLabel at emphasis=secondary (${[...new Set(labelled.map((m) => emphasisOf(labelOf(m))))].join(', ')})`);
    const pre = (await previewUpdate(w.host, [{ def: id, plans: planned }])).sets[0];
    const nest = pre.changes.filter((c) => c.field === 'nestVariant');
    ok(pre.counts.update === labelled.length && pre.counts.current === members.length - labelled.length && pre.counts.handEdited === 0 && !pre.blockers.length,
      `nest dry run/${id} to update: the ${labelled.length} labelled members read update, the rest current (${JSON.stringify(pre.counts)})`);
    ok(nest.length > 0 && nest.every((c) => c.part.endsWith('label') && /^field-label\/.*emphasis=secondary/.test(c.from) && /^field-label\/.*emphasis=primary/.test(c.to))
      && nest.reduce((a, c) => a + c.members, 0) === labelled.length && pre.counts.reapplied === 0,
      `nest dry run/${id} named: each is listed as a nestVariant change on its label, secondary to primary, never as a bare re-apply (${JSON.stringify(nest.map((c) => [c.part, c.from, c.to, c.members])).slice(0, 240)})`);
    const { res } = await confirm(w, [{ def: id, plans: planned }]);
    const wrong = labelled.filter((m) => emphasisOf(labelOf(m)) !== 'primary').map((m) => String(m.name));
    ok(wrong.length === 0 && res.outcomes[0].content.filter((c) => c.includes('.nestVariant:')).length === 0,
      `nest dry run/${id} applied: every label now instances FieldLabel at emphasis=primary, and the verify lists no nested member (${wrong.length} off: ${wrong.slice(0, 2).join('; ')})`);
    const post = (await previewUpdate(w.host, [{ def: id, plans: planned }])).sets[0];
    ok(post.counts.current === members.length, `nest dry run/${id} current: the next dry run reads all ${members.length} current (${JSON.stringify(post.counts)})`);
  }
}

section('state props — the Rows and Textarea gaining their state props (#2708, owner Q351 A) leave a built file current');
for (const [D, gained] of [['checkbox-row', ['disabled']], ['radio-row', ['disabled', 'readOnly']], ['switch-row', ['disabled']], ['textarea', ['label', 'onChange', 'helpText', 'required', 'disabled', 'readOnly', 'isPending', 'id', 'name']]] as const) {
  // THE FILE AS A BUILD AT MAIN BEFORE #2708 LEFT IT: today's def with the gained props taken back out. The props
  // are code API, so the Figma projection must not move: Update over that file has nothing to correct, and must
  // say so rather than rewrite every member.
  const now = componentDefs.find((x) => x.id === D)!;
  const before2708 = { ...now, props: now.props.filter((p) => !(gained as readonly string[]).includes(p.name)) } as typeof now;
  ok(before2708.props.length === now.props.length - gained.length, `${D}/premise: the def at main lacked ${gained.join(', ')}`);
  const w = await world(D, figmaAnatomySet(before2708, { swapTarget: SWAP_TARGET }));
  const dump = (): string => JSON.stringify(membersOf(w.set()).map((m) => [m.name, m.id, m.key, [...(m._pluginData as Map<string, string>)]]));
  const was = dump();
  const { pre, res } = await confirm(w, [{ def: D, plans: plansOf(D) }]);
  const p = pre.sets[0];
  ok(p.counts.update === 0 && p.counts.add === 0 && p.counts.drop === 0 && p.counts.current === p.counts.members && p.counts.members > 0,
    `${D}/dry run: every member reads current (${JSON.stringify(p.counts)})`);
  ok(applyVerdict(res).headline === '✓ already up to date' && w.api._versions.length === 0 && dump() === was,
    `${D}/nothing written: no version, every member's id, key, stamp and record as built (${applyVerdict(res).headline})`);
}

/* ── published ───────────────────────────────────────────────────────────────────────────────────────── */
section('published — on a set in a team library, what breaks consumer files is listed on its own, and named at the confirm (#2831)');
{
  // One plan change carrying every breaking class a plan can: the members at state=rest dropped, and the leading icon
  // turned into a plain frame, which replaces that layer on every member and removes its swap property.
  const breakingPlans = (plans: AnatomyPlan[]): AnatomyPlan[] => plans.filter((p) => !planComponentName(p).includes('state=rest')).map((p) => {
    const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
    const lv = planChild(planChild(q.root, 'content'), 'leadingVisual') as unknown as Record<string, unknown>;
    lv.type = 'FRAME';
    for (const k of ['swapTarget', 'propertyRef', 'descendantFills']) delete lv[k];
    return q;
  });
  const HEAD = /^Files that use this library: /;
  const SWAP = '↳ swap leading icon';

  // NOTHING CHANGES FOR AN UNPUBLISHED SET.
  {
    const w = await world(TAG);
    const status = await (w.set().getPublishStatusAsync as () => Promise<string>)();
    ok(status === 'UNPUBLISHED', `premise: a set never published answers UNPUBLISHED (${status})`);
    const next = breakingPlans(w.plans);
    const { pre, res } = await confirm(w, [{ def: TAG, plans: next }]);
    const p = pre.sets[0];
    ok(p.drops.length > 0 && p.replacements.length > 0 && p.properties.remove.length > 0, `premise: the plan drops, replaces and removes a property (${p.drops.length}, ${p.replacements.length}, ${p.properties.remove.length})`);
    const v = previewVerdict(pre);
    const a = applyVerdict(res);
    ok(p.publish === undefined && p.breaking === undefined && !v.lines.some((l) => HEAD.test(l)) && !/use this library/.test(v.headline)
      && !a.lines.some((l) => HEAD.test(l)) && !/use this library/.test(a.headline) && res.outcomes[0]?.breaking === undefined,
      `published/unpublished no-op: no publish status, no breaking list, no section and no headline clause in the check or the confirm (${v.headline} | ${a.headline})`);
  }

  // A PUBLISHED SET: every class listed by name, in its own section, in the headline, and at the confirm.
  {
    const w = await world(TAG);
    (w.api.publish as (n: Node, s: string) => void)(w.set(), 'CURRENT');
    const next = breakingPlans(w.plans);
    const dropped = w.plans.filter((p) => planComponentName(p).includes('state=rest')).map(planComponentName);
    const { pre, res } = await confirm(w, [{ def: TAG, plans: next }]);
    const p = pre.sets[0];
    const b = p.breaking ?? [];
    ok(p.publish === 'CURRENT', `published/status: the check reads the set's publish status (${p.publish})`);
    ok(dropped.length > 0 && dropped.every((m) => b.some((x) => x.kind === 'drop' && x.member === m)),
      `published/drop: each of the ${dropped.length} dropped members is listed as breaking, by name (${b.filter((x) => x.kind === 'drop').length})`);
    const reps = b.filter((x) => x.kind === 'replace' && x.path === 'content/leadingVisual');
    ok(reps.length === next.length, `published/replace: the leading icon's replacement is listed on each of the ${next.length} members kept (${reps.length})`);
    ok(b.some((x) => x.kind === 'property' && x.name === SWAP && x.change === 'removed'), `published/property removed: the swap property's removal is listed (${JSON.stringify(b.filter((x) => x.kind === 'property'))})`);
    const v = previewVerdict(pre);
    const head = v.lines.find((l) => HEAD.test(l)) ?? '';
    // #3711 (Q-UF1 A): "breaks" only for a property removed or retyped and a layer replaced or removed; a retired member
    // affects those files without breaking them. The test's own split of the list, never `breaksConsumers`.
    const broken = b.filter((x) => x.kind === 'property' || x.kind === 'replace' || x.kind === 'layer').length;
    ok(broken > 0 && broken < b.length, `premise: some of the ${b.length} changes break consumer files and some do not (${broken})`);
    ok(head === `Files that use this library: ${b.length} changes in 1 published set, ${broken} of them breaking, passed on at the next library publish.`
      && v.lines.includes(`${TAG} · property ${SWAP} · removed — breaks files that use this library: overrides of it are dropped.`)
      && v.lines.includes(`${TAG} · ${dropped[0]} · retired — its instances in files that use this library keep working and show as deprecated.`),
      `published/section: the check's own section heads the changes and names them (${head})`);
    ok(v.headline.endsWith(` · ${b.length} changes affect files that use this library, ${broken} break them`), `published/headline: the check's headline counts them (${v.headline})`);
    const a = applyVerdict(res);
    ok(res.outcomes[0]?.breaking?.length === b.length && a.lines.includes(`Files that use this library: ${b.length} changes made in 1 published set, ${broken} of them breaking, passed on at the next library publish.`)
      && a.lines.includes(`${TAG} · ${dropped[0]} · retired — its instances in files that use this library keep working and show as deprecated.`) && a.headline.endsWith(` · ${b.length} changes affect files that use this library, ${broken} break them`),
      `published/confirm: the confirm names what it broke (${a.headline} | ${a.lines.find((l) => HEAD.test(l))})`);
    // #3711 (Q-UF1 A): the publish description counts the changes that break those files, never a retired member.
    ok(typeof res.publish === 'string' && res.publish.endsWith(`\n${broken} breaking changes for library consumers.`),
      `uf1/publish: the publish description counts only the ${broken} breaking changes of ${b.length} (${JSON.stringify(res.publish?.split('\n').pop())})`);
  }

  // CHANGED is published too; a retyped property and a rename to a private name are breaking; between private names not.
  {
    const w = await world(TAG);
    (w.api.publish as (n: Node, s: string) => void)(w.set(), 'CHANGED');
    const view = await readSetView(w.set() as never);
    ok(view.publish === 'CHANGED', `published/changed: the view reads CHANGED (${view.publish})`);
    const ports = await hostPorts(w.host as unknown as UpdateHost);
    const defs = { ...view.definitions! };
    const label = Object.keys(defs).find((k) => k.startsWith('label#'))!;
    defs[label] = { ...defs[label], type: 'BOOLEAN' };
    const p = dryRunSet(TAG, w.plans, { ...view, definitions: defs }, ports);
    const b = breakingOf(p);
    ok(b.some((x) => x.kind === 'property' && x.name === 'label' && x.change === 'retyped' && x.from === 'BOOLEAN' && x.to === 'TEXT'),
      `published/retype: a property the plan retypes is listed (${JSON.stringify(b)})`);
    const priv = breakingOf({ ...p, setRename: { from: TAG, to: `_${TAG}` } }).filter((x) => x.kind === 'private');
    const dot = breakingOf({ ...p, setRename: { from: TAG, to: `.${TAG}` } }).filter((x) => x.kind === 'private');
    const both = breakingOf({ ...p, setRename: { from: `_${TAG}`, to: `_${TAG}-item` } }).filter((x) => x.kind === 'private');
    ok(priv.length === 1 && dot.length === 1 && both.length === 0
      && breakingLine(TAG, priv[0]) === `${TAG} · renamed ${TAG} → _${TAG} — a name starting with _ or . is not published, so the set leaves the library.`,
      `published/private rename: a rename to a _ or . name is listed, one between two such names is not (${priv.length}, ${dot.length}, ${both.length})`);
    const quiet = breakingOf({ ...p, publish: undefined, setRename: { from: TAG, to: `_${TAG}` } });
    ok(quiet.length === 0, `published/unpublished rename: on a set not published, the same rename and retype list nothing (${quiet.length})`);
    // A set the update refuses changes nothing, so nothing on it breaks, however much its plan would.
    const refused = breakingOf({ ...p, blockers: ['the set is refused'] });
    ok(b.length > 0 && refused.length === 0, `published/blocked: a published set the update refuses lists nothing as breaking (${b.length} → ${refused.length})`);
    // A replacement of the member itself is refused for that member, so it is not a change consumers get.
    const self = breakingOf({ ...p, replacedLayers: [{ member: 'size=small', path: '.', reason: 'the member itself' }, { member: 'size=small', path: 'content/label', reason: 'a layer' }] })
      .filter((x) => x.kind === 'replace');
    ok(self.length === 1 && self[0].kind === 'replace' && self[0].path === 'content/label',
      `published/member replaced: a replacement of the member itself (path .) is not listed, one of a layer is (${JSON.stringify(self)})`);
    // THE PER-SET CAP (Q435 A, the copy as built): at most 8 lines per set, then one overflow line counting the rest. The
    // 8 and the wording are literals typed from the approved copy, never read off `DIFFERENCE_LINES` or `breakingSection`.
    const many = Array.from({ length: 11 }, (_, i) => ({ kind: 'drop' as const, member: `size=s${i}` }));
    const few = [{ kind: 'drop' as const, member: 'size=a' }, { kind: 'drop' as const, member: 'size=b' }];
    const capped = breakingSection([{ set: TAG, breaking: many }, { set: 'other', breaking: few }], false);
    const wantCap = [
      'Files that use this library: 13 changes in 2 published sets, passed on at the next library publish.',
      ...many.slice(0, 8).map((d) => `${TAG} · ${d.member} · retired — its instances in files that use this library keep working and show as deprecated.`),
      `${TAG}: 3 more changes not listed.`,
      ...few.map((d) => `other · ${d.member} · retired — its instances in files that use this library keep working and show as deprecated.`),
    ];
    ok(JSON.stringify(capped) === JSON.stringify(wantCap),
      `published/cap: each set lists at most 8 changes, then "N more changes not listed." (${capped.length} lines: ${JSON.stringify(capped.slice(9))})`);
    // #3711 (Q-UF2 A): the callout's lines for a set are the section's for it, the same cap. Literal.
    ok(JSON.stringify(consumerLines(TAG, many)) === JSON.stringify(wantCap.slice(1, 10)), `uf2/cap: a set's callout lines are capped at 8, then the count of the rest (${JSON.stringify(consumerLines(TAG, many).slice(7))})`);
    // #3711 (Q-UF2 A), review of #3751: what the checklist posts for a set past the cap. The button's count is every change
    // (11), the callout's lines the capped 8 plus the count of the rest. Literal. Mutations: `count` read off the capped
    // lines (9), or the lines left uncapped (11) → `uf2/checked set past the cap`.
    const past = checkedSetOf({ ...p, breaking: many }, TAG).changes;
    ok(JSON.stringify(past) === JSON.stringify({ count: 11, lines: wantCap.slice(1, 10), kinds: { breaks: 0, retired: 11, leaves: 0 } }),
      `uf2/checked set past the cap: the button counts all 11 changes, the callout lists 8 and counts the other 3 (${JSON.stringify(past && { count: past.count, lines: past.lines.length })})`);
    // #4481 (owner decision A): THE SPLIT BY KIND, for Update file's one-line summary, counted over every change, never
    // the capped lines. A literal mix typed here: 8 members merged and removed, 1 property removed, 1 layer replaced and
    // 1 layer removed break consumers (11); 2 members retired; 1 rename out of the library. 14 in all, 9 of them past the
    // cap of 8 lines. MUTATIONS: `changeKinds` counting `merge` as retired, or reading the capped lines → `#4481 split`.
    const mix: Breaking[] = [
      ...Array.from({ length: 8 }, (_, i) => ({ kind: 'merge' as const, member: `size=m${i}`, into: 'size=medium' })),
      { kind: 'property', name: 'label', change: 'removed' }, { kind: 'replace', member: 'size=small', path: 'content/label', reason: 'a layer' },
      { kind: 'layer', path: 'content/check', members: 3 }, { kind: 'drop', member: 'size=a' }, { kind: 'drop', member: 'size=b' },
      { kind: 'private', from: TAG, to: `_${TAG}` },
    ];
    const split = checkedSetOf({ ...p, breaking: mix }, TAG).changes;
    ok(split?.count === 14 && split.lines.length === 9 && JSON.stringify(split.kinds) === JSON.stringify({ breaks: 11, retired: 2, leaves: 1 }),
      `#4481 split: a set's changes cross counted by kind, 11 that break, 2 retired, 1 leaving the library, adding up to all 14 past the cap (${JSON.stringify(split && { count: split.count, lines: split.lines.length, kinds: split.kinds })})`);
  }

  // A LAYER REMOVED AND RE-ADDED (#2864): Tag built while its check layer was `check`, updated to plans naming it
  // `checkGlyph` with no ledger entry. The update removes `check` and adds `checkGlyph` on every selected member, so on a
  // published set consumer overrides on `check` are lost; with the shipped `part` entry it is renamed in place and
  // nothing is listed. The names and the 15 are the test's own literals.
  {
    const planned = plansOf(TAG);
    const old = planned.map((p) => JSON.parse(JSON.stringify(p).split('"checkGlyph"').join('"check"')) as AnatomyPlan);
    const CHECK = 'content/labelCheck/check';
    const layerOf = (b: readonly Breaking[] | undefined) => (b ?? []).filter((x): x is Extract<Breaking, { kind: 'layer' }> => x.kind === 'layer');
    const quiet = await world(TAG, old);
    const qp = (await previewUpdate(quiet.host, [{ def: TAG, plans: planned }], undefined, [])).sets[0];
    ok(qp.changes.some((c) => c.part === CHECK && c.to.startsWith('removed')) && qp.breaking === undefined && breakingOf(qp).length === 0,
      `published/layer unpublished: on a set not published, the removed layer is a change and nothing is listed as breaking (${JSON.stringify(qp.breaking ?? null)})`);
    const w = await world(TAG, old);
    (w.api.publish as (n: Node, s: string) => void)(w.set(), 'CURRENT');
    const p = (await previewUpdate(w.host, [{ def: TAG, plans: planned }], undefined, [])).sets[0];
    const lay = layerOf(p.breaking);
    // A missing entry fails the arms below by name rather than throwing.
    const one: Extract<Breaking, { kind: 'layer' }> = lay[0] ?? { kind: 'layer', path: '(none listed)', members: 0 };
    ok(lay.length === 1 && lay[0].path === CHECK && lay[0].members === 15 && JSON.stringify(lay[0].added) === JSON.stringify(['checkGlyph']),
      `published/layer removed: the removed layer is listed once, on its 15 members, beside the layer added in its place (${JSON.stringify(lay)})`);
    ok(breakingLine(TAG, one) === `${TAG} · ${CHECK} · removed from 15 variants — breaks files that use this library: overrides on it are lost. If checkGlyph is this layer renamed, declare the rename and the update renames it in place.`,
      `published/layer line: the line names the layer, what is lost and the in-place fix (${breakingLine(TAG, one)})`);
    ok(previewVerdict({ sets: [p], missing: [], refused: [] }).lines.includes(breakingLine(TAG, one)), 'published/layer section: the check\'s section carries the line');
    // The checklist's set (`checkedSetOf`, what `main.ts` posts): the published set carries its line, the unpublished none.
    const LINE = '1 change affects files that use this library: 1 layer removed, which breaks those files: overrides on it are lost. A declared rename keeps a renamed layer in place.';
    ok(checkedSetOf(p, TAG).breaks === LINE && !('breaks' in checkedSetOf(qp, TAG)),
      `published/checklist set: the checked set posted for the checklist carries the published set's line, and the unpublished set's none (${checkedSetOf(p, TAG).breaks} | ${checkedSetOf(qp, TAG).breaks})`);
    // #3711 (Q-UF2 A): the checked set also carries each change named and the count, for the callout before the run; the
    // #5466 (owner decision C): a layer removed whose name the plan builds nowhere is not rebuilt, so it is named as
    // removed and never warned of. Mutation: every removed layer read as rebuilt → `rebuild/removed only`.
    ok(p.removedLayers?.length === 1 && p.rebuiltLayers === undefined, `rebuild/removed only: a layer the plan no longer names is removed, not warned of as rebuilt (${JSON.stringify(p.rebuiltLayers ?? null)})`);
    // unpublished set carries none. Literal. Mutation: `changes` dropped from `checkedSetOf` → `uf2/checked set`.
    ok(JSON.stringify(checkedSetOf(p, TAG).changes) === JSON.stringify({ count: 1, lines: [`${TAG} · ${CHECK} · removed from 15 variants — breaks files that use this library: overrides on it are lost. If checkGlyph is this layer renamed, declare the rename and the update renames it in place.`], kinds: { breaks: 1, retired: 0, leaves: 0 } })
      && !('changes' in checkedSetOf(qp, TAG)),
      `uf2/checked set: the published set's changes are named and counted for the callout, the unpublished set's absent (${JSON.stringify(checkedSetOf(p, TAG).changes)})`);
    const shipped = (await previewUpdate(w.host, [{ def: TAG, plans: planned }])).sets[0];
    ok(shipped.publish === 'CURRENT' && layerOf(shipped.breaking).length === 0, `published/layer declared: with the shipped part entry the layer is renamed in place and nothing is listed (${JSON.stringify(shipped.breaking ?? null)})`);
    // #3748 review: the apply's publish description counts the removed layer as breaking (Q-UF1 A). The 1 is a literal.
    // Mutation: `breaksConsumers` without `layer` → `uf1/publish layer`.
    const targets = [{ def: TAG, plans: planned }];
    const res = await applyUpdate(w.host, w.api as any, targets, previewHashOf(await previewUpdate(w.host, targets, undefined, [])), { ledger: [] });
    ok(typeof res.publish === 'string' && res.publish.endsWith('\n1 breaking change for library consumers.'),
      `uf1/publish layer: the publish description counts the removed layer as 1 breaking change (${JSON.stringify(res.publish?.split('\n').pop())})`);
  }
  // A LAYER ADDED BY HAND is not in the plan either, but the update skips its member whole (§5), so nothing is removed.
  {
    const w = await world(TAG);
    (w.api.publish as (n: Node, s: string) => void)(w.set(), 'CURRENT');
    const extra = (w.api.createFrame as () => Node)();
    extra.name = 'designer note';
    (membersOf(w.set())[7].appendChild as (c: Node) => void)(extra);
    const p = (await previewUpdate(w.host, [{ def: TAG, plans: w.plans }])).sets[0];
    ok(p.changes.some((c) => c.part === 'designer note' && c.to.startsWith('removed')) && p.handEdits.some((h) => h.path === 'designer note' && h.structural) && p.breaking === undefined,
      `published/layer hand-added: a layer added by hand, whose member the update skips, is not listed as breaking (${JSON.stringify(p.breaking ?? null)})`);
  }
  // #3025: A REPLACEMENT COUNTS ONLY ON A MEMBER THE UPDATE ACTS ON, and every one counts. The plan turns the leading
  // icon into a plain frame, a replacement on every member. One member also has a layer added by hand: the update skips
  // it whole, so its replacement is not a change consumers get. The 44 is typed here: 45 members, less that one.
  const toFrame = (plans: AnatomyPlan[]): AnatomyPlan[] => plans.map((p) => {
    const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
    const lv = planChild(planChild(q.root, 'content'), 'leadingVisual') as unknown as Record<string, unknown>;
    lv.type = 'FRAME';
    for (const k of ['swapTarget', 'propertyRef', 'descendantFills']) delete lv[k];
    return q;
  });
  {
    const w = await world(TAG);
    (w.api.publish as (n: Node, s: string) => void)(w.set(), 'CURRENT');
    const edited = membersOf(w.set())[7];
    const extra = (w.api.createFrame as () => Node)();
    extra.name = 'designer note';
    (edited.appendChild as (c: Node) => void)(extra);
    const p = (await previewUpdate(w.host, [{ def: TAG, plans: toFrame(w.plans) }])).sets[0];
    const reps = (p.breaking ?? []).filter((x): x is Extract<Breaking, { kind: 'replace' }> => x.kind === 'replace');
    ok(p.replacements.some((r) => r.member === String(edited.name)) && p.handEdits.some((h) => h.member === String(edited.name) && h.structural)
      && reps.length === 44 && !reps.some((r) => r.member === String(edited.name)),
      `published/replace skipped: a replacement on a member the update skips for a layer added by hand is not listed as breaking (${reps.length} listed; the skipped member ${reps.some((r) => r.member === String(edited.name)) ? 'listed' : 'not listed'})`);
    // #5466 (owner decision C): a layer whose type changes is replaced, so it warns too, on the 44 members acted on.
    // Mutation: replacements left out of `rebuiltLayers` → `rebuild/replaced`.
    const said = previewVerdict({ sets: [p], missing: [], refused: [] }).lines.filter((l) => /Rebuilt with a new id/.test(l));
    ok(JSON.stringify(said) === JSON.stringify([`${p.set} · content/leadingVisual (44 variants) · Rebuilt with a new id: overrides on placed instances may reset.`]), `rebuild/replaced: a layer replaced for a type change is warned of, on the 44 members the update acts on (${said.join(' | ') || 'no line'})`);
    ok(!('rebuilds' in checkedSetOf({ ...p, blockers: ['x'] }, TAG)), 'rebuild/blocked: a set the update refuses carries no rebuild line, since nothing on it is rebuilt');
  }
  // A member that would need replacing ITSELF is refused whole, so its layers' replacements are not listed either. Its
  // root read as a text layer, in the view the dry run reads.
  {
    const w = await world(TAG);
    (w.api.publish as (n: Node, s: string) => void)(w.set(), 'CURRENT');
    const view = await readSetView(w.set() as never);
    const self = view.members[3].name;
    const odd = { ...view, members: view.members.map((m, i) => (i === 3 ? { ...m, snap: { ...m.snap, type: 'TEXT' } } : m)) };
    const p = dryRunSet(TAG, toFrame(w.plans), odd as never, await hostPorts(w.host as unknown as UpdateHost));
    const b = breakingOf(p);
    const reps = b.filter((x): x is Extract<Breaking, { kind: 'replace' }> => x.kind === 'replace');
    ok(p.replacements.some((r) => r.member === self && r.path === '.') && p.replacements.some((r) => r.member === self && r.path !== '.')
      && reps.length === 44 && !reps.some((r) => r.member === self),
      `published/replace refused member: a member that would need replacing itself has none of its layers listed as breaking (${reps.length} listed; ${self} ${reps.some((r) => r.member === self) ? 'listed' : 'not listed'})`);
    // #5466: nor is its layer warned of. Mutation: the refused-member guard on `rebuiltLayers` dropped → `rebuild/refused member`.
    ok(JSON.stringify(p.rebuiltLayers) === JSON.stringify([{ path: 'content/leadingVisual', members: 44 }]), `rebuild/refused member: a member refused whole adds nothing to the rebuilt layers (${JSON.stringify(p.rebuiltLayers ?? null)})`);
  }
  // NEVER CAPPED. Text Field has 84 members; every layer under the member root changes type (a frame becomes a text
  // layer, anything else a frame), a replacement on each, more than `replacements` keeps (500). Every one is listed.
  // The count is the test's own: every layer it changed, on every member's plan, counted here as it changes them.
  {
    const TF = 'text-field';
    const w = await world(TF);
    (w.api.publish as (n: Node, s: string) => void)(w.set(), 'CURRENT');
    const flipped: string[] = [];
    const flip = (plans: AnatomyPlan[]): AnatomyPlan[] => plans.map((p, i) => {
      const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
      const walk = (n: PlanNode, at: string): void => {
        for (const c of n.children ?? []) {
          const path = at ? `${at}/${c.name}` : c.name;
          walk(c, path);
          (c as unknown as Record<string, unknown>).type = c.type === 'FRAME' ? 'TEXT' : 'FRAME';
          flipped.push(`${i}:${path}`);
        }
      };
      walk(q.root, '');
      return q;
    });
    const next = flip(w.plans);
    const p = (await previewUpdate(w.host, [{ def: TF, plans: next }])).sets[0];
    const reps = (p.breaking ?? []).filter((x) => x.kind === 'replace');
    ok(w.plans.length === 84 && flipped.length > 500 && p.replacements.length === 500 && reps.length === flipped.length,
      `published/replace uncapped: every replacement is listed, past the 500 the dry run's list keeps (${reps.length} listed; ${flipped.length} layers changed over the 84 members; ${p.replacements.length} in the capped list)`);
  }

  // A SET RENAMED TO A PRIVATE NAME, through the ledger as an update would meet it: the set is found under its old name
  // and the rename to `_tag` is listed as breaking on a published set, and not on an unpublished one.
  {
    const PRIV = `_${TAG}`;
    const ledger = [{ def: TAG, kind: 'def' as const, to: PRIV, issue: 2831 }];
    const planned = plansOf(TAG).map((p) => ({ ...JSON.parse(JSON.stringify(p)), component: PRIV }) as AnatomyPlan);
    const quiet = await world(TAG);
    const qp = (await previewUpdate(quiet.host, [{ def: PRIV, plans: planned }], undefined, ledger)).sets[0];
    ok(qp?.setRename?.to === PRIV && qp.breaking === undefined, `published/private unpublished: the rename to ${PRIV} on a set not published lists nothing (${JSON.stringify(qp?.setRename)}, ${JSON.stringify(qp?.breaking ?? null)})`);
    const w = await world(TAG);
    (w.api.publish as (n: Node, s: string) => void)(w.set(), 'CURRENT');
    const p = (await previewUpdate(w.host, [{ def: PRIV, plans: planned }], undefined, ledger)).sets[0];
    ok(JSON.stringify(p?.breaking) === JSON.stringify([{ kind: 'private', from: TAG, to: PRIV }]),
      `published/private shim: on a published set the ledger's rename to ${PRIV} is listed as breaking, and nothing else (${JSON.stringify(p?.breaking ?? null)})`);
    // #3748 review: the apply's publish description does not count the rename as a breaking change for library consumers
    // (Q-UF1 A as built; the classification is held for the owner). Mutation: `breaksConsumers` with `private` →
    // `uf1/publish private`.
    const targets = [{ def: PRIV, plans: planned }];
    const res = await applyUpdate(w.host, w.api as any, targets, previewHashOf(await previewUpdate(w.host, targets, undefined, ledger)), { ledger });
    const tail = res.publish?.split('\n').pop() ?? '';
    ok(typeof res.publish === 'string' && !/^\d+ breaking changes? for library consumers\.$/.test(tail),
      `uf1/publish private: the publish description does not count the private rename as a breaking change (${JSON.stringify(tail)})`);
  }

  // THE CHECKLIST LINE (#2831): one line per published set, each case named with what breaks and what the update does.
  {
    const all: Breaking[] = [
      { kind: 'private', from: TAG, to: `_${TAG}` },
      { kind: 'drop', member: 'size=a' }, { kind: 'drop', member: 'size=b' },
      { kind: 'property', name: 'label', change: 'removed' },
      { kind: 'replace', member: 'size=a', path: 'content/x', reason: 'FRAME → TEXT' }, { kind: 'replace', member: 'size=b', path: 'content/x', reason: 'FRAME → TEXT' },
      { kind: 'layer', path: 'content/check', members: 15, added: ['checkGlyph'] },
    ];
    ok(breakingSummary(all, 'Tag') === '7 changes affect files that use this library: Tag is renamed to a name Figma does not publish, so it leaves the library. 2 Tag members retired. Their instances keep working and show as deprecated. 1 property removed or retyped, which breaks those files: overrides of it are dropped. 1 layer replaced, not updated in place, which breaks those files: overrides on it are lost. 1 layer removed, which breaks those files: overrides on it are lost. A declared rename keeps a renamed layer in place.',
      `published/checklist line: every case is named in the set's one line (${breakingSummary(all, 'Tag')})`);
    // #3711 (Q-UF1 A): the owner's run, two Wallet button members retired and nothing else: neither the line nor the
    // headline clause says "breaks". Literals. Mutation: a drop counted as breaking → `uf1/retired only`.
    const retired: Breaking[] = [{ kind: 'drop', member: 'variant=a' }, { kind: 'drop', member: 'variant=b' }];
    ok(breakingSummary(retired, 'Wallet button') === '2 changes affect files that use this library: 2 Wallet button members retired. Their instances keep working and show as deprecated.'
      && breakingClause([{ breaking: retired }]) === ' · 2 changes affect files that use this library'
      && JSON.stringify(breakingSection([{ set: 'Wallet button', breaking: retired }], true)) === JSON.stringify([
        'Files that use this library: 2 changes made in 1 published set, passed on at the next library publish.',
        'Wallet button · variant=a · retired — its instances in files that use this library keep working and show as deprecated.',
        'Wallet button · variant=b · retired — its instances in files that use this library keep working and show as deprecated.']),
      `uf1/retired only: retired members are named by their effect, never as breaking (${breakingSummary(retired, 'Wallet button')} | ${breakingClause([{ breaking: retired }])})`);
    const one1: Breaking[] = [{ kind: 'drop', member: 'variant=a' }];
    ok(breakingSummary(one1, 'Wallet button') === '1 change affects files that use this library: 1 Wallet button member retired. Its instances keep working and show as deprecated.'
      && breakingClause([{ breaking: one1 }]) === ' · 1 change affects files that use this library', `uf1/retired one: the count agrees with 1 (${breakingSummary(one1, 'Wallet button')})`);
    const prop: Breaking[] = [{ kind: 'property', name: 'label', change: 'removed' }];
    ok(breakingClause([{ breaking: prop }]) === ' · 1 change affects files that use this library and breaks them'
      && breakingClause([{ breaking: [...prop, ...prop] }]) === ' · 2 changes affect files that use this library and break them'
      && breakingClause([{ breaking: [...retired, ...prop] }]) === ' · 3 changes affect files that use this library, 1 breaks them',
      `uf1/clause breaks: the clause says "breaks" for the changes that do (${breakingClause([{ breaking: [...retired, ...prop] }])})`);
    // #3748 review: each kind the published fixture lacks is pinned on its own, so `breaksConsumers` is held for every
    // kind (docs/34: a scope asserts each promised kind is represented). A layer removed breaks those files; a set
    // renamed to a private name leaves the library without breaking them (held for the owner). Literals.
    // Mutations: `breaksConsumers` without `layer` → `uf1/layer counted`; with `private` → `uf1/private not counted`.
    const layerGone: Breaking[] = [{ kind: 'layer', path: 'content/check', members: 15 }];
    ok(breakingClause([{ breaking: layerGone }]) === ' · 1 change affects files that use this library and breaks them'
      && JSON.stringify(breakingSection([{ set: 'Tag', breaking: layerGone }], false)) === JSON.stringify([
        'Files that use this library: 1 change in 1 published set, 1 of them breaking, passed on at the next library publish.',
        'Tag · content/check · removed from 15 variants — breaks files that use this library: overrides on it are lost.'])
      && breakingSection([{ set: 'Tag', breaking: layerGone }], true)[0] === 'Files that use this library: 1 change made in 1 published set, 1 of them breaking, passed on at the next library publish.',
      `uf1/layer counted: a removed layer is counted as breaking in the clause and the section head (${breakingClause([{ breaking: layerGone }])} | ${breakingSection([{ set: 'Tag', breaking: layerGone }], false)[0]})`);
    const privRename: Breaking[] = [{ kind: 'private', from: 'Tag', to: '_Tag' }];
    ok(breakingClause([{ breaking: privRename }]) === ' · 1 change affects files that use this library'
      && JSON.stringify(breakingSection([{ set: 'Tag', breaking: privRename }], false)) === JSON.stringify([
        'Files that use this library: 1 change in 1 published set, passed on at the next library publish.',
        'Tag · renamed Tag → _Tag — a name starting with _ or . is not published, so the set leaves the library.'])
      && breakingSection([{ set: 'Tag', breaking: privRename }], true)[0] === 'Files that use this library: 1 change made in 1 published set, passed on at the next library publish.',
      `uf1/private not counted: a set renamed to a private name is not counted as breaking in the clause or the section head (${breakingClause([{ breaking: privRename }])} | ${breakingSection([{ set: 'Tag', breaking: privRename }], false)[0]})`);
    ok(breakingSummary(undefined) === '' && breakingSummary([]) === '', 'published/checklist quiet: a set with nothing breaking has no line');
  }

  // A SINGLE-COMPONENT DEF (the icons, #2296): each component is published on its own, and the def reads as its most
  // published one, CHANGED over CURRENT. The icon set is exactly what a library publish ships (#2831).
  {
    const plans = plansOf('icon');
    const w = await singleWorld(plans);
    const t = { def: 'icon', plans, single: true };
    const read = async () => (await readSingleView(w.host as unknown as UpdateHost, t)).view.publish;
    const none = await read();
    const [one, two] = w.comps();
    (w.api.publish as (n: Node, s: string) => void)(one, 'CURRENT');
    const current = await read();
    (w.api.publish as (n: Node, s: string) => void)(two, 'CHANGED');
    const changed = await read();
    const p = (await previewUpdate(w.host, [t])).sets[0];
    ok(none === 'UNPUBLISHED' && current === 'CURRENT' && changed === 'CHANGED' && p?.publish === 'CHANGED',
      `published/single: a single-component def reads its components' status, CHANGED over CURRENT (${none}, ${current}, ${changed}, check ${p?.publish})`);
  }

  // PUBLISHED BETWEEN THE CHECK AND THE CONFIRM: the confirm is refused, so it never breaks what the check did not name.
  {
    const w = await world(TAG);
    const next = breakingPlans(w.plans);
    const pre = await previewUpdate(w.host, [{ def: TAG, plans: next }]);
    (w.api.publish as (n: Node, s: string) => void)(w.set(), 'CURRENT');
    const res = await applyUpdate(w.host, w.api as any, [{ def: TAG, plans: next }], previewHashOf(pre));
    ok(!!res.refusedAll && res.outcomes.length === 0, `published/hash: a set published after the check refuses the confirm (${res.refusedAll ?? 'applied'})`);
  }

  // DIALOG GAINS ITS END PLACEMENT (#2877): a published Dialog built before the side sheet, its 12 members (20 before #3392 A) (with the fill
  // footer, #2880), updated to the plan with the four `placement=end` members. Adding a variant value is additive, so the
  // check adds exactly those four and lists NOTHING as breaking: no member dropped, renamed or replaced, no property
  // removed or retyped. The member names are literals typed here, never read off the def.
  {
    const next = plansOf('dialog');
    // `before` is derived from this PR's own plans, so this arm proves the end members are additive, not that the 20
    // existing members are unchanged; their identity is pinned by test.ts's literal `#2609 dialog …` arms.
    const before = next.filter((p) => !/placement=end/.test(planComponentName(p)));
    // The nested close's `swap icon` is a property of FlushIconButton.Neutral in a real file; the shim's plain component
    // carries it here, or the build reads the close's swap override as a miss.
    const w = await world('dialog', before, { extraVars: [...new Set(next.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))], componentProps: { 'flush-icon-button-neutral': { 'swap icon#9:1': { type: 'INSTANCE_SWAP', defaultValue: 'icon/close' } } } });
    (w.api.publish as (n: Node, s: string) => void)(w.set(), 'CURRENT');
    const p = (await previewUpdate(w.host, [{ def: 'dialog', plans: next }])).sets[0];
    // #3392 A: no size axis; #5475: four title values per footer. So 48 members before the end placement and 64 with it.
    const END = ['inline', 'stacked', 'fill', 'none'].flatMap((ft) => ['title', 'both', 'description', 'none'].map((tt) => `placement=end, footer=${ft}, title=${tt}`));
    ok(before.length === 48 && next.length === 64, `premise: Dialog was 48 members and is 64 with the end placement (${before.length} → ${next.length})`);
    ok(p?.publish === 'CURRENT' && JSON.stringify([...p.adds].sort()) === JSON.stringify([...END].sort()) && p.drops.length === 0 && (p.breaking ?? []).length === 0,
      `published/dialog end additive: the 16 end members are added and nothing breaks library consumers (adds ${JSON.stringify(p?.adds)}, drops ${p?.drops.length}, breaking ${JSON.stringify((p?.breaking ?? []).slice(0, 3))})`);
  }

  // DIALOG GAINS ITS FILL FOOTER (#2880, Q492 B): a published Dialog built before the fill footer, its 12 members (18 before #3392 A) (with
  // the end placement, #2877), updated to the plan with the four `footer=fill` members (six before #3392 A). Adding a variant value is additive,
  // so the check adds exactly those six and lists NOTHING as breaking: no member dropped, renamed or replaced, no property
  // removed or retyped. The member names are literals typed here, never read off the def.
  {
    const next = plansOf('dialog');
    // `before` is derived from this PR's own plans, so this arm proves the fill members are additive, not that the 18
    // existing members are unchanged; their identity is pinned by test.ts's literal `#2609 dialog …` arms.
    const before = next.filter((p) => !/footer=fill/.test(planComponentName(p)));
    // The nested close's `swap icon` is a property of FlushIconButton.Neutral in a real file; the shim's plain component
    // carries it here, or the build reads the close's swap override as a miss.
    const w = await world('dialog', before, { extraVars: [...new Set(next.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))], componentProps: { 'flush-icon-button-neutral': { 'swap icon#9:1': { type: 'INSTANCE_SWAP', defaultValue: 'icon/close' } } } });
    (w.api.publish as (n: Node, s: string) => void)(w.set(), 'CURRENT');
    const p = (await previewUpdate(w.host, [{ def: 'dialog', plans: next }])).sets[0];
    // #3392 A: no size axis; #5475: four title values per placement. So 48 members before the fill footer and 64 with it.
    const FILL = ['center', 'bottom', 'full', 'end'].flatMap((pl) => ['title', 'both', 'description', 'none'].map((tt) => `placement=${pl}, footer=fill, title=${tt}`));
    ok(before.length === 48 && next.length === 64, `premise: Dialog was 48 members and is 64 with the fill footer (${before.length} → ${next.length})`);
    ok(p?.publish === 'CURRENT' && JSON.stringify([...p.adds].sort()) === JSON.stringify([...FILL].sort()) && p.drops.length === 0 && (p.breaking ?? []).length === 0,
      `published/dialog fill additive: the 16 fill members are added and nothing breaks library consumers (adds ${JSON.stringify(p?.adds)}, drops ${p?.drops.length}, breaking ${JSON.stringify((p?.breaking ?? []).slice(0, 3))})`);
  }

  // LINK GAINS ITS TONE (#4981, owner decision D3): a published Link built before the axis existed, at its interactive
  // look, updated to the plan with `tone` (interactive first) and the neutral members. The update gives every existing
  // member `tone=interactive` in place (§2: an added axis lands on the first plan's value) and adds the neutral members;
  // it lists NOTHING as breaking library consumers (#2839's `breakingOf`): no member dropped or replaced, no property
  // removed or retyped. Applied, each existing member keeps its node id and key, so consumer instances stay linked. With
  // `neutral` first, every placed link would turn neutral, and this arm fails. (The other half of #4981, the retired
  // `selection` members, is the ledger's `merge` into `unselected`, run from main's real shape in `link selection` below.) Counts typed.
  {
    // The x-small size (#3179) has its own arm below, so both shapes here are the three-size Link.
    const next = plansOf('link').filter((p) => String(p.size) !== 'x-small');
    // `before` is the interactive plans with the `tone` segment taken off: a Link that never had the axis.
    const before = next.filter((p) => p.coord.tone === 'interactive').map((p) => {
      const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
      delete (q.coord as Record<string, string>).tone;
      q.gridAxisOrder = q.gridAxisOrder.filter((a) => a !== 'tone');
      return q;
    });
    const w = await world('link', before, { extraVars: [...new Set(next.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))] });
    (w.api.publish as (n: Node, s: string) => void)(w.set(), 'CURRENT');
    const was = identityOf(w.set());
    ok(before.length === 96 && next.length === 192 && [...was.members.keys()].every((n) => !n.includes('tone=')),
      `premise: a published Link of 96 members with no tone axis, and a plan of 192 (${was.members.size} → ${next.length})`);
    const { pre, res } = await confirm(w, [{ def: 'link', plans: next }]);
    const p = pre.sets[0];
    const added = p?.adds ?? [];
    ok(p?.publish === 'CURRENT' && added.length === 96 && added.every((a) => a.includes('tone=neutral'))
      && p.drops.length === 0 && p.replacements.length === 0 && (p.breaking ?? []).length === 0,
      `published/link tone additive: the 96 neutral members are added, nothing is dropped or replaced, and nothing breaks library consumers (adds ${added.length}, drops ${JSON.stringify(p?.drops.slice(0, 2))}, replaced ${p?.replacements.length}, breaking ${JSON.stringify((p?.breaking ?? []).slice(0, 3))})`);
    // In place: each existing member is renamed to its `tone=interactive` coordinate and keeps its id and key.
    const after = identityOf(w.set());
    const inter = (name: string): string | undefined => [...after.members.keys()].find((n) => n.includes('tone=interactive')
      && n.split(', ').filter((seg) => seg !== 'tone=interactive').sort().join(', ') === name.split(', ').sort().join(', '));
    const lost = [...was.members].filter(([name, m]) => { const to = inter(name); return !to || after.members.get(to)!.id !== m.id || after.members.get(to)!.key !== m.key; }).map(([n]) => n);
    ok(!res.refusedAll && after.members.size === 192 && lost.length === 0,
      `published/link tone in place: applied, the 96 existing members become tone=interactive with their node id and key kept, so consumer instances stay linked (${after.members.size} members, ${lost.length} not kept — ${lost.slice(0, 2).join('; ') || 'none'})`);
  }

  // LINK GAINS ITS X-SMALL SIZE (#3179, owner decision D-A5 A): a published Link of 192 members over three sizes (since
  // #4981's tone), updated to the plan with `x-small` on the size axis. A value added to an axis that already exists
  // renames nothing: the 192 keep their names, node ids and keys, and the 64 x-small members are added. Nothing is dropped or replaced and nothing
  // breaks library consumers (#2839's `breakingOf`). `before` is this PR's plan with the x-small members taken off, which
  // is the published shape exactly: the other sizes' plans do not read the size list. Counts are typed here.
  {
    const next = plansOf('link');
    const before = next.filter((p) => String(p.size) !== 'x-small');
    // The file a brand built holds every body text style, x-small's included; the world seeds only what `before` binds.
    const w = await world('link', before, { extraVars: [...new Set(next.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))], extraStyles: [...new Set(next.flatMap((p) => planTextStyles(p.root)))] });
    (w.api.publish as (n: Node, s: string) => void)(w.set(), 'CURRENT');
    const was = identityOf(w.set());
    ok(before.length === 192 && next.length === 256 && [...was.members.keys()].every((n) => !n.includes('size=x-small')),
      `premise: a published Link of 192 members with no x-small, and a plan of 256 (${was.members.size} → ${next.length})`);
    const { pre, res } = await confirm(w, [{ def: 'link', plans: next }]);
    const p = pre.sets[0];
    const added = p?.adds ?? [];
    ok(p?.publish === 'CURRENT' && added.length === 64 && added.every((a) => a.includes('size=x-small'))
      && p.drops.length === 0 && p.replacements.length === 0 && (p.breaking ?? []).length === 0,
      `published/link x-small additive: the 64 x-small members are added, nothing is dropped or replaced, and nothing breaks library consumers (adds ${added.length}, drops ${JSON.stringify(p?.drops.slice(0, 2))}, replaced ${p?.replacements.length}, breaking ${JSON.stringify((p?.breaking ?? []).slice(0, 3))})`);
    const after = identityOf(w.set());
    const lost = [...was.members].filter(([name, m]) => { const to = after.members.get(name); return !to || to.id !== m.id || to.key !== m.key; }).map(([n]) => n);
    ok(!res.refusedAll && after.members.size === 256 && lost.length === 0,
      `published/link x-small in place: applied, the 192 existing members keep their names, node ids and keys, so consumer instances stay linked (${after.members.size} members, ${lost.length} not kept — ${lost.slice(0, 2).join('; ') || 'none'})`);
  }

  // LIST AND LIST.ITEM GAIN THEIR X-SMALL SIZE (#3330, owner decisions Q1–Q4 A): a published set of 9 members over three
  // sizes, updated to the plan with `x-small` on the size axis. As for Link (#3179), a value added to an existing axis
  // renames nothing: the 9 keep their names, node ids and keys, and the 3 x-small members are added. Nothing is dropped
  // or replaced and nothing breaks library consumers. Counts are typed here.
  for (const id of ['list-item', 'list']) {
    const next = plansOf(id);
    const before = pre3330(id);
    const props = id === 'list' ? { componentProps: { 'list-item': { 'label#7:1': { type: 'TEXT' as const, defaultValue: 'List item' }, 'number#7:2': { type: 'TEXT' as const, defaultValue: '1.' } } } } : {};
    const w = await world(id, before, { extraVars: [...new Set(next.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))], extraStyles: [...new Set(next.flatMap((p) => planTextStyles(p.root)))], ...props });
    (w.api.publish as (n: Node, s: string) => void)(w.set(), 'CURRENT');
    const was = identityOf(w.set());
    ok(before.length === 9 && next.length === 12 && [...was.members.keys()].every((n) => !n.includes('size=x-small')),
      `premise: a published ${id} of 9 members with no x-small, and a plan of 12 (${was.members.size} → ${next.length})`);
    const { pre, res } = await confirm(w, [{ def: id, plans: next }]);
    const p = pre.sets[0];
    const added = p?.adds ?? [];
    ok(p?.publish === 'CURRENT' && added.length === 3 && added.every((x) => x.includes('size=x-small'))
      && p.drops.length === 0 && p.replacements.length === 0 && (p.breaking ?? []).length === 0,
      `published/list x-small additive (${id}): the 3 x-small members are added, nothing is dropped or replaced, and nothing breaks library consumers (adds ${added.length}, drops ${JSON.stringify(p?.drops.slice(0, 2))}, replaced ${p?.replacements.length}, breaking ${JSON.stringify((p?.breaking ?? []).slice(0, 3))})`);
    const after = identityOf(w.set());
    const lost = [...was.members].filter(([name, m]) => { const to = after.members.get(name); return !to || to.id !== m.id || to.key !== m.key; }).map(([n]) => n);
    ok(!res.refusedAll && after.members.size === 12 && lost.length === 0,
      `published/list x-small in place (${id}): applied, the 9 existing members keep their names, node ids and keys, so consumer instances stay linked (${after.members.size} members, ${lost.length} not kept — ${lost.slice(0, 2).join('; ') || 'none'})`);
  }

  // ACCORDION GAINS ITS `indicator` AXIS (#2878, Q-block A): a published Accordion built before the axis, its 24 members
  // nesting `_accordion-indicator` with `indicator` EXPOSED (Q183), updated to the plan where the Accordion carries the
  // axis and the nested instance follows it. `before` is projected from the pre-#2878 def, rebuilt here from the current
  // one with the axis taken off and the nests put back to `nest-exposed`, so the old shape is typed, not read off the new
  // plan. The update gives every existing member `indicator=chevron` in place and adds the 24 plus-minus members; nothing
  // is dropped or replaced, no property is removed or retyped, so NOTHING breaks library consumers (#2839). Applied, each
  // of the 24 keeps its node id and key, and its header's nested indicator keeps its node id, so a consumer's override of
  // the nested indicator (a plus-minus picked through the old exposed property) stays on the instance.
  {
    const acc = componentDefs.find((x) => x.id === 'accordion')!;
    const { indicator: _gone, ...oldVariants } = acc.variants;
    const { indicator: _goneKind, ...oldKinds } = acc.axisKinds ?? {};
    const exposed = { kind: 'nest-exposed' as const, variant: { indicator: 'chevron', expansion: 'collapsed', size: 'medium' }, expose: ['indicator'], follow: ['expansion', 'size'] };
    const oldDef: ComponentDef = {
      ...acc,
      variants: oldVariants,
      axisKinds: oldKinds,
      figmaProperties: { ...acc.figmaProperties!, variantAxes: ['expansion', 'iconPosition', 'size'] },
      anatomy: { ...acc.anatomy!, parts: { ...acc.anatomy!.parts, leadingGlyph: { ...acc.anatomy!.parts.leadingGlyph, nesting: exposed }, trailingGlyph: { ...acc.anatomy!.parts.trailingGlyph, nesting: exposed } } },
    };
    const before = figmaAnatomySet(oldDef, { swapTarget: SWAP_TARGET });
    const next = plansOf('accordion');
    const glyphOf = (p: AnatomyPlan): PlanNode | undefined => { const walk = (n: PlanNode): PlanNode | undefined => (n.name === 'leadingGlyph' || n.name === 'trailingGlyph' ? n : (n.children ?? []).map(walk).find(Boolean)); return walk(p.root); };
    // The indicator set is in the file as a SET, so each header instance resolves to its member (#2738).
    const indicatorSet = { name: '_accordion-indicator', variants: plansOf('_accordion-indicator').map(planComponentName) };
    const w = await world('accordion', before, { fileSets: [indicatorSet], extraVars: [...new Set(next.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))] });
    (w.api.publish as (n: Node, s: string) => void)(w.set(), 'CURRENT');
    const was = identityOf(w.set());
    ok(before.length === 24 && next.length === 48 && [...was.members.keys()].every((n) => !n.includes('indicator=')) && before.every((p) => JSON.stringify(glyphOf(p)?.nestExpose) === '["indicator"]'),
      `premise: a published Accordion of 24 members with no indicator axis, its nested indicator exposed, and a plan of 48 (${was.members.size} → ${next.length})`);
    const { pre, res } = await confirm(w, [{ def: 'accordion', plans: next }]);
    const p = pre.sets[0];
    const added = p?.adds ?? [];
    ok(p?.publish === 'CURRENT' && added.length === 24 && added.every((a) => a.includes('indicator=plus-minus'))
      && p.drops.length === 0 && p.replacements.length === 0 && p.properties.remove.length === 0 && p.properties.retype.length === 0 && (p.breaking ?? []).length === 0,
      `published/accordion indicator additive: the 24 plus-minus members are added, nothing is dropped, replaced, removed or retyped, and nothing breaks library consumers (adds ${added.length}, drops ${JSON.stringify(p?.drops.slice(0, 2))}, replaced ${JSON.stringify(p?.replacements.slice(0, 2))}, props removed ${JSON.stringify(p?.properties.remove)}, breaking ${JSON.stringify((p?.breaking ?? []).slice(0, 3))})`);
    const after = identityOf(w.set());
    const chev = (name: string): string | undefined => [...after.members.keys()].find((n) => n.includes('indicator=chevron')
      && n.split(', ').filter((seg) => seg !== 'indicator=chevron').sort().join(', ') === name.split(', ').sort().join(', '));
    const glyphId = (kids: Map<string, string>): string | undefined => [...kids].find(([path]) => /(leading|trailing)Glyph#\d+$/.test(path))?.[1];
    const lost = [...was.members].filter(([name, m]) => { const to = chev(name); const a = to ? after.members.get(to)! : undefined; return !a || a.id !== m.id || a.key !== m.key || !glyphId(m.kids) || glyphId(a.kids) !== glyphId(m.kids); }).map(([n]) => n);
    ok(!res.refusedAll && after.members.size === 48 && lost.length === 0,
      `published/accordion indicator in place: applied, the 24 existing members become indicator=chevron with their node id and key kept, and each header's nested indicator keeps its node id, so consumer instances and their indicator overrides stay (${after.members.size} members, ${lost.length} not kept — ${lost.slice(0, 2).join('; ') || 'none'})`);
  }
}

/* ── message default off (#2926) ─────────────────────────────────────────────────────────────────────── */
section('message default off — Update flips the set\'s `message` default to off in place, and a designer\'s own value on an instance is kept (#2926)');
{
  // A file built before #2926 by the real executor: each field's def with the message switch ON by default. `true` is
  // typed here as the old file's value, never read off the def, which now says false.
  const LABEL_MEMBERS = ['medium', 'small', 'large'].flatMap((size) => ['primary', 'secondary'].flatMap((emphasis) => ['regular', 'bold'].flatMap((weight) =>
    ['rest', 'disabled'].map((state) => `size=${size}, emphasis=${emphasis}, weight=${weight}, state=${state}`))));
  // Textarea left the list with #5424: its message is a `footer` value, not a switch (the engine test holds it off by default).
  for (const id of ['text-field', 'password-field', 'select']) {
    const d = componentDefs.find((x) => x.id === id)!;
    const fp = d.figmaProperties!;
    const oldDef = { ...d, figmaProperties: { ...fp, booleans: { ...fp.booleans, showMessage: { ...fp.booleans!.showMessage, default: true } } } };
    const old = figmaAnatomySet(oldDef, { swapTarget: SWAP_TARGET });
    const planned = plansOf(id);
    const componentProps = id === 'password-field' ? { button: { 'label#7:1': { type: 'TEXT', defaultValue: 'Button' } } } : undefined;
    const w = await world(id, old, { fileSets: [{ name: 'field-label', variants: LABEL_MEMBERS }], componentProps });
    const defs0 = w.set().componentPropertyDefinitions as Record<string, { type: string; defaultValue?: unknown }>;
    const key = Object.keys(defs0).find((k) => k.split('#')[0] === 'message')!;
    ok(!!key && defs0[key].type === 'BOOLEAN' && defs0[key].defaultValue === true, `premise: the ${id} file's set declares 'message', on by default (${key}: ${String(defs0[key]?.defaultValue)})`);
    const msgNodes = (): Node[] => {
      const walk = (n: Node): Node[] => [...((n.componentPropertyReferences as Record<string, string> | null)?.visible === key ? [n] : []), ...(n.type === 'INSTANCE' ? [] : ((n.children as Node[] | undefined) ?? []).flatMap(walk))];
      return membersOf(w.set()).flatMap(walk);
    };
    ok(msgNodes().length >= 84 && msgNodes().every((n) => n.visible !== false), `premise: ${id}: every member's message node is shown (${msgNodes().filter((n) => n.visible === false).length} of ${msgNodes().length} hidden)`);
    // Three placed instances: one untouched, one a designer turned off, one a designer turned on.
    const comps = w.api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as unknown as { name: string; createInstance: () => Node }[];
    const main = comps.find((c) => c.name === String(membersOf(w.set())[0].name))!;
    const [untouched, turnedOff, turnedOn] = [main.createInstance(), main.createInstance(), main.createInstance()];
    (turnedOff.setProperties as (p: Record<string, boolean>) => void)({ [key]: false });
    (turnedOn.setProperties as (p: Record<string, boolean>) => void)({ [key]: true });
    const valueOf = (inst: Node): unknown => (inst.componentProperties as Record<string, { value: unknown }>)[key]?.value;
    const before = identityOf(w.set());
    const { pre, res } = await confirm(w, [{ def: id, plans: planned }]);
    const props = pre.sets[0].properties;
    ok(props.edit.length === 1 && props.edit[0].name === 'message' && props.edit[0].from === 'true' && props.edit[0].to === 'false' && !props.add.length && !props.remove.length && !props.rename.length && !props.retype.length,
      `${id} message/dry run: one property edit, 'message' true → false, nothing added, removed, renamed or retyped (${JSON.stringify(props)})`);
    ok(applyVerdict(res).ok, `${id} message/verdict: ${applyVerdict(res).headline} (${applyVerdict(res).lines.slice(0, 2).join(' | ').slice(0, 240)})`);
    const defs1 = w.set().componentPropertyDefinitions as Record<string, { type: string; defaultValue?: unknown }>;
    ok(defs1[key]?.defaultValue === false, `${id} message/set default: the same property (${key}) now defaults to off (${String(defs1[key]?.defaultValue)})`);
    ok(msgNodes().length >= 84 && msgNodes().every((n) => n.visible === false), `${id} message/members: every member's message node is now hidden (${msgNodes().filter((n) => n.visible !== false).length} of ${msgNodes().length} still shown)`);
    ok(valueOf(untouched) === false && valueOf(turnedOff) === false && valueOf(turnedOn) === true,
      `${id} message/instances: the untouched instance follows the new default (off), and each designer's own value is kept (off stays off, on stays on) (${String(valueOf(untouched))}, ${String(valueOf(turnedOff))}, ${String(valueOf(turnedOn))})`);
    const after = identityOf(w.set());
    ok(after.set.join() === before.set.join() && [...before.members].every(([name, b]) => after.members.get(name)?.key === b.key && after.members.get(name)?.id === b.id), `${id} message/keys: the set and every member keep their keys and ids`);
    const post = (await previewUpdate(w.host, [{ def: id, plans: planned }])).sets[0];
    ok(post.counts.current === post.counts.members && !post.properties.edit.length, `${id} message/settled: a second dry run reads every member current and lists no property edit (${JSON.stringify(post.counts)}; ${JSON.stringify(post.properties.edit)})`);
  }
}

section('kept views — the pass\'s reads the Update check reuses are dropped by every change that can move them (#3313, #3348)');
{
  // #3313 KEEPS THE HAND-EDIT PASS'S MEMBER READS for the Update check (`member-views.ts`). Figma never reports a node
  // updated by a style change, nor an instance sublayer updated by its main component (`documentchange`, "Special
  // cases"), so a member can resize with only the style's or the main's own change heard. Each arm keeps the set's read,
  // resizes a member through the shim with no change of its own (as Figma re-flows it), sends the one change Figma would,
  // and lays the check against the kept read: the answer must be the fresh read's, whole. The premise shows the kept read
  // is stale: laid against it with no drop, the check reads no move where the fresh read reads some.
  //   · `views/style`: a `STYLE_PROPERTY_CHANGE`. Mutation: `STYLE_*` changes skipped by `dropFor` → `views/style`.
  //   · `views/main …`: a change on a main component outside every set, on one inside another set, and on a node inside
  //     another set's member. Mutation: `dropFor` dropping only the touched set's view → `views/main …`.
  //   · `views/canvas`: a change outside every component and set keeps the view (the reuse is not given up for nothing).
  //   · `views/epoch`: a read that ran across a drop is not kept. Mutation: `keepView` ignoring its epoch → `views/epoch`.
  const { dropFor, dropViews, keepView, keptCount, keptView, noteVariables, variablesPrint, viewEpoch, watchViews } = await import('./src/member-views');
  watchViews(true);
  // #3364: a view is kept only under a print of the file's variables, and each check prints them again as it starts.
  const KEPT = { view: keptView, under: async (h: unknown) => noteVariables(await variablesPrint(h as never)) };
  const answer = (pre: Awaited<ReturnType<typeof previewUpdate>>): string => JSON.stringify(pre);
  const page = { type: 'PAGE', id: 'p:0', parent: { type: 'DOCUMENT', id: '0:0' } };
  const otherSet = { type: 'COMPONENT_SET', id: 'B:set', parent: page };
  const otherMember = { type: 'COMPONENT', id: 'B:m', parent: otherSet };
  const CASES: [string, unknown[]][] = [
    ['views/style: a text style\'s font size edited', [{ type: 'STYLE_PROPERTY_CHANGE', properties: ['fontSize'] }]],
    ['views/main single: a main component outside every set resized', [{ type: 'PROPERTY_CHANGE', node: { type: 'COMPONENT', id: 'C:1', parent: page }, properties: ['width', 'height'] }]],
    ['views/main set: a member of another set resized', [{ type: 'PROPERTY_CHANGE', node: otherMember, properties: ['width', 'height'] }]],
    ['views/main inside: a text inside another set\'s member edited', [{ type: 'PROPERTY_CHANGE', node: { type: 'TEXT', id: 'B:t', parent: otherMember }, properties: ['characters'] }]],
  ];
  for (const [label, changes] of CASES) {
    const w = await world(TAG);
    const targets = [{ def: TAG, plans: w.plans }];
    dropViews();
    noteVariables(await variablesPrint(w.host));
    keepView(await readSetView(w.set() as never), viewEpoch());
    const id = String(w.set().id);
    const m = membersOf(w.set())[0];
    // Grown as a re-flow grows it: the shim's live size getters replaced, since the node's own setters would be a change.
    const [w0, h0] = [Number(m.width), Number(m.height)];
    Object.defineProperty(m, 'width', { configurable: true, get: () => w0 + 300 });
    Object.defineProperty(m, 'height', { configurable: true, get: () => h0 + 30 });
    const fresh = await previewUpdate(w.host, targets);
    const stale = await previewUpdate(w.host, targets, undefined, undefined, KEPT);
    dropFor(changes as never);
    const after = await previewUpdate(w.host, targets, undefined, undefined, KEPT);
    ok((fresh.sets[0].counts.move ?? 0) > 0 && answer(stale) !== answer(fresh) && keptView(id) === undefined && answer(after) === answer(fresh),
      `${label}: every kept view is dropped, and the check's answer is a fresh read's (move ${fresh.sets[0].counts.move ?? 0} fresh, ${stale.sets[0].counts.move ?? 0} against the stale read, ${after.sets[0].counts.move ?? 0} after the change; view ${keptView(id) ? 'still kept' : 'dropped'})`);
  }
  {
    const w = await world(TAG);
    dropViews();
    noteVariables(await variablesPrint(w.host));
    keepView(await readSetView(w.set() as never), viewEpoch());
    dropFor([{ type: 'PROPERTY_CHANGE', node: { type: 'FRAME', id: 'F:1', name: 'tag usage', parent: page }, properties: ['width'] }] as never);
    ok(keptView(String(w.set().id)) !== undefined, `views/canvas: a change to a frame outside every component and set keeps the view (${keptCount()} kept)`);
    const since = viewEpoch();
    const view = await readSetView(w.set() as never);
    dropViews();
    keepView(view, viewEpoch());
    ok(keptCount() === 1, `premise: a read begun after the last drop is kept (${keptCount()})`);
    dropViews();
    const before = viewEpoch();
    const read = await readSetView(w.set() as never);
    dropFor([{ type: 'PROPERTY_CHANGE', node: otherMember, properties: ['width'] }] as never);
    keepView(read, before);
    ok(since !== before && keptCount() === 0, `views/epoch: a read that ran across a drop is not kept (${keptCount()} kept)`);
  }
  dropViews(); watchViews(false);
}

section('kept views — a variable\'s value edited in the Variables panel drops them (#3364)');
{
  // #3364 (found in #3348): Figma reports no document change when a variable's VALUE is edited in the Variables panel,
  // yet every member bound to it re-resolves. So a kept view is read under a print of the file's variables
  // (`variablesPrint`), the pass prints them before it reads, and each check prints them again as it starts
  // (`KeptViews.under`): a print that moved drops every view. Two checks with a value edited between them: the first
  // reuses the kept read and gives a fresh read's answer; then a float variable the member binds is rewritten through the
  // shim (`setValueForMode`, no change heard), and the member re-resolved as Figma re-resolves it (its size getters
  // replaced, as the `views/…` arms above do). The second check must give the fresh read's answer, whole. The premise
  // shows the kept read is stale: laid against it with the print not taken, the check reads no move where a fresh read
  // reads some.
  //   · `values/edited`. Mutation: `noteVariables` never dropping on a moved print → `values/edited`.
  //   · `values/unchanged`: an unedited file keeps the view, so the reuse is not given up for nothing.
  //   · `values/unreadable`: a print the host refuses drops every view. Mutation: a `null` print kept → `values/unreadable`.
  //   · `values/no print`: a read with no print to compare against is never kept. Mutation: `keepView` not asking for a
  //     print → `values/no print`.
  const { dropViews, keepView, keptCount, keptView, noteVariables, variablesPrint, viewEpoch, watchViews } = await import('./src/member-views');
  const answer = (pre: Awaited<ReturnType<typeof previewUpdate>>): string => JSON.stringify(pre);
  const KEPT = { view: keptView, under: async (h: unknown) => noteVariables(await variablesPrint(h as never)) };
  const UNPRINTED = { view: keptView, under: async () => undefined };
  watchViews(true);
  const w = await world(TAG);
  const targets = [{ def: TAG, plans: w.plans }];
  const id = String(w.set().id);
  dropViews();
  noteVariables(await variablesPrint(w.host));
  keepView(await readSetView(w.set() as never), viewEpoch());
  const first = await previewUpdate(w.host, targets, undefined, undefined, KEPT);
  ok(keptView(id) !== undefined && answer(first) === answer(await previewUpdate(w.host, targets)),
    `values/unchanged: with no value edited, the first check keeps the view and gives a fresh read's answer (view ${keptView(id) ? 'kept' : 'dropped'})`);
  // The edit: a float variable the first member binds, rewritten in every mode it holds, as the Variables panel does.
  const m = membersOf(w.set())[0];
  const boundIds = Object.values((m.boundVariables ?? {}) as Record<string, { id?: string } | { id?: string }[]>).flatMap((b) => (Array.isArray(b) ? b : [b])).map((b) => b?.id).filter(Boolean);
  const vars = await w.api.variables.getLocalVariablesAsync() as { id: string; name: string; resolvedType?: string; setValueForMode: (mode: string, v: unknown) => void }[];
  const edited = vars.find((v) => boundIds.includes(v.id) && !/\/color\//.test(v.name));
  ok(!!edited, `premise: the first ${TAG} member binds a float variable to edit (${edited?.name ?? `none of ${boundIds.length}`})`);
  const printBefore = await variablesPrint(w.host);
  edited?.setValueForMode('m:0', 99);
  ok(printBefore !== await variablesPrint(w.host), `premise: the edit moves the file's variables print`);
  const [w0, h0] = [Number(m.width), Number(m.height)];
  Object.defineProperty(m, 'width', { configurable: true, get: () => w0 + 300 });
  Object.defineProperty(m, 'height', { configurable: true, get: () => h0 + 30 });
  const fresh = await previewUpdate(w.host, targets);
  const stale = await previewUpdate(w.host, targets, undefined, undefined, UNPRINTED);
  ok((fresh.sets[0].counts.move ?? 0) > 0 && answer(stale) !== answer(fresh),
    `premise: laid against the kept read with no print taken, the check misses the re-resolved member (move ${fresh.sets[0].counts.move ?? 0} fresh, ${stale.sets[0].counts.move ?? 0} against the kept read)`);
  const second = await previewUpdate(w.host, targets, undefined, undefined, KEPT);
  ok(keptView(id) === undefined && answer(second) === answer(fresh),
    `values/edited: a variable's value edited between two checks drops every kept view, and the second check's answer is a fresh read's (move ${second.sets[0].counts.move ?? 0}; view ${keptView(id) ? 'still kept' : 'dropped'})`);
  // A print the host refuses drops every view.
  keepView(await readSetView(w.set() as never), viewEpoch());
  const keptNow = keptCount();
  noteVariables(null);
  ok(keptNow === 1 && keptCount() === 0, `values/unreadable: a variables print the host refuses drops every kept view (${keptNow} kept before, ${keptCount()} after)`);
  // With no print to read under (watching restarted), a read is never kept.
  watchViews(false); watchViews(true);
  keepView(await readSetView(w.set() as never), viewEpoch());
  ok(keptCount() === 0, `values/no print: a read with no variables print to compare against is never kept (${keptCount()} kept)`);
  dropViews(); watchViews(false);
}

// #3326 PR 1 review S1: A STOP THE PERSON ASKED FOR, IN A FILE THAT NAMES ITS SET ITS OWN WAY. The set is "Tag set" in
// the file and `tag` in the engine, as a library's sets are ("Button" for `button`). The stop comes before the first
// write, so the set is left; its cause names the def, never the set's name in the file. Mutations: the halt's cause loop
// dropped → this arm; `leftDefs` filled from the sets' names → this arm and `causes/every verdict`.
section('causes — a stopped run names each set it left by its def id');
{
  const named = plansOf(TAG).map((p) => ({ ...JSON.parse(JSON.stringify(p)), component: 'Tag set' }) as AnatomyPlan);
  const w = await world(TAG, named, { extraVars: ['space/999'] });
  ok(String(w.set().name) === 'Tag set', `premise: the set is named "Tag set" in the file (${String(w.set().name)})`);
  const targets = [{ def: TAG, plans: moveGap(named) }];
  const pre = await previewUpdate(w.host, targets);
  const res = await applyUpdate(w.host, w.api as any, targets, previewHashOf(pre), { stop: () => true });
  ok(JSON.stringify(res.halted?.left) === JSON.stringify(['Tag set']), `premise: the stop left the set, by its name in the file (${JSON.stringify(res.halted)})`);
  const v = applyVerdict(res);
  ok(JSON.stringify(v.causes) === JSON.stringify([{ kind: 'warn', subject: TAG, what: 'not updated',
    reasons: ['Stopped before the first write, as asked. Nothing was written. Not updated, and still due: Tag set.'] }]),
    `causes/halted: the set the stop left is a cause, its subject the def id and the stop its reason (${JSON.stringify(v.causes)})`);
}

// #3393, AND THE OWNER'S UPDATE FILE RUN, 2026-11-12: SignInButton's provider glyph, painted white on Apple black and Facebook blue (owner
// decision Q846 A, the plan's `literalTint`), is checked on the VECTORs inside the nested instance (`anatomy-readback.ts`
// `literalTint`, through `findAll`). The dry run and the verify read a SNAPSHOT of each member (`snapshotMember`), which
// stopped at every instance with no way into it, so the check read "no VECTOR inside to read the tint from" on all 24 tinted
// members: each read "to update" on every dry run, and each failed the verify after the build had painted it. Expected
// counts are literals typed here: 96 members, 24 tinted. Mutation: `snapshotMember` not attaching the instance's vectors
// → `glyph tint/dry run` and `glyph tint/verify`.
section('tint — SignInButton\'s white glyph on a dark fill reads current, and verifies after an update (owner run 2026-11-12)');
{
  const id = 'sign-in-button';
  const plans = plansOf(id);
  const tinted = plans.filter((p) => JSON.stringify(p.root).includes('"literalTint"')).map(planComponentName);
  ok(plans.length === 96 && tinted.length === 24, `glyph tint/premise: 96 members, 24 of them tinted (${plans.length}, ${tinted.length})`);
  // The harness's provider logo is a stand-in with no size, so the mark's aspect lock is the one build miss (the card
  // mark's limit in `<host> leads`): this arm reads the tint and nothing else of the mark.
  const allowMisses: string[] = [];
  const w = await world(id, plans, { extraVars: ['space/999'], allowMisses });
  const other = allowMisses.filter((x) => !x.startsWith('mark.aspectLock -> '));
  ok(other.length === 0, `glyph tint/build: the build's only misses are the stand-in's aspect lock, none a tint (${other[0] ?? 'none'})`);
  const pre = await previewUpdate(w.host, [{ def: id, plans }]);
  const c = pre.sets[0]?.counts;
  ok(!!c && c.update === 0 && c.handEdited === 0 && c.current === 96,
    `glyph tint/dry run: the set as just built reads current, its 24 tinted members too (${JSON.stringify(c)}; ${JSON.stringify(pre.sets[0]?.changes ?? []).slice(0, 300)})`);
  // Every member changes (the root's gap), so the apply writes all 96 and the verify reads every tinted glyph.
  const moved = plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; (q.root.bound as Record<string, string>).itemSpacing = 'space/999'; return q; });
  const { res } = await confirm(w, [{ def: id, plans: moved }]);
  const o = res.outcomes[0];
  const tint = o.content.filter((x) => x.includes('literalTint'));
  ok(o.updated.length === 96 && tint.length === 0,
    `glyph tint/verify: all 96 updated, and no tinted glyph reads as differing from the plan (${o.updated.length} updated; ${tint.length} tint lines${tint.length ? `: ${tint[0]}` : ''})`);
}

// #4068, THE OWNER'S UPDATE FILE RUN, 2026-11-18: Sign-in button's Google labels declare Google Sans Medium with a
// fallback, Roboto Medium (the def's `font.fallback`). Google Sans was not installed, the executor wrote Roboto Medium,
// and the summary read "36 parts not written as planned". A declared fallback that landed is the designed outcome: it is
// reported as a fallback, one line per part and face, and is not a part to check. A face whose fallback did not land either
// stays a miss. Expected counts are literals typed here: 96 members, 36 of them on Google Sans. The font refusal is the
// host's (`loadFontAsync` throwing), set after the build so the update meets it. Mutations: `splitFontFallbacks` not
// called → `fallback/reported`, `fallback/not a miss`, `fallback/line`; its `notLanded` read dropped → `fallback/miss kept`,
// `fallback/miss line`.
section("fallback — a declared font fallback that landed is reported as a fallback, not as parts not written (#4068)");
{
  const id = 'sign-in-button';
  const plans = plansOf(id);
  const google = plans.filter((p) => JSON.stringify(p.root).includes('"family":"Google Sans"')).map(planComponentName);
  ok(plans.length === 96 && google.length === 36, `fallback/premise: 96 members, 36 of them on Google Sans (${plans.length}, ${google.length})`);
  const deep = (n: Node, name: string): Node | undefined => (n.children as Node[] | undefined)?.reduce<Node | undefined>((f, c) => f ?? (c.name === name ? c : deep(c, name)), undefined);
  const labelsOf = (set: Node): Node[] => membersOf(set).filter((m) => google.includes(String(m.name))).map((m) => deep(m, 'label')).filter((l): l is Node => !!l);
  // `hold` runs on the host's own built label nodes before the update, for a host that does not keep a font write.
  const run = async (refused: readonly string[], hold?: (label: Node) => void) => {
    const allowMisses: string[] = [];
    const w = await world(id, plans, { extraVars: ['space/999'], allowMisses });
    if (hold) for (const l of labelsOf(w.set())) hold(l);
    // The host's own refusal, in Figma's words, for each face the test names; the shim's methods are fixed, so a copy.
    const api = { ...w.api, loadFontAsync: async (fn: { family: string; style: string }) => {
      if (refused.includes(`${fn.family} ${fn.style}`)) throw new Error(`The font "${fn.family} ${fn.style}" could not be loaded`);
      return w.api.loadFontAsync(fn);
    } };
    const moved = plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; (q.root.bound as Record<string, string>).itemSpacing = 'space/999'; return q; });
    const targets = [{ def: id, plans: moved }];
    const pre = await previewUpdate(w.host, targets);
    const res = await applyUpdate(w.host, api as any, targets, previewHashOf(pre));
    return { w, res, o: res.outcomes[0], v: applyVerdict(res) };
  };
  // THE FALLBACK LANDED: Google Sans refused, Roboto Medium written.
  {
    const { w, o, v } = await run(['Google Sans Medium']);
    // The witness is the host's own label nodes, never the update's report.
    const labels = labelsOf(w.set()).map((l) => l.fontName as { family: string; style: string } | undefined);
    ok(labels.length === 36 && labels.every((f) => f?.family === 'Roboto' && f.style === 'Medium'),
      `fallback/premise written: the host's 36 Google labels hold Roboto Medium (${labels.length}; ${JSON.stringify(labels[0])})`);
    ok(o.updated.length === 96 && JSON.stringify(o.fallbacks) === JSON.stringify([{ part: 'label', face: 'Google Sans Medium', used: 'Roboto Medium', count: 36 }]),
      `fallback/reported: one fallback, 36 labels (${JSON.stringify(o.fallbacks)})`);
    ok(!o.misses.some((x) => x.startsWith('label.font -> ')), `fallback/not a miss: no label font miss is left (${o.misses.filter((x) => x.startsWith('label.font')).length})`);
    ok(v.lines.includes("sign-in-button: Google Sans Medium isn't installed, so 36 labels use Roboto Medium, as the component allows.")
      && !v.lines.some((l) => l.includes('not written as planned') && l.includes('.font ->')),
      `fallback/line: one line for the font, none "not written as planned" (${JSON.stringify(v.lines.filter((l) => l.includes('font') || l.includes('Google')))})`);
    // The harness's provider logo is a stand-in with no size, so the mark's aspect lock is the set's one other finding
    // (as in `tint` above): the set is still to check for that, and for nothing about its font.
    ok(!v.causes.some((c) => c.reasons.some((r) => r.includes('Google Sans') || r.includes('label.font'))),
      `fallback/not to check: no cause names the font (${JSON.stringify(v.causes.flatMap((c) => c.reasons.filter((r) => r.includes('font')))).slice(0, 300)})`);
  }
  // THE FALLBACK DID NOT LAND EITHER: both faces refused. Each label is a real miss, and none reads as a fallback.
  {
    const { o, v } = await run(['Google Sans Medium', 'Roboto Medium']);
    // THE FORM IS THE EXECUTOR'S (#4358): every label face miss the real executor reported, matched on the part and the
    // face alone, starts with `fontMissHead`, so the head `splitFontFallbacks` keys on is the one the executor writes.
    // Mutation: `fontMissHead` worded without `REFUSED` (the form before #4358) → `fallback/miss form`.
    const named = o.misses.filter((x) => x.startsWith('label.font -> Google Sans Medium ') || x.startsWith('label.font -> Roboto Medium '));
    ok(named.length === 108 && named.every((x) => x.startsWith(fontMissHead('label', 'Google Sans Medium')) || x.startsWith(fontMissHead('label', 'Roboto Medium'))),
      `fallback/miss form: the executor's 108 label font misses each start with fontMissHead (${named.length}; ${named[0]})`);
    const face = o.misses.filter((x) => x.startsWith(fontMissHead('label', 'Google Sans Medium'))).length;
    const back = o.misses.filter((x) => x.startsWith(fontMissHead('label', 'Roboto Medium'))).length;
    // Each label reports its face twice (the literal's load, then the text write's load of the face it still holds).
    ok(face === 72 && back === 36 && !o.fallbacks,
      `fallback/miss kept: 72 face misses and 36 fallback misses stay misses, no fallback reported (${face}, ${back}, ${JSON.stringify(o.fallbacks)})`);
    const line = v.lines.find((l) => l.startsWith('sign-in-button: ') && l.includes("Prism3 couldn't make")) ?? '';
    ok(Number(line.match(/^sign-in-button: ⚠ (\d+) bindings Prism3 couldn't make\./)?.[1] ?? 0) >= 108
      && !v.lines.some((l) => l.includes("isn't installed")) && v.headline.startsWith('⚠') && v.lines.includes('To check: sign-in-button. The lines above say what differs on each.'),
      `fallback/miss line: the 108 font misses read as parts not written, the set to check, no fallback line (${v.headline}; ${line.slice(0, 200)})`);
  }
  // THE FALLBACK LOADED BUT WAS NOT KEPT: Google Sans refused, Roboto Medium loads, and the host keeps the face the label
  // already holds when the executor writes Roboto (no throw). The face misses must stay misses: "uses Roboto Medium"
  // would be false. Mutation: the `DISCARDED` clause of `notLanded` dropped → `fallback/discarded kept`.
  {
    const { o, v } = await run(['Google Sans Medium'], (l) => {
      let held = l.fontName;
      Object.defineProperty(l, 'fontName', { configurable: true, enumerable: true, get: () => held, set: (f: { family: string }) => { if (f.family !== 'Roboto') held = f; } });
    });
    const gone = o.misses.filter((x) => x.startsWith('label.literalFont -> DISCARDED (set Roboto Medium ')).length;
    const face = o.misses.filter((x) => x.startsWith(fontMissHead('label', 'Google Sans Medium'))).length;
    ok(gone === 36 && face >= 36 && !o.fallbacks && !v.lines.some((l) => l.includes("isn't installed")),
      `fallback/discarded kept: 36 discarded Roboto writes keep every face miss a miss, no fallback line (${gone}, ${face}, ${JSON.stringify(o.fallbacks)})`);
  }
  // THE FALLBACK'S WRITE THREW: Google Sans refused, Roboto Medium loads, the font lands but the size write throws. The
  // miss names the fallback through `literalFont ->` alone (the size already read as planned, so no DISCARDED), and the
  // face misses stay misses. Mutation: the `literalFont -> <fallback>` clause of `notLanded` dropped → `fallback/thrown kept`.
  {
    const { o, v } = await run(['Google Sans Medium'], (l) => {
      const size = l.fontSize;
      Object.defineProperty(l, 'fontSize', { configurable: true, enumerable: true, get: () => size, set: () => { throw new Error('fontSize is read-only here'); } });
    });
    const thrown = o.misses.filter((x) => x.startsWith('label.literalFont -> Roboto Medium ')).length;
    const gone = o.misses.filter((x) => x.startsWith('label.literalFont -> DISCARDED')).length;
    ok(thrown === 36 && gone === 0 && !o.fallbacks && !v.lines.some((l) => l.includes("isn't installed")),
      `fallback/thrown kept: 36 thrown Roboto writes, none read as discarded, keep every face miss a miss, no fallback line (${thrown}, ${gone}, ${JSON.stringify(o.fallbacks)})`);
  }
  // ONE PART: the singular form of the line. Mutation: the verb swapped → `fallback/line one`.
  ok(fallbackLine('sign-in-button', { part: 'label', face: 'Google Sans Medium', used: 'Roboto Medium', count: 1 })
    === "sign-in-button: Google Sans Medium isn't installed, so 1 label uses Roboto Medium, as the component allows.",
    `fallback/line one: one label reads in the singular (${fallbackLine('sign-in-button', { part: 'label', face: 'Google Sans Medium', used: 'Roboto Medium', count: 1 })})`);
}

// #4067, THE SAME RUN: ONE SUMMARY GAVE THREE SET COUNTS, "6 sets updated" (Update file's run line, from the in-place
// pass's progress: the sets whose members it writes), "Updated 44 sets · 1 to check" (the verdict, which counted every set
// given that was not refused, stopped, off or idle, so also those with nothing to write) and "Saved before Prism3 updated
// 37 sets" (the version, the sets the check planned to write). A set updated is now one thing, a set the run wrote to, and
// the verdict carries its count (`sets`) for the run line. One plan, typed here: a set whose members are written, one whose
// only work is its usage panel, one with nothing to write, and one with nothing to write that still differs from the plan,
// which is the set to check. Mutations: `wroteTo` counting `asPreviewed` again → `counts/headline`, `counts/sets`; the To
// check line dropped → `counts/to check named`, `fallback/miss line`.
section('counts — one run gives one count of sets updated, and names the set to check (#4067)');
{
  const base = { updated: [] as string[], added: 0, renamed: 0, deprecated: [] as string[], skipped: [], kept: [], unrecorded: [], handEdits: 'keep' as const, identity: [] as string[], content: [] as string[], misses: [] as string[] };
  const planned = [{ set: 'tag' }, { set: 'badge' }];
  const version = `Saved before Prism3 updated ${planned.length} sets`;
  const res = {
    outcomes: [
      { ...base, def: 'tag', set: 'tag', updated: ['a', 'b'] },
      { ...base, def: 'badge', set: 'badge', furniture: { labels: 0, backdrops: 0, clear: 0, panels: 1 } as never },
      { ...base, def: 'divider', set: 'divider', asPreviewed: { line: 'divider: up to date.', upToDate: true } },
      { ...base, def: 'link', set: 'link', content: ['link/label.fills: a (the plan says b)'], asPreviewed: { line: 'link: 1 to update.', upToDate: false } },
    ],
    refused: [], missing: [], version,
  } as never;
  const v = applyVerdict(res);
  ok(v.headline.startsWith(`⚠ Updated ${planned.length} sets · 1 to check`), `counts/headline: the sets written to, the planned 2 (${v.headline})`);
  ok(v.sets === planned.length, `counts/sets: the verdict carries the same count for the run line (${v.sets})`);
  ok(v.lines.includes(`Saved a version first: "${version}".`), `counts/version: the version names the same 2 (${JSON.stringify(v.lines.slice(-2))})`);
  ok(v.lines.includes('To check: link. The lines above say what differs on each.'), `counts/to check named: the set to check, by name (${JSON.stringify(v.lines)})`);
}

/* ── updates off (#2956) ──────────────────────────────────────────────────────────────────────────────── */
section('updates off — a set whose updates are off is left as it is, reported calmly; the mark is in the check\'s hash and the due read');
{
  // The mark is written and read by its namespace and key TYPED HERE, never through `updates-off.ts`.
  const mark = (n: Node, v: string): void => (n.setSharedPluginData as (a: string, b: string, c: string) => void)('prism3', 'updatesOff', v);
  const w = await world(TAG, plansOf(TAG), { extraVars: ['space/999'] });
  const next = moveGap(w.plans);
  const targets: UpdateTarget[] = [{ def: TAG, plans: next }];
  // DESIGNER TOGGLE, OFF: a check taken before the designer turned updates off no longer matches the file.
  const before = await previewUpdate(w.host, targets);
  mark(w.set(), 'designer');
  const stale = await applyUpdate(w.host, w.api as any, targets, previewHashOf(before));
  ok(!!stale.refusedAll && w.set().getSharedPluginData('prism3', 'updatesOff') === 'designer',
    `updates off/hash: turning updates off between the check and the confirm refuses the confirm (${stale.refusedAll})`);
  // SKIP AND REPORT: confirmed against a fresh check, the set is left as it is, every member keeping its gap.
  const gap = (): string[] => membersOf(w.set()).map((m) => String((childNamed(m, 'content').boundVariables as Record<string, { id: string }> | undefined)?.itemSpacing?.id ?? ''));
  const gaps = JSON.stringify(gap());
  const { pre, res } = await confirm(w, targets);
  const v = applyVerdict(res);
  ok(pre.sets[0]?.updatesOff === 'designer' && res.outcomes[0]?.off === 'designer' && JSON.stringify(gap()) === gaps && !res.version,
    `updates off/skip: the set is left as it is, no version saved (${JSON.stringify(res.outcomes[0]?.off)}; gaps unchanged ${JSON.stringify(gap()) === gaps}; version ${res.version})`);
  ok(v.ok && v.completed && v.headline === '✓ 1 set left as it is, updates off' && v.lines.includes('tag: left as it is. Updates off.') && !v.causes.length,
    `updates off/report: the verdict is calm and says so (${v.headline}; ${JSON.stringify(v.lines)})`);
  // The ledger records nothing for it: it was not written, so its entry stands and it is not read as current.
  const after = ledgerAfter(res.outcomes, () => ({ engine: 'x', def: 'y', rev: 1 } as never));
  ok(!(TAG in after), `updates off/ledger: a set left for its mark records no entry (${JSON.stringify(Object.keys(after))})`);
  // #4437: so a refused record never names it either: the run wrote nothing for it to save.
  ok(JSON.stringify(unsavedSetsOf(res.outcomes, after)) === '[]',
    `updates off/unsaved: a refused record's line leaves out a set the run left for its mark (${JSON.stringify(unsavedSetsOf(res.outcomes, after))})`);
  // DESIGNER TOGGLE, BACK ON: the mark cleared, the next check reads the set as any other and the update writes it.
  mark(w.set(), '');
  const back = await confirm(w, targets);
  ok(!back.pre.sets[0]?.updatesOff && !back.res.outcomes[0]?.off && back.res.outcomes[0]?.updated.length === 45 && gap().every((g) => g === 'V:space/999'),
    `updates off/back on: turned back on, the set is re-planned and every member updated (${back.res.outcomes[0]?.updated.length})`);
  // #4437: written, it is the set a refused record names, by its set name.
  const wrote = unsavedSetsOf(back.res.outcomes, ledgerAfter(back.res.outcomes, () => ({ engine: 'x', def: 'y', rev: 1 } as never)));
  ok(JSON.stringify(wrote) === '["tag"]', `updates off/unsaved back on: once the run writes the set, a refused record names it (${JSON.stringify(wrote)})`);
}
{
  // THE DUE READ: an Updates off set reads `off` over due, kept edits and current, so the badge never counts it.
  const e = { engine: 'e1', def: 'd1', rev: 1 } as never;
  const ledger = { a: e, b: { engine: 'e1', def: 'old', rev: 1 }, c: { engine: 'e1', def: 'd1', rev: 1, held: { members: 1, changes: ['x'] } } } as never;
  const due = dueOf(ledger, ['a', 'b', 'c', 'd'], () => e, undefined, { a: 'designer', b: 'auto', c: 'auto' });
  const plain = dueOf(ledger, ['a', 'b', 'c', 'd'], () => e);
  ok(JSON.stringify(due) === JSON.stringify({ a: { state: 'off', by: 'designer' }, b: { state: 'off', by: 'auto' }, c: { state: 'off', by: 'auto' }, d: { state: 'unrecorded' } })
    && plain.b.state === 'due' && plain.c.state === 'kept',
    `updates off/due: the mark reads over current, due and kept edits, and nothing else moves (${JSON.stringify(due)})`);
}

section('description — a def summary that moved reaches a set whose members are current (#2865, owner decision A)');
{
  // Every member of the Tag is current; only its description differs from the def's summary. Owner decision A: the
  // description is Prism3's while it equals its record (shared plugin data `prism3`/`description`, typed here), and
  // while it has no record at all; one a designer changed after the record is kept. Expected values typed here, the
  // summary read off the def. Mutations: the check's row dropped → `description/planned`, `description/unrecorded`;
  // the apply's write dropped → `description/applied`, `description/unrecorded`; `descriptionIsOurs` taking every
  // description → `description/designer-kept`; `describe`'s `descriptionIsOurs` guard dropped → `description/single`.
  // #4886: the description is the summary, then the def's `ai.whenToUse` and `ai.avoidWhen` on labeled lines, backticks
  // dropped. Composed HERE, by this test's own template, not by `componentDescription`, so a composer that changes its
  // shape fails the rows below by name.
  const described = (id: string): string => {
    const d = componentDefs.find((x) => x.id === id)!;
    return `${d.summary}\nUse when: ${d.ai.whenToUse.split('`').join('')}\nAvoid when: ${d.ai.avoidWhen.split('`').join('')}`;
  };
  const summary = described(TAG);
  const OLD = 'An old line about tags.';
  const rec = (n: Node): string => (n.getSharedPluginData as (a: string, b: string) => string)('prism3', 'description');
  const mark = (n: Node, v: string): void => (n.setSharedPluginData as (a: string, b: string, c: string) => void)('prism3', 'description', v);
  {
    const w = await world(TAG);
    w.set().description = OLD;
    mark(w.set(), OLD);
    const targets: UpdateTarget[] = [{ def: TAG, plans: w.plans }];
    const pre = await previewUpdate(w.host, targets);
    const p = pre.sets[0];
    const v = previewVerdict(pre);
    ok(p.counts.update === 0 && JSON.stringify(p.description) === JSON.stringify({ to: summary, from: [OLD], nodes: 1 })
      && v.lines.includes(`tag: 45 variants. description to update.`) && v.lines.includes(`tag · description: Prism3's description says "${summary}", the file has "${OLD}".`),
      `description/planned: with every member current, the check lists the description as the set's one change (${JSON.stringify(p.description)}; ${JSON.stringify(v.lines.slice(0, 2))})`);
    const res = await applyUpdate(w.host, w.api as any, targets, previewHashOf(pre));
    const a = applyVerdict(res);
    ok(w.set().description === summary && rec(w.set()) === summary && res.outcomes[0]?.described === 1 && !res.outcomes[0]?.updated.length
      && a.lines.includes('tag: description updated.') && w.api._versions.length === 1,
      `description/applied: the confirm writes the summary and its record, no member, one version saved (${JSON.stringify(w.set().description)}; record ${JSON.stringify(rec(w.set()))}; ${JSON.stringify(a.lines)})`);
    const again = await previewUpdate(w.host, targets);
    ok(!again.sets[0].description && previewVerdict(again).headline === '✓ All sets up to date', `description/converges: the next check reads the set up to date (${previewVerdict(again).headline})`);
    // #4938: a run whose only write was a description is an update, in the panel's words for it ("1 set updated",
    // `STRIP_COPY.updated`), never "already up to date". Typed here. Mutation: the verdict's `described` arm dropped →
    // `description/headline`.
    ok(a.headline === '✓ 1 set updated' && a.sets === 1,
      `description/headline: a description-only run's headline counts the set it wrote (${JSON.stringify(a.headline)}, sets ${a.sets})`);
    // And the run after it, with nothing left to write, is the approved no-change headline.
    const noop = applyVerdict(await applyUpdate(w.host, w.api as any, targets, previewHashOf(again)));
    ok(noop.headline === '✓ already up to date' && noop.sets === 0 && w.api._versions.length === 1,
      `description/no-op: a run with nothing to write reads already up to date and saves no version (${JSON.stringify(noop.headline)}, sets ${noop.sets})`);
  }
  {
    // A FILE BUILT BEFORE #4886: the set holds the summary alone, as Prism3 wrote and recorded it. Update file lists the
    // composed description as the set's change, in the approved wording, and the confirm writes it and its record.
    // Mutation: `descriptionDue` reading `def.summary` again → `description/guidance`.
    const w = await world(TAG);
    const only = componentDefs.find((d) => d.id === TAG)!.summary;
    w.set().description = only;
    mark(w.set(), only);
    const targets: UpdateTarget[] = [{ def: TAG, plans: w.plans }];
    const pre = await previewUpdate(w.host, targets);
    const v = previewVerdict(pre);
    await applyUpdate(w.host, w.api as any, targets, previewHashOf(pre));
    const now = String(w.set().description);
    ok(v.lines.includes(`tag · description: Prism3's description says "${summary}", the file has "${only}".`)
      && now === summary && rec(w.set()) === summary && now.split('\n').length === 3
      && now.split('\n')[1]!.startsWith('Use when: ') && now.split('\n')[2]!.startsWith('Avoid when: '),
      `description/guidance: a set holding the summary alone gets the Use when / Avoid when lines through Update file (${JSON.stringify(v.lines.filter((l) => l.includes('description')))}; ${JSON.stringify(now)})`);
  }
  {
    // A description with NO record (a file built before #2865, image-placeholder's case) is Prism3's.
    const w = await world(TAG);
    w.set().description = OLD;
    const targets: UpdateTarget[] = [{ def: TAG, plans: w.plans }];
    const pre = await previewUpdate(w.host, targets);
    await applyUpdate(w.host, w.api as any, targets, previewHashOf(pre));
    ok(pre.sets[0].description?.from[0] === OLD && w.set().description === summary && rec(w.set()) === summary,
      `description/unrecorded: a stale description with no record is replaced, and recorded (${JSON.stringify(pre.sets[0].description)}; ${JSON.stringify(w.set().description)})`);
  }
  {
    // A DESIGNER'S LINE, written after Prism3's record: kept, and the check says so. #1623's guarantee.
    const w = await world(TAG);
    w.set().description = 'Our team calls these chips.';
    mark(w.set(), OLD);
    const targets: UpdateTarget[] = [{ def: TAG, plans: w.plans }];
    const pre = await previewUpdate(w.host, targets);
    const v = previewVerdict(pre);
    const moved = moveGap(w.plans);
    const w2 = { def: TAG, plans: moved };
    const pre2 = await previewUpdate(w.host, [w2]);
    await applyUpdate(w.host, w.api as any, [w2], previewHashOf(pre2), { descriptionOf: () => summary });
    ok(!pre.sets[0].description && pre.sets[0].descriptionKept === 1 && v.headline === '✓ All sets up to date' && v.lines.includes("tag · description: edited by hand, so it's kept.")
      && w.set().description === 'Our team calls these chips.' && rec(w.set()) === OLD,
      `description/designer-kept: a description changed after the record is kept through a check and an update that rewrites every member (${JSON.stringify(v.lines.slice(0, 2))}; ${JSON.stringify(w.set().description)})`);
  }
  {
    // #4938: A HAND EDIT KEPT, AND NOTHING ELSE: a designer's description and every member current. The run writes
    // nothing, so it reads as the approved no-change headline, not as an update. Typed here. Mutation: the verdict's
    // `described` arm counting every set the run was given (`r.outcomes.length`) → `description/kept-only`, `description/no-op`.
    const w = await world(TAG);
    w.set().description = 'Our team calls these chips.';
    mark(w.set(), OLD);
    const targets: UpdateTarget[] = [{ def: TAG, plans: w.plans }];
    const pre = await previewUpdate(w.host, targets);
    const a = applyVerdict(await applyUpdate(w.host, w.api as any, targets, previewHashOf(pre)));
    ok(pre.sets[0].descriptionKept === 1 && a.headline === '✓ already up to date' && a.sets === 0
      && w.set().description === 'Our team calls these chips.' && w.api._versions.length === 0,
      `description/kept-only: a run that keeps a hand-edited description and changes nothing else reads already up to date (${JSON.stringify(a.headline)}, sets ${a.sets}; ${JSON.stringify(w.set().description)})`);
  }
  {
    // A SINGLE-COMPONENT DEF (#2865 review should-fix 2): each stamped component is its own description. Of two icons, one
    // still carries Prism3's old line and its record; on the other a designer changed it after the record. The check
    // plans the one and keeps the other, and the confirm writes the one only. Mutation: `describe`'s
    // `descriptionIsOurs` guard dropped → `description/single`.
    const icSummary = described('icon');
    const plans = plansOf('icon');
    const w = await singleWorld(plans);
    const [ours, theirs] = w.comps();
    ours.description = OLD; mark(ours, OLD);
    theirs.description = 'Our team draws these by hand.'; mark(theirs, OLD);
    const t: UpdateTarget = { def: 'icon', plans, single: true };
    const pre = await previewUpdate(w.host, [t]);
    const p = pre.sets[0];
    const v = previewVerdict(pre);
    const res = await applyUpdate(w.host, w.api as any, [t], previewHashOf(pre));
    // #5123 step 4: each icon's own description is its brief and keywords, typed here for the first icon (not composed by
    // `standaloneComponentDescription`), so the dry run plans it by name and the confirm writes it. Mutations: the plan's
    // `toOf` put back to the def's description → `description/single`; `describe` writing `to` for every node → the same.
    const OWN = 'Moves or points down: scroll down, move down, or descending order.\nKeywords: descending, lower, scroll, south';
    ok(String(ours.name) === 'icon/arrow-down' && JSON.stringify(p.description) === JSON.stringify({ to: icSummary, from: [OLD], nodes: 1, each: { 'icon/arrow-down': OWN } }) && p.descriptionKept === 1
      && v.lines.some((l) => l.endsWith(' description to update.')) && v.lines.includes(`${p.set} · description: edited by hand, so it's kept.`)
      && v.lines.includes(`${p.set} · description: Prism3 gives each component its own description and keywords, the file has "${OLD}" (1 component).`)
      && ours.description === OWN && rec(ours) === OWN && theirs.description === 'Our team draws these by hand.' && rec(theirs) === OLD && res.outcomes[0]?.described === 1,
      `description/single: of two icons, the one still Prism3's takes its own brief and keywords and the one a designer changed is kept (${String(ours.name)}: ${JSON.stringify(p.description)}, kept ${p.descriptionKept}; ${JSON.stringify(ours.description)} / ${JSON.stringify(theirs.description)}; ${JSON.stringify(v.lines.filter((l) => l.includes('description')))})`);
    // #2865 delta review should-fix 3: a set whose only write was its description is named in the publish description's
    // set list, beside #4091's merge-only arm. Mutation: `|| o.described` dropped from `changedSets` → `description/publish`.
    const descOnly = { ...res.outcomes[0]!, updated: [], added: 0, renamed: 0, deprecated: [], merged: [], described: 1 };
    const listed = changedSets([descOnly]);
    ok(listed.length === 1 && listed[0] === descOnly.set, `description/publish: a set whose only write was its description is listed as changed in the publish description (${JSON.stringify(listed)})`);
  }
}

section('behind — a set whose run skipped a member still behind its plan is not recorded as current (#3907)');
{
  // A member edited by hand, then an update that changes its structure: under Keep the member is skipped whole and the
  // run turns the set's updates off by itself (#2956). The skipped member is still behind its plan, so the as-built
  // ledger must not record the set as built from today's def: once the designer turns updates back on, the due read
  // has to offer it again. Expected values typed here. Mutations: `ledgerAfter`'s `behind` filter dropped →
  // `behind/ledger`, `behind/back on`; the dry run's `behind` flag dropped → the same two and `behind/flag`; the flag set
  // on every state → `behind/control`.
  const NAME = 'type=select, selection=unselected, size=medium, state=rest';
  const RED = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 1, g: 0, b: 0 } }];
  const e = { engine: 'e1', def: 'today', rev: 1 } as never;
  const old = { engine: 'e1', def: 'earlier', rev: 1 } as never;
  {
    const w = await world(TAG, plansOf(TAG), { extraVars: ['color/keep/changed'] });
    membersOf(w.set()).find((m) => m.name === NAME)!.fills = JSON.parse(JSON.stringify(RED));
    const next = w.plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; planChild(q.root, 'content').children!.push({ name: 'extra', type: 'FRAME', bound: {}, children: [] } as unknown as PlanNode); return q; });
    const targets = [{ def: TAG, plans: next }];
    const pre = await previewUpdate(w.host, targets);
    const st = pre.sets[0].states.find((x) => x.member === NAME);
    ok(st?.behind === true, `behind/flag: the dry run reads the restructured, hand-edited member as behind its plan (${JSON.stringify(st)})`);
    const res = await applyUpdate(w.host, w.api as any, targets, previewHashOf(pre), { choices: { handEdits: 'keep' } });
    const o = res.outcomes[0];
    const ledger = ledgerAfter(res.outcomes, () => e, { [TAG]: old } as never);
    ok(o.turnedOff === true && o.updated.length === 44 && JSON.stringify(o.behind) === JSON.stringify([NAME]) && !(TAG in ledger),
      `behind/ledger: the run skips the member, turns updates off, and records no entry for the set (${o.turnedOff}; ${o.updated.length} updated; ${JSON.stringify(o.behind)}; ${JSON.stringify(Object.keys(ledger))})`);
    // The old entry stands. Turned back on (no off mark), the due read offers the set again; off, it reads `off`.
    const merged = { [TAG]: old, ...ledger } as never;
    const offRead = dueOf(merged, [TAG], () => e, undefined, { [TAG]: 'auto' });
    const backOn = dueOf(merged, [TAG], () => e);
    ok(offRead[TAG].state === 'off' && backOn[TAG].state === 'due',
      `behind/back on: with updates off it reads off, and turned back on it reads due, never current (${JSON.stringify(offRead[TAG])}; ${JSON.stringify(backOn[TAG])})`);
  }
  {
    // CONTROL: a member Prism3 built, with a layer added by hand, whose own plan this update leaves alone. It is skipped
    // (its paths can't be trusted) but not behind anything, so the set is recorded as usual. A member Prism3 did not
    // build is skipped too, and is never behind.
    const w = await world(TAG, plansOf(TAG), { extraVars: ['space/999'] });
    const [unstamped, structural] = [membersOf(w.set())[5], membersOf(w.set())[7]];
    (unstamped.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, STAMP_KEY, '');
    const extra = (w.api.createFrame as () => Node)();
    extra.name = 'designer note';
    (structural.appendChild as (c: Node) => void)(extra);
    const targets: UpdateTarget[] = [{ def: TAG, plans: w.plans.map((p) => planComponentName(p) === structural.name ? p : moveGap([p])[0]) }];
    const { pre, res } = await confirm(w, targets);
    const o = res.outcomes[0];
    const st = pre.sets[0].states.find((x) => x.member === structural.name);
    const ledger = ledgerAfter(res.outcomes, () => e, { [TAG]: old } as never);
    ok(st?.state === 'handEdited' && !st.behind && JSON.stringify(o.skipped.map((x) => x.reason).sort()) === JSON.stringify(['a layer was added or removed by hand', 'not built by Prism3'])
      && !o.behind && JSON.stringify(ledger[TAG]) === JSON.stringify(e),
      `behind/control: a member skipped for a layer added by hand, its plan unchanged, and one not built by Prism3 leave the set recorded as built from today's def (${JSON.stringify(st)}; ${JSON.stringify(o.skipped)}; ${JSON.stringify(ledger[TAG])})`);
  }
}

// #3326 PR 1 review S2: THE INVARIANT, over every verdict this suite read. A verdict that is not ok says why: at least one
// cause, and each subject is a def id (one of the engine's, or one a hand-written outcome names), or null for the run's
// own cause. Never a set's name in the file. Mutations: any writer path's cause dropped, or a subject taken from a set's
// name → `causes/every verdict`.
{
  const ids = new Set(componentDefs.map((d) => d.id));
  const bad = verdictsSeen.filter(({ r, v }) => {
    if (v.ok) return false;
    const own = new Set([...ids, ...r.outcomes.map((o) => o.def), ...r.refused.map((x) => x.def)]);
    return !v.causes.length || v.causes.some((c) => c.subject !== null && !own.has(c.subject));
  });
  ok(verdictsSeen.some(({ v }) => !v.ok) && !bad.length,
    `causes/every verdict: each of the ${verdictsSeen.filter(({ v }) => !v.ok).length} verdicts not ok names a cause, each subject a def id (${JSON.stringify(bad.slice(0, 3).map(({ v }) => ({ headline: v.headline, causes: v.causes })))})`);
}

/* ── dialog size merged (#3392) ─────────────────────────────────────────────────────────────────────────── */
// #3392 A (owner, 2026-11-18): Dialog's width-only `size` axis is no variant. A file built before holds 24 members: 12
// centered ones on `size=small | medium | large` and 12 bottom, full and end ones at `size=medium`. The update must
// leave 16, one per coordinate, none on the old axis and none kept deprecated: each `size=medium` member leaves the axis
// IN PLACE (its id, key and every placed instance kept), and each small or large member MERGES into it: its placed
// instances are swapped onto the medium member at the width they had (400 or 720), and it is removed. The old def is
// rebuilt here from today's by putting the axis back, as the def held it; the names, counts and widths are literals.
// Mutation: the `merge` entry dropped from `COMPONENT_RENAMES` → `dialog size/dry run` (the set is refused: the
// small and large members collapse). The apply's resize dropped → `dialog size/placed small`, `/placed large`.
section('dialog size — a set built with the width-only size axis leaves 16 members, the small and large ones merged into medium with their placed instances (#3392)');
{
  // #5475: this section's subject is the size merge, so it runs on Dialog as it stood before the `title` axis: today's def
  // with the axis taken out and the `show title` and `description` switches and the `title` text put back, as the def held
  // them. The title axis's own update is held by test-write-components.ts's `dialog title` arms.
  const today = componentDefs.find((d) => d.id === 'dialog')!;
  const tparts = today.anatomy!.parts as Record<string, Record<string, unknown>>;
  const unGated = (part: Record<string, unknown>, optional?: true): Record<string, unknown> => { const { presentWhen: _p, ...rest } = part; return optional ? { ...rest, optional } : rest; };
  const tfp = today.figmaProperties!;
  const tb = tfp.booleans as Record<string, unknown>;
  const { footprintVaries: _fv, ...fpRest } = tfp;
  const { title: _t, ...akRest } = today.axisKinds as Record<string, string>;
  const now = {
    ...today,
    variants: { placement: today.variants.placement, footer: today.variants.footer },
    axisKinds: akRest,
    anatomy: { ...today.anatomy!, parts: { ...tparts, titleBox: unGated(tparts.titleBox), title: unGated(tparts.title, true), description: unGated(tparts.description, true) } },
    figmaProperties: {
      ...fpRest,
      variantAxes: ['placement', 'footer'],
      texts: { title: { part: 'title', default: 'Dialog title', figmaName: '↳ title' }, description: { part: 'description', default: 'Supporting text', figmaName: '↳ description text' } },
      booleans: { header: tb.header, showTitle: { part: 'title', default: true, figmaName: '↳ show title', figmaOnly: true }, description: { part: 'description', default: false, figmaName: '↳ description' }, close: tb.close, dividers: tb.dividers },
    },
  } as ComponentDef;
  const nowPlans = figmaAnatomySet(now, { swapTarget: SWAP_TARGET });
  const panel = now.anatomy!.parts.panel as { builtSize: { widths: Record<string, unknown> } };
  const oldDef = {
    ...now,
    variants: { placement: now.variants.placement, size: ['medium', 'small', 'large'], footer: now.variants.footer },
    axisKinds: { ...now.axisKinds, size: 'authoring' },
    anatomy: { ...now.anatomy!, parts: { ...now.anatomy!.parts, panel: { ...panel, builtSize: { ...panel.builtSize, widths: { ...panel.builtSize.widths, center: { medium: 560, small: 400, large: 720 } } } } } },
    figmaProperties: { ...now.figmaProperties!, variantAxes: ['placement', 'size', 'footer'], excludeCoordinates: [{ placement: ['bottom', 'full', 'end'], size: ['small', 'large'] }] },
  } as ComponentDef;
  const w = await world('dialog', figmaAnatomySet(oldDef, { swapTarget: SWAP_TARGET }), { componentProps: { 'flush-icon-button-neutral': { 'swap icon#9:1': { type: 'INSTANCE_SWAP', defaultValue: 'icon/close' } } } });
  const set = w.set();
  const names = membersOf(set).map((m) => String(m.name));
  const SMALL = 'placement=center, footer=inline, size=small', LARGE = 'placement=center, footer=stacked, size=large';
  const MED = 'placement=center, footer=inline, size=medium', MED2 = 'placement=center, footer=stacked, size=medium';
  // The rebuilt def projects exactly the set main shipped: origin/main's `component-surface.json` records dialog at
  // 24 members, sha256 529ad20a… over its sorted `name|stamp` rows (typed here, from that baseline; it was 5a835955… until #4057 moved main's Dialog projection, 17ff3a9b… until #4084, 529ad20a… until #2857 phase 2 rewrote its motion notes, and 4891dd31… until #4974 added the header switch, b34711e0… until #5476 named its children with ↳, and a5e5542c… until #5475 reworded the alertdialog note, the only planned byte this pre-axis rebuild moves).
  const oldPlans = figmaAnatomySet(oldDef, { swapTarget: SWAP_TARGET });
  const oldSha = createHash('sha256').update(figmaAnatomySet(oldDef).map((x) => `${planComponentName(x)}|${planStamp(x)}`).sort().join('\n')).digest('hex');
  ok(oldPlans.length === 24 && oldSha === '9dd643893f61fec02a226f9e4bc2d1695d327c58dadc6e2165a2119f43464c49',
    `premise: the old def rebuilt here projects main's 24-member Dialog set exactly (${oldPlans.length}, ${oldSha.slice(0, 12)}…)`);
  ok(names.length === 24 && names.includes(SMALL) && names.includes(LARGE) && names.filter((n) => n.includes('size=')).length === 24,
    `premise: dialog holds the 24 members of the old set, ${SMALL} among them (${names.length})`);
  // THE PLACED INSTANCES, on the page beside the set: two of the small member, one of the large, one of medium. The
  // shim's members build no instances, so each is modelled as the host holds one: a node pointing at its main, whose
  // `swapComponent` re-points it and takes the new main's size (the worst case: the apply must restore the width), and
  // which Figma reaches from its main through `getInstancesAsync`, modelled per member from these.
  const member = (n: string) => membersOf(set).find((m) => m.name === n)!;
  const placedOf = new Map<Node, Node[]>();
  const place = (n: string): Node => {
    const m = member(n);
    const i = { type: 'INSTANCE', name: 'Dialog', mainComponent: m, width: Number(m.width), height: Number(m.height), _swaps: 0,
      resize(x: number, y: number) { this.width = x; this.height = y; },
      swapComponent(c: Node) { this.mainComponent = c; this.width = Number(c.width); this.height = Number(c.height); this._swaps++; } } as unknown as Node;
    placedOf.set(m, [...(placedOf.get(m) ?? []), i]);
    (m as { getInstancesAsync?: () => Promise<Node[]> }).getInstancesAsync = async () => placedOf.get(m) ?? [];
    return i;
  };
  const s1 = place(SMALL), s2 = place(SMALL), l1 = place(LARGE), m1 = place(MED);
  ok(Number(s1.width) === 400 && Number(l1.width) === 720 && Number(m1.width) === 560, `premise: the placed instances are 400, 720 and 560 wide (${s1.width}, ${l1.width}, ${m1.width})`);
  const medNode = member(MED), medId = String(medNode.id), medKey = String(medNode.key);
  const med2Node = member(MED2);
  const { pre, res } = await confirm(w, [{ def: 'dialog', plans: nowPlans }]);
  const p = pre.sets[0];
  ok(!!p && !p.blockers.length && p.counts.drop === 0 && p.counts.add === 0 && p.counts.rename === 16 && (p.merges?.length ?? 0) === 8
    && p.merges!.some((x) => x.member === SMALL && x.into === MED) && p.merges!.some((x) => x.member === LARGE && x.into === MED2),
    `dialog size/dry run: 16 renamed off the axis, 8 merged (${SMALL} into ${MED}), none dropped, added or blocked (${p ? `${p.counts.rename} renamed, ${p.merges?.length ?? 0} merged, ${p.counts.drop} dropped, ${p.counts.add} added; ${p.blockers.join('; ') || 'no blockers'}` : 'no set'})`);
  ok(previewLine(p!).includes('8 to merge into another member, its instances moved'), `dialog size/line: the confirm line says what the merge removes (${previewLine(p!)})`);
  // Published, the merge is named as a change that breaks files using the library: their instances of a removed member
  // stop updating (the wording is a DRAFT; the kind and the count are what this holds).
  const br = breakingOf({ ...p!, publish: 'CURRENT' });
  ok(br.filter((b) => b.kind === 'merge').length === 8 && br.filter((b) => b.kind === 'merge').every(breaksConsumers) && /8 members merged into another and removed/.test(breakingSummary(br, 'dialog')),
    `dialog size/breaking: published, the 8 merges are listed as breaking files that use the library (${br.filter((b) => b.kind === 'merge').length}; ${breakingSummary(br, 'dialog').slice(0, 140)})`);
  const o = res.outcomes[0];
  ok(applyVerdict(res).ok && o?.renamed === 16 && o?.merged?.length === 8 && o.deprecated.length === 0,
    `dialog size/apply: ${applyVerdict(res).headline} (${o?.renamed} renamed, ${o?.merged?.length ?? 0} merged, ${o?.deprecated.length} deprecated${o?.refused ? `; ${o.refused}` : ''})`);
  // #4091 review S1: the done line confirms the merge, as `marked deprecated` confirms a drop (DRAFT wording).
  const doneLine = applyVerdict(res).lines.find((l) => l.startsWith(`${o?.set}: `)) ?? '';
  ok(doneLine.includes('8 merged into another member'), `dialog size/verdict: the set's done line names the 8 merges (${doneLine})`);
  // A set whose only write was a merge is not idle ("not updated"): its members were removed and its instances moved.
  const mergeOnly = { ...o!, updated: [], added: 0, renamed: 0, deprecated: [], moved: 0, setMoved: false, skipped: [{ member: 'x', reason: 'y' }] } as typeof o;
  const mv = applyVerdict({ ...res, outcomes: [mergeOnly] });
  ok(mv.headline === '✓ 8 merged into another member' && mv.lines.some((l) => l.includes('8 merged into another member')),
    `dialog size/merge only: a set whose only write was the merge reads as written, never idle (${mv.headline}; ${mv.lines[0]})`);
  // #4091 review nit: a set whose only write was a merge is named in the publish description's set list.
  const listed = changedSets([mergeOnly!]);
  ok(listed.length === 1 && listed[0] === o?.set, `dialog size/publish: a merge-only set is listed as changed in the publish description (${JSON.stringify(listed)})`);
  const after = membersOf(w.set()).map((m) => String(m.name));
  const keys = after.map((n) => coordKey(n));
  ok(after.length === 16 && !after.some((n) => n.includes('size=')) && new Set(keys).size === 16 && !membersOf(w.set()).some((m) => String(m.description ?? '').startsWith(DEPRECATED_MARK)),
    `dialog size/members: the set holds 16, none on size, no two on one coordinate, none deprecated (${after.length}; ${after.filter((n) => n.includes('size=')).join(', ') || 'none on size'})`);
  const medNow = membersOf(w.set()).find((m) => String(m.id) === medId);
  ok(!!medNow && medNow === medNode && String(medNow.name) === 'placement=center, footer=inline' && String(medNow.key) === medKey,
    `dialog size/medium kept: the medium member is the same node, id and key kept, now ${medNow ? String(medNow.name) : 'gone'}`);
  const mainId = (i: Node): string => String(((i as { mainComponent?: { id?: unknown } }).mainComponent ?? (i as { _main?: { id?: unknown } })._main)?.id ?? '');
  ok(mainId(s1) === medId && mainId(s2) === medId && Number(s1.width) === 400 && Number(s2.width) === 400,
    `dialog size/placed small: both small instances now point at the medium member and keep their 400 width (${mainId(s1) === medId}, ${mainId(s2) === medId}; ${s1.width}, ${s2.width})`);
  ok(mainId(l1) === String(med2Node.id) && Number(l1.width) === 720,
    `dialog size/placed large: the large instance points at the stacked medium member and keeps its 720 width (${mainId(l1) === String(med2Node.id)}; ${l1.width})`);
  ok(mainId(m1) === medId && Number(m1.width) === 560 && !(m1 as { _swaps?: number })._swaps, `dialog size/placed medium: the medium instance was not swapped and is 560 wide (${m1.width})`);
  const props = w.set().componentPropertyDefinitions as Record<string, { type: string }>;
  ok(!props.size && !!props.placement && !!props.footer, `dialog size/properties: the set offers placement and footer and no size (${Object.keys(props).filter((k) => props[k].type === 'VARIANT').join(', ')})`);
  const post = (await previewUpdate(w.host, [{ def: 'dialog', plans: nowPlans }])).sets[0];
  ok(post?.counts.current === 16 && !post.merges, `dialog size/current: every member reads current after, nothing left to merge (${JSON.stringify(post?.counts)})`);
}

/* ── link selection merged (#4981) ──────────────────────────────────────────────────────────────────────── */
// #4981 (owner decisions D1–D3): Link's current-page `selection` axis retires. A file built since #2872 holds Link as
// main shipped it: 192 members, the 64 standalone members twice (`selection=unselected | selected`) and the 64 inline
// ones at `selection=unselected` only. Taking the axis off lands each selected member on its plain twin's coordinate,
// and two members cannot share one name, so an axis-level `drop` refuses the WHOLE set (the #5004 review's blocking
// finding: Link would never gain `tone`, and Breadcrumbs, Banner and Step item would nest a member the file lacks). The
// ledger's `merge` into `unselected` updates it in place: the 128 unselected members take `tone=interactive` and keep
// their ids and keys, the 64 selected members merge into their plain twins (a placed current link is swapped onto its
// plain interactive twin, then the member is removed), and the 128 neutral members are added. The old set is today's
// interactive plans with `tone` swapped for the `selection` coordinate main named; the counts are literals from main's
// `component-surface.json` (link: 192 members). Mutation: the entry back to `{ kind: 'drop', axis: 'selection' }` →
// `link selection/dry run` (the set is refused: the selected members collapse).
section('link selection — a Link built with the current-page axis updates in place, its 64 selected members merged into their plain twins (#4981)');
{
  const next = plansOf('link');
  const before = next.filter((p) => p.coord.tone === 'interactive').flatMap((p) => {
    const at = (selection: string): AnatomyPlan => {
      const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
      const c = q.coord as Record<string, string>;
      delete c.tone;
      c.selection = selection;
      q.gridAxisOrder = q.gridAxisOrder.map((a) => (a === 'tone' ? 'selection' : a));
      return q;
    };
    return p.coord.style === 'standalone' ? [at('unselected'), at('selected')] : [at('unselected')];
  });
  const w = await world('link', before, { extraVars: [...new Set(next.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))] });
  (w.api.publish as (n: Node, s: string) => void)(w.set(), 'CURRENT');
  const set = w.set();
  const names = membersOf(set).map((m) => String(m.name));
  ok(names.length === 192 && names.filter((n) => n.includes('selection=selected')).length === 64 && names.filter((n) => n.includes('selection=unselected')).length === 128 && next.length === 256,
    `premise: a published Link of 192 members, 64 on selection=selected, and a plan of 256 (${names.length}; ${names.filter((n) => n.includes('selection=selected')).length} selected → ${next.length})`);
  const SEL = names.find((n) => n.includes('selection=selected') && n.includes('state=rest') && n.includes('size=medium') && n.includes('surface=default') && n.includes('weight=emphasis'))!;
  const PLAIN = SEL.replace('selection=selected', 'selection=unselected');
  const member = (n: string) => membersOf(set).find((m) => m.name === n)!;
  const placedOf = new Map<Node, Node[]>();
  const place = (n: string): Node => {
    const m = member(n);
    const i = { type: 'INSTANCE', name: 'Link', mainComponent: m, width: Number(m.width), height: Number(m.height), _swaps: 0,
      resize(x: number, y: number) { this.width = x; this.height = y; },
      swapComponent(c: Node) { this.mainComponent = c; this.width = Number(c.width); this.height = Number(c.height); this._swaps++; } } as unknown as Node;
    placedOf.set(m, [...(placedOf.get(m) ?? []), i]);
    (m as { getInstancesAsync?: () => Promise<Node[]> }).getInstancesAsync = async () => placedOf.get(m) ?? [];
    return i;
  };
  const cur = place(SEL), plain = place(PLAIN);
  const plainNode = member(PLAIN), plainId = String(plainNode.id), plainKey = String(plainNode.key);
  const was = identityOf(set);
  const { pre, res } = await confirm(w, [{ def: 'link', plans: next }]);
  const p = pre.sets[0];
  ok(!!p && !p.blockers.length && p.counts.drop === 0 && p.counts.rename === 128 && p.counts.add === 128 && (p.merges?.length ?? 0) === 64
    && p.merges!.every((x) => x.member.includes('selection=selected') && x.into === x.member.replace('selection=selected', 'selection=unselected')),
    `link selection/dry run: 128 renamed in place, 64 merged into their plain twins, 128 added, none dropped or blocked (${p ? `${p.counts.rename} renamed, ${p.merges?.length ?? 0} merged, ${p.counts.add} added, ${p.counts.drop} dropped; ${p.blockers.join('; ') || 'no blockers'}` : 'no set'})`);
  const br = breakingOf({ ...p!, publish: 'CURRENT' });
  ok(br.filter((b) => b.kind === 'merge').length === 64 && br.filter((b) => b.kind !== 'merge').length === 0,
    `link selection/breaking: published, the 64 merges are the only changes listed as breaking files that use the library (${br.length}; ${breakingSummary(br, 'link').slice(0, 140)})`);
  const o = res.outcomes[0];
  ok(applyVerdict(res).ok && !res.refusedAll && o?.merged?.length === 64 && o.deprecated.length === 0,
    `link selection/apply: ${applyVerdict(res).headline} (${o?.renamed} renamed, ${o?.merged?.length ?? 0} merged, ${o?.deprecated.length} deprecated${o?.refused ? `; ${o.refused}` : ''})`);
  const after = identityOf(w.set());
  const afterNames = [...after.members.keys()];
  const inter = (name: string): string | undefined => afterNames.find((n) => n.includes('tone=interactive')
    && n.split(', ').filter((seg) => seg !== 'tone=interactive').sort().join(', ') === name.split(', ').filter((seg) => seg !== 'selection=unselected').sort().join(', '));
  const lost = [...was.members].filter(([name]) => name.includes('selection=unselected')).filter(([name, m]) => { const to = inter(name); return !to || after.members.get(to)!.id !== m.id || after.members.get(to)!.key !== m.key; }).map(([n]) => n);
  ok(after.members.size === 256 && !afterNames.some((n) => n.includes('selection=')) && afterNames.filter((n) => n.includes('tone=neutral')).length === 128 && new Set(afterNames.map((n) => coordKey(n))).size === 256 && lost.length === 0,
    `link selection/members: 256, none on selection, 128 neutral, no two on one coordinate, and the 128 unselected members kept their id and key as tone=interactive (${after.members.size}; ${lost.length} not kept — ${lost.slice(0, 2).join('; ') || 'none'})`);
  const mainId = (i: Node): string => String(((i as { mainComponent?: { id?: unknown } }).mainComponent)?.id ?? '');
  ok(mainId(cur) === plainId && String(plainNode.key) === plainKey && mainId(plain) === plainId && !(plain as { _swaps?: number })._swaps,
    `link selection/placed: a placed current link now points at its plain interactive twin, which kept its id and key; a placed plain link was not swapped (${mainId(cur) === plainId}, ${mainId(plain) === plainId})`);
  const post = (await previewUpdate(w.host, [{ def: 'link', plans: next }])).sets[0];
  ok(post?.counts.current === 256 && !post.merges, `link selection/current: every member reads current after, nothing left to merge (${JSON.stringify(post?.counts)})`);
}

/* ── PageNav.Item re-pointed to NavItem (#4981) ───────────────────────────────────────────────────────────── */
// #4981: PageNav.Item re-points to NavItem. A file built before holds PageNav.Item as main shipped it: 4 members,
// `selection` × `size` [medium, small], no state axis. The ledger renames the set in place (`kind: 'def'`), so the
// medium members take NavItem's first `orientation`, `expansion` and `state` values (horizontal, none, rest) keeping
// their ids, a placed current item stays current, the small members merge into the medium ones (`merge` on `size`), and
// the other 46 NavItem members are added. The old set is today's horizontal, expansion-none, rest plans with those axes
// taken off and the old `size` put back; the counts are literals. Mutation: the `nav-item` `size` merge dropped from
// `COMPONENT_RENAMES` → `page-nav-item/dry run`, `/apply`, `/current kept` (the small members collapse, the set is refused).
section('page-nav-item — a PageNav.Item set is renamed to NavItem in place, keeping current, its small members merged into medium (#4981)');
{
  const next = plansOf('nav-item');
  const before = next.filter((p) => p.coord.orientation === 'horizontal' && p.coord.expansion === 'none' && p.coord.state === 'rest').flatMap((p) =>
    ['medium', 'small'].map((size) => {
      const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
      const c = q.coord as Record<string, string>;
      delete c.orientation; delete c.expansion; delete c.state;
      q.gridAxisOrder = q.gridAxisOrder.filter((a) => !['orientation', 'expansion', 'state'].includes(a));
      q.component = 'page-nav-item';
      q.size = size;
      return q;
    }));
  const w = await world('page-nav-item', before, { extraVars: [...new Set(next.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))], extraComps: [...new Set(next.flatMap((p) => planComps(p.root)))] });
  const set = w.set();
  const names = membersOf(set).map((m) => String(m.name)).sort();
  const CUR = 'selection=selected, size=medium';
  ok(JSON.stringify(names) === JSON.stringify(['selection=selected, size=medium', 'selection=selected, size=small', 'selection=unselected, size=medium', 'selection=unselected, size=small']) && next.length === 48,
    `premise: a PageNav.Item set of 4 members on selection × size, and a NavItem plan of 48 (${JSON.stringify(names)} → ${next.length})`);
  const curNode = membersOf(set).find((m) => m.name === CUR)!, curId = String(curNode.id), curKey = String(curNode.key);
  const { pre, res } = await confirm(w, [{ def: 'nav-item', plans: next }]);
  const p = pre.sets[0];
  ok(!!p && p.setRename?.from !== undefined && !p.blockers.length && p.counts.rename === 2 && p.counts.add === 46 && p.counts.drop === 0 && (p.merges?.length ?? 0) === 2
    && p.merges!.every((x) => x.member.includes('size=small') && x.into === x.member.replace('size=small', 'size=medium')),
    `page-nav-item/dry run: the set is renamed (${JSON.stringify(p?.setRename)}), 2 renamed in place, 2 small merged into medium, 46 added, none dropped or blocked (${p ? `${p.counts.rename} renamed, ${p.merges?.length ?? 0} merged, ${p.counts.add} added, ${p.counts.drop} dropped; ${p.blockers.join('; ') || 'no blockers'}` : 'no set'})`);
  const o = res.outcomes[0];
  ok(applyVerdict(res).ok && !res.refusedAll && o?.merged?.length === 2 && o.deprecated.length === 0,
    `page-nav-item/apply: ${applyVerdict(res).headline} (${o?.renamed} renamed, ${o?.merged?.length ?? 0} merged, ${o?.deprecated.length} deprecated${o?.refused ? `; ${o.refused}` : ''})`);
  const after = membersOf(w.set());
  const curNow = after.find((m) => String(m.id) === curId);
  ok(after.length === 48 && !!curNow && curNow === curNode && String(curNow.key) === curKey && String(curNow.name) === 'orientation=horizontal, selection=selected, expansion=none, state=rest',
    `page-nav-item/current kept: 48 members, and the current item is the same node, id and key kept, now ${curNow ? String(curNow.name) : 'gone'} (${after.length})`);
  const post = (await previewUpdate(w.host, [{ def: 'nav-item', plans: next }])).sets[0];
  ok(post?.counts.current === 48 && !post.merges && !post.setRename, `page-nav-item/current: every member reads current after, nothing left to rename or merge (${JSON.stringify(post?.counts)})`);
}

/* ── NavItem's 32 members when the menu arrow arrives (#5115) ────────────────────────────────────────────────── */
// #5115 (owner decision Q1 A): horizontal items take `expansion`, so a file's 32-member set gains 16 members and its 32 stay
// as they are: same names, same plans, nothing to rename, drop or write. The old set is every coordinate main built before
// (vertical, or horizontal with no expansion); the counts are literals. Mutation: one existing member's binding moved for the
// arrow (the row's gap keyed on `expansion`) is caught by the engine's `#5115 nav-item menu arrow`; an axis value renamed →
// `nav-item menu arrow/dry run`.
section('nav-item menu arrow — a 32-member Nav item set gains the 16 horizontal arrow members and keeps every placed one (#5115)');
{
  const next = plansOf('nav-item');
  const before = next.filter((p) => p.coord.orientation === 'vertical' || p.coord.expansion === 'none');
  const w = await world('nav-item', before, { extraVars: [...new Set(next.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))], extraComps: [...new Set(next.flatMap((p) => planComps(p.root)))] });
  const was = new Map(membersOf(w.set()).map((m) => [String(m.name), String(m.id)]));
  const { pre, res } = await confirm(w, [{ def: 'nav-item', plans: next }]);
  const c = pre.sets[0]?.counts;
  ok(was.size === 32 && c?.current === 32 && c.add === 16 && c.rename === 0 && c.drop === 0 && !pre.sets[0]!.blockers.length,
    `nav-item menu arrow/dry run: 32 members read current and 16 are added, none renamed or dropped (${was.size} before; ${JSON.stringify(c)})`);
  const now = new Map(membersOf(w.set()).map((m) => [String(m.name), String(m.id)]));
  const moved = [...was].filter(([n, id]) => now.get(n) !== id).map(([n]) => n);
  ok(applyVerdict(res).ok && now.size === 48 && moved.length === 0,
    `nav-item menu arrow/apply: ${applyVerdict(res).headline}; 48 members, and all 32 keep their name and id (${now.size}; ${moved.slice(0, 2).join('; ') || 'none moved'})`);
}

/* ── PageNav.Item's label and chevron across the re-point to NavItem (#5094) ─────────────────────────────────── */
// #5094 (JOB 134, the real-Figma check on main c693a8a8): Update file re-pointed the header's PageNav.Items to Nav items and
// kept each node and its current state, but every label read the default "Nav item", and the has-children chevron was
// gone without a word. PageNav.Item, as main shipped it until #5004 (`page-nav-item.ts` at c693a8a8^), held no text of
// its own: each member was a hugging `container` row holding one EXPOSED nested Link, the `link` layer (standalone,
// default weight, at the item's size, `state` exposed), and a designer typed the page's name into that Link's `label`.
// The has-children chevron was the same Link's `trailing icon`, swapped to a chevron. The old set below is that shape,
// typed here from the old def, never projected from today's: 4 members on `selection` × `size`, no component property of
// its own. Link's own properties, which the nested instance shows, are typed from main's Link (`label` "Link text",
// `trailing icon` off, `↳ swap trailing icon`). The placed items are the host's model, as `link selection`'s are: a
// placed instance reads its set's definitions live, holds a value by the property's `#id`, and refuses an unknown key.
// What NavItem has: its own TEXT property `label` (default "Nav item"), and `expansion`, which draws a down arrow on a
// horizontal item at `collapsed` (#5115). So a chevron-down carries (owner decision Q5 A, 2026-12-22), and any other
// trailing icon is named, before and after, in the owner's words, typed here as a literal.
// Mutations, each on a `wip:` commit: the fill's `setProperties` dropped → `nav-item label carry/products` and
// `/section 2`; the capture's `lost` list dropped → `nav-item label carry/state dry run`; the icon's line reverted to
// the old "menu arrow … doesn't have one yet" wording → `/icon named` and `/dry run lines`; the lost value's line reverted
// to the old DRAFT ("Can't carry over: …" / "not carried over: …") → `/state dry run` and `/state apply`; the summary
// reverted to the old DRAFT ("what was set on the nested link moves onto …") → `/summary` and `/dry run lines`.
section('nav-item label carry — a placed PageNav.Item keeps its label across the re-point to NavItem, and its down arrow, any other icon named (#5094, #5115)');
{
  const next = plansOf('nav-item');
  const oldItem = (selection: string, size: string): AnatomyPlan => ({
    component: 'page-nav-item', size, slots: { leading: false, trailing: false }, slotAxes: [], coord: { selection }, gridAxisOrder: ['selection'], derived: {}, footprintVaries: [],
    axisKinds: { selection: 'runtime', size: 'authoring' }, codeOnly: [],
    root: {
      name: 'container', type: 'FRAME', layoutMode: 'HORIZONTAL', primaryAxisAlignItems: 'MIN', counterAxisAlignItems: 'CENTER', primaryAxisSizingMode: 'AUTO', counterAxisSizingMode: 'AUTO',
      bound: { itemSpacing: 'space/0' },
      children: [{ name: 'link', type: 'NESTED_INSTANCE', nestTarget: 'link', nestVariant: { style: 'standalone', weight: 'default', size, surface: 'default', selection, state: 'rest' }, nestExpose: ['state'], bound: {}, children: [] }],
    },
  } as unknown as AnatomyPlan);
  const before = ['unselected', 'selected'].flatMap((sel) => ['medium', 'small'].map((size) => oldItem(sel, size)));
  const LINK_PROPS = {
    'label#5:0': { type: 'TEXT', defaultValue: 'Link text' },
    'trailing icon#5:1': { type: 'BOOLEAN', defaultValue: false },
    '↳ swap trailing icon#5:2': { type: 'INSTANCE_SWAP', defaultValue: '73:1' },
  };
  const w = await world('page-nav-item', before, { componentProps: { link: LINK_PROPS }, extraStyles: [...new Set(next.flatMap((p) => planTextStyles(p.root)))], extraVars: [...new Set(next.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))], extraComps: [...new Set(next.flatMap((p) => planComps(p.root)))] });
  const set = w.set();
  const names = membersOf(set).map((m) => String(m.name)).sort();
  const nestedDefault = (childNamed(membersOf(set)[0], 'link').componentProperties ?? {}) as Record<string, { type: string; value: unknown }>;
  ok(names.length === 4 && names.every((n) => /^selection=(un)?selected, size=(medium|small)$/.test(n)) && membersOf(set).every((m) => (m.children as Node[]).length === 1 && childNamed(m, 'link')?.type === 'INSTANCE')
    && Object.keys((set.componentPropertyDefinitions ?? {}) as object).every((k) => ((set.componentPropertyDefinitions as Record<string, { type: string }>)[k]).type === 'VARIANT')
    && nestedDefault['label#5:0']?.value === 'Link text' && nestedDefault['trailing icon#5:1']?.value === false,
    `premise: main's PageNav.Item — 4 members on selection × size, each one nested link and no text of its own; the nested link reads "Link text", trailing icon off (${JSON.stringify(names)}; ${JSON.stringify(Object.fromEntries(Object.entries(nestedDefault).map(([k, v]) => [k, v.value])))})`);
  // THE HOST'S PLACED INSTANCES. Each holds a nested `link` whose values are the member's own nested link's, with the
  // placed overrides on top; a value set on the item is held by the property's `#id`. `icon` is the main component of the
  // icon instance the nested link holds. A variant is listed bare, and setting one moves the item to that member of the
  // set, or throws when the set has none.
  const placerOf = (set: Node, tag: string) => {
    const placedOf = new Map<Node, Node[]>();
    let seq = 0;
    const idOf = (k: string): string => k.slice(k.lastIndexOf('#'));
    const coordOf = (m: Node): Record<string, string> => Object.fromEntries(String(m.name).split(', ').map((x) => x.split('=') as [string, string]));
    return (member: string, nested: Record<string, unknown> = {}, icon?: string): Node => {
      const m = membersOf(set).find((x) => x.name === member)!;
      const link = { type: 'INSTANCE', name: 'link', children: icon ? [{ type: 'INSTANCE', name: 'trailingVisual', async getMainComponentAsync() { return { type: 'COMPONENT', name: icon }; } }] : [], componentProperties: Object.fromEntries(Object.entries(childNamed(m, 'link').componentProperties as Record<string, { type: string; value: unknown }>)
        .map(([k, p]) => [k, { type: p.type, value: k.split('#')[0] in nested ? nested[k.split('#')[0]] : p.value }])) };
      const own: Record<string, unknown> = {};
      const defs = (i: { mainComponent: Node }): Record<string, { type: string; defaultValue?: unknown }> => ((i.mainComponent.parent as Node).componentPropertyDefinitions ?? {}) as Record<string, { type: string; defaultValue?: unknown }>;
      const i = {
        type: 'INSTANCE', id: `I:${tag}:${seq++}`, name: 'PageNav.Item', mainComponent: m, children: [link], width: Number(m.width), height: Number(m.height), _swaps: 0,
        get componentProperties() { return Object.fromEntries(Object.entries(defs(this)).map(([k, d]) => [k, { type: d.type, value: d.type === 'VARIANT' ? coordOf(this.mainComponent)[k] : idOf(k) in own ? own[idOf(k)] : d.defaultValue }])); },
        setProperties(p: Record<string, unknown>) {
          const all = defs(this);
          for (const k of Object.keys(p)) if (!all[k]) throw new Error(`in setProperties: Could not find a component property with name: '${k}'`);
          const variants = Object.entries(p).filter(([k]) => all[k].type === 'VARIANT');
          if (variants.length) {
            const want = { ...coordOf(this.mainComponent), ...Object.fromEntries(variants) } as Record<string, string>;
            const to = membersOf(this.mainComponent.parent as Node).find((x) => { const c = coordOf(x); return Object.keys(want).every((a) => c[a] === want[a]); });
            if (!to) throw new Error('in setProperties: Unable to find a variant with those property values');
            this.mainComponent = to;
          }
          for (const [k, v] of Object.entries(p)) if (all[k].type !== 'VARIANT') own[idOf(k)] = v;
        },
        async getMainComponentAsync() { return this.mainComponent; },
        resize(x: number, y: number) { this.width = x; this.height = y; },
        swapComponent(c: Node) { this.mainComponent = c; this.width = Number(c.width); this.height = Number(c.height); this._swaps++; },
      } as unknown as Node;
      (link as { parent?: unknown }).parent = i;
      placedOf.set(m, [...(placedOf.get(m) ?? []), i]);
      (m as { getInstancesAsync?: () => Promise<Node[]> }).getInstancesAsync = async () => placedOf.get(m) ?? [];
      return i;
    };
  };
  const place = placerOf(set, '5094');
  // The header row of JOB 134: the current page "Products", "Section 2" with children (its chevron: the trailing icon on,
  // swapped to the down arrow), and one item nobody typed into. "Partners" shows another icon in the same place (#5115).
  const products = place('selection=selected, size=medium', { label: 'Products' });
  const section2 = place('selection=unselected, size=small', { label: 'Section 2', 'trailing icon': true, '↳ swap trailing icon': '73:9' }, 'icon/chevron-down');
  const partners = place('selection=unselected, size=medium', { label: 'Partners', 'trailing icon': true, '↳ swap trailing icon': '73:8' }, 'icon/external-link');
  const untouched = place('selection=unselected, size=medium');
  const curNode = membersOf(set).find((m) => m.name === 'selection=selected, size=medium')!;
  const { pre, res } = await confirm(w, [{ def: 'nav-item', plans: next }]);
  const p = pre.sets[0];
  const carry = p?.nestTextCarry;
  const capOf = (i: Node) => carry?.instances.find((c) => c.id === String(i.id));
  ok(!!p && !!p.setRename && !p.blockers.length && carry?.instances.length === 3 && capOf(products)?.values.label === 'Products' && capOf(section2)?.values.label === 'Section 2' && capOf(section2)?.values.expansion === 'collapsed' && !capOf(section2)?.arrow && capOf(partners)?.arrow === true && !capOf(partners)?.values.expansion && !capOf(untouched),
    `nav-item label carry/dry run: the set is renamed, and the check lists the 3 placed items whose label it carries, the untouched one left out (${p ? p.blockers.join('; ') || 'no blockers' : 'no set'}; ${JSON.stringify(carry?.instances.map((c) => [c.name, c.values, c.lost]))})`);
  const lines = previewVerdict(pre).lines;
  // The owner's wording for a trailing icon that is not a down arrow (#5115 Q5 A, 2026-12-22), typed.
  const ARROW_WORDS = "Couldn't keep this item's trailing icon: a Nav item can only show a menu arrow there.";
  // The owner's wording for the summary and each item's line (#5099, 2026-12-07), typed. The shim's placed items sit on
  // no page, so each line names the item by its label alone.
  ok(lines.includes(`Nav item: page names move from the old link onto each item's own label. 3 items in this file, 1 with something that couldn't be kept.`)
    && lines.includes(`"Products": keeps its label.`) && lines.includes(`"Section 2": keeps its label.`) && lines.includes(`"Partners": keeps its label. ${ARROW_WORDS}`),
    `nav-item label carry/dry run lines: the check names each carried label, and the one icon that can't carry, before anything is written (${lines.filter((l) => l.startsWith('Nav item:') || l.startsWith('"')).join(' | ').slice(0, 400)})`);
  const o = res.outcomes[0];
  // The icon that can't carry makes the set one to check (⚠), never a bare ✓; nothing else is wrong with it.
  ok(applyVerdict(res).headline === '⚠ Updated 1 set · 1 to check' && applyVerdict(res).completed && !res.refusedAll && o?.merged?.length === 2 && o.content.length === 0 && o.identity.length === 0 && o.carriedNest?.instances === 3 && o.carriedNest.carried === 4 && o.carriedNest.misses.length === 0,
    `nav-item label carry/apply: ${applyVerdict(res).headline} (${o?.merged?.length ?? 0} merged; carried ${JSON.stringify(o?.carriedNest)}; ${o?.content.slice(0, 2).join('; ') || 'no content miss'})`);
  const labelOf = (i: Node): unknown => Object.entries((i.componentProperties ?? {}) as Record<string, { value: unknown }>).find(([k]) => k.split('#')[0] === 'label')?.[1]?.value;
  const mainName = (i: Node): string => String((i.mainComponent as Node | undefined)?.name ?? '');
  ok(labelOf(products) === 'Products' && (products.mainComponent as Node) === curNode && mainName(products) === 'orientation=horizontal, selection=selected, expansion=none, state=rest',
    `nav-item label carry/products: the current item reads "Products", still on its own node, now the current horizontal Nav item (${JSON.stringify(labelOf(products))}; ${mainName(products)})`);
  ok(labelOf(section2) === 'Section 2' && mainName(section2) === 'orientation=horizontal, selection=unselected, expansion=collapsed, state=rest',
    `nav-item label carry/section 2: the small item, merged into medium, reads "Section 2" and keeps its down arrow, as expansion collapsed (${JSON.stringify(labelOf(section2))}; ${mainName(section2)})`);
  ok(labelOf(untouched) === 'Nav item' && !(untouched as { _swaps?: number })._swaps,
    `nav-item label carry/default kept: an item nobody typed into keeps the default, "Nav item", unswapped (${JSON.stringify(labelOf(untouched))})`);
  const v = applyVerdict(res);
  const named = v.lines.find((l) => l.startsWith('"Partners":') && l.includes(ARROW_WORDS)) ?? '';
  ok(named === `"Partners": ${ARROW_WORDS}` && o?.carriedNest?.lost.length === 1 && labelOf(partners) === 'Partners' && mainName(partners) === 'orientation=horizontal, selection=unselected, expansion=none, state=rest'
    && v.causes.some((c) => c.kind === 'warn' && c.reasons.some((r) => r.endsWith(`: ${ARROW_WORDS}`))),
    `nav-item label carry/icon named: a trailing icon that is not the down arrow is named after the update and warned, and the item shows no arrow in its place (${named}; ${JSON.stringify(v.causes.map((c) => c.kind))})`);
  const post = (await previewUpdate(w.host, [{ def: 'nav-item', plans: next }])).sets[0];
  ok(post?.counts.current === 48 && !post.nestTextCarry && !post.setRename && !post.merges,
    `nav-item label carry/settled: every member reads current after, and nothing is left to carry (${JSON.stringify(post?.counts)}; ${JSON.stringify(post?.nestTextCarry ?? null)})`);

  // THE MENU ARROW, EDGE BY EDGE (#5115, owner decision Q5 A). Which icon it is comes from the icon instance, never from
  // the switch or the swap alone. Mutations, each on a `wip:` commit: any trailing icon taken for the arrow →
  // `nav-item menu arrow carry/other icons`; the switch not read → `/hidden`; the two values written in one call →
  // `/refused`; the read-back dropped → `/not kept`; the stopped set's arrow not kept → `/stopped`.
  {
    const arrowWorld = async () => world('page-nav-item', before, { componentProps: { link: LINK_PROPS }, extraStyles: [...new Set(next.flatMap((p) => planTextStyles(p.root)))], extraVars: [...new Set(next.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))], extraComps: [...new Set(next.flatMap((p) => planComps(p.root)))] });
    const target = { def: 'nav-item', plans: next };
    const ON = { 'trailing icon': true, '↳ swap trailing icon': '73:9' };
    const DOWN = 'icon/chevron-down';
    const settled = async (wk: World): Promise<boolean> => { const s = (await previewUpdate(wk.host, [target])).sets[0]; return !!s && s.counts.current === 48 && !s.nestTextCarry; };

    // Every item keeps its arrow: a clean run, one item with no label of its own among them, and a second Update does nothing.
    const a = await arrowWorld();
    const putA = placerOf(a.set(), '5115 clean');
    const current = putA('selection=selected, size=medium', { label: 'Shop', ...ON }, DOWN);
    const bareArrow = putA('selection=unselected, size=medium', ON, DOWN);
    const { pre: preA, res: resA } = await confirm(a, [target]);
    const linesA = previewVerdict(preA).lines;
    ok(applyVerdict(resA).headline.startsWith('✓') && mainName(current) === 'orientation=horizontal, selection=selected, expansion=collapsed, state=rest' && labelOf(current) === 'Shop'
      && mainName(bareArrow) === 'orientation=horizontal, selection=unselected, expansion=collapsed, state=rest' && resA.outcomes[0]?.carriedNest?.lost.length === 0
      && linesA.includes(`"Shop": keeps its label.`) && !linesA.some((l) => l.includes('nothing to carry') || l.includes('collapsed')),
      `nav-item menu arrow carry/kept: ${applyVerdict(resA).headline}; the current item and one with no label of its own both keep the down arrow, and no line says otherwise (${mainName(current)}; ${mainName(bareArrow)})`);
    const again = await confirm(a, [target]);
    ok(await settled(a) && !again.res.outcomes.some((x) => x.updated.length || x.carriedNest) && mainName(current).includes('expansion=collapsed'),
      `nav-item menu arrow carry/second update: a second Update finds nothing left to do and leaves the arrow (${applyVerdict(again.res).headline})`);

    // Not the down arrow: the up arrow, the right arrow, a designer's own icon, and one with no icon instance to read.
    const b = await arrowWorld();
    const putB = placerOf(b.set(), '5115 other');
    const others = ['icon/chevron-up', 'icon/chevron-right', 'chevron-down', undefined].map((icon) => putB('selection=unselected, size=medium', { label: String(icon), ...ON }, icon));
    // The switch off: the down arrow is chosen but not shown, so there is no arrow to keep.
    const hidden = putB('selection=unselected, size=medium', { label: 'Hidden', '↳ swap trailing icon': '73:9' }, DOWN);
    const { res: resB } = await confirm(b, [target]);
    const vB = applyVerdict(resB);
    const NONE = 'orientation=horizontal, selection=unselected, expansion=none, state=rest';
    ok(others.every((i) => mainName(i) === NONE && vB.lines.includes(`${JSON.stringify(labelOf(i))}: ${ARROW_WORDS}`)) && vB.headline === '⚠ Updated 1 set · 1 to check',
      `nav-item menu arrow carry/other icons: any icon but the down arrow is named and shows no arrow (${others.map(mainName).filter((x) => x !== NONE).join('; ') || 'all expansion none'}; ${resB.outcomes[0]?.carriedNest?.lost.length} named)`);
    ok(mainName(hidden) === NONE && vB.lines.includes(`"Hidden": ${ARROW_WORDS}`),
      `nav-item menu arrow carry/hidden: a down arrow that was switched off is not turned on (${mainName(hidden)})`);

    // The host refuses the arrow, or doesn't keep it: one named miss, and the label still lands.
    for (const mode of ['refused', 'not kept'] as const) {
      const c = await arrowWorld();
      const item = placerOf(c.set(), `5115 ${mode}`)('selection=unselected, size=medium', { label: 'Shop', ...ON }, DOWN) as unknown as Node & { setProperties(p: Record<string, unknown>): void };
      const real = item.setProperties;
      item.setProperties = function (this: unknown, q: Record<string, unknown>) {
        if (!('expansion' in q)) return real.call(this, q);
        if (mode === 'refused') throw new Error('the host refuses this write');
      };
      const { res: resC } = await confirm(c, [target]);
      const oC = resC.outcomes[0];
      const want = mode === 'refused' ? /^nav-item instance "PageNav\.Item": expansion -> REFUSED \(.*the host refuses this write.*\)$/ : /^nav-item instance "PageNav\.Item": expansion reads "none", expected "collapsed"$/;
      ok(oC?.content.length === 1 && want.test(oC.content[0]) && oC.carriedNest?.carried === 1 && labelOf(item) === 'Shop' && !applyVerdict(resC).headline.startsWith('✓') && await settled(c),
        `nav-item menu arrow carry/${mode}: an arrow the host ${mode === 'refused' ? 'refuses' : "doesn't keep"} is one named miss, never a ✓, the label still lands, and a second Update has nothing left (${oC?.content.join(' | ') || 'no miss'}; label ${JSON.stringify(labelOf(item))}; ${applyVerdict(resC).headline})`);
    }

    // The run stops once the item's member is rewritten, before the set has its collapsed members: the arrow waits for the
    // run that finishes the set. The item has no label of its own, so nothing but its arrow keeps it.
    const s = await arrowWorld();
    const stay = placerOf(s.set(), '5115 stop')('selection=unselected, size=medium', ON, DOWN);
    const setS = s.set();
    let thrown = false;
    const resS = await applyUpdate(s.host, s.api as any, [target], previewHashOf(await previewUpdate(s.host, [target])), { chunk: 1, yieldTo: async () => {
      if (!thrown && !((stay.mainComponent as Node).children as Node[]).some((x) => x.name === 'link')) { thrown = true; throw new Error('stopped here'); }
    } });
    const keptS = pdOfMember(setS, 'nestTextCarry');
    const hadNone = !membersOf(setS).some((m) => String(m.name).startsWith('orientation=horizontal, selection=unselected, expansion=collapsed'));
    // The host rebuilds a placed instance with its member, so the old nested link is gone from it.
    (stay as unknown as { children: Node[] }).children = [];
    const { res: resT } = await confirm(s, [target]);
    ok(thrown && !!resS.outcomes[0]?.stopped && hadNone && keptS.includes('"expansion":"collapsed"')
      && mainName(stay) === 'orientation=horizontal, selection=unselected, expansion=collapsed, state=rest' && !resT.outcomes[0]?.content.length && await settled(s),
      `nav-item menu arrow carry/stopped: a set that stops before it has the arrow's members keeps the arrow for the next run, which lands it (${resS.outcomes[0]?.stopped ?? 'not stopped'}; no collapsed member then: ${hadNone}; kept ${keptS.slice(0, 160)}; now ${mainName(stay)})`);
    // #5893: an item someone opened since (`expansion=expanded`) isn't closed again by the saved arrow.
    setS.setSharedPluginData('prism3', 'nestTextCarry', keptS);
    (stay as unknown as { setProperties(p: Record<string, unknown>): void }).setProperties({ expansion: 'expanded' });
    const { res: resO } = await confirm(s, [target]);
    ok(mainName(stay).includes('expansion=expanded') && applyVerdict(resO).lines.some((x) => x.includes('stays as it is') && x.includes('expansion "collapsed"')),
      `#5893 nav-item menu arrow/kept: an item opened since stays open and is named (${mainName(stay)})`);
  }

  // ANY OTHER VALUE A NAV ITEM CAN'T HOLD, NO CHEVRON (#5099): an item whose nested Link was set to `state` hover. Its
  // label carries; the state can't, and is named in the owner's words (2026-12-07), typed here as a literal.
  {
    const w2 = await world('page-nav-item', before, { componentProps: { link: LINK_PROPS }, extraStyles: [...new Set(next.flatMap((p) => planTextStyles(p.root)))], extraVars: [...new Set(next.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))], extraComps: [...new Set(next.flatMap((p) => planComps(p.root)))] });
    // Figma lists an exposed variant (`nestExpose: ['state']`) in a nested instance's `componentProperties`, keyed by
    // name with no `#id`; the shim leaves variants out, so each member's nested link reads `state` "rest" here, as on
    // the host, and the placed item's nested link reads its own value on top.
    for (const m of membersOf(w2.set())) {
      const l = childNamed(m, 'link');
      const read = Object.getOwnPropertyDescriptor(l, 'componentProperties')!.get!;
      Object.defineProperty(l, 'componentProperties', { configurable: true, enumerable: false, get: () => ({ ...read.call(l), state: { type: 'VARIANT', value: 'rest' } }) });
      await writeBaseline(m); // as built on such a host, so it doesn't read as edited since (#5896)
    }
    const pricing = placerOf(w2.set(), '5099')('selection=unselected, size=medium', { label: 'Pricing', state: 'hover' });
    const STATE_WORDS = `Couldn't keep this item's "state" setting (hover): a Nav item has no place for it.`;
    const { pre: pre2, res: res2 } = await confirm(w2, [{ def: 'nav-item', plans: next }]);
    const cap = pre2.sets[0]?.nestTextCarry?.instances.find((c) => c.id === String(pricing.id));
    const dry = previewVerdict(pre2).lines.find((l) => l.startsWith('"Pricing":')) ?? '';
    ok(!!cap && !cap.arrow && cap.values.label === 'Pricing' && dry === `"Pricing": keeps its label. ${STATE_WORDS}`,
      `nav-item label carry/state dry run: the check carries the label and names the state a Nav item has no place for, with no menu arrow (${dry || JSON.stringify(cap)})`);
    const v2 = applyVerdict(res2);
    const after = v2.lines.find((l) => l.startsWith('"Pricing":') && l.includes('Nav item has no place')) ?? '';
    ok(v2.headline === '⚠ Updated 1 set · 1 to check' && labelOf(pricing) === 'Pricing' && after === `"Pricing": ${STATE_WORDS}`
      && v2.causes.some((c) => c.kind === 'warn' && c.reasons.some((r) => r.endsWith(`: ${STATE_WORDS}`))),
      `nav-item label carry/state apply: ${v2.headline}; the label reads "Pricing" and the state is named after the update and warned (${JSON.stringify(labelOf(pricing))}; ${after})`);
  }

  // THE HOST REFUSES THE WRITE, OR DOESN'T KEEP IT (#5106 item 1): the fill's two honest failure paths, each a named miss
  // that says the label did not land, never a carry. The expectation is typed here (miss wording `REFUSED`, `reads …,
  // expected …`), not read off the executor; the label stays the default the new set shows, so the item is not a ✓.
  // Mutations, each on a `wip:` commit: the read-back in `fillNestText` dropped → `nav-item label carry/not kept`;
  // the `try`/`catch` around `setProperties` dropped (a throw escapes the fill) → `nav-item label carry/refused`.
  for (const mode of ['refused', 'not kept'] as const) {
    const wm = await world('page-nav-item', before, { componentProps: { link: LINK_PROPS }, extraStyles: [...new Set(next.flatMap((p) => planTextStyles(p.root)))], extraVars: [...new Set(next.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))], extraComps: [...new Set(next.flatMap((p) => planComps(p.root)))] });
    const item = placerOf(wm.set(), `5106 ${mode}`)('selection=selected, size=medium', { label: 'Products' });
    const real = (item as unknown as { setProperties(p: Record<string, unknown>): void }).setProperties;
    // The host's write after the update only: before it, the instance is the shim's own, so the dry run reads unchanged.
    (item as unknown as { setProperties(p: Record<string, unknown>): void }).setProperties = function (this: unknown, q: Record<string, unknown>) {
      if ((item.mainComponent as Node).name === 'selection=selected, size=medium') return real.call(this, q);
      if (mode === 'refused') throw new Error('the host refuses this write');
      // not kept: the call returns, and the value is left as it was
    };
    const { res: resm } = await confirm(wm, [{ def: 'nav-item', plans: next }]);
    const om = resm.outcomes[0];
    const lab = Object.entries((item.componentProperties ?? {}) as Record<string, { value: unknown }>).find(([k]) => k.split('#')[0] === 'label')?.[1]?.value;
    const mine = (om?.content ?? []).filter((x) => x.includes('PageNav.Item'));
    const want = mode === 'refused' ? /^nav-item instance "PageNav\.Item": label -> REFUSED \(.*the host refuses this write.*\)$/ : /^nav-item instance "PageNav\.Item": label reads "Nav item", expected "Products"$/;
    ok(mine.length === 1 && want.test(mine[0]) && om?.carriedNest?.carried === 0 && lab === 'Nav item' && !applyVerdict(resm).headline.startsWith('✓'),
      `nav-item label carry/${mode}: a write the host ${mode === 'refused' ? 'refuses' : "doesn't keep"} is one named miss, nothing counted as carried, and the item reads the default, never a ✓ (${mine.join(' | ') || 'no miss'}; carried ${om?.carriedNest?.carried}; label ${JSON.stringify(lab)}; ${applyVerdict(resm).headline})`);
    // #5892: the label stays saved and named, and the next run writes it. #5893: unless the item was typed into since.
    // Mutations: a refused label not `pending` → `#5892 nav-item …/saved`; `changed` never set → `#5893 nav-item …/kept`.
    const setM = wm.set() as unknown as { getSharedPluginData(ns: string, k: string): string; setSharedPluginData(ns: string, k: string, v: string): void };
    const copy = setM.getSharedPluginData('prism3', 'nestTextCarry');
    const told = applyVerdict(resm).lines.find((x) => x.includes('run Update file again to put it back')) ?? '';
    ok(copy.includes('Products') && told.includes('"Products"'), `#5892 nav-item ${mode}/saved: the label stays saved on the set and the result names it (${copy.length} chars; ${told || 'no line'})`);
    (item as unknown as { setProperties: unknown }).setProperties = real;
    const labNow = (): unknown => Object.entries((item.componentProperties ?? {}) as Record<string, { value: unknown }>).find(([k]) => k.split('#')[0] === 'label')?.[1]?.value;
    await confirm(wm, [{ def: 'nav-item', plans: next }]);
    ok(labNow() === 'Products' && setM.getSharedPluginData('prism3', 'nestTextCarry') === '', `#5892 nav-item ${mode}/next run: the next run writes the label and nothing stays saved (${JSON.stringify(labNow())})`);
    setM.setSharedPluginData('prism3', 'nestTextCarry', copy);
    real.call(item, { [Object.keys(item.componentProperties as object).find((k) => k.split('#')[0] === 'label')!]: 'Typed since' });
    const { res: since } = await confirm(wm, [{ def: 'nav-item', plans: next }]);
    ok(labNow() === 'Typed since' && applyVerdict(since).lines.some((x) => x.includes('stays as it is') && x.includes('"Products"')) && setM.getSharedPluginData('prism3', 'nestTextCarry') === '',
      `#5893 nav-item ${mode}/kept: a label typed since stays, and the result names the saved one (${JSON.stringify(labNow())}; ${applyVerdict(since).lines.find((x) => x.includes('stays as it is')) ?? 'no line'})`);
  }

  // AN ITEM WHOSE ONLY CHANGE IS ITS MENU ARROW (#5106 item 3): nothing to carry, but its lost arrow is still to report, so
  // it stays in the capture kept on the set until a run gives its verdict. Two closes: inside the set's member pass (every
  // member yield after the last never resolves, so the fill never runs), and in a second set after the first is filled
  // (the run never returns, so its verdict is never shown). Then a set that stops, whose lines don't name the arrow.
  // Mutations, each on a `wip:` commit: the keep back to label items only → `arrow kept/closed`, `/due`, `/named`; `carryDue`
  // back to label items only → `arrow kept/due`; the entry narrowed right after the fill → `arrow kept/later set`; the
  // stopped set's entry narrowed too → `arrow kept/stopped`; the labels not kept alone when all don't fit → `arrow kept/over`.
  {
    const target = { def: 'nav-item', plans: next };
    const opt = { componentProps: { link: LINK_PROPS }, extraStyles: [...new Set(next.flatMap((p) => planTextStyles(p.root)))], extraVars: [...new Set(next.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))], extraComps: [...new Set(next.flatMap((p) => planComps(p.root)))] };
    const ARROW_ONLY = { 'trailing icon': true, '↳ swap trailing icon': '73:9' };
    const LINE = `"PageNav.Item": ${ARROW_WORDS}`;
    const keptIds = (s: Node): string[] => { const raw = pdOfMember(s, 'nestTextCarry'); return raw ? (JSON.parse(raw) as { instances: { id: string }[] }).instances.map((c) => c.id) : []; };
    const fileWith = async (tag: string) => {
      const wk = await world('page-nav-item', before, opt);
      return { wk, live: wk.set(), item: placerOf(wk.set(), tag)('selection=unselected, size=medium', ARROW_ONLY) };
    };
    /** A run closed (its yield never resolves) at the first yield `at` answers true to. */
    const closeRun = async (wk: World, targets: UpdateTarget[], at: () => boolean): Promise<boolean> => {
      const pre = await previewUpdate(wk.host, targets);
      let closed = false;
      void applyUpdate(wk.host, wk.api as any, targets, previewHashOf(pre), { chunk: 1, yieldTo: async () => { if (closed || at()) { closed = true; await new Promise<void>(() => {}); } } });
      for (let i = 0; i < 2000 && !closed; i++) await new Promise((r) => setTimeout(r, 0));
      return closed;
    };

    const a = await fileWith('5106 arrow');
    const linkGone = (): boolean => !((a.item.mainComponent as Node).children as Node[]).some((c) => c.name === 'link');
    const closedA = await closeRun(a.wk, [target], linkGone);
    ok(closedA && linkGone() && JSON.stringify(keptIds(a.live)) === JSON.stringify([String(a.item.id)]),
      `arrow kept/closed: a run closed once the item's member was rewritten leaves the arrow-only item in the kept capture (closed ${closedA}; kept ${JSON.stringify(keptIds(a.live))})`);
    // The host rebuilds a placed instance with its member, so the old nested link is gone from it.
    (a.item as unknown as { children: Node[] }).children = [];
    const { pre: preA, res: resA } = await confirm(a.wk, [target]);
    const vA = applyVerdict(resA);
    ok(preA.sets[0]?.nestTextCarry?.instances.some((c) => c.id === String(a.item.id) && c.arrow === true) === true && vA.lines.includes(LINE) && !vA.headline.startsWith('✓') && keptIds(a.live).length === 0,
      `arrow kept/named: the next run names the lost arrow, is never a ✓, and then keeps nothing (${vA.headline}; ${vA.lines.find((l) => l.startsWith('"')) ?? 'no line'}; kept ${keptIds(a.live).length})`);
    const settledA = (await previewUpdate(a.wk.host, [target])).sets[0];
    ok(!!settledA && setUpToDate(settledA), `arrow kept/settled: once named, the set reads up to date (${JSON.stringify(settledA?.counts)})`);

    // Closed after the set's last write: every member is current, so only the kept capture says there is something left.
    (a.live.setSharedPluginData as (ns: string, k: string, v: string) => void)(NS, 'nestTextCarry', JSON.stringify(preA.sets[0].nestTextCarry));
    const dueA = await confirm(a.wk, [target]);
    ok(!setUpToDate(dueA.pre.sets[0]) && applyVerdict(dueA.res).lines.includes(LINE) && dueA.res.outcomes[0]?.updated.length === 0 && keptIds(a.live).length === 0,
      `arrow kept/due: a set with only the lost arrow left to report is not up to date, and the run names it and writes no member (${applyVerdict(dueA.res).headline}; ${dueA.res.outcomes[0]?.updated.length} updated)`);

    // Closed in a second set, after the first is written and filled: the first set's arrow was never shown, so it is still kept.
    const two = plansOf(TAG);
    const l = await world('page-nav-item', before, { ...opt, extraVars: [...opt.extraVars, 'space/999', ...two.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)])], extraStyles: [...opt.extraStyles, ...two.flatMap((p) => planTextStyles(p.root))], extraComps: [...opt.extraComps, ...two.flatMap((p) => planComps(p.root))] });
    const setL = l.set();
    const itemL = placerOf(setL, '5106 later')('selection=unselected, size=medium', ARROW_ONLY);
    const builtTwo = await applyComponentPlan(two, l.api as any);
    const tagSet = l.page.children.find((n) => n.type === 'COMPONENT_SET' && n.name === TAG) as Node;
    const gapL = await varIdOf(l, 'space/999');
    const tagStarted = (): boolean => membersOf(tagSet).some((m) => (childNamed(m, 'content').boundVariables as Record<string, { id: string }>).itemSpacing?.id === gapL);
    const closedL = await closeRun(l, [target, { def: TAG, plans: moveGap(two) }], tagStarted);
    ok(!builtTwo.misses.length && closedL && setL.name === 'nav-item' && membersOf(setL).length === 48 && JSON.stringify(keptIds(setL)) === JSON.stringify([String(itemL.id)]),
      `arrow kept/later set: a run closed in a later set never showed its verdict, so the first set still keeps the arrow-only item (closed ${closedL}; ${String(setL.name)}, ${membersOf(setL).length} members; kept ${JSON.stringify(keptIds(setL))})`);

    // AN ITEM WITH A LABEL AND A LOST ICON (#5718): its label lands in the fill, so only its line is left to give. The same
    // close, in a later set: the item stays kept without a label to write, under the label as its name. The next run
    // names it and leaves the label a person typed since. Mutations: `unsaid` back to label-less items → `/closed`;
    // `reportOnly` returning the capture as it was → `/closed` and `/newer label`.
    const m = await world('page-nav-item', before, { ...opt, extraVars: [...opt.extraVars, 'space/999', ...two.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)])], extraStyles: [...opt.extraStyles, ...two.flatMap((p) => planTextStyles(p.root))], extraComps: [...opt.extraComps, ...two.flatMap((p) => planComps(p.root))] });
    const setM = m.set();
    const itemM = placerOf(setM, '5718')('selection=unselected, size=medium', { ...ARROW_ONLY, label: 'Products' });
    await applyComponentPlan(two, m.api as any);
    const tagM = m.page.children.find((n) => n.type === 'COMPONENT_SET' && n.name === TAG) as Node;
    const gapM = await varIdOf(m, 'space/999');
    const closedM = await closeRun(m, [target, { def: TAG, plans: moveGap(two) }], () => membersOf(tagM).some((x) => (childNamed(x, 'content').boundVariables as Record<string, { id: string }>).itemSpacing?.id === gapM));
    const labelOfM = (): [string, { value: unknown }] => Object.entries(itemM.componentProperties as Record<string, { value: unknown }>).find(([k]) => k.split('#')[0] === 'label')!;
    const rawM = JSON.parse(pdOfMember(setM, 'nestTextCarry') || '{}') as { instances?: { id: string; values: object; named?: string }[] };
    ok(closedM && labelOfM()?.[1].value === 'Products' && JSON.stringify(rawM.instances?.map((c) => [c.id, c.values, c.named])) === JSON.stringify([[String(itemM.id), {}, 'Products']]),
      `#5718 label and arrow/closed: closed in a later set, the item whose label landed stays kept for its lost icon, with no label left to write (closed ${closedM}; label ${JSON.stringify(labelOfM()?.[1].value)}; kept ${JSON.stringify(rawM.instances ?? [])})`);
    (itemM.setProperties as (p: Record<string, string>) => void)({ [labelOfM()[0]]: 'Renamed since' });
    const nextM = await confirm(m, [target]);
    ok(applyVerdict(nextM.res).lines.includes(`"Products": ${ARROW_WORDS}`) && labelOfM()[1].value === 'Renamed since' && keptIds(setM).length === 0,
      `#5718 label and arrow/newer label: the next run names the item's lost icon, keeps the label typed since, and then keeps nothing (${applyVerdict(nextM.res).lines.find((x) => x.startsWith('"')) ?? 'no line'}; label ${JSON.stringify(labelOfM()[1].value)}; kept ${keptIds(setM).length})`);

    // A stop: the set's fill runs, and the verdict's one line for a stopped set doesn't name the arrow.
    const s = await fileWith('5106 stop');
    const preS = await previewUpdate(s.wk.host, [target]);
    let gone = false;
    const resS = await applyUpdate(s.wk.host, s.wk.api as any, [target], previewHashOf(preS), { chunk: 1, yieldTo: async () => {
      if (!gone && !((s.item.mainComponent as Node).children as Node[]).some((c) => c.name === 'link')) { gone = true; throw new Error('stopped here'); }
    } });
    ok(gone && !!resS.outcomes[0]?.stopped && !applyVerdict(resS).lines.includes(LINE) && keptIds(s.live).includes(String(s.item.id)),
      `arrow kept/stopped: a set that stops doesn't name the arrow, so the item stays kept (${resS.outcomes[0]?.stopped ?? 'not stopped'}; kept ${JSON.stringify(keptIds(s.live))})`);

    // Too large with the arrow items, within the bound without them: the labels are still kept, as before.
    const b = await fileWith('5106 over');
    const put = placerOf(b.live, '5106 many');
    const named = put('selection=selected, size=medium', { label: 'L'.padEnd(80_000, 'x') });
    for (let i = 0; i < 100; i++) put('selection=unselected, size=small', ARROW_ONLY);
    const closedB = await closeRun(b.wk, [target], () => true);
    ok(closedB && JSON.stringify(keptIds(b.live)) === JSON.stringify([String(named.id)]),
      `arrow kept/over: when all of it is over the size bound, the label is kept without the arrow-only items (closed ${closedB}; ${keptIds(b.live).length} kept)`);
  }

  // THE OWNER'S LINES, ONE BY ONE (#5099, owner-approved 2026-12-07), each expectation typed by hand: the summary with
  // nothing lost and with something lost, the singular count, an item that keeps its label, one with nothing to carry,
  // one inside another component, and an item on no page (named by its label alone) or with no label (by its layer name).
  {
    const cap = (o: Partial<NestTextCapture>): NestTextCapture => ({ id: 'x', name: 'PageNav.Item', page: 'Home', member: 'selection=unselected, size=medium', values: {}, lost: [], ...o });
    const keeps = cap({ values: { label: 'Products' } });
    const arrow = cap({ values: { label: 'Section 2' }, arrow: true });
    const nothing = cap({ page: 'Pricing', lost: [`Couldn't keep this item's "state" setting (hover): a Nav item has no place for it.`] });
    const owned = cap({ values: { label: 'Docs' }, page: 'Components', owned: true });
    const clean = nestTextLines({ nests: ['link'], instances: [keeps, owned] });
    const one = nestTextLines({ nests: ['link'], instances: [keeps] });
    const lossy = nestTextLines({ nests: ['link'], instances: [keeps, arrow, nothing] });
    ok(clean[0] === `Nav item: page names move from the old link onto each item's own label. 2 items in this file.`
      && one[0] === `Nav item: page names move from the old link onto each item's own label. 1 item in this file.`
      && lossy[0] === `Nav item: page names move from the old link onto each item's own label. 3 items in this file, 2 with something that couldn't be kept.`,
      `nav-item label carry/summary: the set's line reads the owner's words, the count singular for one item and the second clause only when something couldn't be kept (${[clean[0], one[0], lossy[0]].join(' | ')})`);
    ok(clean[1] === `"Products" on Home: keeps its label.` && lossy[2] === `"Section 2" on Home: keeps its label. ${ARROW_WORDS}`,
      `nav-item label carry/keeps: an item's line names its label and page, then the trailing icon's sentence when it had one that can't carry (${clean[1]} | ${lossy[2]})`);
    ok(lossy[3] === `"PageNav.Item" on Pricing: nothing to carry. Couldn't keep this item's "state" setting (hover): a Nav item has no place for it.`,
      `nav-item label carry/nothing to carry: an item with no label to carry is named by its layer name, says so, then names what it couldn't keep (${lossy[3]})`);
    ok(clean[2] === `"Docs" on Components: part of another component, so that component's update handles it.`,
      `nav-item label carry/inside a component: an item inside another component is left to that component's update, in the owner's words (${clean[2]})`);
    const bare = nestTextLines({ nests: ['link'], instances: [cap({ values: { label: 'About' }, page: '' }), cap({ name: '', page: '', arrow: true })] });
    ok(bare[1] === `"About": keeps its label.` && bare[2] === `An item: nothing to carry. ${ARROW_WORDS}`,
      `nav-item label carry/no page: an item on no page drops "on ‹page›", and one with no label or layer name reads "An item" (${bare.slice(1).join(' | ')})`);
  }
}

section('ambiguous icon — an icon slot whose target two components share keeps the icon it has on Update (#4485)');
{
  // The owner's decision A on #4485: a search field updated in place, in a file holding two plain components named
  // `icon/search`, keeps each member's leading icon instance and names the ambiguity once per member. Before, `fitsHost`
  // wanted a placeholder FRAME for a target `oneComp` cannot resolve, so the instance was replaced by an empty frame and
  // its fill had no vector to land on (84 `descendantFills` misses on top of the 84 that name the ambiguity). Read off
  // the shim's nodes by the TEST (`idsUnder`, the node's type), not off the executor's record. Mutation: the
  // `twice` clause dropped from `fitsHost` → `ambiguous icon/kept`, `/fills`; the in-place suffix reverted to
  // `SWAP_PLACEHOLDER` → `ambiguous icon/named`.
  const ICON = 'icon/search';
  const w = await world('search-field', plansOf('search-field'), { extraVars: ['space/999'] });
  const n = membersOf(w.set()).length;
  const slotOf = (m: Node): Node | undefined => ((m.children as Node[]) ?? []).flatMap(function walk(c: Node): Node[] { return [c, ...(c.type === 'INSTANCE' ? [] : ((c.children as Node[]) ?? []).flatMap(walk))]; }).find((c) => c.name === 'leadingVisual');
  const before = new Map(membersOf(w.set()).map((m) => [String(m.name), slotOf(m)] as const));
  ok(n === 84 && [...before.values()].every((s) => s?.type === 'INSTANCE'),
    `premise: 84 search-field members, each with its leading icon an instance (${n}; ${[...before.values()].filter((s) => s?.type === 'INSTANCE').length} instances)`);
  // The second `icon/search`: a plain component on the page, as a duplicated glyph is.
  w.page.children.push({ type: 'COMPONENT', name: ICON, children: [] } as unknown as Node);
  ok((w.api.root.findAll as (p: (x: { name: string; type: string }) => boolean) => unknown[])((x) => x.name === ICON && x.type === 'COMPONENT').length === 2,
    `premise: the file holds two plain components named ${ICON}`);
  // A plan change to write: the container's gap moved to a name no built plan uses (search-field has no top-level `content`).
  const next = w.plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; (q.root.bound as Record<string, string>).itemSpacing = 'space/999'; return q; });
  const { res } = await confirm(w, [{ def: 'search-field', plans: next }]);
  const o = res.outcomes[0];
  const misses = o?.misses ?? [];
  const after = new Map(membersOf(w.set()).map((m) => [String(m.name), slotOf(m)] as const));
  const kept = [...before].filter(([name, s]) => after.get(name) === s && after.get(name)?.type === 'INSTANCE' && String(after.get(name)?.id) === String(s?.id));
  ok(kept.length === 84,
    `ambiguous icon/kept: every member keeps the leading icon instance it had, same node, same id (${kept.length} of 84; first other: ${[...after].find(([nm, s]) => before.get(nm) !== s)?.[1]?.type ?? 'none'})`);
  const fills = misses.filter((x) => x.includes('descendantFills'));
  ok(fills.length === 0, `ambiguous icon/fills: no fill is left with no vector to paint (${fills.length}; ${fills[0] ?? ''})`);
  const named = misses.filter((x) => x.startsWith(`leadingVisual.swapTarget -> ${ICON} (`));
  ok(named.length === 84 && named.every((x) => x.includes('found more than one COMPONENT') && x.endsWith('the existing instance was left as it is)')),
    `ambiguous icon/named: the ambiguity is named once per member, saying the instance was left as it is (${named.length}; ${named[0] ?? ''})`);
}

section('tab lines — a Tab and a Tabs built with filled lines take the strokes in place (#5564)');
{
  // The published sets drew the bar and the baseline as filled boxes. The old plans are today's with that one shape put
  // back (the stroke's variable on the fill, no side weights), built by the executor, then updated to today's. Read off
  // the shim's nodes. The bar's roles are typed from the owner's table on #5564. No `EXECUTOR_REVISION` bump: the plan
  // moved, so the dry run finds the members by itself. Mutation: `claimDefaults`' `set('fills', [])` dropped → `/fill
  // cleared`; Tab's `strokeEdges` bottom moved to its top → `/stroke written`.
  const NONE = 'border-width/none';
  const LINES: { id: string; part: string; count: number; width: string; role: (name: string) => string | undefined }[] = [
    { id: 'tabs', part: 'baseline', count: 6, width: 'border-width/hairline', role: () => 'color/border/primary' },
    { id: 'tab-item', part: 'indicator', count: 30, width: 'border-width/thick', role: (name) => {
      const st = /state=([\w-]+)/.exec(name)![1];
      if (name.includes('selection=unselected')) return st === 'hover' || st === 'pressed' ? 'color/border/secondary' : undefined;
      return st === 'disabled' ? 'color/disabled/border' : `color/interactive/primary/indicator/${st === 'focus-visible' ? 'rest' : st}`;
    } },
  ];
  for (const { id, part, count, width, role } of LINES) {
    const next = plansOf(id);
    const old = next.map((p) => {
      const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
      const n = planChild(q.root, part) as PlanNode & { paints?: Record<string, string> };
      for (const k of ['strokeTopWeight', 'strokeRightWeight', 'strokeBottomWeight', 'strokeLeftWeight']) delete (n.bound as Record<string, string>)[k];
      if (n.paints?.strokes) { n.paints.fills = n.paints.strokes; delete n.paints.strokes; }
      return q;
    });
    const w = await world(id, old, { extraVars: [NONE] });
    const nameOf = new Map<string, string>();
    for (const v of await w.api.variables.getLocalVariablesAsync() as { id: string; name: string }[]) nameOf.set(v.id, v.name);
    const reads = (varId: string | undefined, want: string | undefined): boolean => (want === undefined ? varId === undefined : varId !== undefined && (nameOf.get(varId) === want || !!nameOf.get(varId)?.endsWith(`/${want}`)));
    const paints = (n: Node, k: 'fills' | 'strokes') => (n[k] as { boundVariables?: { color?: { id: string } } }[] | undefined) ?? [];
    const before = identityOf(w.set());
    const filled = membersOf(w.set()).filter((m) => paints(childNamed(m, part), 'fills').length === 1 && reads(paints(childNamed(m, part), 'fills')[0].boundVariables?.color?.id, role(String(m.name))) && !paints(childNamed(m, part), 'strokes').length).length;
    const wantFilled = next.filter((p) => (planChild(p.root, part) as { paints?: { strokes?: string } }).paints?.strokes).length;
    ok(before.members.size === count && filled === wantFilled && filled === (id === 'tabs' ? 6 : 21),
      `premise: ${id} is built in ${count} members, its ${part} a filled box on ${filled}`);
    const { pre, res } = await confirm(w, [{ def: id, plans: next }]);
    const o = res.outcomes[0];
    ok(pre.sets[0].counts.update === count && applyVerdict(res).ok && !o.misses.length && !o.content.length,
      `tab lines/${id} update: all ${count} members read out of date and update in place with nothing missed (${JSON.stringify(pre.sets[0].counts)}; ${[...o.misses, ...o.content][0] ?? 'clean'})`);
    const after = identityOf(w.set());
    const moved = [...before.members].filter(([name, b]) => { const a = after.members.get(name); return !a || a.key !== b.key || a.id !== b.id || JSON.stringify([...a.kids]) !== JSON.stringify([...b.kids]); });
    ok(after.members.size === count && moved.length === 0, `tab lines/${id} kept: every member and layer keeps its id, the ${part} among them (${moved.length} moved)`);
    const stillFilled = membersOf(w.set()).filter((m) => paints(childNamed(m, part), 'fills').length);
    ok(stillFilled.length === 0, `tab lines/${id} fill cleared: no ${part} keeps its old fill (${stillFilled.length} do)`);
    const off = membersOf(w.set()).filter((m) => {
      const n = childNamed(m, part), b = n.boundVariables as Record<string, { id: string }>, s = paints(n, 'strokes'), want = role(String(m.name));
      return !(s.length === (want ? 1 : 0) && reads(s[0]?.boundVariables?.color?.id, want) && n.strokeAlign === 'INSIDE'
        && reads(b.strokeBottomWeight?.id, width) && reads(b.height?.id, width) && (['strokeTopWeight', 'strokeRightWeight', 'strokeLeftWeight'] as const).every((k) => reads(b[k]?.id, NONE)));
    });
    ok(off.length === 0, `tab lines/${id} stroke written: every ${part} is an inside bottom stroke as thick as its box, in its role, with none on the other sides (${off.length} off — ${off.slice(0, 2).map((m) => m.name).join('; ') || 'none'})`);
    const post = (await previewUpdate(w.host, [{ def: id, plans: next }])).sets[0];
    ok(post.counts.current === count, `tab lines/${id} settled: the next dry run reads every member current (${JSON.stringify(post.counts)})`);
  }
}

// #1758: Tab.Item and SegmentedControl.Segment moved from a fixed bound height to a bound minimum they hug above. THE FILE
// is built from today's plans with the root's height put back as it was, and the tab's `content` filling it; the plan it
// updates to is the engine's own. MUTATIONS: a def back on `height` fails `bound minimum/<id> premise`; `claimDefaults`'
// `layoutGrow` written only when the plan carries one leaves the old fill on, and fails `bound minimum/tab-item written`.
section('bound minimum — a tab and a segment built at a fixed height take the minimum in place (#1758)');
for (const id of ['tab-item', 'segmented-control-segment'] as const) {
  const next = plansOf(id);
  const mode = id === 'tab-item' ? 'primaryAxisSizingMode' : 'counterAxisSizingMode';
  const old = next.map((p) => {
    const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
    const b = q.root.bound as Record<string, string>;
    b.height = b.minHeight!;
    delete b.minHeight;
    (q.root as unknown as Record<string, unknown>)[mode] = 'FIXED';
    // THE TAB'S `content` was built FILLING that height, under a column packed to the start.
    if (id === 'tab-item') {
      q.root.primaryAxisAlignItems = 'MIN';
      Object.assign(planChild(q.root, 'content'), { layoutGrow: 1, counterAxisSizingMode: 'FIXED' });
    }
    return q;
  });
  const w = await world(id, old);
  const bv = (m: Node) => (m.boundVariables ?? {}) as Record<string, { id: string } | undefined>;
  // The tab's `content`: filling before, hugging after. A growth left behind would freeze the tab at its minimum (#1758).
  const inner = (m: Node, grow: number, sizing: string, align: string): boolean => id !== 'tab-item'
    || (childNamed(m, 'content').layoutGrow === grow && childNamed(m, 'content').counterAxisSizingMode === sizing && m.primaryAxisAlignItems === align);
  const heightVar = new Map(membersOf(w.set()).map((m) => [String(m.name), bv(m).height?.id]));
  ok(membersOf(w.set()).length === 30 && membersOf(w.set()).every((m) => !!bv(m).height && !bv(m).minHeight && m[mode] === 'FIXED' && inner(m, 1, 'FIXED', 'MIN')),
    `bound minimum/${id} premise: all 30 members of the file bind a fixed height and no minimum${id === 'tab-item' ? ', and their content fills it' : ''}`);
  // A designer's own label on a placed instance: the value the update must keep.
  const key = Object.keys(w.set().componentPropertyDefinitions as Record<string, unknown>).find((k) => k.split('#')[0] === 'label')!;
  const comps = w.api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as unknown as { name: string; createInstance: () => Node }[];
  const inst = comps.find((c) => c.name === String(membersOf(w.set())[0].name))!.createInstance();
  (inst.setProperties as (p: Record<string, string>) => void)({ [key]: 'Typed by hand' });
  const before = identityOf(w.set());
  const { pre, res } = await confirm(w, [{ def: id, plans: next }]);
  const c = pre.sets[0].counts;
  ok(!pre.sets[0].blockers.length && c.update === 30 && c.add === 0 && c.drop === 0 && pre.sets[0].replacements.length === 0,
    `bound minimum/${id} dry run: 30 members to update, nothing added, dropped or replaced (${JSON.stringify(c)})`);
  const after = identityOf(w.set());
  const moved = [...before.members].flatMap(([name, b]) => [
    ...(after.members.get(name)?.key === b.key && after.members.get(name)?.id === b.id ? [] : [name]),
    ...[...b.kids].filter(([path, kid]) => after.members.get(name)?.kids.get(path) !== kid).map(([path]) => `${name}/${path}`)]);
  ok(applyVerdict(res).ok && after.set.join() === before.set.join() && moved.length === 0,
    `bound minimum/${id} in place: the set, every member and every child keeps its key and id (${applyVerdict(res).headline}; ${moved.length} moved)`);
  const wrong = membersOf(w.set()).filter((m) => bv(m).height || !bv(m).minHeight || bv(m).minHeight!.id !== heightVar.get(String(m.name)) || m[mode] !== 'AUTO' || !inner(m, 0, 'AUTO', 'CENTER')).map((m) => String(m.name));
  ok(wrong.length === 0, `bound minimum/${id} written: every member hugs above a minimum bound to the variable its height held, and binds no height${id === 'tab-item' ? ', and its content hugs, centered' : ''} (${wrong.length} off: ${wrong.slice(0, 2).join('; ')})`);
  const label = (inst.componentProperties as Record<string, { value: unknown }>)[key]?.value;
  ok(label === 'Typed by hand', `bound minimum/${id} override kept: the placed instance keeps the label typed on it (${String(label)})`);
  const post = (await previewUpdate(w.host, [{ def: id, plans: next }])).sets[0];
  ok(post.counts.current === 30, `bound minimum/${id} settled: the next dry run reads every member current (${JSON.stringify(post.counts)})`);

  // A HAND EDIT, on the root of one member and on the box inside another: both keep their red fill, and the other 28 update.
  const RED = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 1, g: 0, b: 0 } }];
  const wh = await world(id, old);
  const part = id === 'tab-item' ? 'content' : 'indicator';
  const [first, second] = membersOf(wh.set());
  const edited: [Node, Node, string][] = [[first, first, '.'], [second, childNamed(second, part), part]];
  for (const [, n] of edited) n.fills = JSON.parse(JSON.stringify(RED));
  const was = identityOf(wh.set());
  const { res: resh } = await confirm(wh, [{ def: id, plans: next }]);
  const oh = resh.outcomes[0];
  const now = identityOf(wh.set());
  ok(edited.every(([m, n, path]) => JSON.stringify(n.fills) === JSON.stringify(RED) && oh.kept.some((k) => k.member === m.name && k.path === path)) && oh.kept.length === 2 && !oh.skipped.length
    && JSON.stringify([...now.members].map(([k, v]) => [k, v.key, v.id, [...v.kids]])) === JSON.stringify([...was.members].map(([k, v]) => [k, v.key, v.id, [...v.kids]]))
    && membersOf(wh.set()).filter((m) => m !== first && m !== second).every((m) => !!bv(m).minHeight && !bv(m).height && inner(m, 0, 'AUTO', 'CENTER')),
    `bound minimum/${id} hand edits kept: a fill set by hand on a root and on the ${part} stays and is reported, every id stays, and the other 28 members update (${JSON.stringify(oh.kept)}; ${oh.skipped.length} skipped)`);

  // UPDATE FILE OFFERS IT (#1758): a file whose record holds the set as it was drawn before reads it due, whether or not the
  // engine's version moved between. A live check read "not checked" instead, from a build older than the one that wrote the
  // file's record (#4154 moved the record). MUTATION: `dueOf` reading a moved def or a moved print as current.
  const def = componentDefs.find((d) => d.id === id)!;
  const oldDef = JSON.parse(JSON.stringify(def)) as { anatomy: { root: string; parts: Record<string, Record<string, unknown>> } };
  const rootPart = oldDef.anatomy.parts[oldDef.anatomy.root];
  rootPart.height = rootPart.minHeight;
  delete rootPart.minHeight;
  const reads = ['same', '0.0.0-before'].map((engine) => dueOf({ [id]: entryFor(oldDef as unknown as typeof def, old, EXECUTOR_REVISION, engine === 'same' ? ENGINE_VERSION : engine) }, [id], () => entryFor(def), () => printOf(next))[id] as { state: string; reason?: string });
  ok(reads.map((r) => `${r.state} ${r.reason}`).join() === 'due definition,due engine', `bound minimum/${id} offered: Update file lists the set as due, under the same engine and a later one (${JSON.stringify(reads.map((r) => [r.state, r.reason]))})`);

  // THE LIVE RULE (the shim's `growRefusesHug`): an axis a layer grows along refuses to hug. The tab's `content` grew down the
  // tab, so its hug holds only if the executor clears that growth BEFORE it writes the sizing modes; the other order left
  // `content` FIXED at its old height in 30 of 30 members, and the tab couldn't grow (measured live, 2026-12-22, revision 94).
  // MUTATION: the `layoutGrow = 0` before the two modes taken out of `write-components.ts` → `live rule/tab-item`.
  const wl = await world(id, old);
  const live = (await confirm(wl, [{ def: id, plans: next }])).res;
  const stuck = membersOf(wl.set()).filter((m) => m[mode] !== 'AUTO' || (id === 'tab-item' && childNamed(m, 'content').counterAxisSizingMode !== 'AUTO')).length;
  const again = (await previewUpdate(wl.host, [{ def: id, plans: next }])).sets[0].counts.current;
  ok(stuck === 0 && live.outcomes[0].content.length === 0 && applyVerdict(live).ok && again === 30,
    `live rule/${id}: every member hugs, nothing left over (${stuck} stuck, ${live.outcomes[0].content.length} left over, then ${again} current)`);

  // THE REPAIR: a tab revision 94 left stuck has today's def on record, so only revision 95's reach entry offers it again.
  // MUTATION: `"95": []` in `executor-reach.json`.
  const stale = dueOf({ [id]: entryFor(def, next, 94) }, [id], () => entryFor(def), () => printOf(next))[id] as { state: string; reason?: string };
  const want = id === 'tab-item' ? 'due executor' : 'current';
  ok([stale.state, stale.reason].filter(Boolean).join(' ') === want, `live rule/${id} repair: a set already updated under revision 94 reads ${want} (${JSON.stringify(stale)})`);
}

// THE SAME FAULT ACROSS THE WIDTH (#1758). Before #4507, Checkbox.Row's and Radio.Row's `content` and `textStack` grew across
// the row; both hug now. A row updated by an executor before revision 95 keeps the two FIXED under today's def on record,
// so revision 95's reach names both rows. THE FILE is today's plans with the two boxes' growth put back.
section('live rule — a checkbox row and a radio row whose boxes filled the row come out hugging (#1758)');
for (const id of ['checkbox-row', 'radio-row'] as const) {
  const next = plansOf(id);
  const old = next.map((p) => {
    const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
    q.root.primaryAxisSizingMode = 'FIXED';
    const content = planChild(q.root, 'content');
    Object.assign(content, { layoutGrow: 1, primaryAxisSizingMode: 'FIXED' });
    Object.assign(planChild(content, 'textStack'), { layoutGrow: 1, counterAxisSizingMode: 'FIXED' });
    return q;
  });
  const boxes = (m: Node) => { const c = childNamed(m, 'content'); const t = childNamed(c, 'textStack'); return [[c.layoutGrow, c.primaryAxisSizingMode], [t.layoutGrow, t.counterAxisSizingMode]]; };
  const w = await world(id, old);
  ok(membersOf(w.set()).length > 0 && membersOf(w.set()).every((m) => boxes(m).join() === '1,FIXED,1,FIXED'),
    `live rule/${id} premise: every member's content and textStack fill the row`);
  const { res } = await confirm(w, [{ def: id, plans: next }]);
  const stuck = membersOf(w.set()).filter((m) => boxes(m).join() !== '0,AUTO,0,AUTO').length;
  const again = (await previewUpdate(w.host, [{ def: id, plans: next }])).sets[0].counts.current;
  ok(stuck === 0 && res.outcomes[0].content.length === 0 && applyVerdict(res).ok && again === membersOf(w.set()).length,
    `live rule/${id}: every member hugs, nothing left over (${stuck} stuck, ${res.outcomes[0].content.length} left over, then ${again} current)`);

  // MUTATION: the row's name taken out of `"95"` in `executor-reach.json`.
  const def = componentDefs.find((d) => d.id === id)!;
  const stale = dueOf({ [id]: entryFor(def, next, 94) }, [id], () => entryFor(def), () => printOf(next))[id] as { state: string; reason?: string };
  ok(`${stale.state} ${stale.reason}` === 'due executor', `live rule/${id} repair: a set already updated under revision 94 reads due executor (${JSON.stringify(stale)})`);
}

void STYLE_FONT; void BASELINE_KEY;
console.log(`\n${failed ? `❌ ${failed} FAILED` : '✓ all passed'} — ${executed} assertions executed`);
if (failed) process.exit(1);
