---
engine: minor
---
Opening a file in the plugin now checks its motion links (#5736). A motion variable that points at one no longer in the file fails the read-back, as a color, size or font link does, and is named: the row reads `FAILED: motionAliasesResolve`. The check is `verifyMotionReadback`, over a new optional `motion` axis in `ReadbackSnapshot`. A second brand's own durations are checked too, and are no longer counted under size. A file with no motion variables passes as before.
