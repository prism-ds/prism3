## (2026-12-17) — Studio asks one question of every brand it validates (#4548, #4549)

Turning a mode off checked `brandTheme` only (`setModeOff`), and a design.md import checked `resolveAllModes` (`validateDesignMd`), while the store rebuilds with `resolvePreview(brandTheme(...))`. One cause, so one PR: both writers could accept a brand the next rebuild refuses, leaving the store on the previous brand (and Export design.md writing that one).

### What changed
- `state/engine-takes.ts` holds the one check (`assertEngineTakes`, `engineRefusal`): the theme, then `resolvePreview`, as `store.ts` `resolve` asks. `commitAtomic`'s `resolves` and the import validation use it.
- `setModeOff` now goes through `commitAtomic` instead of its own copy, so it also inherits that function's rule that a brand already refused before the change does not make the change refused.

### Why the tests corrupt `previewSpec`
No legal brand input reaches a refusal that only `resolvePreview` makes (the shadow mode-entry shape is an engine-bug check; a lever sweep of 240 settings over the example brands found no gap). The tests make the engine's exported `previewSpec` unreadable to `resolvePreview` alone, which `resolveAllModes` never reads. For mode off the spec refuses only the first resolve (the candidate's), because `commitAtomic` takes any change on a brand already refused.

### Verification
Mutations, each failing by name: import back to `resolveAllModes(brandTheme(...))` fails `#4549 a brief only the preview resolution refuses is refused at import`; `resolves` back to `brandTheme` alone fails `a mode off that only the preview resolution refuses is refused`.

No engine behavior change, so no `packages/engine/changes/` file.
