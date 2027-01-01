## (2027-01-01) — Keep mine leaves a layer linked to somebody's own property alone (#7171, #7158)

**What changed.** When an update puts back a property of Prism3's that somebody deleted, it links the set's layers to it again. It no longer does so on an edited layer where that would take something of theirs: a link to their own property, words they typed, a layer they showed or hid, or an icon they swapped. Layers nobody changed since are linked again as before. And **Use Prism3's** now takes their link off a text Prism3 links to nothing, and puts its words back.

**The cause (#7171).** The executor already left the links of a kept layer alone, except for a property the same run had added, "since no designer could have unlinked that one". A property somebody deleted is added by the run too. The edit was listed, the choice was kept, and the last step wrote over it.

**Found beside it.** The issue names a text. An icon or a switch lost its link the same way, and so did a text with words typed on it and no link at all.

**What a link may take.** On a kept layer with no link, the new one is made only where the layer already shows what the property will show. So a layer edited in another way, such as a color, still gets a property Prism3 adds later. A link that is there is left unless the set's record says Prism3 made the property it names.

**#7158 asks the same record.** With none, nothing says whether a link is somebody's or an earlier Prism3's, so it stays, as before.
