---
engine: patch
---
The agent link's `activity` command now also returns the History the file keeps (`kept`): each run with who ran it and the engine it ran with, newest first, from earlier sessions and other people too, so an agent sees after a reopen what History shows. `runs`, `total`, `latest` and `running` are unchanged.
