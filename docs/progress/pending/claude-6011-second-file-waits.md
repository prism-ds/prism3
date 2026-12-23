## (2026-12-23) — A second file's Agent link waits while a command runs in the first, and every result names its file (#6011)

**What changed.** When an agent's command is running in one file and the Agent link goes on in another, the second file waits. The first keeps the desktop bridge and its answer reaches the agent. Every result now carries `fileName`, the file it ran in, and a lost run's error does too. Before, the second file took the bridge, the agent was told its command "never reached the plugin", and its retry ran in the second file.

**What a diff cannot show.**

- **The session told a reconnect from a second file all along.** The plugin sends its link state with its hello, and that has held a per-launch session id since #4539. The bridge never read it, so no message changed and an older plugin works with this bridge.
- **The first file also keeps its place while it is away.** A socket that drops mid-run has 120 seconds to come back. Another file connecting in that time ended the wait the same way, so it waits too.
- **The same file with a new session is let in once the old one is gone.** That is the plugin closed and reopened: the command is lost, and the error says so at once rather than after 120 seconds.
- **Waiting reuses #3297's refusal,** which every plugin since then answers by backing off. A file that waited doesn't take the bridge when the run ends, only when the link is turned off in the first file. That is deliberate: an agent between two commands would otherwise change files without asking.
- **With nothing running, the newest file still wins,** as #3310 chose. `fileName` is what tells the agent then.
- Two different files with the same name are told apart by session while both are connected. If the first drops mid-run, a namesake is taken for the same file reloaded.

No executor file moved, so there is no `EXECUTOR_REVISION` bump. Not tried in real Figma.
