---
engine: patch
---
The Figma bridge's agent reference says a long command's run can end, timed out (#4656): `figma_run`'s description adds that the run ends if the plugin sends nothing for it for `timeoutMs` plus the bridge's grace. No emitted token or component file changes.
