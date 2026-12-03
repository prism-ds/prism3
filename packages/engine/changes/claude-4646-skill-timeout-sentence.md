---
engine: patch
---
The `prism3-bridge` skill says a long command's run can still end, timed out (#4646): its long-run line is followed by the sentence `figma_run`'s description already carries, that the run ends if the plugin sends nothing for it for `timeoutMs` plus the bridge's grace. No emitted artifact changes.
