## (2026-12-24) — A paused run says how long ago it last moved (#5621)

**What changed.** After a minute with no reading, a run's line in the Updates drawer adds "Last moved 5 min ago", then hours. An agent's run and a write started outside Update file say it too. The guide says that a locked screen pauses a run. Owner decision A: nothing keeps the computer awake.

**What it can and can't tell.** The panel sleeps with the plugin, so nothing is drawn while the screen is locked. The line is there when somebody unlocks it, until the run's next reading, which can follow within a second. It says when the run last moved, never why it stopped.

**A run that counts nothing says nothing.** Draw specs and a removal send no readings, so the panel has no idea when they last moved and doesn't guess.
