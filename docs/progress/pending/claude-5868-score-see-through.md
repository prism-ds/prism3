## (2026-12-24) — score_consumption measures hover, pressed and selected fills as they show (#5868)

**What changed.** `shownColors` (`modes.ts`) blends a hover, pressed or selected wash over each surface it sits on, as it already did for the quiet status backgrounds. `scoreContractCompliance` (`eval.ts`) also blends a see-through color used as the text.

**The surfaces.** On the page: the page, its second tier, a card and the raised panel, the four #5792 settled. On the inverse band: its page, second tier and card, since the band has no raised panel. The third tiers are left out, because no ink but main text is promised there. Main text on every wash was measured on them by hand, and its lowest is 5.2:1.

**Scrims, veils and glass have no surface.** They sit over a picture the tool can't see. Any picture blends to something between the blend with black and the blend with white, so those two ends bound the ratio. The pair passes when both ends pass and fails when both fall short. Otherwise it goes under `unresolved` with the reason, and lowers `coverage`: "fails" would tell an agent to change a screen that may be right. Main text on glass passes at both ends in every example brand.

**Trap.** The engine's own contract on a wash is still measured on the page alone, and this tool measures four surfaces, so the tool can report a shortfall the CLI doesn't. None of the four example brands checked has one today (aurora, harbor, prism3 and the reference redesign).
