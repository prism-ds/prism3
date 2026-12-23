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
- **In doubt it is kept.** So is a variant with no as-built record, one an unfinished build was part-way through, and one with
  a description or documentation link of its own. An edit made after the check is kept even with Overwrite, since nobody was
  shown it: each one is read again before the set's first write, and again after Figma lists its instances.
- **It goes left of everything on the page.** A set grows right and down, and usage panels and specs sit below and beside it.
- **`test-update-apply.ts`'s Nav item `state` arm** changed what its variants read after they were recorded, so they read as
  edited. It records them again now, as a host with that field would have.
- **Edits the as-built record doesn't hold are read on their own** (`attachedTo`): links, underlines, annotations, export
  settings, layout guides, dev status, masks, rotation, blend mode, dashes, locks, corner smoothing, pinned modes, motion,
  color styles, truncation, bold or italic over a text style, and prototype links on inner layers. The build leaves none of
  them on any layer, on a component in a set or one with none, such as Spinner's. An underline is the exception: Figma reads a text style's own underline off every layer that uses it,
  as Link's variants do, so it counts only where it differs from the style's.
- **Accept left no mark before #5862**, so an edit accepted earlier reads as built. Where only `size` differs, the merging
  variant is compared with the one it merges into (`unlikeTwin`): the plans paint and layer every size alike, so a color, an
  effect, a text or a layer only one has is a person's. Link's current-page variants do look different, so an accepted edit
  there can still go, and the guide says so.
- **How a stopped update left a variant isn't trusted** (`memberLeftAt`): it can already hold the edit, so the record is used.
- **Overwrite takes only the edits its check listed.** The check keeps how an edited variant looked (`face`). Changed between
  the check and the click, the update is refused as out of date. Changed once the run began, it is kept.
  How it looked leaves out its measures and most of a nested instance, since an earlier set in the same run redraws those. So
  under Overwrite, a resize made once the run began isn't told apart.
- **Links Prism3 added after the record are no edit** (#5984). A merging variant has no plan of its own any more, so its links
  are read off the plan of the one it merges into.
- **What still isn't seen** when it's the only change: a new name, a layer moved, text typed inside a
  nested component, the opacity of a color bound to a variable, stroke cap or join, stacking order, ruler guides, scroll
  direction, or letter case. The guide says so.
- **A record can hold the edit as built.** One taken by Accept as baseline or Adopt has it already, and one from before links
  were recorded can't show a link (`cantTell`, shared with the turned-off sizes). Such a variant is kept, so an unedited one
  on an old record can be kept too.
