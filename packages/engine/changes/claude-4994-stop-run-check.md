---
engine: patch
---
`stop-run` on a check (`update-file` or `update-components` with no `confirm`) now answers `stopping: false` and says why, because a check runs to its end. It used to say that the check was stopping.
