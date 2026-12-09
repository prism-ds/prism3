## (2026-12-09) — Subtle inks are opt-in, off by default (#5185 slice B)

**What changed.** A new brand input, `statusSubtleInks` (named by the owner, 2026-12-09; first drafted as `subtleInks`), gates the twenty muted inks: `text.<status>-subtle` and `icon.<status>-subtle`, page and `inverse.`, for brand, success, warning, danger and info. Off, the default, the engine emits none of them, so every output that reads the resolved modes (DTCG, Figma, CSS, Tailwind, shadcn, `.ai.json`, MCP) drops them with no per-emitter code. On, the output is byte-identical to before. The `foreground.<status>-subtle` tints are fills and are emitted either way.

**Why one gate is enough.** The inks are put in one place, the `T(\`${r}-subtle\`, …)` loop in `modes.ts`'s ink profile, which runs for the page and the inverse ground and for the text and icon profiles. Nothing derives from them: they are measured against the page, never measured against. So the gate is a condition on that loop, and the icon twin map (`withIconTwins`) already skips a role that is absent from the tree.

**What an override does while off.** The override layer skips a role absent in the mode without a word, so an override of `text.danger-subtle` would have vanished. It is refused instead, naming `statusSubtleInks: true`, as #3071 and #3073 refuse the roles this layer cannot write.

**The reference brand opts in.** Its frozen Figma export (`fixtures/figma/ref-legacy/color.*.json`) carries all twenty, and that file is the regression target of `test.ts` (11). Leaving it off would have meant eighty known divergences that are not divergences, so `theme-ref-legacy.ts` sets `statusSubtleInks: true`. Every example brand (Prism3, Aurora, Harbor, ref-standard) stays at the default.

**Contract.** The twenty leave the guaranteed surface (726 → 706) and are `brandDependent`: CONTRACT 18.0.0, MAJOR, raised before `--accept`. The Figma side records the removal as `MATERIALIZATION_DELETIONS` `subtle-inks-opt-in-5185`, so the plugin's materialization gate accounts for the eighty variables that left four brands.

**Owner decisions, 2026-12-09.** The input is `statusSubtleInks`, not the drafted `subtleInks`. The Studio switch's label, "Subtle text and icons", and its place on Color › Contrast after Strict interactive contrast are approved. The fidelity-report notes, the override refusal, the validation error, the schema description and the change-note prose stay DRAFT.

**With slice D (#5187).** D's "not checked" sweep in `apps/studio/test-fills-input.ts` §12 required subtle inks in every example-brand mode, which no example brand has once they are opt-in: 13 failures on the merged tree. The subtle class now follows `hasSubtleInks` (present only when the mode has them, absent otherwise), and the sweep walks one opted-in fixture, Prism3 with `statusSubtleInks: true`, with a floor on the number of modes where the class was non-empty, so the present arm cannot go vacuous. D's two chrome assertions on the line had the same assumption: the default brand now expects the without-subtle wording, and the #5185 chrome section switches the inks on and off and holds both wordings.

**18.0.0 in docs/30.** The demotion has its record beside 17.0.0's: the twenty paths, why there is no `DEPRECATIONS` entry, and the consumer migration.
