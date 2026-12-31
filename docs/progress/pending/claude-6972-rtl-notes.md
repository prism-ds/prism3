## (2026-12-30) — Languages counts the sizes the brand keeps (#6972)

**What changed.** Each right-to-left row's count leaves out the variants of a size the brand's `componentSizes` turns
off. The generated list data carries each set's variants per size and whose lists keep a size for it.

**Why / what a diff cannot show.** A row or a part can keep a size it doesn't list, because the group passes its size
down, so the count reads the group's list too. `test-rtl-panel.ts` H compares every row with what the plugin's own
catalog builds. This is the second of #6972's two findings; the unmade bindings on the right-to-left groups are not
fixed here.
