## (2026-12-18) — Switch thumb gap: inset 2 on the 16 and 24px tracks (#5471)

**What changed.** The owner chose option B on #5471: `SWITCH_INSET_RUNGS` goes from `[1, 1, 2, 2, 3]` to `[2, 2, 2, 2, 3]` in `scale.ts`. With the 1px Off stroke (#5472) the gap between thumb and stroke is the inset less 1, so the 16 and 24px tracks touched. Their thumbs are now 12 and 20px with a 1px gap. The 32, 40 and 48px tracks keep their inset and thumb.

**No guaranteed name moves.** The thumb sizes 14 and 22 left every token, and `core.dimension.22` is guaranteed (17.1.0). The dimension grid is value-keyed, so unfed it would drop out. `formerSwitchThumbs` in `scale.ts` feeds the pre-change thumbs to the grid in `theme-dims.ts`, as the pre-#5185 pair already is. `token-contract --check` reports unchanged: 709 guaranteed, 0 added, 0 removed, 0 retyped; `CONTRACT_VERSION` stays 18.0.0.

**The Slider disc moves too.** It reads `control.size.*.thumb`. At the default density the small disc is 20px (was 22) and the medium disc 28px; at compact the small disc is 12px (was 14) and the medium 20px (was 22). Large is unchanged. The disc's 44px hit area is unchanged. The slider's descriptions and comments are updated to the new figures. See #5196.

**Trap for the next lane.** The emitted description of the thumb token still says "0.75 × the track", which stopped being true at #5185. This PR does not touch it.
