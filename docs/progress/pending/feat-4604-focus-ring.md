## (2026-11-28) — The focus ring leaves a destructive-colored primary; neutral beside destructive (#4604 decision A)

Owner decision A (2026-11-26): when a brand's primary is too close to its destructive color, focus and the routine action must not look like destructive. A test on the reference brand found a red focus ring on the safe Cancel, right under a red Delete.

- **Engine.** `focusRingPalette` in `modes.ts` keeps the ring on the action palette unless `focusRingTooClose` says the action anchor reads as the destructive anchor. Then it moves to the info palette, or to neutral if info is also too close. Anchor and bar stay the same, so only the hue changes, and the ring still adapts to its ground (#1336).
  - In HC the ring was `actionRest`, the red itself. When the rule fires, HC takes the moved ring at HC's bar.
  - The decision is made per mode, from that mode's palettes, so a `modePalettes` swap is honored.
- **Threshold, recorded:** 30 degrees of OKLCH hue, with both colors at chroma 0.06 or more (`FOCUS_HUE_GAP`, `FOCUS_CHROMA_FLOOR`). The chroma floor keeps a near-neutral action out of it: the reference brand's master file, at chroma 0.003, is unaffected. Every committed brand is either under 1 degree or over 57, so the rule moves exactly two:
  - the reference brand, at 0 degrees;
  - the standard-dialect example, at 0.3 degrees.
- **Why info rather than neutral (owner question on the PR).** The decision allows either. `ai-metadata.ts` already promises "the ring has its own hue so focus reads apart from every resting border". A neutral ring would sit in the same family as `field.border.*`, so a focused field would look like a hovered one. Info is a status hue every brand carries, and a blue-family ring is the web's familiar one.
- **Reference brand.** Its hand-built ring was the red. Four new `NB_KNOWN_DIVERGENCES` rows record the move to `info` in each mode. Dark `border.danger` returns to red 450: #1782 decision 2 had pushed it to 400 only to stay off the red ring at 450. `nb-regression` compares ramps and is unaffected.
- **Skill rule:** `prism3-build-ui` Rules says the routine action beside a destructive one is `button-neutral`, in every brand, and that this wins over the `avoid_when` of `button` and `button-neutral`. It's held by `lint-skills` rule `#4604 neutral beside destructive (Rules)`. The defs' own `avoid_when` text is unchanged (owner question).
- **Tests.** `test.ts` arm `#4604 decision A` reads 52 rings over six brands plus a synthetic red primary. Its hue math runs on the emitted hexes and its threshold is typed as a literal. Mutating `focusRingPalette` to always return the action palette fails it by name.
