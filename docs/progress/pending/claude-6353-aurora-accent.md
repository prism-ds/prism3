## (2026-12-24) — No example brand opens with a color warning (#6353)

**What changed.** Choosing Aurora on Start opened Theme on a warning that its accent is outside sRGB. Prism3 (its Brand B accent, copied from Aurora) and Harbor (its primary) carried the same warning. All three now state a color sRGB can show, and `test-engine-warnings.ts` loads each example and fails by name on a warning.

**Why / what a diff cannot show.** The issue suggested Aurora's chroma at 0.116 with its lightness and hue kept. That was tried first and it changed the brand: the ramp's middle turned duller, and Aurora's dark buttons moved to another step and took black labels in place of white. Each color is instead the one its brand already shipped, #007cbb and #006666, read back as OKLCH and rounded down in chroma so it stays inside. Aurora's `--primary` is the same in light and dark as before. What moves is the rest of the ramp, whose hue now starts from the shown blue rather than the asked one, about 7 degrees on, and the focus ring drawn from it.

`test:chrome` section ia2 expected the default theme's own warning beside a planted one; it now expects the planted one alone. The Add a color button's starting color is the same blue at chroma 0.15, and is its own issue.
