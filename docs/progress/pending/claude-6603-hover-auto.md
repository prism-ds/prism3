## (2026-12-30) — A changed Solid hover fill row says what Automatic is (#6603)

`rowOf` left `autoName` empty while a set's pick held the row, so the open picker said nothing about Automatic, unlike
every other changed row. It now resolves the theme with that one pick cleared (`unpickedHover`), the same thing Automatic
does: a mode-wide pick stays.
