---
engine: patch
---
The plugin's agent link logs a Draw specs run as op `specs`, the Activity drawer's Specs row, for the panel's run and an agent's `draw-specs` alike (#4893). It was logged as `components`, because Draw specs posts its result as a component update. A component update outside Draw specs is still logged as `components`. No emitted token or component file changes.
