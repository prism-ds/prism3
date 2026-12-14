## (2026-12-14) — Clean up offers a converted file's old brand modes, and keeps one a layer pins (#5356)

Owner decision A on #5356 (2026-12-14). Mac JOB 140 converted a template duplicate to the two-brand prism3, and the old `brand-b` mode stayed on `color` and `core` beside the new `brand` collection, so Brand B showed in two places.

### What changed

- **The diagnosis made it small.** Clean up's mode arm already offered both modes: they were stamped as the engine's (`ownedModeIds`, #1581) and the two-brand plan no longer claims them. Nothing said so at conversion, and nothing checked whether a layer still pinned one.
- **Apply Theme offers, never removes.** `runApplyTheme` reads the collections after the brand stage, and `supersededBrandModes` names each mode a brand in `brand` replaced: `<brand>`, `<brand>-light` or `<brand>-dark`, on any other collection. The run log carries a DRAFT line naming them and pointing to Update file › Clean up. docs/47 §2.12 still holds: Apply keeps them.
- **Clean up keeps a pinned one.** Only when old brand modes are candidates, Clean up reads each layer's explicit modes file-wide (`modesInUseOf`), after the pages load. A candidate some layer pins leaves the offer and goes to `keptModes`, named with up to three layers in the preview and again after the removal. The same function runs for the agent link's `prune`.
- **Scoped to old brand modes.** The pin check doesn't run for other stale modes, such as a breakpoint the brand dropped. That arm's behavior is unchanged here, and the wider check is filed separately.

### Gates

`test-write-brand.ts` arm A asserts `ob` and the typed line after conversion, and that a one-brand file has none. `test-prune-main.ts` gains a #5356 arm through the real `main.ts`. It applies the old prism3 and then the two-brand prism3, and checks that Apply removes nothing and offers Clean up. A frame pins `color`'s old mode, so Clean up offers `core`'s and keeps `color`'s, naming the frame. The confirm removes `core`'s only, and the color role keeps its id and its alias to its twin. With the pin gone, `color`'s is offered. Mutations, each failing by name: Apply removing the modes itself → `#5356 A: the old brand-b modes stay…` and `#5356 main/apply offers, removes nothing`; the pin check dropped → `#5356 main/prune keeps a pinned brand mode`.
