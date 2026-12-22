## (2026-12-22) — Opening a file reports broken size and font links (#5713)

**What changed.** The read-back at open checked only the colors. It now also fails on a size or font variable whose
link is broken, in the same Read-back row and the same sentence: `FAILED: sizeAliasesResolve, fontAliasesResolve`. An
agent's `readback` names the rows, in `sizeDanglingAliases` and `fontDanglingAliases`. The two check names are DRAFT.

**Why / what a diff cannot show.** The read already fetched every size and font row and dropped them, so the two checks
make no host call: 34 for the two-brand example (1,410 variables) before and after. They take about 0.5 ms together,
against about 1.5 ms for the color check, so they share its turn. The large-file stand-in holds no variables, so its
read-back ended at once and measured nothing; its new arm applies a real theme first. Only the links count. The
size verdict's other checks ask for every collection today's engine writes, which would fail an intact older file.
"Size" is every axis the float check reads, line height included. Motion is left out: the reader has no motion axis and
no check for one, so it needs an engine change and a name of its own (#5736).
