# Use the agent link

<!-- DRAFT for owner review (#2637, lane 4; corrected to the Agent switch, Update file and the desktop bridge for #3264). -->

The agent link lets an AI agent drive the Prism3 plugin you have open in Figma. The agent asks for an action, such as writing the theme or building a component set, and the plugin runs the same write Update file runs, then hands back the same result you would see in History. <!-- src: apps/plugin/src/agent-protocol.ts@"export const AGENT_COMMANDS"#9e7b3e13 --> <!-- src: tools/figma-mcp/README.md@"Sections 1–4 run the".."the result carries the"#26342fd0 -->
Two things differ: an agent's theme write uses the brand settings the agent supplies, and an agent's clean-up preview appears in History only.

It is off every time the plugin opens, and only you can turn it on. <!-- src: apps/plugin/src/agent-link.ts@"* OFF BY DEFAULT, NOT".."* someone with that "#e3a1fc8c -->

## How it works

An agent working through Figma's own MCP connection can read and write a file's data, but it can't press the plugin's buttons. The agent link gives it two ways in: <!-- src: apps/plugin/src/agent-link.ts@"*\n * THE MAILBOX. A cloud agent's only Figma access is the hosted MCP's `use_figma`, which runs plugin-API".."*      in `results`,"#fff531fc -->

- The file's plugin data, as a mailbox. The agent writes a request there, and the plugin, while the link is on, checks for requests about once a second, runs one, and writes the result back beside it. <!-- src: apps/plugin/src/agent-protocol.ts@"pollMs: 1000,"#faf40979 --> <!-- src: apps/plugin/src/agent-link.ts@"*\n * THE MAILBOX. A cloud agent's only Figma access is the hosted MCP's `use_figma`, which runs plugin-API".."*      in `results`,"#fff531fc -->
- The desktop bridge, a small program on your computer that the agent talks to. While the link is on, the plugin holds a connection to it at `ws://localhost:17331`, on your computer only. The first time, the plugin asks you to pair: **Pair with the desktop bridge**, with a **Pairing code** from the bridge or your agent. A code works once, for 10 minutes. <!-- src: apps/plugin/src/agent-link-ui.ts@"*  prompt's one line".."busy: 'Pairing…'," --> <!-- src: apps/plugin/src/agent-bridge-relay.ts@"export const BRIDGE_PORT".."export const BRIDGE_URL" -->

"Prism3 Studio" carries both. "Prism3 Studio Offline" makes no network calls, so it has the mailbox only. <!-- src: apps/plugin/manifest.json@"\"name\": \"Prism3 Studio".."\"ws://localhost:17331\"\n    ]," --> <!-- src: apps/plugin/manifest-offline.json@"\"name\": \"Prism3 Studio".."\"reasoning\": \"Runs fully" -->

MCP (Model Context Protocol) is the standard way an AI agent connects to a tool such as Figma. You don't need to set anything up in Prism3 for it; the agent's own setup handles the connection to Figma.

## Turn it on

1. Open the file and run the Prism3 plugin.
2. Turn on the **Agent link** switch in the top bar, beside Update file. The library home has the same switch. <!-- src: apps/plugin/src/agent-link-ui.ts@"// The label is a `<".."const { el: chip, set" -->
3. Tell the agent the link is on. It sends a status request first, to confirm the plugin answers.

To turn it off, turn the **Agent link** switch off, or choose **Turn off** on the minimized strip. <!-- src: apps/plugin/src/agent-link-ui.ts@"const turnOff = hook".."turnOff.type = 'button" --> <!-- src: apps/plugin/src/agent-link-ui.ts@"const { el: chip, set" --> Closing the plugin also turns it off. <!-- src: apps/plugin/src/main.ts@"figma.on('close', ()"#13449644 -->

The **History** tab of the Updates drawer starts with the link's full status while the link is on. <!-- src: apps/studio/src/state/update-file.ts@"tabHistory: 'History'," -->

*[Screenshot placeholder: the top bar with the Agent switch on, and the link's status at the top of History.]*

## What an agent can do

| Request | What the plugin does |
|---|---|
| `status` | Reports the plugin version, the file and page, whether the file has a saved brand and variables, and the link's state. Writes nothing. <!-- src: apps/plugin/src/agent-protocol.ts@"/** Engine version, ".."status: Record<string" --> |
| `apply-theme` | Writes the theme, as Update file's Theme item does, with the brand settings the agent supplies. If the file already holds something under one of Prism3's names, nothing is written, and the answer lists each item with a key. Send them back in `collisions`, each set to skip or rename, as Apply's choices do. See [Write the theme to a Figma file](apply-a-theme.md). <!-- src: apps/plugin/src/agent-protocol.ts@"/** A full `BrandInput".."'apply-theme': { input" --> |
| `build-components` | Builds one component set. See [Build components](build-components.md). <!-- src: apps/plugin/src/agent-protocol.ts@"/** A `componentDefs".."'build-components': " --> |
| `file-setup` | Sets up the file. See [Set up a file](file-setup.md). <!-- src: apps/plugin/src/agent-protocol.ts@"/** The page scaffold".."'file-setup': Record" --> |
| `style-guide` | Draws the style guides, with the same options as Docs. See [Build style guides](style-guides.md). <!-- src: apps/plugin/src/agent-protocol.ts@"/** The color style-".."'style-guide': StyleGuideOptions" --> |
| `prune` | Clean up: a preview first, then a confirm that carries the preview's fingerprint and deletes. It judges what is stale against the brand the file holds; the `input` it is sent is accepted and not read. See [Remove what the brand no longer uses](update-a-file-safely.md#remove-what-the-brand-no-longer-uses). <!-- src: apps/plugin/src/agent-protocol.ts@"/** `confirm: false`".."prune: { input: BrandInput" --> |
| `readback` | Reads the file's color variables back and checks they were written correctly: each mode distinct, every alias resolving, the brand's modes present and scopes set. It also lists every component page. Writes nothing. It does not check contrast. <!-- src: apps/plugin/src/agent-protocol.ts@"/** The boot read-back".."readback: Record<string" --> |
| `update-components` | Updates sets in place: a check first, then a confirm that carries the check's fingerprint. With no `def`, it is `update-file`: the same check, the same update and the same result. <!-- DRAFT (#5309) --> See [Update sets in place](update-a-file-safely.md#update-sets-in-place). <!-- src: apps/plugin/src/agent-protocol.ts@"/** #2265: the in-place".."'update-components':" --> |
| `update-file` | Updates the sets in the Queue's **Components · out of date** group, as the panel's **Update file** does for them: a check first, which lists the sets in the Queue's groups, then a confirm that carries the check's fingerprint. It runs nothing else in the Queue. See [Update sets in place](update-a-file-safely.md#update-sets-in-place). <!-- src: apps/plugin/src/agent-protocol.ts@"/** #4994: the Updates drawer's Update file".."'update-file': {" --> |
| `add-queue` | Adds sets to the file's add queue, or takes them out, as the boxes in Components and a row's **Remove** in the Updates drawer's Queue do. Writes no layer. An id that isn't a set Prism3 builds is refused by name. <!-- src: apps/plugin/src/agent-protocol.ts@"/** #4994: Components' boxes".."'add-queue': { ids" --> |
| `updates-off` | Turns a set's updates off, or back on, as **Turn off updates** and **Turn updates back on** in the Updates drawer do. Writes the set's mark only. <!-- src: apps/plugin/src/agent-protocol.ts@"/** #4994: Update file's \"Turn off".."'updates-off': { def" --> |
| `panels-add` | Adds usage panels to the file, as the add in Docs › Usage panels does. <!-- src: apps/plugin/src/agent-protocol.ts@"/** #4994: Docs › Usage panels' add".."'panels-add': Record" --> |
| `style-guide-select` | Chooses the style-guide tables, as Docs › Style guides does, and with `add` queues them for Update file. <!-- src: apps/plugin/src/agent-protocol.ts@"/** #4994: Docs › Style guides' selection".."'style-guide-select': {" --> |
| `capture-baseline` | Records how each variant looks now, so a later update can tell your edits apart. Plugin data only. <!-- src: apps/plugin/src/agent-protocol.ts@"/** #2265: record the".."'capture-baseline': " --> |
| `adopt-members` | Claims variants Prism3 did not build, so updates can reach them. Plugin data only. <!-- src: apps/plugin/src/agent-protocol.ts@"/** #2283: the one-time".."'adopt-members': { def" --> |
| `draw-specs` | Draws the spec panel beside each family's usage panel, as **Draw specs** in the Specs tab in Docs does. <!-- src: apps/studio/src/shell/documentation.ts@"specsDraw: 'Draw specs" --> <!-- src: apps/plugin/src/agent-protocol.ts@"/** #2830 phase 2: draw".."'draw-specs': { def?" --> |
| `inspect` | Reads the layers you name and the layers inside them: type, name, page, size, whether locked, the main component and its key for an instance, its properties, the variables it uses and its text style. Writes nothing. <!-- src: apps/plugin/src/agent-protocol.ts@"/** #3147 Phase 2a. Writes nothing. Each".."inspect: { ids: string" --> |
| `component-keys` | Lists the file's component sets and components with their keys, so another file can place them. Writes nothing. <!-- src: apps/plugin/src/agent-protocol.ts@"/** #3147 Phase 2a. Writes nothing. Every".."'component-keys': { " --> |
| `audit-frames` | Checks frames for what a rebuild should have replaced: old components, text with no style, colors bound to no variable, hand-drawn rules and unnamed frames. The agent supplies the old names. Writes nothing. <!-- src: apps/plugin/src/agent-protocol.ts@"/** #3147 Phase 2a, ".."'audit-frames': { ids" --> |
| `snapshot` | Renders one layer as an image, as this session shows it. Writes nothing. <!-- src: apps/plugin/src/agent-protocol.ts@"/** #3147 Phase 2a. Writes nothing. One".."snapshot: { id: string" --> |
| `activity` | Lists what Activity shows for this session, newest first: each run's result, its details, every set built with problems and why, and the plugin build that ran it. Writes nothing. <!-- src: apps/plugin/src/agent-protocol.ts@"/** #3309. Writes nothing".."activity: { since?: " --> |
| `panels-clean` | The usage panels Clean up offers while Docs has no usage panels added: a count, or with a confirm, the delete. A panel edited by hand is never removed. <!-- src: apps/plugin/src/agent-protocol.ts@"/** #3137 Q3137.7 A:".."'panels-clean': { confirm" --> |
| `set-override` | Points color roles at palette steps, or clears their overrides, in Light, Dark or a custom mode: a preview first, then a confirm that carries the preview's fingerprint and writes the theme. It refuses the whole list if any pair would drop below its minimum, and each change shows in History under Color override. Nothing else in Theme can be changed this way. <!-- src: apps/plugin/src/agent-protocol.ts@"/** #3394 Q3394.1 A:".."'set-override': { changes" --> |
| `context` | Says what the open file is: its brand and modes, its variable collections, the sets Prism3 built and which are due, and what is read-only: pages whose name contains FINAL, locked layers and `Original · …` copies. Writes nothing. <!-- src: apps/plugin/src/agent-protocol.ts@"/** #3300 B. Writes ".."context: Record<string" --> |

Every write an agent asks for passes the same checks as Update file, and is refused for the same reasons. <!-- src: apps/plugin/src/run-guard.ts@"/**\n * ONE WRITE AT A TIME, FILE-WIDE (#3697 R7, owner decision 2026-11-12; was one run per operation, #1957).".."*/"#802b70d3 -->

A color override's confirm is refused as `changes-moved` when its changes aren't the ones it previewed, and as `brand-moved` when the file's brand changed after the preview. Either way, nothing is written: preview again. <!-- src: apps/plugin/src/set-override.ts@"export const confirmMoved".."echoed === planHash " -->

## Safety

- **Off by default.** In release builds, the link starts off at every launch and is not remembered. Development builds remember it. <!-- src: apps/plugin/src/agent-link.ts@"* OFF BY DEFAULT, NOT".."* someone with that "#e3a1fc8c -->
- **Only you can turn it on.** An agent can't switch it on: only the panel's **Agent link** switch sends that request. <!-- src: apps/plugin/src/agent-link-ui.ts@"const { el: chip, set" --> The main thread turns the link on only when the panel asks. <!-- src: apps/plugin/src/messages.ts@"/** The owner's AGENT".."\u007c { type: 'agent-link"#50a8d1b4 -->
- **While it is off, the plugin ignores the agent entirely.** A request waiting in the file does nothing, and the plugin holds no connection to the bridge. <!-- src: apps/plugin/src/agent-link.ts@"* by the owner, through".."* someone with that "#efefb571 --> <!-- src: apps/plugin/src/agent-link-ui.ts@"// Transport B: while".."// to the main thread"#76ccd888 -->
- **Old requests are not replayed.** A request already waiting when you turn the link on is answered "stale" and not run; the agent has to send it again. <!-- src: apps/plugin/src/agent-link.ts@"/** Answer every unclaimed".."{ code: 'stale', message" -->
- **One request at a time.** The plugin runs requests in the order sent, never two at once, and never while the same write is running from Update file. <!-- src: apps/plugin/src/agent-link.ts@"*   3. takes the FIRST inbox entry".."*   5. runs it through the dispatcher"#a3434b52 -->
- **You can stop an agent's run.** While an agent's request writes the file, the **Updates** drawer lists it at the top of its Queue, tagged Agent. An update stops after the set it is on, and a style guide after the table it is drawing: press **Stop** on its row. The agent's result then says a person stopped it. Any other write runs to its end. An agent's run never opens the drawer by itself, and what you queued waits until you press **Update file**. <!-- src: apps/studio/src/state/update-file.ts@"button: 'Updates',".."title: 'Updates'," --> <!-- src: apps/studio/src/state/update-file.ts@"agentGroup: 'Running now',".."agentStop: 'Stop'," --> <!-- src: apps/studio/src/state/update-file.ts@"go: 'Update file'," -->
- **One window takes the file's requests.** If Prism3 is open with the link on in two windows of one file, the first takes the requests sent through the file and the other waits. The other takes over when the first is switched off or closed, or about half a minute after its window stops. <!-- src: apps/plugin/src/agent-link.ts@"* THE HOLDER (#4539".."so standby leaves it running."#6d2da5db -->
- **No code from the agent.** In the released plugin, a request names one of the actions above and nothing in it is run as code. A development build, used by maintainers, adds one more request, `run-code`; the release build leaves it out. <!-- src: apps/plugin/src/agent-protocol.ts@"/** #2530: the commands".."export type DevCmd =" --> <!-- src: apps/plugin/src/agent-dispatch.ts@"const rc = a && typeof" -->
- **The bridge proves itself.** Before the plugin takes a request from the desktop bridge, the bridge has to prove it holds your pairing. Another program listening on that port can't send one. <!-- src: apps/plugin/src/agent-bridge-relay.ts@"* THE SERVER PROVES ".."* any command is heard, and the retry finds the real bridge once it is back. The prompt and its words are unchanged.\n *"#a87764f6 -->
- **A pairing that fails asks for a new code.** If the bridge doesn't confirm the pairing within a quarter of a second, or the connection closes first, the plugin forgets the code and asks for another. Ask your agent for a new code rather than entering the same one again: another program on that port may have seen it. <!-- src: apps/plugin/src/agent-bridge-relay.ts@"const forgetSentCode".."};"#3bbe1f55 --> <!-- src: apps/plugin/src/agent-bridge-relay.ts@"if (code !== null) {".."deps.schedule(() => { if (ws === sock && codeSent && !connected) drop(sock, true); }, pairedMs);\n        }"#06d260c3 -->
- **Deletes and updates need a confirm.** A clean-up or a component update runs as a preview first, and the agent has to send a separate confirm. Ask it to show you the preview before it confirms. <!-- src: apps/plugin/src/agent-protocol.ts@"'file-setup': Record".."*  `previewHash`; `confirm"#6b8a4995 -->
- **It writes to the open file.** Whatever the agent asks for lands in the file the plugin is open in. Try a new workflow on a copy first. <!-- src: tools/figma-mcp/README.md@"launch. While it is ".."commands write to that"#6f9a7cff -->

The panel shows each result an agent's request produced, in History, as if you had run it. <!-- src: apps/plugin/src/agent-dispatch.ts@"* WHAT A HANDLER REPORTS".."* `status` is the one"#8b93af69 -->

## Other ways an agent works with Prism3

- Without Figma: the Prism3 engine has its own MCP server, which can generate and check a brand's tokens and write them to disk. It does not touch Figma files. <!-- src: packages/engine/mcp.ts@"*\n *  `validate_brand` does NOT re-inline the 52KB brand schema. Two copies made `tools/list` 91,528".."// this annotation to"#8eac0e92 --> <!-- src: packages/engine/README.md@"- It doesn't write to"#782d7cd2 -->
- With the plugin closed: a set of scripts runs the plugin's own steps through Figma's MCP connection, for test files. This route is for maintainers and is documented in the repository's `tools/figma-mcp` folder. <!-- src: tools/figma-mcp/README.md@"# tools/figma-mcp — ".."\u007c `apps/plugin/src/mcp" -->

See the [feature reference](features.md) for what each route can do.
