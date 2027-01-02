## (2027-01-02) — What somebody changed on a turned-off size stays, and keeps the size (#7225)

**What changed.** A size the brand turned off is kept while somebody's edit is on it. The update said so, and linked the edited text to Prism3's property again in the same run. The next check found no edit, and the next update removed the size. Now the update leaves such a layer as it is, so the size stays on every later run.

**The cause.** An update doesn't write a turned-off size, but its last step links the layers of every variant in the set. It knew which layers to leave only on the variants it had written (#2956, #7171). It is now told, before its first write, which layers hold an edit on the others.

**The same road on other variants.** The step relinked a cut link on a variant that was up to date with the edit accepted, and on a variant somebody made themselves. Both stay now.

**Found beside it.** When an update moved the icon a set starts with, Figma switched it on every variant, and the check lists no edit on a turned-off size. So an icon somebody swapped there was lost. It now holds the set's default, as one on any other variant does (#6953). It doesn't where the variant shows the set's own icon, which Prism3 switched in itself, nor under **Use Prism3's** (found in review: the record of a size that is never written goes stale, so a faded layer there could hold an old icon for good).

**What it follows.** The rule is #7171's: a link stays as somebody left it, and a property Prism3 puts back is linked only where that takes nothing of theirs.
