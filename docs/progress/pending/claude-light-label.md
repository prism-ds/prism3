## (2026-12-24) — A light button's label is white where one shade darker fits it, and never fades (#5976)

**What changed.** In standard light, `whiteLabelStep` moves an unpinned colored button one ramp step darker where that gives white its 4.5:1. Under a dark label that stays, and would fade, `lightFillStates` picks the next two visible lighter steps for hover and pressed. A pastel the brand pins keeps its darker states (#331, #1281). Owner decisions Q-R10.9 B, Q5792.13 A and Q-BL2.7 A; the third of four fixes from the brand stress test.

**Why / what a diff cannot show.** The last page exemption from the label's minimum (#1456, #1626, narrowed by #5792) is gone; only the inverse band and a state color the brand sets keep one. The cost is the edge: a lifted pressed fill holds 2:1 on the page, dark's number. The lowest measured over 1,514 dark-labeled light buttons whose rest clears 3:1 was 2.4:1.

**For whoever re-verifies.** One step is the rule, so a few vivid heroes keep a dark label because white still misses there; they get the lighter states. The rest step that `apartFrom` will measure Save from (fix 1) has to be the one after this move.
