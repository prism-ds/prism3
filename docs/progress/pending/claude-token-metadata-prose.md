## (2026-12-22) — The token metadata says what each token is for (#4204, the `ai-metadata.ts` rows)

**What changed.** The rows of #4204 that `packages/engine/ai-metadata.ts` writes (A1 to A3, B5 to B7, D3 to D5) are built with the owner's 2026-12-22 wording. Six arms in `test.ts` and one inside the sidecar gate hold them.

**Where the built wording differs from the draft, and why.** Three drafted facts did not match the tokens. The draft gave `slow` to dialog entrances; `preset.surface`, which the dialog patterns run on, resolves to `moderate`, and the motion skill keeps `slow` and above for larger moments, so the dialog hint sits on `moderate`. The draft gave press to `fast`; `preset.press` runs on `instant`. And "raises the contrast floor" points the wrong way beside the same row's "sit below the contrast floor", so the note says "moves the contrast floor to include them".

**The floor note is measured, not typed.** `floorClause` splits the surfaces below the floor into those the ink clears today and those it misses, with the same `failing` read `when_to_use` uses, so one entry can no longer say both. The gate measures each half again from the committed tree.

**An example names a part that binds the role.** The first draft gave `icon.primary`, `icon.secondary` and `text.tertiary` examples the components contradict. `#4204 tier examples` now reads each named part's binding from its definition. No component binds `text.tertiary`, so it has no example. A retired tier sentence is unique, so the sibling check could not see one come back; a typed list does.

**What the checks compare.** The control names are read off the component definitions' own `control.size.*` bindings, the duration hints off the presets the motion patterns resolve to, and the retired words are a list typed in the test. None of them reads the generator's tables. "Ground" is refused as a whole word, so `background` passes.

**Left alone.** The `$description` a token carries comes from `tree.ts` and `modes.ts` and still says "canvas" and "ground" in a few places; the sidecar copies it. The JSON Schema's field descriptions say "ground" too.
