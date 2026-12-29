## (2026-12-29) — An older file with a Prism3 shadow isn't asked about when nobody changed it (#6849)

**What changed.** `older-file.ts` takes `true`, not `false`, as what Figma gives a drop shadow's `showShadowBehindNode` when Theme leaves it out. One a person turned off now asks.

**The cause.** Prism3 has never written the field, so Figma fills it in. The plugin typings (1.143.0) say it "Defaults to `false`"; real Figma gave `true`. So every file from before the stamps with a Prism3 shadow asked at its first Update file.

**Why the tests passed.** `fresh()` in `test-brand-moved.ts` put `false` on the shadows itself, from the same line of the typings the code was written from. Now the stand-in file (`file-shim.ts`) fills the field in on every write, as Figma does, so every test of an older file meets it, not the one that asked for it.

**The other assumed defaults.** Theme writes every field the typings give a layout grid and the glass blur, and a shadow's other fields, so nothing is assumed there and those entries are gone. Left are a gradient's `visible`, `opacity` and `blendMode` (the typings give defaults for a solid paint only) and seven text style fields (the typings give none). Only real Figma can settle those: a read-only script is on #6849.
