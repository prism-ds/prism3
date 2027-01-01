---
engine: minor
---
Plugin: Update file no longer writes over a variant Prism3 built and has no record of (#7098). Its set waits, unticked and marked "Not checked", with the variants listed to show in Figma, until Overwrite or Accept as baseline is chosen for it; where several sets wait, one press chooses for all. Accept as baseline keeps such a variant as it is, in later updates too. For an agent, a confirm with no `noBaseline` choice now follows `handEdits`: `overwrite` writes those variants, `accept` keeps and records them, and `keep` leaves the set as it is. Before, they were always written unless `noBaseline` was `skip`.
