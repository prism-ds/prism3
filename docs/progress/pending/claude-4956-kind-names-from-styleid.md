## (2026-12-05) — The Animation styles table names each animation from its styleId (#4956)

Follow-up to #4951 (#4717), from its review (should-fix). Owner decision A on #4717 says the plain names come "from the styleId", but `animationKindLabel` rebuilt the id from the entry's localization key (`motion.preset_name.<snake>` → PascalCase). That matched the real host's seven kinds, but a change to the key format (another prefix, a hyphen, a localized label) would have sent every Plays cell back to the raw key, and no test would have failed.

**The fix.** The host gives each entry its `styleId` directly (`AnimationEntry.styleId` in the locked `@figma/plugin-typings`, and `test-write-animation-styles.ts` already reads it). `readCatalog` now passes the whole entry to `animationKindLabel`, which looks the styleId up in `ANIMATION_KIND_LABELS` and prints an unknown styleId as itself. The key is no longer read. An entry with no styleId, which no real host gives, prints its name as read. The key regex, and the hyphen it missed, are gone.

**Names do not change.** For every entry a real host gives, the styleId is the id the old key parse rebuilt, so the cells read the same. A table drawn before this still reads as current.

**Test.** The section-45 shim entries now carry a `styleId` beside the key, as the host's do. `45 #4717 kind names` draws the seven kinds, an unknown styleId (`WobbleSpin`) and an entry with no styleId. A new arm, `45 #4956 by styleId`, draws entries whose key format changed or disagrees with the styleId (`motion.animation.position`, `motion.preset_name.text-stagger`, a localized `Opacidad`, a Scale entry keyed `position`) and reads the cell against a typed string.

**Not touched.** #4952's `plan45` still builds its catalog from raw `e.name`. Its arm asserts the row count and header only, so it is out of scope here.
