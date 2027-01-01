## (2027-01-01) — Keep mine leaves a layer linked to somebody's own property alone (#7171, #7158)

**What changed.** When an update puts back a property of Prism3's that somebody deleted, it links the set's layers to it again. It no longer does so on an edited layer where that would take something of theirs: a link to their own property, words they typed, a layer they showed or hid, or an icon they swapped. Layers nobody changed since are linked again as before. And **Use Prism3's** now takes their link off a text Prism3 links to nothing, and puts its words back.

**The cause (#7171).** The executor already left the links of a kept layer alone, except for a property the same run had added, "since no designer could have unlinked that one". A property somebody deleted is added by the run too. The edit was listed, the choice was kept, and the last step wrote over it.

**Found beside it.** The issue names a text. An icon or a switch lost its link the same way, and so did a text with words typed on it and no link at all.

**What a link may take.** On a kept layer with no link, the new one is made only where the layer already shows what the property will show. So a layer edited in another way, such as a color, still gets a property Prism3 adds later. A link that is there is left unless the set's record says Prism3 made the property it names.

**From the review.** Two more ways to the same loss. A property of Prism3's that somebody renamed keeps its id, so its links read as Prism3's, and the update moved every one to the property it added again. The recorded key holds the name too, so that is what is asked now. And the wiring loop repairs links on variants the update didn't write, which took a link somebody had made and stopped listing. Where every layer stays on a renamed property, Prism3's own is left unused, and the run no longer reports that as a fault.

**#7158 asks the same record.** With none, nothing says whether a link is somebody's or an earlier Prism3's, so it stays, as before.
