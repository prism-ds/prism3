## (2026-12-27) — A desktop-bridge command names its file, so it can't write in one the agent didn't choose (#3299)

**What changed.** Every `figma_run` command that can write names its `file`, and is refused, with nothing sent, when another file is connected. `figma_status` says which file, window and build it is talking to, and every answer says when the connected window changed since the last command. The plugin's relay checks the window too, so an older bridge can still read through it and can't write.

**Why.** Seen live with two files open: the panel in one closed, the link moved to the other, and nobody told the agent.

**What a diff cannot show.**

- **Always, not once two files have been seen.** That was the other rule on the table. Its count starts again with the bridge, and it lets the first write through from an agent that never looked at which file was open.
- **The list is of the commands that only read,** so a command nobody classified has to name its file. `context` splits its commands with the same list.
- **A name isn't an identity.** `figma.fileKey` is for private plugins only, and the id Prism3 keeps in a file is copied with the file. So once two windows have had one name, a file renamed since included (found in review: its old name reached the file that took it), the call also needs `window`, the plugin session's id. Opening Prism3 again in the same file makes a new window, so that costs one more read after a reload.
- **The check at the moment of sending is reachable one way only.** While a command is out, another file waits (#6011), except a window with the same name inside the grace, which is let in as the plugin reloaded. `file/queued` is that case. A first draft of the arm passed with "no plugin is connected", which proved nothing.
- **The plugin's half is in the relay,** the only way a bridge command gets in, so the dispatcher and the mailbox are unchanged. The mailbox is in the file itself and can't reach another.
- **`docs/public/agent-connect.md` had the risk by one sentence.** Its scripts go through Figma's own connection, by file key. But it told an agent that has the bridge's tools to use them instead, without checking which file the bridge was on.
- **A plugin that can't name its file gets no write.** The overwrite and clean-up questions used to be asked about "this Figma file" then; now the call is refused before anyone is asked.

**Left open.** A bridge restart forgets the windows it has seen, so two files with one name can be told apart only by `window` then. Not tried in real Figma. The bridge's connect note is approved text and still doesn't mention this; the tool's description, the skill and each refusal do. No executor file moved.
