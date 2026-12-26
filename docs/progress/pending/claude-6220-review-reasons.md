## (2026-12-24) — A draft Start refuses for contrast always says which pair fell short (#6220)

**What changed.** Start's file review could refuse a draft for contrast and list no reason, when the draft was short only on a role's second pair. `checkDraft` now builds its list from `contrastChecks`, the list its count already used.

**What a diff cannot show.** The two could disagree because each walked the roles by itself. #6100 was the same gap in the MCP, and #6057 in Studio's count. No committed artifact changes.
