## (2026-12-24) — An agent can stop its own run, so a Mac check needs no press for it (#4994)

**What changed.** `stop-run` asks the run an agent started to stop at the boundary a person's Stop uses. The bridge sends it and the plugin answers it while the run is out, ahead of the one-at-a-time line every other command waits in.

**Why it is in every build.** It writes nothing and undoes nothing. It names a run by its id, and only an agent's run has one, so a run a person started can't be reached. A command with no safe place to stop says so and runs to its end.

**The trap.** The plugin's dispatcher keeps a console copy and a run record for each command. Answering the Stop through that same path would have reset the record of the run it is about, so it has a small path of its own (`stopOne`).

**What it doesn't do.** Through the mailbox it arrives after the run, because the plugin reads one mailbox command at a time. A Mac check of the drawer's own Stop button still needs a person: this proves the stop, not the button.
