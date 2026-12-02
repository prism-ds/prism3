## (2026-12-02) — Stroke in layout (#4599): the executor and the shim held to the Mac check's own numbers

#4674 built the border in layout, and `test:roundtrip` gates it over every shipped def, but member against member, with one anchor (the medium filled button's first child at padding + 1). Nothing held the shim, which every plugin geometry gate reads, or the executor to the numbers the owner measured on the real host on 2026-11-26. A shim that laid every member's stroke out wrong the same way would pass. This entry adds the missing oracle. It is test-only: the executor does not change, so `EXECUTOR_REVISION` does not move and there is no `executor-reach.json` entry or engine change note.

### What it adds

`apps/plugin/test-stroke-in-layout.ts`, a suite in the plugin chain (floor 17), with the Mac check's measurements typed by hand (docs/34: the oracle is the host's measurement, never the shim or the projector):

- **The shim against the table, every row:** INSIDE with the flag off and on, CENTER and OUTSIDE with it on (both ignored in silence, as on the host), HUG and FIXED, a 2px weight (18, 76x56) and a 2px top weight alone (child y 18, height 55). Built with the shim's node API, no executor.
- **The executor on hand-typed plans:** a 16px-padded part around a 40x20 child, built by the real `applyComponentPlan`. Bordered: the child at 17,17, a HUG frame of 74x54, FIXED staying 120x60, the flag on and INSIDE. Unbordered: the child at 16,16, 72x52, the flag off, no stroke paint.
- **Two in-suite mutations, each failing by name:** the bordered plan without `strokeInLayout` fails all four bordered checks, and the unbordered plan with it fails the unbordered check.

### The trap

Setting the flag on a part with no stroke moves nothing, on the host or in the shim, because a frame with no stroke paint takes no layout space (the Mac check of 2026-11-28). So that mutation cannot be caught by geometry. The unbordered check reads the flag itself.
