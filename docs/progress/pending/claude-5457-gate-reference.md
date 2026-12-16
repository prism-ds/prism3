## (2026-12-16) — The gate reference stops contradicting seven gates, and the freshness battery stops calling its own wiring pending (#5457)

**What changed.** L9 (#5458) found seven `docs/gates-reference.md` entries that said something their gate's header no
longer says: overlays unverified (ratio-truth), no line-height variable (lineheight-bake), a FONT_STYLE-scoped cut
(cut-binding), sliders not swept (lever-sweep), four facade entries (engine-facade), an old date census
(advisory-expiry), and advisory-expiry's LIMIT sentence pasted onto component-docs. Each header was current and fuller,
so each entry is now the one-line pointer L9 used. `tools/claude-md-freshness/mutations.sh`'s header said "Wiring it
is #1123" as if to do; it now says the battery is wired.

**The arm.** `#5457 the gate reference and the freshness battery make no claim the code contradicts` in `test.ts`
holds each of the eight claims against the code fact that makes it false (the `ink-on-composite` recompute, the
emitted line-height variables, the `[]` scope literal, `SWEPT_CONTROLS`, `ENTRIES`, the census in the gate's floor
comment, the gate's own marker, the `ci.yml` step), never against the header's prose. Restoring main's text fails it
naming all eight.

**#5459 needed no new gate.** Its premise was that a pointer at a missing file passes every gate. Measured: pointing
the emit-dtcg pointer at `emit-dtcgX.ts` fails `lint-layout-claims.ts` arm A by file and line, since every pointer is
an explicitly relative `../` reference and the file is in arm A's scope.
