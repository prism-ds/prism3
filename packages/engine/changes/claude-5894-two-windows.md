---
engine: patch
---
In the plugin, two people with Prism3 open on the same file can no longer run writes at the same time, which could leave a variant or a whole set in the file twice (#5894). The second person is told who is running what, and to try again when it finishes. A set that already holds the same variant twice can be updated again: Update file removes the extra one if nobody changed it, moves its instances to the one that stays, and names both. No emitted artifact changes.
