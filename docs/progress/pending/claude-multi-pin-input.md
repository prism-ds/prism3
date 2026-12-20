## (2026-12-19) — The brand input takes extra pins per palette (#5534)

**What changed.** Step 2 of the #5534 build plan: the input for the engine's pin list (step 1, #5539). `primaryPins`, `neutral.pins` and `brandColors[i].pins` are arrays of anchors (OKLCH or hex, up to three beside the base, owner decision 1). `brandTheme` passes each list to `generateRamp` with the palette's name, so a refusal reads `ramp: <palette>: …` with the engine's DRAFT message, unchanged. `hex-anchors.ts` converts hex pins like any anchor (no new note: the conversion note already names the pin's place). `theme-schema.json`, `levers.ts` and the regenerated `lever-manifest.json` carry the fields; the `neutral.anchor` and `brandColors` descriptions point at them; the `prism3-theme` skill's step 1 and 2 say when to use them.

**design.md needs no format change.** The parser and `toDesignMd` already carry any top-level key and nested flow lists, so a pin list round-trips as it is; a test holds that.

**Held for the owner.** The two new levers' label (`Add a color`, the decided Studio label), tips, descriptions and the skill wording are DRAFT until seen on screen. Studio's "+" (step 3) and classify-colors (opt-in, later) are not touched.

**Tests (`packages/engine/test.ts`, `#5534 input`, `#5534 design.md`).** Pins land exact at their steps in all three places; hex and OKLCH agree; an empty list builds the same theme as none; the cap, the hue limit and the black-end refusal reach the user with the engine's messages; the schema accepts the fields; design.md round-trips. Mutations, each run: ignoring `brandColors` pins fails `#5534 input: a accent pin lands exact at step 100` (and the refusal arm); letting a fourth pin through (`PIN_CAP` 4) fails `#5534 input: a fourth primary pin is refused with the cap message`; dropping the pin keys from `toDesignMd` fails `#5534 design.md: an input with pins round-trips through toDesignMd` and `lint-design-md-round-trip` (`LOST: neutral.pins`).

**Added-brand layer (`brand-mode.ts`).** A second brand's pins go with its color into its own palette (`primaryPins` is a `mode` field), so they are not dropped silently; the #4472 probe now carries a pin list.
