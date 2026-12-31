---
engine: patch
---
Update file no longer refuses a set as "changed since the check" when its own Theme step, earlier in the same run, writes a variable that a hand-set size is compared with. The set updates in that run, and the hand edit is kept and named. A hand-set size changed again during the run is now caught whatever Theme writes.
