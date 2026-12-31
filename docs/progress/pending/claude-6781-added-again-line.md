## (2026-12-29) — Adding a brand again says which colors in the file it changed (#6781)

**What changed.** Owner decision Q-PG.3 A: when a brand added again gives a color already in the file another value, the
screen after the add names those colors on one line. Nothing is asked first; no color changed, no line.

**What a diff cannot show.** The engine already listed them (`recoloredPalettes`, #5976); only the MCP passed it on. The list
is by palette, so it covers a ramp whose pins or kind changed as well as its color, and it includes a color that changed
because the brand's own new version differs, not only one set by hand: the file keeps no record of who set a color. One
color has its own singular wording, which the decision's plural sample did not cover.
