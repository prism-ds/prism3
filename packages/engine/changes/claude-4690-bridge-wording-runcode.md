---
engine: minor
---
The Figma bridge's agent reference says what `build-components` does (#4690). `figma_run`'s `timeoutMs` no longer promises a full catalog build: it says `build-components` builds the def named in `args.def`, or Button with no def, and any sets it needs that the file lacks. A first build into a new file can take minutes. It also says that `apply-theme`, or `update-components` with no def on a large file, can take minutes. `figma_status` lists the commands the connected plugin's build answers, so a development build's `run-code` and `scan-facts` appear there; with no plugin connected it lists the commands every build answers. The agent reference describes the list.
