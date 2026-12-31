## (2026-12-30) — A link pick on an added brand writes that brand's palette (#6601)

`setLinkFamilyOverride` read `theme.linkPalette`, while the row and its picker read `inMode(theme.linkPalette, mode)`. So
the picker showed the added brand's ramp and the pick saved the main brand's. The write now reads the same swap. In the
file's own modes nothing changes. A pick already saved on the wrong palette stays as saved: the row says so, and Reset
puts the brand's own ramp back.
