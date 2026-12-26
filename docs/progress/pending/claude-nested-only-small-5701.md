## (2026-12-24) — Button's small size, kept only for what nests it, is 24 variants instead of 96 (#5701)

**What changed.** With Button small off (`componentSizes`, #5556), the set keeps only the small variants Banner, Toast and Password field nest: text, no icon on either side, both surfaces, both insets, six states. The icon arrangements the hosts ask for are read from their own nests, as the other axes already were.

**How.** `excludeCoordinates` refused an icon axis, so the size plan had nothing to say it with. It now takes one, by its code name. The projector's filter, the count by arithmetic and the check on member names each learned it separately, so they still disagree if one is wrong. No definition uses it, only a brand's narrowed Button.

**What a diff cannot show.** No committed output moves, because no example brand sets `componentSizes`. No executor change either: the plans are fewer, and each is what it was. A file that already turned small off is offered the other 72 variants by the same ticked removal, which keeps any in use.
