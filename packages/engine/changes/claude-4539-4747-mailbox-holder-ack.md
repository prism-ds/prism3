---
engine: minor
---
The plugin's agent mailbox has one holder per file, and a read-ack (#4539, #4747; the owner's option A on both, 2026-12-07). With the agent link on in two windows of one file, the first window holds the mailbox and the second claims no command until the first switches off, closes, or stops refreshing its record for 30 seconds. A result read whole by the new read script is cleared about a second later, and a result read in parts is cleared after the new `done` script. Scripts from before this change keep working, and their results stay until retention drops them, as before. The agent reference (`commands.json`) lists the mailbox's new `unread` key, its revision, the read-ack, the holder, and the heartbeat and lease timings.
