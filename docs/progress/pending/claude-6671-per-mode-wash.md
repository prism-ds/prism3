## (2026-12-27) — Each mode chooses its own strength for see-through hover and pressed colors (#6671)

**What changed.** `settleSolidTint` picks the tinted wash's opacity step for each mode from that mode's own colors. It used to
pick one step that passed in every mode (#1614). Owner decision B on #6671, which also answers #4020.

**Dark's gray guard is gone.** #5792 made dark's gray button lighter, and `grayGuard` kept judging dark's wash on the old gray so
that light's wash would not move with it. Light no longer reads dark, so dark is judged on the gray it ships.

**What moved.** Of the example brands only prism3 sets `solid-tint`, and there only the gray tint moved: 50/60 to 30/40 in light
modes and 40/50 in dark ones. Light's 50 had been dark's need, not its own. No component draws that tint (neutral controls take
the plain wash, #5483). Light's two steps are an owner question on the PR.

**For whoever re-verifies.** The `#1646 no visual change` arm held the shared step as frozen numbers. It is now the `#6671` table,
typed per brand and mode. The tree carries a mode's own description where its step differs from light's, so `out/` gains those lines.

**With #6264, which landed first.** Its hold on a high contrast hover label stays, and is now kept per mode. The reason it was
written, that a stronger wash would reach light and dark, is gone. Whether the label may move, and high contrast's wash with it,
is still the owner's question on #6264.
