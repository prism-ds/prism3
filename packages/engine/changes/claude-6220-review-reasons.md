---
engine: patch
---
{{ENGINE_VERSION}} names every contrast check a reviewed draft fails (#6220). `checkDraft` refused a draft that was short only on a role's second pair and listed no reason. Its list now comes from `contrastChecks`, the one its count uses.
