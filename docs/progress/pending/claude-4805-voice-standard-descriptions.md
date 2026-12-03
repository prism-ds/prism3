## (2026-12-03) — Voice standard: no jargon in descriptions either, not only labels (#618)

The owner decided on 2026-12-02 that the no-jargon rule covers descriptions too, not only labels (#618), and
that the voice standard changes in its own PR before the #4805 copy pass lands. The standard's §4 still allowed
"precise terms in descriptions", and its §3 used the neutral-chroma lever line as a good example, which the copy
pass rewrites as jargon.

### The change

- **Reasoning first.** `docs/29-tone-of-voice.md` §6 was an open question that leaned toward "labels plain,
  descriptions precise". It is now `Decided (2026-12-02, #618)`, with the reasons: the description is read
  mid-task like the label, teaching vocabulary is the usage-guidance channel's job, and precise means the
  mechanism and the number, not the engine's word for them. §4's jargon row, the §3.1 and §3.3 examples and
  open question 3 follow. `docs/42-current-decisions.md` gains the index row.
- **The standard follows.** `docs/voice-standard.md` §4's jargon row covers labels and descriptions, with a
  paragraph on what is on screen; §3's two neutral examples now use the copy pass's approved P4 and P5 lines.
- **What the decision covers, stated in both docs.** Every line on screen in the Studio and the plugin. A
  lever's ⓘ line is `tip ?? description` (#4193), so a `description` with no `tip` is on screen and plain too.
  A `description` behind a `tip` reaches only agents and developers (the lever manifest, the MCP tool schema)
  and keeps the precise term.
- **No gate change.** `lint-voice.ts` never encoded the old allowance: its jargon rule (`maintainer-jargon`)
  applies only to decisions-log notes, and it has no label/description distinction to align. Doc 26's rule
  already said "no internal jargon in the UI", so it stands as written.

### Left for the owner

The new wording is the owner's to approve; the PR body lists every changed sentence. Figma variable
descriptions (emitted role `$description`) are read by designers in Figma's own UI; whether this decision
reaches them is not settled here.
