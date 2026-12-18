## (2026-12-16) — Slider: one Header property, no empty band above the track, the value kept at the end (#5441)

**What changed.** The owner's decision on #5441 (2026-12-16) for Slider's header, its two defects fixed together. With the label and the value both off, the empty header kept a band above the track, because on the host a frame whose children are all hidden keeps its size (#5424). With the label off, the value moved to the start edge. In Figma, one `header` variant property (`both | label | value | none`) now replaces the `label` and `value` switches, as Textarea's `footer` did (#5445). `none` builds no header row, and each other value builds only what it shows. The row justifies to the end, so the value stays at the end edge with or without the label. Slider builds 120 members, and `header` is the axis vocabulary's 35th name. Code is unchanged: `hideLabel` and `showValue` stay the API. Component contract 5.3.0. Toast, popover, menu-item and banner are recorded as fine on the issue; Dialog moves to #5475.

**Decisions inside the lane.**
- The axis follows #5445's model rather than adding a box switch (#4974's), because the owner asked for that model. The axis name `header` and its four value names are a DRAFT reading for the owner, on the PR.
- `both` leads: the code default, and where an update lands every member built before the axis.
- The plugin arms build the medium column through the real executor under `layoutModel`, and read the end edge and the band off the measured nodes.
