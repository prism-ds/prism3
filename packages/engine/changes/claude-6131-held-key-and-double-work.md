---
engine: patch
---
`buildTree` takes an optional second argument, the modes `resolveAllModes` already gave for that theme, and `resolvePreview` passes on the ones it holds, so a preview resolves each mode once. A spring's settle time is worked out once and kept. No emitted value changes.
