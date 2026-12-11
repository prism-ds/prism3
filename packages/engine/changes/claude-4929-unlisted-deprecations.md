---
engine: patch
---
Update file no longer marks a member deprecated twice. A member that an earlier update already kept and marked deprecated is not planned again: the check doesn't list it, and the run doesn't report it as marked (#4929). A set that holds such members, and nothing else to do, now reads up to date. A member whose deprecation note a designer removed is still listed, and the run marks it again. No emission changes.
