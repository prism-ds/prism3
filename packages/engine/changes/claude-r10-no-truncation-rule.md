---
engine: minor
---
Button's label part note no longer says its truncation is controllable (#1758): the label wraps, so the note names wrap and line height only. The shipped component pages and the AI sidecar carry the new sentence. A new engine-test arm holds every def's prose to the no-truncation rule, and the build-component skill states the rule. `CONTRACT_VERSION` is unchanged.
