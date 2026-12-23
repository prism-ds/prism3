---
engine: patch
---
Plugin and desktop bridge: turning the Agent link on in a second file no longer takes the bridge from a file where a command is running (#6011). The second file waits, the command's answer reaches the agent, and the link's status line says why and how to switch. Each result names the Figma file it ran in, as `fileName`. Before, the agent was told that the running command never reached the plugin, and sending it again ran it in the second file.
