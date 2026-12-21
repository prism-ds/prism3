---
engine: minor
---
`switch-row` guidance says a Save or Submit button makes a switch a Checkbox.Row only when it commits these same controls (#5624). A Save button elsewhere on the screen or in the flow that commits other fields no longer counts. The header note, the description, the usage do-not line and `avoidWhen` of `switch-row` say so, as does the `prism3-build-screens` skill's conflict example; the generated `switch-row` page and `components.ai.json` follow. Wording is DRAFT, owner-approved. No anatomy, property or behavior change; `CONTRACT_VERSION` and `EXECUTOR_REVISION` are unchanged.
