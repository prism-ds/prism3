## (2026-12-24) — Both executors draw a right-to-left set (#5510 PR 6)

**What changed.** The plugin and the paste scripts draw all twelve sets a brand can list (269 variants), and the read-back
checks each member against its plan. Nothing offers them yet: that is PR 7.

**The mode goes on the measured box, not on the member.** Textarea's reserved lines and the message icon's offset read a
text's line height once and freeze it, so they have to be read in Arabic. The brief said to set each member to the script
while that happens. A member's tree is built detached, from the inside: a row is measured before it has a member above it,
so a mode on the member never reaches it. Each box takes the mode for the read and then gets back what it had, a mode
somebody set by hand included. Nothing is awaited in between, so #5890's watch for a person's edits can't see it.

**The set takes the mode before the grid is measured.** Set afterwards, the columns and the footprint check are Latin's, and
Textarea reports 27 false footprint misses.

**How "no left-to-right set changes" is held.** The revision's reach entry is empty, so `lint-executor-reach` draws every
left-to-right set with the old and the new executor and fails on any difference. For the paste, the 699 payloads of the whole
catalog were hashed on `main` and on this branch and are the same bytes; `test-rtl-sets.ts` E keeps the new code out of them.

**The stand-in** learned variable modes that move the type (`scriptModes`), an instance's bound size, and
`getMainComponentAsync`. It draws no text, and it assumes that a line height read straight after a mode is set is already the
new one. Only Figma can confirm that; it's the first live step in the PR.
