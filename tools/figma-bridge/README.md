# tools/figma-bridge — drive the running plugin from a local Claude Code session

The agent link's **transport B**. A local MCP server that sends commands to the Prism3 plugin running
in the owner's Figma desktop app, and returns the plugin's result envelopes. It speaks the same
protocol as the file mailbox (`tools/figma-mcp/README.md` §5); use it for large sweeps, where a
round trip through the file for every command is too slow.

The plugin does the writing. This server only carries commands in and results out.

## Set up (once, on the owner's machine)

Install the repository's dependencies once, then register the server with Claude Code as a stdio MCP
server:

```bash
cd /path/to/prism3 && npm ci
claude mcp add prism3-figma -- npx tsx /path/to/prism3/tools/figma-bridge/server.ts
```

To let `figma_run` save results to files (`saveTo`, below), name the one directory it may write under when you
register it: add `--save-root /path/to/private/dir` after `server.ts`, or set `PRISM3_BRIDGE_SAVE_ROOT`. The directory
must exist. Without it, the bridge saves nothing and refuses every `saveTo` by name.

Since #4646 the bridge runs on the official MCP SDK, `@modelcontextprotocol/server`, pinned exactly in
the root `package.json`. In a checkout without `npm ci` the server stops at start with a "Cannot find
package" error, before it opens the socket. Run `npm ci` again after a pull that moves the pin.

A second server on a port the first holds (another session, or `claude mcp list` starting its own copy for the health check, #3296)
does not exit. It answers MCP, `figma_status` carries `portHeld` with a note and no pairing code, and `figma_run`
says no plugin can connect to it. It never takes the port over: the plugin stays with the first.

It listens on `ws://localhost:17331`, bound to loopback only. That is the origin the plugin manifest
lists in `networkAccess.allowedDomains` (since #3147 the relay ships in the network build, "Prism3
Studio"; "Prism3 Studio Offline" has no socket and offers the mailbox only), and Figma refuses any origin
it does not list. `--port` (or
`PRISM3_BRIDGE_PORT`) changes the server's port for tests or a collision, but the plugin still
connects to 17331 unless the manifest entry and `BRIDGE_PORT` in
`apps/plugin/src/agent-bridge-relay.ts` change with it.

**Who may connect: pairing (#3204, the owner's Q3204.1 A).** A connection is not the plugin until it
proves a pairing token. A one-time pairing code is issued only when it is asked for (the owner's
Q3204.5 A): by a `figma_status` call while no plugin is connected, or by starting the server with
`--pair`. The server prints it on stderr, such as `pairing code: 7KQ4-M2XR (live for 10 minutes)`, and
`figma_status` names it (`pairingCode`), since an MCP host may not show stderr. A later `figma_status`
keeps a live code rather than replacing it. The first time the plugin connects on a machine it asks for
that code, and the server answers
with a token the plugin keeps in `figma.clientStorage` (per person, per machine; never in the file or
its plugin data). From then on every connection opens with the server's challenge, and the plugin's
hello carries an HMAC of the token over the challenge's nonce. A connection without a valid proof is
closed (4401) before it is sent any command, and it never replaces a paired plugin that is connected.
A wrong code is closed with 4403; after 5 wrong codes the server retires the code and prints a new one.
A code lasts 10 minutes. After 3 codes are retired, pairing closes until the next request. Once a plugin
has proved its token, no code is live, so a paired machine has none.

**The server proves itself too (#3697 R8, the owner's A).** The plugin draws its own random
`clientNonce` for every connection and sends it with its pair and its hello. The `welcome` carries
`proof: HMAC(token, "prism3-bridge-welcome-v1:" + clientNonce)`, and the `paired` carries
`proof: HMAC(code, "prism3-bridge-paired-v1:" + clientNonce + ":" + token)`. The plugin hears neither
without a proof that verifies, and ignores a `paired` while it has no code pending, so a process holding the
port while this server is down can't drive the open file. A hello or pair without a well-formed
`clientNonce` is refused like a wrong proof. A plugin built before this change sends none, so update the
server and the plugin together.

The token comes from a random secret the server keeps in a user-only file (mode 0600, in a 0700
directory): `$PRISM3_BRIDGE_CONFIG`, else `~/.config/prism3/figma-bridge.json` (`$XDG_CONFIG_HOME`
when set, `%APPDATA%` on Windows), or the path given with `--config`. Pairing survives a restart.
`--rotate` writes a new secret: every paired plugin then asks for a code again.

The other two checks stay as defense in depth. The server binds loopback only, and it refuses with 403,
before the handshake, any upgrade whose `Origin` is not `null` (#3147); a request with no `Origin` is
refused too. That keeps out a page's own script, but not a page's sandboxed iframe, whose origin is
`null` as well: the review of #3204 drove the bridge from one, which is why pairing exists. `run-code`
stays in the dev build only (Q3147.4 A): a release build answers it `unknown-command`.

## Use

1. The owner opens the file, runs the Prism3 plugin (a development import of
   `apps/plugin/manifest.json`, freshly built), and switches **Agent link** on. The first time on a
   machine, the plugin asks for the server's pairing code beside the Agent toggle: call `figma_status`
   to get one. The Activity drawer
   reads `Listening · bridge` once the plugin has connected. It retries every 2 s, so the server can
   start before or after the plugin. **One plugin holds the bridge at a time** (#3297). With the link on
   in two files, the file that connected last holds it, unless a command is running in the first: then the
   second file waits (#6011), and so does any other file while the first is away mid-run, within the grace.
   Every result names the file it ran in as `fileName`, and so does the error for a run that was lost.
   When the holder closes, the bridge moves to another file with nobody told, so every command that can write says which
   file it is for (below, "Which file a command is for"). The server closes the other file's connection with
   4409, and that file reads `Listening · mailbox` until the holder leaves. Its retries back off from 2 s
   to 30 s and send `yield: true`, so they never take the bridge from the holder. A socket that drops and
   comes back within 5 s does not change the word.
2. `figma_status` — `connected: true`, `talkingTo` (the `file`, the `window` and the plugin `build` it is connected to), plus the link state the plugin last reported, and `commands`: the commands the
   connected build answers. Every build adds `scan-facts` (#2075 S2), and a dev build `run-code`; with no plugin connected, the list is the
   commands every build answers (#4690).
3. `figma_run { cmd: "status" }` — confirms the round trip, the engine version and the plugin build.
4. `figma_run { cmd, args, file, window?, timeoutMs }` for each command. The result is the protocol's result
   envelope, unchanged: `result.verdict` is the panel's own verdict, `result.data` the structured
   facts, `result.logs` the console lines, `progress` the build readings. A command that was not run
   comes back with `error` (`unknown-command`, `bad-version`, `bad-args`, `link-off`,
   `wrong-file` when it is for another window, `busy` while another write runs, `newer-file` when a newer release wrote the file, `handler-threw`).
   **To save a result instead of reading it back** (#4753), add `saveTo` (and `overwrite: true` to replace a file
   that exists). The bridge writes the result envelope to that file, byte for byte the text a plain call returns,
   and answers with a short envelope: the run's `id`, `cmd` and `ok`, `savedTo` (the file's real path), `bytes` (its
   UTF-8 length), `fnv` (its FNV-1a hash, the hash `scan-facts` reports for a text), and `fields` (the number, boolean
   and null fields of `result.data`, such as a slice's `slices`, `slice` and `length`). `fields` never holds a
   string, however short: a slice's `text`, a layer name or any other string of the result stays in the file. A failed
   result is saved too, and the envelope says `ok: false` with the error's code (a string, cut to 64 characters;
   any other value is dropped) and the first 200 characters of its message. Use it for any result you only need
   on disk, such as each `scan-facts` slice: the agent never re-emits it.
   - **Where it may write.** Only under the save root the bridge was started with (`--save-root`). A relative path is
     read from that root. The directory must exist: the bridge makes none.
   - **Refused by name, before the command runs:** no save root; a `..` segment anywhere in the path; a path outside
     the root; a directory that leads out of the root through a symbolic link; a file that is a symbolic link (even
     with `overwrite`); a directory that doesn't exist; a path that ends in a slash; a file that already exists,
     unless `overwrite: true`; and, with `overwrite`, a file that has another hard link.
   - **The file** is owner-only (mode 0600), an overwritten one too. The checks run again just before the write, and
     the write opens the file with `O_NOFOLLOW`, and with `O_EXCL` unless overwriting. `O_NOFOLLOW` covers only the
     last part of the path: a file put in place as a link after the check is refused rather than followed, but a
     parent directory swapped for a link between the second check and the open is followed. The bridge is a local
     tool that writes the disk of the person who runs it, so that window is noted, not closed. Windows has no
     `O_NOFOLLOW`, so there only the checks refuse a link.
   - **A timeout** keeps the run, as below, and its result is still saved to the file when it lands.
   - **No network and no dependency:** the bridge writes the local file with `node:fs`, and nothing else.
5. `figma_logs { since }` — the console and progress lines streamed during runs. Pass the `last` value
   from the previous call to read only new lines. While a `figma_run` is in flight, the same lines
   arrive as `notifications/message`, and progress arrives as `notifications/progress` when the
   request carries a `progressToken`. The plugin's `done` count restarts at every phase (build,
   wire, each reference back-off `retry` pass), so `progress` is a running count across phases
   that only ever increases, as MCP requires. No `total` is sent, since the run's total is not known
   until it ends; `message` carries the phase's own fraction, e.g. `wire 24/48`.

Commands: `status`, `apply-theme {input, collisions?, replace?}` (refused, with nothing written, when the file's brand, variables or styles changed since Prism3 last read or wrote them; `replace: true` writes over what that refusal was about, #7097; a refused apply names each collision in `data.conflicts` with its `key`; send `collisions: {<key>: 'skip' | 'rename'}` back, and a re-refusal's `data.chosen` with it, #4994), `build-components {def?}`, `file-setup`,
`style-guide {collections?, types?, tables?}` (`tables` as keys, not titles), `prune {input, confirm}`, `readback`, `update-components` (with no `def`, the same command as `update-file`, #5309), `update-file {confirm?, previewHash?, choices?}` (#4994, #5402: the panel's Update file for the due sets, then the usage panels, style guides, specs and cover it lists), `capture-baseline`,
`adopt-members`, `draw-specs`, and the panel-only actions (#4994) `add-queue {ids, on}`, `updates-off {def, off}`, `panels-add`, `docs-select {output, choice?, add?, remove?}` and `style-guide-select {tables?, view?, add?}` — the same as the mailbox, run through the same handlers the panel's buttons reach — and the
four read-only node commands (#3147 Phase 2a), `inspect {ids, depth?, fields?, maxNodes?}`, `component-keys {names?, sets?}`,
`audit-frames {ids, legacy?, nameRule?}` and `snapshot {id, scale?}`, `activity {since?, limit?}` (#3309, the Activity
drawer's runs this session; since #4875 each with its causes and Update file's steps, plus what is running now) `size-usage {defs?}` (#5556, how many instances each size of each component has in this file) and `context` (#3300, what the open file is: brand, sets, and what is read-only), which write nothing and answer in `result.data`. The layer writes go through one guard, each with a `version` title: `set-properties`,
`swap-instances`, `restyle-text`, and, previewed first, `rename-layers`, `set-layout`, `annotate` and `set-text`
(the full shapes: `docs/public/reference/commands.json`). `prune` with `confirm: true` deletes; send `confirm: false` first and report
the preview. `status` lists every command the running build answers.

**An argument a command doesn't take is refused by name, and nothing runs** (#6012). The answer is `bad-args`, says what
the command does take, and suggests the closest one: `build-components` with `component` answers "Did you mean
args.def?". So does an argument beside `args` instead of inside it, and `figma_run` refuses a key of its own that it
doesn't know. Before, each was dropped: `set-properties` with `confirm: false` wrote, though it has no preview.

**Run `file-setup` again after `apply-theme`** (#3467, Q6 A). Setup draws the Cover only from the brand the file
holds, and `apply-theme` does not draw it, so on a fresh file the order `file-setup` → `apply-theme` leaves the Cover
empty. A second `file-setup` adds nothing else that is already there and draws the cover, as Update file's last
`cover` step does.

**A dev build of the plugin also answers `run-code {code, timeoutMs?}`** (#2530): `code` runs in the plugin's main
thread as the body of an async function, so it may `await` and `return`, and reaches `figma` as a global.
`result.data.value` is the returned value as JSON, `result.logs` the console lines printed while it ran; a syntax
error, a throw or a timeout (30 s by default, `timeoutMs` up to 600000) comes back as `error.code: 'handler-threw'`.
**A timeout stops the waiting, not the code:** the run may still be going, and a write it makes afterwards can still
land, so read the file again before relying on its state. This server needs no change for it: `figma_run` passes any
`cmd` through. A release build answers it `unknown-command`, and `figma_status` lists it only while a dev build is
connected (#4690).

**To send a long or escape-heavy script, write it to a file and pass `codeFile`** (#5167) in place of `args.code`:
`figma_run { cmd: "run-code", codeFile: "scripts/slider.js", args: { timeoutMs } }`. The bridge reads the file and sends
its text as `args.code`, unchanged. Use it for any script near 40 KB or past it, or any that holds `\uXXXX` text: the tool-call
layer above the bridge can rewrite `\u` escapes in code passed inline and cut off scripts from 40 KB up, and an agent's
file tool does neither. The bridge itself carries an inline body whole (#5300's test holds that).
- **Where it may read.** Only under the save root (`--save-root`), as `saveTo` writes. A relative path is read from that
  root.
- **Exactly one of `args.code` and `codeFile`.** Both, or neither, is refused, and `codeFile` goes with `run-code` only.
- **Refused by name, before the command runs:** no save root; a `..` segment anywhere in the path; a path outside the
  root; a directory that leads out of the root through a symbolic link; a file that is a symbolic link; a file with
  another hard link (it may be the same file as one outside the root); a file that
  doesn't exist, or isn't a regular file; a path that ends in a slash; a file over 1,048,576 bytes (1 MiB); and a file
  that isn't UTF-8, which is refused rather than sent with replacement characters.
- **The read** opens the file with `O_NOFOLLOW` and `O_NONBLOCK`, and checks the open file is a regular file with one hard link and reads its size from it. As with `saveTo`, a parent
  directory swapped for a link between the check and the open is followed: the window is noted, not closed.
- **The `--record` log** keeps the code that was sent, as for an inline body.

**Every build also answers `scan-facts {op, …}`** (#2853; dev-only until #2075 S2): the file facts scan (#2075 part 1) a step at a time, with
the run kept in the plugin's memory between calls: `start` (the scope), `batch` until `next` is `slice`, then each
`slice` of the report, then `clear`. It writes nothing. It exists because nothing persists between `use_figma` calls,
so that path would paste the whole scan into every call. The steps, the limits it keeps and the join are in
`tools/file-seed-comparison/README.md`, "Capture, on the Mac mini, through the desktop bridge". A plugin closed or
reloaded loses the run. Each `slice` call passes
`saveTo` (#4753), so the bridge writes the slice to its file and the agent never re-emits it.

**What a bridge session leaves in the file** (#4735). Results come back over the socket and are never stored in the
file. The plugin's one record is the agent link's `link` key in the root's shared plugin data (namespace
`prism3agent`). It is written when the link is switched on, when the bridge connects or drops, after each
command, and every 10 s while this window holds the file's mailbox (the heartbeat, `MAILBOX.beatMs`, #4539). A
window on standby, because another one holds the mailbox, writes nothing. Switching the link off, or closing the plugin, removes it. A command still running at that moment does
not write it back. So once the link is off, a session of read-only commands, such as a `scan-facts` capture,
leaves no Agent-link key behind (`apps/plugin/test-agent-link.ts`, `bridge-read-only`). Each write while the link
is on is still a change to the file. One exception: if the file's mailbox inbox already holds commands when the
link is switched on, the plugin answers each one `stale` and keeps those answers for the mailbox agent
(`tools/figma-mcp/README.md` §5). If the plugin is force-quit or crashes instead of closing, the host never runs
its close handler, so the record stays, still reading `on: true`, and a mailbox agent reads the link as listening. A
relaunch starts with the link off and doesn't touch it. Switching the link on and then off clears it.

One command runs at a time. `figma_run` fails as a tool error (`isError`) only when no result can
come back: no plugin connected, a timeout (default 600 s), or the plugin not coming back after a
mid-run disconnect. A result whose `ok` is false is the action's own verdict and arrives as a normal
result.

## Which file a command is for (#3299)

The bridge talks to one Prism3 window at a time, the one that connected last. With Prism3 open in two files, closing one
moves the bridge to the other.

**The rule: every command that can write names its file**, as `file` on `figma_run`, exactly as `figma_status` gives it in
`talkingTo.file`. Always, not only once a second file has been seen: a count of files starts again when the bridge does,
and an agent that never looked would still write in whatever file is there. The commands that may leave it out write
nothing whatever their args: `status`, `context`, `activity`, `inspect`, `component-keys`, `audit-frames`, `snapshot`,
`size-usage`, `readback`, `scan-facts` and `stop-run`. A preview has to name it too, and so does a command this bridge has
never heard of.

Each of these is refused, nothing is sent, and the answer names the file that is connected:

- a command that can write and names no file;
- any command, a read too, that names a file or window that isn't the connected one;
- one that names only the file, when more than one window has had that file's name since the bridge started, a file renamed since included.
  They may be one file opened twice or two files with one name, and the plugin can't tell which. Send `window` as well, from
  `talkingTo.window`. Prism3 opened again in the same file is a new window, so this happens after a reload too;
- a write to a plugin that doesn't say which file and window it is.

It is checked when the call arrives, before a person is asked anything, and again as the command leaves the queue. The
command then carries the window it was checked against, and the plugin refuses one for another window with `wrong-file`.
So a bridge from before this rule, which names no window, can still read through a newer plugin and can't write.

**Every answer says when the file changed.** Once the connected window isn't the one your last command went to, each answer
from every tool carries `fileChanged`: `from`, `to` (each a `file` and a `window`) and a `note`. It stops after the first
command sent to the new window, whose own answer still carries it. In a result saved with `saveTo`, it is on the short
answer, not in the file.

**One gap.** The bridge forgets which windows it has seen when it restarts. If the file closed then and another file
with the same name is open after, the name alone matches. Send `window` with `file` where two files could share a name.

## Long runs: tasks and `figma_result` (#4646)

Apply Theme, or an `update-components` with no `def` on a large file, can take longer than
any call should wait. `build-components` builds the `def` named in `args.def`, or Button with no `def`,
and any sets it needs that the file lacks. A first build into a new file can take minutes.
Two things keep the result:

- **`figma_run` as a task.** The bridge declares the MCP `tasks` capability (`2025-11-25`), and
  `figma_run` has `execution.taskSupport: "optional"`. A client that sends `task` with the call gets
  a task back at once. The task id is the run's id, the same id the plugin's command and result
  carry. `tasks/get` reports `working`, with the last progress reading (`build 24/48`) as
  `statusMessage`. The call's `progressToken` keeps getting `notifications/progress` while the task
  runs, and `notifications/tasks/status` goes out when it ends. `tasks/result` waits for the run and
  returns what the plain call would have: the plugin's result envelope, tied to the task. A task
  `failed` only when the bridge gave up on the run (no plugin, a drop it did not come back from, or a
  hung run, below), and `statusMessage` says why. `tasks/list` lists them. There is no `tasks/cancel`: the plugin
  cannot stop a command once it has it.
- **A timeout keeps the run.** A plain call still waits `timeoutMs`. When that runs out, the error
  names the run's id (`runId`), and the command goes on in the plugin. Don't send it again:
  `figma_result {id}` returns the result envelope once it lands, or the run's status and last
  progress while it is still running. A result that lands late is kept as the run's result. The
  bridge keeps the last 200 runs that ended, and every run still working.
- **A hung run ends** (#4656). A plugin that stays connected but sends nothing for a run would leave it
  `working` for good. So once the plugin has sent nothing for a run for the call's `timeoutMs` plus
  `--grace-ms` (12 minutes with both defaults), the bridge fails it, timed out. The error starts
  `timed out: run <id> ('<cmd>')` and names the wait. `figma_result` and `tasks/result` return that
  error, `tasks/get` says `failed` with it as `statusMessage`, and `figma_status` stops listing the run
  under `running`. A progress or console line for the run, or a reconnect whose hello holds it, starts
  the wait again, so a long command that reports progress is never cut off. The plugin runs one command
  at a time, so a command sent while another runs waits its turn there: a line or the result for the
  command ahead of it starts its wait again too, and its own wait runs from the moment the one ahead
  ends. Apply Theme and `update-components`, the check and the apply, report over the agent link for
  this: a reading at each stage or set, said again at most once a second inside a long one, as progress
  phase `apply-theme` or `update`. A command queued behind a mailbox command, which the bridge hears
  nothing about, can still be timed out while it waits. The wait pauses while the
  plugin is away, where `--grace-ms` is the bound, as before. A result that lands after the run failed
  is logged and ignored: the run stays failed, and the plugin may have written to the file, so read
  the file before relying on its state. The bound is no new setting: it is the caller's own wait plus
  the same grace a plugin that dropped gets to come back. A hung run never blocked later commands:
  the queue moves on after the call's `timeoutMs`.

A reconnect mid-run (#2497, `awaitingReconnect`) keeps the same run, so a task goes on being the same
task, and `figma_result` reads the result the plugin re-sends.

To offer tasks, a client has to be told the server speaks `2025-11-25`. So since #4646 step 1 the
bridge answers with the revision the client asked for whenever the MCP SDK speaks it (`2025-11-25`,
`2025-06-18`, `2025-03-26`, `2024-11-05`, `2024-10-07`), so an older client keeps its own, and answers
anything else with `2025-11-25`. It never answers `2026-07-28`, which Claude Code refuses (#3109).
Only a `2025-11-25` session is offered `tasks`; every session gets `tools` and `logging`, and arm 2
`resources`. The rest of the surface follows the session's revision too (#4656): below `2025-11-25`,
`tools/list` gives `figma_run` no `execution` field, a `figma_run` sent with `task` is served as a plain
call with the `task` ignored, and `tasks/get`, `tasks/list` and `tasks/result` answer -32601. The
session's revision is the one the connection's last `initialize` answered. The engine's MCP server still answers `2024-11-05`; `packages/engine/mcp-handshake-probes.ts`
holds both servers' answers as literals, and the suite's `handshake/<version>` arms hold what each
revision is offered.

**A reconnect mid-run does not lose the result** (#2497). A long command (a large `update-components`
apply runs for minutes) can outlive the plugin's socket. The server keeps the call waiting for up to
`--grace-ms` (default 120000, or `PRISM3_BRIDGE_GRACE_MS`) for the plugin to reconnect; `figma_status`
lists the waiting ids under `awaitingReconnect`. On reconnect the plugin names the commands it holds
and re-sends its last results by command id. The server answers the call with the first copy and
logs any repeat as ignored. It never sends a command twice, so nothing runs twice. A command the
reconnected plugin does not hold (it never arrived, or the plugin was reloaded) fails at once with
that reason. Progress and log lines streamed while the socket was down are not replayed. After a bridge restart, each
result the plugin still keeps logs "a result for a command this bridge is not waiting on"; that is
harmless.

## Asking before an overwrite: elicitation (#4646 step 3)

A choice for hand edits is `keep`, `overwrite` or `accept`. In Updates, `keep` is **Keep mine**, `overwrite` is **Use Prism3's**, and
`accept` is **Stop listing** on every edit of the set, and **Keep mine** in a set that waits for a variant with no record of how Prism3 built it; the plugin's answers use the words in Updates.

An `update-components` or `update-file` confirm with `handEdits: "overwrite"`, for the whole run or for one set under
`choices.sets`, replaces hand edits with the plan (`update-file` hands its `choices` to the same update, #4994 PR A). Before the bridge sends one, it asks the person
through the client with a form `elicitation/create` that has no fields, just accept, decline or cancel:

- **What it says.** The command, and each set whose hand edits the overwrite replaces, with how many
  variants are hand-edited. The counts come from the check: the newest check of the same command this
  bridge ran whose `previewHash` the confirm echoes (`update.sets[]` for `update-components` with a `def`, `updateFile.sets[]`
  for `update-file` and for `update-components` with none), each set's choice resolved as the plugin resolves it
  (its own `choices.sets[name]`, else the run's). A check that ran on another bridge, or before this one
  started, can't be read, and the question says so. It also says the plugin saves a named version first,
  which it does before every update.
- **Which file.** The question names the file by the name the plugin's link state carries
  (`AgentLinkState.fileName`, read from `figma.root.name` each time the plugin publishes its state, so a
  rename shows after the next command; the owner's Q2 A on #4677). Line breaks and control characters
  collapse to one space, each `"` becomes `'` so the name can't close the quotes early (Q4 A on #4684),
  and a name past 80 characters is cut. A plugin from before the field, or a host that throws or gives
  no name, gets "this Figma file". The name is shown, not trusted: the `previewHash` is still
  what ties the write to the file.
- **What happens.** Accept, and the confirm is sent as usual. Decline or cancel, and nothing is sent:
  `figma_run` returns an error that says the person declined, and `--record` logs `refused-by-bridge`.
  An answer the client can't give (an error, no answer within 10 minutes, a malformed one) writes nothing
  too. A confirm that overwrites no hand edits, by its check's counts, isn't asked about.
- **When nobody answers.** After the wait, `figma_run` says no one answered within it, that nothing was
  sent, and that the question may show only on the machine the session runs on (#5352: a session driven
  from another device can leave the question in the machine's own terminal). The question is withdrawn
  (`notifications/cancelled` for it), so a client can take the prompt down; whether it does is the
  client's. An error that kept the question from being put still says the person couldn't be asked.
- **When the call is canceled.** The question goes with the call's own signal (#4678): a client that
  cancels `figma_run` while the question is open withdraws it (`notifications/cancelled` for the
  question), and an answer that arrives after that writes nothing. `--elicit-timeout-ms` (default
  600000, ten minutes) sets how long the question waits; the suite shortens it to run into a real
  timeout (`elicit/timeout`).
- **As a task.** The question comes before the task. A decline is a plain result, and no task is made.
- **Tied to the file.** The question doesn't change what the confirm is: it still has to echo the
  check's `previewHash`, and the plugin still refuses it if the file no longer hashes the same. So
  switching files between the question and the answer can't redirect the write.

**Who is asked.** Elicitation is the client's capability, not the server's, so the bridge declares
nothing for it and `initialize` answers the same either way. It asks only a session that negotiated
`2025-06-18` or later, the first revision with elicitation, and whose client declared form elicitation
(`elicitation: {}` or `elicitation: { form: {} }`). Any other session gets the confirm as before, unasked:
the preview, then a confirm that echoes its `previewHash`. Every arm asks, like tasks. The suite's
`handshake/<version>-elicitation` and `elicit/…` arms hold this per revision.

**A prune confirm is asked about the same way** (the owner's Q1 A on #4677). `prune` with
`confirm: true` deletes what its preview listed, so the question names how many styles, modes,
variables and collections the preview's `prunePlan` holds, and how many canvas labels or backdrops
(`staleFurniture`), from the newest `prune` run on this bridge whose `previewHash` the confirm echoes and
which removed nothing. It names the file the same way ("Delete stale items from the Figma file …?").
The same rules hold: the same sessions are asked, decline, cancel, a failed
question and a timeout write nothing, a preview the bridge can't read is said, not guessed, a preview
that found nothing stale isn't asked about, and a task is made only after an accept. The suite's
`prune/…` arms hold this.

**So is an update confirm's other work** (#4688, the owner's Q-A1 A on #4683). Any `update-components` or
`update-file` confirm can also bring each variant with no record of how Prism3 built it to Prism3’s values, where a hand edit can't be told from
Prism3’s values: with `noBaseline: "update"`, or with `handEdits: "overwrite"` and no `noBaseline`. With neither, its whole set waits and nothing in it is
written (#7098); `noBaseline: "skip"` leaves those variants and writes the rest, and `handEdits: "accept"` keeps them as they are and records
them. Every confirm also keeps and marks deprecated each variant the plan no longer has (the check's `drop`). The question names each set with unrecorded variants it
brings to the plan, each set's `noBaseline` choice resolved as the plugin resolves it, and each set where it marks
variants deprecated, with counts from the same check. `update-file`'s check names a set only by its def id, while the
plugin resolves a per-set choice by the Figma set name (#5114), so for `update-file` a per-set `skip` leaves no set out
and a per-set `update` counts for every set: it errs toward asking. With a hand-edit overwrite as well, it is one question: the
approved overwrite lines first, then these. With no check to read, it says what the confirm may do and that it can't
list them. A confirm whose check found neither, and no hand edits to overwrite, isn't asked about. The same sessions
are asked, and decline, cancel, a failed question and a timeout write nothing. The wording, and asking when there is
no check to read, are owner-approved 2026-12-07 (#5110). The suite's `unrecorded/…` arms hold this.

**So is every `panels-clean` confirm** (#4994). The question says how many usage panels, specs or style-guide tables the
count listed, and a count that found none isn't asked about. Tables take minutes to draw again, so a session that can't be asked is refused, and nothing is sent. For
the other two, that session's confirm is sent as before.

**A yes is good for one window.** Every question here names a file, and its confirm goes to the window that was connected
when the person was asked. If another window has connected since, nothing is sent and nothing is written: run the check
again in the file they mean. A confirm sent without a question isn't held to a window.

## What an agent reads on connecting (#3300)

A fresh agent with no checkout arrives knowing the rules that matter in a Figma file, and where to read
more:

- **A short note**, the owner's text (Q3300.1 A), from one constant, `BRIDGE_INSTRUCTIONS` in
  `server.ts`. It is sent as `instructions` in the `initialize` and `server/discover` results, and again
  as `readFirst` in every `figma_status` result. Until #4646 the bridge answered Claude Code at
  `2024-11-05` (#3109), and a host may still not show the field. `figma_status` says "Call
  first", so the note arrives either way. It stays under 1,200 characters, because hosts truncate long
  instructions.
- **Five static resources** (`resources/list`, `resources/read`; Q3300.3 A). Each is a file from the
  checkout the server runs in, read once at start and stamped with `ENGINE_VERSION`:

  | URI | File |
  |---|---|
  | `prism3://skills/prism3-rebind` | `skills/prism3-rebind/SKILL.md` |
  | `prism3://skills/prism3-build-ui` | `skills/prism3-build-ui/SKILL.md` |
  | `prism3://commands` | `docs/public/reference/commands.json` |
  | `prism3://figma-conventions` | `docs/public/reference/figma-conventions.json` |
  | `prism3://llms.txt` | `docs/public/llms.txt` |

  `prism3://skills/prism3-build-ui` was `prism3://skills/prism3-consume` until #3412. A read of the old URI fails with resource-not-found, and the error names the new one.

  Each file is under `skills/` or `docs/public/`, so it is text that is already public. Nothing is read
  live from the Figma file as a resource.

- **Six skills over MCP** (#4646 step 2): `prism3-rebind` and `prism3-build-ui`, served through the MCP
  Skills extension (`io.modelcontextprotocol/skills`, SEP-2640) from the same checkout files as their
  `prism3://skills/…` resources, and `prism3-bridge` (Q3 A, 2026-11-28), whose body is the note above
  verbatim plus `figma_run`'s line on long runs, and which is not a `prism3://` resource, and
  `prism3-build-screens` (#4662), `prism3-motion` and `prism3-theme` (owner decision of 2026-12-02), also
  skills only. A client that speaks the extension finds them with `skills/list`, gets
  one with `skills/get` (its frontmatter and the list of its files, each with a digest), and reads each
  file at `skill://<name>/<path>`, for example `skill://prism3-rebind/consistency-audit.js`. They load
  when the agent needs them. The bridge reads them from the checkout once, when it starts, so an edit
  to a skill shows after a restart. A skill file it does not serve fails with -32002, as an unknown
  `prism3://` URI does. The skill files are not listed in
  `resources/list`, which stays the five resources above, and an older client keeps reading the
  `prism3://` URIs.

The bridge points at the engine MCP server (`prism3-engine`) rather than proxying its tools (Q3300.4 A).

## The adherence test's arms (#3440)

`PRISM3_BRIDGE_ARM` picks what a fresh agent is shown, for the agent-adherence test (`tools/agent-adherence/figma.md`):

- `0`: the four tools only. There are no `instructions`, no `readFirst` and no resources, and `figma_run context` is
  refused at the bridge with `unknown-command`. `context` is also left out of the command lists.
- `1`: arm 0 plus the note.
- `2`, the default: the bridge as described above.

Every arm declares `tasks` and `logging` and lists `figma_result` (#4646 step 1): they are how the bridge works, not
what an agent is shown. So does the question before an overwrite (#4646 step 3), since it gates a write. The skills (#4646 step 2) are what an agent is shown, so only arm 2 serves them, like the
resources. A value other than these three stops the server from starting. `--record <file>` appends one `attempt` line per
`figma_run` call before it runs, and one `outcome` line after it ends, refused calls included. A plain
call that times out ends `tool-error`, but its run goes on, so when that run ends a `late` line with the same
`seq` and the run's id (`runId`) records how (`ok`, `not-ok`, or `tool-error` when the bridge gave up on it,
a hung run included; #4656). It is its own kind, so the `outcome` line stays the one the agent saw. A run
ends once, so it writes one `late` line at most: a result the plugin sends again, or one that lands after a
hung run timed out, writes none.
`apps/plugin/test-agent-bridge.ts` (`arm/…`, `record/…`) checks both. Its sentinels are written in the test, not read
from `BRIDGE_INSTRUCTIONS`.

## How it is built

- `server.ts` — the MCP server on the official SDK (#4646; `createMcpServer`), and an RFC 6455
  WebSocket server on `node:http` + `node:crypto`, with no `ws` package. The socket binds loopback only
  (127.0.0.1, and ::1 where available). The engine's MCP server (`packages/engine/mcp.ts`) stays
  hand-written; the bridge is the one exception to `docs/08` §7's "no MCP SDK", because Tasks,
  Elicitation and Skills need server-to-client requests and per-run state. The SDK is loaded only when
  the server runs, so the engine gates that import the bridge's `TOOLS` need no install.
  Its `initialize` rule is its own since #4646 step 1, `negotiateBridgeHandshake`: the client's revision
  when the SDK speaks it, else `2025-11-25`; never `2026-07-28`, which Claude Code refuses (#3109).
  `compatAnswer` keeps three answers the SDK would give differently, so nothing a client read moved
  with the SDK: `server/discover` is answered beside `initialize` on one connection, an `initialize`
  without `capabilities` or `clientInfo` is served rather than refused, and an unknown resource fails
  with -32002, not the SDK's -32602. `bridgeTransport` also puts the method's name back in a -32601
  error, `method not found: <method>`, where the SDK says only `Method not found` (#4652). What did
  move with the SDK, on every connection:
  - `initialize` declares `logging`, since the bridge sends console lines as `notifications/message`.
  - A stdin line that is not JSON is skipped rather than answered -32700.
  - Results no longer carry `resultType: 'complete'` or the `_meta` server stamp, and `tools/list` no
    longer carries `ttlMs` or `cacheScope`. Those are `2026-07-28` fields, and no client gets that
    revision from `initialize`, so this holds for every client. `server/discover`, which `compatAnswer`
    answers itself, keeps both stamps.
- `apps/plugin/src/agent-bridge-relay.ts` — the plugin side. It runs in the UI iframe, since the main
  thread has no network, and relays commands to the main thread's dispatcher.
- `apps/plugin/test-agent-bridge.ts` — the gate, an arm of the plugin's `test` step. It spawns this
  server, speaks MCP to it over stdio (including the shared `initialize` probes in
  `packages/engine/mcp-handshake-probes.ts`), drives its socket with a hand-rolled client (fragmented,
  64-bit-length, ping, unmasked and disconnect cases), then connects the real relay to the real
  `main.ts` and proves a `figma_run` reaches the panel's own handler. Its pairing arms run the server
  on a secret the test writes itself, so the token is derived there independently, and include the
  review's reproduction: a web page in Chromium whose sandboxed iframe opens the socket, refused.

**Not yet verified live:** that Figma's desktop app lets the plugin's iframe open
`ws://localhost:17331` from `allowedDomains`, in a development import and in the org-private
published build (the owner's Phase 1 live checks on #3147). Confirm this on the first run: switch the link on
with the server running, then check that `figma_status` reports `connected: true`.

## Notes moved from `tools/CLAUDE.md` (#5397)

The agent link's transport B: `server.ts` is a stdio MCP server (`figma_status`, `figma_run`,
`figma_logs`, `figma_result`; `figma_run` also runs as an MCP task, and six skills are served over MCP, #4646, #4662; with
`saveTo` it writes a result to a file under the `--save-root` it was started with and answers with a short envelope, #4753) plus a hand-rolled RFC 6455 WebSocket server on `ws://localhost:17331`, which the plugin's
UI iframe connects to while the owner has the link on. It is a TOOL the owner registers with Claude Code,
not a measurement, and like `figma-mcp/` its gate lives in the plugin: `apps/plugin/test-agent-bridge.ts`
spawns it, speaks MCP to it over stdio, drives the socket with an independently written client, and runs
the real relay against the real `main.ts`. The port is read from `apps/plugin/src/agent-bridge-relay.ts`
(`BRIDGE_PORT`), which the manifest's `allowedDomains` entry must match — change all three together
(and `ALLOWED` in `apps/plugin/lint-network-reach.ts`, the authored literal; #3147).
Since #4646 (owner decision A) its MCP side runs on the official SDK, `@modelcontextprotocol/server`,
pinned exactly in the root `package.json`: the one exception to `docs/08` §7's "no MCP SDK", while
`packages/engine/mcp.ts` stays hand-written. The SDK is loaded only when the server runs, never at the
top of `server.ts`, because two engine gates import its `TOOLS` and the engine needs no install.
Its `initialize` answer was the engine server's rule from #3109; since #4646 step 1 it echoes the client's
revision when the SDK speaks it, else `2025-11-25`, and offers `tasks` only at `2025-11-25`. Both servers'
answers are literals in `HANDSHAKE_PROBES`, never `2026-07-28`. Both servers are driven with the same probes (`packages/engine/mcp-handshake-probes.ts`),
and `mcp-test.ts` fails on any `initialize` handler in the tree that the probes' register does not name.
