## (2026-12-31) — Switch row's right-to-left note says what draws it (#6825)

**What changed.** The code-only note on right-to-left no longer ends "a Figma projection would need it stated, and
nothing does". It says the set's own members are drawn left to right and that a brand listing `switch-row` gets
`rtl/switch-row`.

**Why / what a diff cannot show.** The note is part of the member plan, so this moves `planStamp`: every brand's Switch
row reads as due once, with no field difference. That is accepted because nothing has shipped, and is why this is its own
PR. The entry stays `unsupported`, as the other listed components' entries do: it is about the set's own members.
