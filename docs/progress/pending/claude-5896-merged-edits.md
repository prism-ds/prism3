## (2026-12-23) — A variant edited by hand is kept when an update merges it into another (#5896)

**What changed.** When Prism3 retires an option (Dialog's sizes, Link's `selection`, Nav item's and Page nav's `size`), an
update merges those variants into the ones that stay and removes them. The hand-edit check only read variants the plan still
has, so an edited one was removed and nothing said so. The check now reads merging variants too, counts them and names them.
With Keep or Accept, an edited one moves out of the set and stays as its own component, with its instances. With Overwrite
it merges, as before.

**What a diff can't show.**

- **Why it moves out, and doesn't hold the set back.** It can't stay in the set: its axis is gone, and Figma can't read a set
  whose variants disagree on their axes (#1780). Refusing the set until someone overwrites would lose nothing either, but then
  one recolored variant stops every later update of that set.
- **It is moved, not copied.** A copy has a new id and key, so every placed instance, here and in other files, would still
  lose the edit. The node's own id and key are what they point at.
- **An instance inside a component Prism3 built follows the merge.** Left on the moved variant, nothing would put it right:
  the check for a nested instance on the wrong variant (`nestedMemberFaults`) reads only a main inside a set.
- **What can't be checked holds the set, and moves nothing.** A variant with no as-built record, one whose record may hold an
  edit as built, or one an unfinished build was part-way through can't be shown to be untouched. The first build moved each one
  out, so a set could end up as dozens of loose components. Now the set is left as it is, the check names the variant, and
  Overwrite merges it. The owner has the choice on #5896.
- **An edit made after the check is kept even with Overwrite**, since nobody was
  shown it: each one is read again before the set's first write, and again after Figma lists its instances.
- **It goes left of everything on the page.** A set grows right and down, and usage panels and specs sit below and beside it.
- **`test-update-apply.ts`'s Nav item `state` arm** changed what its variants read after they were recorded, so they read as
  edited. It records them again now, as a host with that field would have.
- **Edits the as-built record doesn't hold are read on their own** (`setByHand`, #6451's reader for the two deletes, which
  replaced this PR's own): links, underlines, annotations, export
  settings, layout guides, dev status, masks, rotation, blend mode, dashes, locks, corner smoothing, pinned modes, motion,
  color styles, truncation, bold or italic over a text style, and prototype links on inner layers. The build leaves none of
  them on any layer, on a component in a set or one with none, such as Spinner's. An underline is the exception: Figma reads a text style's own underline off every layer that uses it,
  as Link's variants do, so it counts only where it differs from the style's.
- **Accept left no mark before #5862**, so an edit accepted earlier reads as built. Where only `size` differs, the merging
  variant is compared with the one it merges into (`unlikeTwin`): the plans paint and layer every size alike, so a color, an
  effect, a text or a layer only one has is a person's. Link's current-page variants do look different, so an accepted edit
  there can still go, and the guide says so.
- **The variant that stays can be edited at the same place as an accepted edit on the one that goes.** Its edit then looks like
  the whole reason the two differ, and the small one's red was merged away. So its record is asked whether it was built looking
  as the small one does now (`builtWith`): by the layer's whole hash, or by its field digest where another field was edited too.
  If neither shows it, the set waits, with the variant named.
- **A nested part edited on the variant that stays is passed over on the other one only while nobody touches it.** The run's own
  check says how it read (#5890's `changedSince`, which knows what the run renamed). With Overwrite, a value typed in a nested
  component once the run has begun is told apart the same way.
- **A variant that left the set is said whatever happens next.** A write Figma refused later in the same set used to end the run
  with no word of it.
- **How a stopped update left a variant isn't trusted** (`memberLeftAt`): it can already hold the edit, so the record is used.
- **Overwrite takes only the edits its check listed.** The check keeps how an edited variant looked (`face`). Changed between
  the check and the click, the update is refused as out of date. Changed once the run began, it is kept.
  How it looked leaves out its measures and most of a nested instance, since an earlier set in the same run redraws those. So
  under Overwrite, a resize made once the run began isn't told apart.
- **Links Prism3 added after the record are no edit** (#5984). A merging variant has no plan of its own any more, so its links
  are read off the plan of the one it merges into.
- **An update's own redraw of a nested set is no edit.** A first live check moved out all 64 of Link's merging variants, and Nav
  item's untouched one. The record holds a nested component by its name, and a run writes nested sets first: by the time Link
  was read again, the same run had renamed the icon in it, and Nav item nests Link. No test ran two sets. A nested component
  that reads the same in the variant it merges into is now no edit: merging loses nothing where the one that stays holds the
  same. `test-merged-edits` runs icon, focus ring, Link and nav item in one run, and in three. This isn't #6142's fault, which is
  where Figma puts a pinned layer.
- **An edit on the variant that stays is its own.** Comparing two variants shows that they differ, not which one was edited. The
  record of the one that stays says whether it was, so a red medium no longer moves the untouched small one out. A nested part
  that an earlier run redrew in both can't be told apart, so there the set is left as it is.
- **A color inside a nested component is a person's when it is no variable.** Prism3 always binds the ones it sets there. With
  two different variables, no one can say which variant was edited, and the set is left.
- **Edits inside a nested component are read** off the host's own list of overrides (`setInside`), type and look only, against the
  variant it merges into. An older nav item's label is its Link's, so a bold label was one of these.
- **A kept variant gets its properties back** (`keepProperties`). They belong to its set. An instance that stays on it is also out
  of the label carry, which reported it as having no label property.
- **What still isn't seen** when it's the only change: a new name, a layer moved, a spacing or a size changed inside a
  nested component, the opacity of a color bound to a variable, ruler guides, scroll
  direction, or letter case. The guide says so.
- **A record can hold the edit as built.** One taken by Accept as baseline or Adopt has it already, and one from before links
  were recorded can't show a link (`cantTell`, shared with the turned-off sizes). Such a variant holds its set, unless it looks
  unlike the one it merges into, which shows the edit.
- **With right-to-left sets and kept switches** (#6529, #4421, #5577). A merge reaches a component's right-to-left set now, so its
  edited variants leave that set too, under its own name. A set that throws after a variant left it answers with one outcome:
  what left, and which placed copies kept their switch. `test-merged-edits-rtl.ts` holds the three together, with every read
  after the move failed in turn.
- **With a text property removed in the same run** (#6660). Merges come before the property goes, so a variant that leaves takes its
  properties with it, and the words the others get back are no edit on either side of the move.
  `test-merged-edits-removed-text.ts` stops, closes or edits the file at every point the run waits.
