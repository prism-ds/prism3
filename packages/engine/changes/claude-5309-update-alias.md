---
engine: patch
---
Plugin: `update-components` with no `def` is now an alias of `update-file` (#5309, the owner's decision on #4994). It takes the same args, including `choices` at its check, plans and checks the same sets, and returns the same data (`updateFile`) and verdict; its confirm runs the same update. `update-components` with a `def` is unchanged. The desktop bridge reads the alias's check for its confirm question as it reads `update-file`'s. No committed artifact moves.
