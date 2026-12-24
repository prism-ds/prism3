## (2026-12-24) — Remap matches each value to a role, and previews what will change (#5563)

**What changed.** After a scan, Remap lists every value that isn't from the brand and what the brand has for it. Auto match fills in the ones a single role has, suggests a close one, which waits for Use, and asks where several share the value. A preview says what will look different, what won't, and what is left. From 960px wide the three sit side by side; under that they are steps. Nothing is written: Apply is the next part. Development builds only, as before.

**One row is one value, in one group, with one answer, and everything counts rows.** The drawing's Found, Match and Preview add up to the same totals, which needs one unit. Found used to count a color once whether it was text, a fill or both. It is two rows now, because a text's roles are not a fill's. A value whose layers need different roles, on a light and a dark screen or on frames and buttons, splits too, and each row says which layers it means.

**The matcher runs in the panel.** Ticking "Include hidden layers" changes which layers a row holds, so the answers change with the page. The scan's result carries the brand's roles (about 250 KB for an example brand), and 600 different colors over 20,000 layers take under a second to match. The alternative, matching on the main thread, would have cost a round trip for each tick.

**Only the brand's own styles are offered.** A file being remapped holds the designer's old text styles too, local ones like the brand's, and the matcher takes any it is given. Without the filter an old heading matched itself.

**The panel's font gained one character.** Its embedded Inter had no Δ, which the owner's "ΔE 2.4" needs. The recipe in `tokens.mjs` reproduced the old file byte for byte first, then added the one code point; 2,169 outlines compared equal at nine weights.

**A menu in a list that scrolls** is placed on the window, or the list would cut it off. It follows its field while the list scrolls, and closes once the field is out of sight. The first version closed on any scroll, and a click that scrolled its row into view then closed the menu it had just opened.
