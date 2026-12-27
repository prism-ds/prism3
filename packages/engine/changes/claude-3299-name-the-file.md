---
engine: minor
---
Desktop bridge: every command that can write names its file (#3299). `figma_run` takes `file`, and `window` where two open windows share a file's name. A command that can write and names no file, or any command that names one that isn't connected, is refused with nothing sent and nothing written. `figma_status` says which file, window and build the bridge is connected to (`talkingTo`), and every answer carries `fileChanged` once the connected window isn't the one the last command went to. The plugin refuses a write from a bridge too old to say which window it is for (`wrong-file`), so update the bridge and the plugin together.
